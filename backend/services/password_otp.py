"""Khôi phục mật khẩu bằng OTP email: 10 phút, tối đa 5 lần thử."""
import hmac
import os
import re
import secrets
import smtplib
import ssl
import time
from email.message import EmailMessage
from backend.security.passwords import password


def smtp_ready():
    return all(os.getenv(key, '').strip() for key in
               ('SMTP_HOST', 'SMTP_FROM', 'SMTP_USER', 'SMTP_PASSWORD'))


def send_code(email, code):
    message = EmailMessage()
    message['Subject'] = 'Sneaker House | Mã xác thực khôi phục mật khẩu'
    message['From'] = os.environ['SMTP_FROM']
    message['To'] = email
    message.set_content(f'Mã OTP của bạn: {code}\nMã có hiệu lực 10 phút và chỉ dùng một lần. '
                        'Không chia sẻ mã với bất kỳ ai. Nếu không yêu cầu, hãy bỏ qua email này.')
    with smtplib.SMTP(os.environ['SMTP_HOST'], int(os.getenv('SMTP_PORT', '587')), timeout=15) as server:
        server.starttls(context=ssl.create_default_context())
        server.login(os.environ['SMTP_USER'], os.environ['SMTP_PASSWORD'])
        server.send_message(message)


def normalize_email(value):
    email = str(value).strip().lower()
    if len(email) > 320 or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
        raise ValueError('Email không hợp lệ')
    return email


def request_code(c, email):
    email = normalize_email(email)
    if not smtp_ready():
        raise ValueError('Chưa cấu hình dịch vụ gửi email. Vui lòng liên hệ cửa hàng.')
    now = int(time.time())
    c.begin_write()
    row = c.execute('SELECT last FROM reset_limits WHERE email=?', (email,)).fetchone()
    if row and now - row[0] < 60:
        return
    if row:
        c.execute('UPDATE reset_limits SET last=? WHERE email=?', (now, email))
    else:
        c.execute('INSERT INTO reset_limits(email,last) VALUES(?,?)', (email, now))
    user = c.execute('SELECT id,email FROM users WHERE email=?', (email,)).fetchone()
    if not user:
        c.commit()
        return
    code = f'{secrets.randbelow(1000000):06d}'
    digest = password(code)
    c.execute('DELETE FROM password_otps WHERE user_id=?', (user['id'],))
    c.execute('INSERT INTO password_otps(user_id,digest,expires,attempts) VALUES(?,?,?,0)',
              (user['id'], digest, now + 600))
    c.commit()  # Không giữ khóa ghi SQL Server trong lúc gửi email.
    try:
        send_code(user['email'], code)
    except (OSError, smtplib.SMTPException, ValueError):
        c.begin_write()
        c.execute('DELETE FROM password_otps WHERE user_id=? AND digest=?', (user['id'], digest))
        c.commit()
        # Phản hồi đồng nhất, tránh tiết lộ tài khoản tồn tại. Không ghi OTP vào log.
        print('SMTP: không gửi được email khôi phục; kiểm tra cấu hình.')


def reset_with_code(c, email, code, new_password):
    email = normalize_email(email)
    if not re.fullmatch(r'[0-9]{6}', code):
        raise ValueError('Nhập đúng 6 chữ số OTP')
    if not 8 <= len(new_password) <= 128:
        raise ValueError('Mật khẩu mới từ 8 đến 128 ký tự')
    c.begin_write()
    row = c.execute('SELECT o.user_id,o.digest,o.expires,o.attempts FROM password_otps o JOIN users u ON u.id=o.user_id WHERE u.email=?', (email,)).fetchone()
    error = 'Mã không hợp lệ, hết hạn hoặc đã hết lượt thử. Hãy yêu cầu mã mới.'
    if not row or row['expires'] <= int(time.time()) or row['attempts'] >= 5:
        raise ValueError(error)
    if not hmac.compare_digest(row['digest'], password(code, row['digest'].split(':')[0])):
        c.execute('UPDATE password_otps SET attempts=attempts+1 WHERE user_id=?', (row['user_id'],))
        c.commit()  # Lưu số lần sai kể cả khi API trả 400.
        raise ValueError(error)
    uid = row['user_id']
    c.execute('UPDATE users SET pw=? WHERE id=?', (password(new_password), uid))
    c.execute('DELETE FROM password_otps WHERE user_id=?', (uid,))
    c.execute('DELETE FROM resets WHERE user_id=?', (uid,))
    c.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
    c.commit()
