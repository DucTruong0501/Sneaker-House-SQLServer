import datetime

def route(c, p, method, d, u):
    if p == '/api/admin/inventory' and method == 'GET':
        return [dict(r) for r in c.execute('SELECT TOP (500) l.*,p.name,p.brand,u.name AS operator FROM inventory_log l JOIN products p ON p.id=l.product_id JOIN users u ON u.id=l.admin_id ORDER BY l.id DESC')]
    if p == '/api/admin/inventory' and method == 'POST':
        i = int(d['id'])
        size = int(d['size'])
        delta = int(d['delta'])
        reason = str(d.get('reason', '')).strip()
        if not delta or abs(delta) > 100000 or (not reason) or (len(reason) > 300):
            raise ValueError('Nhập số lượng điều chỉnh và lý do (tối đa 300 ký tự)')
        c.begin_write()
        r = c.execute('SELECT stock FROM variants WHERE product_id=? AND size=?', (i, size)).fetchone()
        if not r:
            raise ValueError('Biến thể không tồn tại')
        old = r['stock']
        new = old + delta
        if not 0 <= new <= 1000000:
            raise ValueError('Tồn kho sau điều chỉnh không hợp lệ')
        c.execute('UPDATE variants SET stock=? WHERE product_id=? AND size=?', (new, i, size))
        c.execute('INSERT INTO inventory_log(product_id,size,before_qty,after_qty,reason,admin_id) VALUES(?,?,?,?,?,?)', (i, size, old, new, reason, u['id']))
        c.commit()
        return {'ok': True, 'stock': new}
    if p == '/api/admin/receipts' and method == 'GET':
        return [dict(r) for r in c.execute('SELECT b.*,o.total,u.name AS operator FROM bank_receipts b JOIN orders o ON o.id=b.order_id JOIN users u ON u.id=b.confirmed_by ORDER BY b.confirmed_at DESC')]
    return None
