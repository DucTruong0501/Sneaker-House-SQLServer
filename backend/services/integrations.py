import os, json, hashlib, secrets, smtplib, ssl, pathlib, base64, re, subprocess, sys, threading
from email.message import EmailMessage
from backend.config import ROOT, FRONTEND, AI_MODELS
from backend.services.password_otp import smtp_ready
try:
    from dotenv import load_dotenv
    load_dotenv(ROOT / '.env')
except ImportError:
    pass
BASE = os.getenv('APP_URL', 'http://127.0.0.1:8000').rstrip('/')
DEMO = os.getenv('DEMO_MODE', '1') == '1'

def config():
    return {'demo': DEMO, 'google': os.getenv('GOOGLE_CLIENT_ID', ''), 'stripe': bool(os.getenv('STRIPE_SECRET_KEY') and os.getenv('STRIPE_WEBHOOK_SECRET')), 'smtp': smtp_ready(), 'openai': bool(os.getenv('OPENAI_API_KEY')), 'phobert': (AI_MODELS / 'phobert-model/config.json').exists()}

def google_user(c, credential, password):
    from google.oauth2 import id_token
    from google.auth.transport import requests
    if not config()['google']:
        raise ValueError('Google chưa được cấu hình')
    try:
        r = id_token.verify_oauth2_token(credential, requests.Request(), config()['google'])
    except Exception:
        raise ValueError('Google ID token không hợp lệ')
    if not r.get('email_verified'):
        raise ValueError('Email Google chưa xác minh')
    email = r['email'].lower()
    sub = r['sub']
    u = c.execute('SELECT * FROM users WHERE google_sub=?', (sub,)).fetchone()
    if not u:
        if c.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
            raise ValueError('Email đã tồn tại. Hãy đăng nhập bằng mật khẩu; không tự liên kết tài khoản.')
        i = c.insert('INSERT INTO users(email,name,pw,google_sub) VALUES(?,?,?,?)', (email, r.get('name', email), password(secrets.token_urlsafe(48)), sub))
        u = c.execute('SELECT * FROM users WHERE id=?', (i,)).fetchone()
    return u

def reset(c, token, pw, password):
    if len(pw) < 8:
        raise ValueError('Mật khẩu tối thiểu 8 ký tự')
    c.begin_write()
    r = c.execute('SELECT user_id FROM resets WHERE hash=? AND expires>DATEDIFF_BIG(SECOND, CONVERT(datetime2, \'1970-01-01\'), SYSUTCDATETIME())', (hashlib.sha256(token.encode()).hexdigest(),)).fetchone()
    if not r:
        raise ValueError('Liên kết không hợp lệ hoặc hết hạn')
    c.execute('UPDATE users SET pw=? WHERE id=?', (password(pw), r[0]))
    c.execute('DELETE FROM resets WHERE user_id=?', (r[0],))
    c.execute('DELETE FROM sessions WHERE user_id=?', (r[0],))

