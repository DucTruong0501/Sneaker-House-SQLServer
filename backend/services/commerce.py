"""Purchasing, catalog metadata and gross-margin reporting on SQL Server."""
import re


def rows(c, sql, params=()):
    return [dict(r) for r in c.execute(sql, params)]


def text(d, key, limit, required=True):
    value = str(d.get(key, '')).strip()
    if (required and not value) or len(value) > limit:
        raise ValueError(f'Trường {key} không hợp lệ')
    return value


def image_url(value):
    value = str(value).strip()
    if not (value.startswith('https://') or re.fullmatch(r'/uploads/[a-f0-9]{32}\.jpg', value) or value == '/shared/assets/christmas-hero.webp'):
        raise ValueError('Cần ảnh HTTPS hoặc ảnh đã tải lên')
    if len(value) > 2048:
        raise ValueError('URL ảnh quá dài')
    return value


def save_named(c, kind, d):
    name = text(d, 'name', 100)
    active = int(bool(d.get('active', True)))
    if d.get('id'):
        ident = int(d['id'])
        old = c.execute(f'SELECT name FROM {kind} WHERE id=?', (ident,)).fetchone()
        if not old:
            raise ValueError('Không tìm thấy dữ liệu')
        c.execute(f'UPDATE {kind} SET name=?,active=? WHERE id=?', (name, active, ident))
        field = {'categories': 'category', 'brands': 'brand'}[kind]
        c.execute(f'UPDATE products SET {field}=? WHERE {field}=?', (name, old['name']))
        return ident
    return c.insert(f'INSERT INTO {kind}(name,active) VALUES(?,?)', (name, active))


def receive(c, d, u):
    supplier = int(d['supplier_id'])
    if not c.execute('SELECT id FROM suppliers WHERE id=? AND active=1', (supplier,)).fetchone():
        raise ValueError('Nhà cung cấp không hoạt động')
    lines = d.get('lines', [])
    if not isinstance(lines, list) or not 1 <= len(lines) <= 100:
        raise ValueError('Cần từ 1 đến 100 dòng nhập hàng')
    checked, seen, costs = [], set(), {}
    for line in lines:
        pid, size, qty, cost = (int(line[k]) for k in ('product_id','size','qty','unit_cost'))
        if (pid,size) in seen or not 1 <= qty <= 100000 or not 0 <= cost <= 1000000000:
            raise ValueError('Dòng nhập trùng hoặc số lượng/giá vốn không hợp lệ')
        seen.add((pid,size))
        if pid in costs and costs[pid] != cost:
            raise ValueError('Một sản phẩm phải có cùng giá vốn trong một phiếu')
        costs[pid] = cost
        variant = c.execute('SELECT stock FROM variants WHERE product_id=? AND size=?', (pid,size)).fetchone()
        if not variant or variant['stock']+qty>1000000:
            raise ValueError('Biến thể không tồn tại hoặc vượt giới hạn kho')
        checked.append((pid,size,qty,cost))
    ref = text(d,'reference',100)
    rid = c.insert('INSERT INTO receiving(supplier_id,admin_id,reference,note) VALUES(?,?,?,?)', (supplier,u['id'],ref,text(d,'note',500,False)))
    # Cost convention: latest purchase price by product, not FIFO/weighted average.
    # Require a single purchase cost per product within one receipt.
    for pid,size,qty,cost in checked:
        before = c.execute('SELECT stock FROM variants WHERE product_id=? AND size=?',(pid,size)).fetchone()['stock']
        c.execute('UPDATE variants SET stock=stock+? WHERE product_id=? AND size=?',(qty,pid,size))
        c.execute('INSERT INTO receiving_lines(receipt_id,product_id,size,qty,unit_cost) VALUES(?,?,?,?,?)',(rid,pid,size,qty,cost))
        c.execute('INSERT INTO inventory_log(product_id,size,before_qty,after_qty,reason,admin_id) VALUES(?,?,?,?,?,?)',(pid,size,before,before+qty,'Nhập hàng '+ref,u['id']))
    for pid,cost in costs.items():
        c.execute('UPDATE products SET unit_cost=? WHERE id=?',(cost,pid))
    return {'id':rid}


def margin(c):
    # Revenue is net of order voucher. Only fully costed delivered/paid non-DEMO orders qualify.
    orders = rows(c,"""SELECT o.id,o.created,o.total-o.shipping_fee AS total,COUNT(i.product_id) AS line_count,
        SUM(CASE WHEN i.unit_cost IS NULL THEN 1 ELSE 0 END) AS unknown_lines,
        SUM(CAST(i.qty AS BIGINT)*i.unit_cost) AS cost
        FROM orders o JOIN items i ON i.order_id=o.id
        WHERE o.status=N'Đã giao' AND o.payment_status='PAID'
        AND o.payment_method NOT IN ('DEMO_ONLINE','DEMO')
        GROUP BY o.id,o.created,o.total,o.shipping_fee ORDER BY o.created DESC""")
    return orders
