"""Handle payments endpoints; authorization is enforced by the API controller."""

from backend.services import integrations as ext
from .common import NOT_HANDLED


def handle(self, c, p, method, d, u, lock):
    if p == '/api/orders/qr' and method == 'POST':
        if not u or u['role'] != 'CUSTOMER':
            return self.out({'error':'Không có quyền'},403)
        oid = int(d['id'])
        r = c.execute("SELECT total FROM orders WHERE id=? AND user_id=? AND payment_method='BANK_QR' AND payment_status='UNPAID' AND status=N'Chờ xác nhận'",(oid,u['id'])).fetchone()
        if not r:
            raise ValueError('Đơn không cần thanh toán hoặc không thuộc tài khoản')
        from backend.services.vietqr import png_uri
        return self.out({'image':png_uri(oid,r['total']), 'total':r['total'], 'reference':f'SH{oid}'})
    if p == '/api/demo/payment'  and method == 'POST':
        if not ext.DEMO or not u or u['role'] != 'CUSTOMER':
            return self.out({'error': 'Không có quyền'}, 403)
        c.begin_write()
        oid = int(d['id'])
        r = c.execute("SELECT * FROM orders WHERE id=? AND user_id=? AND payment_method='DEMO_ONLINE' AND payment_status='UNPAID' AND status=N'Chờ xác nhận'", (oid, u['id'])).fetchone()
        if not r:
            raise ValueError('Đơn không hợp lệ hoặc đã xử lý')
        if d.get('action') == 'pay':
            c.execute("UPDATE orders SET payment_status='PAID' WHERE id=?", (oid,))
        elif d.get('action') == 'cancel':
            c.execute('UPDATE variants SET stock=stock+(SELECT sum(qty) FROM items WHERE order_id=? AND product_id=variants.product_id AND size=variants.size) WHERE EXISTS(SELECT 1 FROM items WHERE order_id=? AND product_id=variants.product_id AND size=variants.size)', (oid, oid))
            if r['voucher']:
                c.execute('UPDATE vouchers SET used=CASE WHEN used>0 THEN used-1 ELSE 0 END WHERE code=?', (r['voucher'],))
            c.execute("UPDATE orders SET status=N'Đã hủy',payment_status='CANCELLED' WHERE id=?", (oid,))
        else:
            raise ValueError('Thao tác không hợp lệ')
        c.commit()
        return self.out({'ok': True, 'demo': True})
    if p == '/api/admin/bank-confirm' and method == 'POST':
        c.begin_write()
        oid = int(d['id'])
        ref = str(d.get('reference', '')).strip()
        if not ref or len(ref) > 100:
            raise ValueError('Nhập mã giao dịch đối soát')
        r = c.execute("SELECT * FROM orders WHERE id=? AND payment_method='BANK_QR' AND payment_status='UNPAID' AND status=N'Chờ xác nhận'", (oid,)).fetchone()
        if not r:
            raise ValueError('Đơn không hợp lệ hoặc đã xác nhận')
        if int(d.get('amount', 0)) != r['total']:
            raise ValueError('Số tiền không khớp')
        c.execute('INSERT INTO bank_receipts(order_id,reference,confirmed_by) VALUES(?,?,?)', (oid, ref, u['id']))
        c.execute("UPDATE orders SET payment_status='PAID' WHERE id=?", (oid,))
        c.commit()
        return self.out({'ok': True})
    return NOT_HANDLED
