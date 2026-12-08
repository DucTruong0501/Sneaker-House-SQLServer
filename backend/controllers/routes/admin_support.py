"""Handle admin support endpoints; authorization is enforced by the API controller."""

from backend.services import integrations as ext, admin_ops, admin_audit
from .common import NOT_HANDLED


def handle(self, c, p, method, d, u, lock):
    if p.startswith('/api/admin/'):
        result = admin_audit.route(c, p, method)
        if result is not None:
            return self.out(result)
        result = admin_ops.route(c, p, method, d, u)
        if result is not None:
            return self.out(result)
    if p == '/api/admin/vouchers':
        if method == 'POST':
            ext.save_voucher(c, d)
            c.commit()
        return self.out([dict(r) for r in c.execute('SELECT * FROM vouchers ORDER BY code')])
    if p == '/api/admin/upload' and method == 'POST':
        return self.out({'url': ext.image_upload(d)})
    if p == '/api/admin/users' and method == 'GET':
        return self.out([dict(r) for r in c.execute('SELECT id,name,email,role FROM users')])
    return NOT_HANDLED
