"""Order timeline captured transactionally in SQL Server; no fabricated historical events."""

def route(c, p, method):
    if method == 'GET' and p.startswith('/api/admin/order-history/'):
        oid = int(p.rsplit('/', 1)[-1])
        if not c.execute('SELECT 1 FROM orders WHERE id=?', (oid,)).fetchone():
            raise ValueError('Đơn hàng không tồn tại')
        return [dict(r) for r in c.execute('SELECT * FROM order_events WHERE order_id=? ORDER BY id', (oid,))]
    return None
