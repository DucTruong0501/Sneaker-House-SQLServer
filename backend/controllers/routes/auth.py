"""Handle auth endpoints; authorization is enforced by the API controller."""

import secrets
import re
import hmac
from backend.security.passwords import password
from backend.services import integrations as ext
from .common import NOT_HANDLED
from backend.services import password_otp


def handle(self, c, p, method, d, u, lock):
    if p == '/api/google' and method == 'POST':
        r = ext.google_user(c, str(d.get('credential', '')), password)
        t = secrets.token_urlsafe(32)
        c.execute('INSERT INTO sessions VALUES(?,?,DATEDIFF_BIG(SECOND, CONVERT(datetime2, \'1970-01-01\'), SYSUTCDATETIME())+86400)', (t, r['id']))
        c.commit()
        return self.out({'role': r['role']}, cookie=f'sid={t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400')
    if p == '/api/forgot' and method == 'POST':
        password_otp.request_code(c, d.get('email', ''))
        return self.out({'ok': True})
    if p == '/api/reset-otp' and method == 'POST':
        password_otp.reset_with_code(c, d.get('email', ''), str(d.get('code', '')), str(d.get('password', '')))
        return self.out({'ok': True}, cookie='sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
    if p == '/api/reset' and method == 'POST':
        ext.reset(c, str(d.get('token', '')), str(d.get('password', '')), password)
        c.commit()
        return self.out({'ok': True})
    if p == '/api/me' and method == 'GET':
        return self.out(dict(u) if u else None)
    if p in ('/api/register', '/api/login') and method == 'POST':
        email = str(d.get('email', '')).strip().lower()
        pw = str(d.get('password', ''))
        name = str(d.get('name', '')).strip()
        if p.endswith('register'):
            if not re.fullmatch('[^\\s@]+@[^\\s@]+\\.[^\\s@]+', email) or len(pw) < 8 or (not name):
                raise ValueError('Nhập tên, email hợp lệ và mật khẩu từ 8 ký tự')
            c.execute('INSERT INTO users(email,name,pw) VALUES(?,?,?)', (email, name, password(pw)))
        r = c.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
        if not r or not hmac.compare_digest(r['pw'], password(pw, r['pw'].split(':')[0])):
            return self.out({'error': 'Sai email hoặc mật khẩu'}, 401)
        t = secrets.token_urlsafe(32)
        c.execute('INSERT INTO sessions VALUES(?,?,DATEDIFF_BIG(SECOND, CONVERT(datetime2, \'1970-01-01\'), SYSUTCDATETIME())+86400)', (t, r['id']))
        c.commit()
        return self.out({'name': r['name'], 'role': r['role']}, cookie=f'sid={t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400')
    if p == '/api/logout' and method == 'POST':
        token = next((x.strip()[4:] for x in self.headers.get('Cookie', '').split(';') if x.strip().startswith('sid=')), '')
        c.execute('DELETE FROM sessions WHERE token=?', (token,))
        return self.out({'ok': True}, cookie='sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
    return NOT_HANDLED
