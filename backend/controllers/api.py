"""HTTP entry point: request parsing, session checks, dispatch and error handling."""

import json, pathlib, hashlib, secrets, hmac, re, os, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from ai.model import train, load, predict
from backend.config import ROOT, FRONTEND, DATABASE, DATASET, AI_MODELS
from backend.services import integrations as ext, admin_ops, admin_audit
from backend.security.passwords import password
from backend.repositories.products import products
from database.connection import connect, IntegrityError
from database.initialize import initialize
from backend.controllers.routes import auth, catalog, payments, admin_support, ai, orders, wishlist, commerce
from backend.controllers.routes.common import NOT_HANDLED
DB = DATABASE
LOCK = threading.Lock()

def db():
    return connect(DB)

def init():
    initialize(db, password)

class API(SimpleHTTPRequestHandler):

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(FRONTEND), **kw)

    def out(self, obj, status=200, cookie=None):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        if cookie:
            self.send_header('Set-Cookie', cookie)
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        n = int(self.headers.get('Content-Length', 0))
        if n > 6000000:
            raise ValueError('Dữ liệu quá lớn')
        return json.loads(self.rfile.read(n) or b'{}')

    def user(self, c):
        token = next((x.strip()[4:] for x in self.headers.get('Cookie', '').split(';') if x.strip().startswith('sid=')), '')
        return c.execute('SELECT u.id,u.email,u.name,u.role FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>DATEDIFF_BIG(SECOND, CONVERT(datetime2, \'1970-01-01\'), SYSUTCDATETIME())', (token,)).fetchone()

    def do_GET(self):
        if self.path.startswith('/api/'):
            self.handle_api('GET')
        else:
            super().do_GET()

    def do_POST(self):
        self.handle_api('POST')

    def handle_api(self, method):
        p = urlparse(self.path).path
        try:
            with db() as c:
                if method == 'POST' and p not in ('/api/forgot', '/api/reset-otp', '/api/chat', '/api/orders/quote', '/api/orders/qr', '/api/admin/train', '/api/admin/dataset', '/api/admin/phobert'):
                    c.begin_write()
                u = self.user(c)
                if p == '/api/stripe/webhook' and method == 'POST':
                    raw = self.rfile.read(min(int(self.headers.get('Content-Length', 0)), 1000000))
                    result = ext.webhook(c, raw, self.headers.get('Stripe-Signature', ''))
                    c.commit()
                    return self.out(result)
                d = self.body() if method == 'POST' else {}
                admin = bool(u and u['role'] == 'ADMIN')
                if method == 'POST' and self.headers.get('Origin') and (self.headers['Origin'] not in ('http://localhost:8000', 'http://127.0.0.1:8000', ext.BASE)):
                    return self.out({'error': 'Origin không hợp lệ'}, 403)
                if p == '/api/config' and method == 'GET':
                    return self.out(ext.config())
                if p.startswith('/api/admin/') and (not admin):
                    return self.out({'error': 'Không có quyền Admin'}, 403)
                if p in ('/api/orders', '/api/orders/quote', '/api/wishlist') and (not u):
                    return self.out({'error': 'Vui lòng đăng nhập'}, 401)
                for handler in (admin_support, auth, catalog, payments, ai, orders, wishlist, commerce):
                    result = handler.handle(self, c, p, method, d, u, LOCK)
                    if result is not NOT_HANDLED:
                        return result
                return self.out({'error': 'Không tìm thấy API'}, 404)
        except (ValueError, KeyError, TypeError, IntegrityError) as e:
            return self.out({'error': str(e) if not isinstance(e, IntegrityError) else 'Dữ liệu trùng hoặc không hợp lệ'}, 400)
        except Exception as e:
            print(e)
            return self.out({'error': 'Lỗi hệ thống'}, 500)

def main():
    try:
        init()
    except Exception as exc:
        raise SystemExit(f'Không thể khởi tạo SQL Server: {exc}. Kiểm tra .env, SSMS và ODBC Driver.') from exc
    print(f'SQL Server database: {DB}')
    print('Sneaker House: http://127.0.0.1:8000')
    ThreadingHTTPServer(('127.0.0.1', 8000), API).serve_forever()
