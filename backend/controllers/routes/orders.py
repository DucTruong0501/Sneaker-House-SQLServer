"""Handle orders endpoints; authorization is enforced by the API controller."""

from backend.services import integrations as ext
from .common import NOT_HANDLED
from backend.services.checkout import quote, delivery
import re


def handle(self, c, p, method, d, u, lock):
    if p in ('/api/orders', '/api/admin/orders') and method == 'GET':
        rows = [dict(r) for r in c.execute('SELECT * FROM orders' + ('' if p.startswith('/api/admin') else ' WHERE user_id=?') + ' ORDER BY id DESC', () if p.startswith('/api/admin') else (u['id'],))]
        for r in rows:
            if not p.startswith('/api/admin'):
                r.pop('admin_note', None)
                r.pop('request_key', None)
                r.pop('stripe_session', None)
            r['items'] = [dict(x) for x in c.execute('SELECT i.*,p.name,p.image,p.color,p.brand FROM items i JOIN products p ON p.id=i.product_id WHERE order_id=?', (r['id'],))]
        if not p.startswith('/api/admin'):
            for r in rows:
                for item in r['items']:
                    item.pop('unit_cost', None)
        return self.out(rows)
    if p == '/api/admin/order-shipping' and method == 'POST':
        oid = int(d['id'])
        fields = [str(d.get(k,'')).strip() for k in ('carrier','tracking_code','admin_note')]
        if any(len(v)>limit for v,limit in zip(fields,(100,100,500))):
            raise ValueError('Thông tin vận chuyển quá dài')
        row = c.execute('SELECT status FROM orders WHERE id=?',(oid,)).fetchone()
        if not row or row['status'] in ('Đã giao','Đã hủy'):
            raise ValueError('Không thể cập nhật đơn đã kết thúc')
        c.execute('UPDATE orders SET carrier=?,tracking_code=?,admin_note=? WHERE id=?',(*fields,oid))
        c.commit()
        return self.out({'ok':True})
    if p == '/api/admin/orders' and method == 'POST':
        status = d['status']
        i = int(d['id'])
        allowed = {'Chờ xác nhận': ['Đã xác nhận', 'Đã hủy'], 'Đã xác nhận': ['Đang giao', 'Đã hủy'], 'Đang giao': ['Đã giao'], 'Đã giao': [], 'Đã hủy': []}
        c.begin_write()
        old = c.execute('SELECT status,payment_method,payment_status,voucher,stripe_session FROM orders WHERE id=?', (i,)).fetchone()
        if not old or status not in allowed[old['status']]:
            raise ValueError('Chuyển trạng thái không hợp lệ')
        if old['payment_method'] in ('STRIPE', 'DEMO_ONLINE', 'BANK_QR') and status == 'Đã xác nhận' and (old['payment_status'] != 'PAID'):
            raise ValueError('Chưa thanh toán')
        if (old['payment_method'] == 'STRIPE' or (old['payment_method'] == 'BANK_QR' and old['payment_status'] == 'PAID')) and status == 'Đã hủy':
            raise ValueError('Đơn online cần đối soát/hủy hoặc hoàn tiền tại cổng thanh toán trước; chưa hỗ trợ tự động')
        if status == 'Đã hủy' and old['voucher']:
            c.execute('UPDATE vouchers SET used=CASE WHEN used>0 THEN used-1 ELSE 0 END WHERE code=?', (old['voucher'],))
        if status == 'Đã hủy':
            c.execute('UPDATE variants SET stock=stock+(SELECT sum(qty) FROM items WHERE order_id=? AND product_id=variants.product_id AND size=variants.size) WHERE EXISTS(SELECT 1 FROM items WHERE order_id=? AND product_id=variants.product_id AND size=variants.size)', (i, i))
        reason = str(d.get('reason','')).strip()
        if len(reason)>300: raise ValueError('Lý do quá dài')
        c.execute('UPDATE orders SET status=? WHERE id=?', (status, i))
        if status == 'Đã hủy':
            c.execute('UPDATE orders SET cancel_reason=? WHERE id=?',(reason or 'Admin hủy đơn',i))
            if old['payment_method']=='COD':
                c.execute("UPDATE orders SET payment_status='CANCELLED' WHERE id=?",(i,))
        if status == 'Đã hủy' and old['payment_method'] == 'DEMO_ONLINE':
            c.execute('UPDATE orders SET payment_status=? WHERE id=?', ('REFUNDED' if old['payment_status'] == 'PAID' else 'CANCELLED', i))
        if status == 'Đã hủy' and old['payment_method'] == 'BANK_QR':
            c.execute("UPDATE orders SET payment_status='CANCELLED' WHERE id=?", (i,))
        if status == 'Đã giao' and old['payment_method'] == 'COD':
            c.execute("UPDATE orders SET payment_status='PAID' WHERE id=?", (i,))
        c.commit()
        return self.out({'ok': True})
    if p == '/api/orders/quote' and method == 'POST':
        if u['role'] != 'CUSTOMER':
            return self.out({'error': 'Chỉ khách hàng đặt hàng'}, 403)
        result, _ = quote(c, d, structured=True)
        return self.out(result)
    if p == '/api/orders' and method == 'POST':
        if u['role'] != 'CUSTOMER':
            return self.out({'error': 'Chỉ khách hàng đặt hàng'}, 403)
        c.begin_write()
        key = str(d.get('request_key', '')).strip() or None
        if key and not re.fullmatch(r'[A-Za-z0-9_-]{16,64}', key):
            raise ValueError('Mã yêu cầu không hợp lệ')
        if key:
            previous = c.execute('SELECT id,total,discount,payment_method FROM orders WHERE user_id=? AND request_key=?', (u['id'], key)).fetchone()
            if previous:
                return self.out({'id': previous['id'], 'total': previous['total'], 'discount': previous['discount'], 'payment_url': None, 'replayed': True})
        structured = 'recipient' in d
        if structured:
            recipient, phone, province, ward, address, note = delivery(d)
            address = ', '.join((address, ward, province))
        else:
            recipient = phone = province = ward = note = None
            address = str(d.get('address', '')).strip()
            if not address or len(address) > 1000:
                raise ValueError('Cần địa chỉ hợp lệ')
        summary, saved = quote(c, d, structured)
        total, off, code = summary['total'], summary['discount'], summary['voucher']
        if structured and d.get('expected_total') != total:
            raise ValueError('Giá hoặc voucher đã thay đổi. Vui lòng tính lại tổng tiền.')
        for i, size, qty, _, _ in saved:
            c.execute('UPDATE variants SET stock=stock-? WHERE product_id=? AND size=?', (qty, i, size))
        pay = d.get('payment_method', 'COD')
        if pay not in (('COD', 'STRIPE', 'DEMO_ONLINE', 'BANK_QR') if ext.DEMO else ('COD', 'STRIPE', 'BANK_QR')):
            raise ValueError('Phương thức không hợp lệ')
        if pay in ('STRIPE', 'BANK_QR') and total < 1:
            raise ValueError('Đơn miễn phí dùng COD')
        oid = c.insert('INSERT INTO orders(user_id,address,total,payment_method,voucher,discount,recipient,phone,province,ward,note,shipping_fee,request_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', (u['id'], address, total, pay, code or None, off, recipient, phone, province, ward, note, summary['shipping_fee'], key))
        c.executemany('INSERT INTO items(order_id,product_id,size,qty,price,unit_cost) VALUES(?,?,?,?,?,?)', [(oid, *x) for x in saved])
        url = None
        if code:
            c.execute('UPDATE vouchers SET used=used+1 WHERE code=?', (code,))
        if pay == 'DEMO_ONLINE':
            url = ext.BASE + '/#orders'
        if pay == 'STRIPE':
            sid, url = ext.stripe_checkout(oid, total)
            c.execute('UPDATE orders SET stripe_session=? WHERE id=?', (sid, oid))
        c.commit()
        return self.out({'id': oid, 'total': total, 'discount': off, 'payment_url': url}, 201)
    return NOT_HANDLED