def discount(c, code, total):
    if not code:
        return 0
    r = c.execute('SELECT * FROM vouchers WHERE code=? AND active=1 AND used<max_uses AND expires>SYSUTCDATETIME()', (code,)).fetchone()
    if not r or total < r['min_total']:
        raise ValueError('Voucher không hợp lệ hoặc chưa đạt giá trị tối thiểu')
    return min(total, total * r['value'] // 100 if r['kind'] == 'PERCENT' else r['value'])

def save_voucher(c, d):
    code = str(d['code']).strip().upper()
    kind = d['kind']
    value = int(d['value'])
    minimum = int(d['min_total'])
    maxuses = int(d['max_uses'])
    expires = d['expires']
    from datetime import datetime
    datetime.fromisoformat(expires)
    if not re.fullmatch('[A-Z0-9_-]{3,30}', code) or kind not in ('PERCENT', 'FIXED') or value <= 0 or (kind == 'PERCENT' and value > 100) or (minimum < 0) or (maxuses < 1):
        raise ValueError('Voucher không hợp lệ')
    values = (kind, value, minimum, maxuses, expires, int(bool(d.get('active', True))))
    c.begin_write()
    if c.execute('SELECT 1 FROM vouchers WHERE code=?', (code,)).fetchone():
        c.execute('UPDATE vouchers SET kind=?,value=?,min_total=?,max_uses=?,expires=?,active=? WHERE code=?', values + (code,))
    else:
        c.execute('INSERT INTO vouchers(kind,value,min_total,max_uses,expires,active,code) VALUES(?,?,?,?,?,?,?)', values + (code,))

def stripe_checkout(oid, total):
    import stripe
    if not config()['stripe']:
        raise ValueError('Stripe chưa được cấu hình')
    stripe.api_key = os.environ['STRIPE_SECRET_KEY']
    s = stripe.checkout.Session.create(mode='payment', line_items=[{'price_data': {'currency': 'vnd', 'product_data': {'name': f'Sneaker House - Đơn #{oid}'}, 'unit_amount': total}, 'quantity': 1}], success_url=BASE + '/#orders', cancel_url=BASE + '/#orders', metadata={'order_id': str(oid)})
    return (s.id, s.url)

def webhook(c, raw, signature):
    import stripe
    if not config()['stripe']:
        raise ValueError('Stripe chưa được cấu hình')
    try:
        e = stripe.Webhook.construct_event(raw, signature, os.environ['STRIPE_WEBHOOK_SECRET'])
    except Exception:
        raise ValueError('Webhook không hợp lệ')
    if e['type'] in ('checkout.session.completed', 'checkout.session.async_payment_succeeded'):
        s = e['data']['object']
        oid = int(s['metadata']['order_id'])
        r = c.execute('SELECT * FROM orders WHERE id=? AND stripe_session=?', (oid, s['id'])).fetchone()
        if r and r['payment_method'] == 'STRIPE' and (s['payment_status'] == 'paid') and (s['amount_total'] == r['total']) and (s['currency'] == 'vnd'):
            c.execute("UPDATE orders SET payment_status='PAID' WHERE id=?", (oid,))
    return {'ok': True}

def image_upload(d):
    raw = base64.b64decode(d['data'], validate=True)
    if len(raw) > 4000000:
        raise ValueError('Ảnh tối đa 4 MB')
    from PIL import Image
    import io
    im = Image.open(io.BytesIO(raw))
    im.thumbnail((1600, 1600))
    folder = FRONTEND / 'uploads'
    folder.mkdir(exist_ok=True)
    name = secrets.token_hex(16) + '.jpg'
    im.convert('RGB').save(folder / name, 'JPEG', quality=90)
    return '/uploads/' + name

def ai_reply(question, products):
    if not config()['openai']:
        return None
    from openai import OpenAI
    client = OpenAI(timeout=20, max_retries=0)
    data = [{k: p[k] for k in ('name', 'brand', 'price', 'category', 'variants')} for p in products]
    r = client.responses.create(model=os.getenv('OPENAI_MODEL', 'gpt-4o-mini'), instructions='Bạn là trợ lý Sneaker House. Chỉ sử dụng thông tin sản phẩm cung cấp; không bịa giá, tồn kho, chính sách. Không yêu cầu dữ liệu cá nhân. Trả lời tiếng Việt ngắn gọn.', input=json.dumps({'question': question, 'catalog': data}, ensure_ascii=False), max_output_tokens=350, store=False)
    return r.output_text
TRAIN_LOCK = threading.Lock()

def start_training():
    if not TRAIN_LOCK.acquire(False):
        raise ValueError('Đang huấn luyện')

    def run():
        try:
            with (ROOT / 'ai/logs/phobert.log').open('w', encoding='utf-8') as f:
                subprocess.run([sys.executable, '-m', 'ai.phobert', 'train'], cwd=ROOT, stdout=f, stderr=subprocess.STDOUT, check=True)
        finally:
            TRAIN_LOCK.release()
    threading.Thread(target=run, daemon=True).start()
    return {'started': True}
