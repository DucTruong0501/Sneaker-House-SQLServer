"""Server-authoritative checkout quotation and validation."""
import re
from backend.services import integrations as ext


def normalize_lines(lines):
    if not isinstance(lines, list) or not 1 <= len(lines) <= 100:
        raise ValueError('Giỏ hàng không hợp lệ')
    merged = {}
    for line in lines:
        pid, size, qty = (int(line[k]) for k in ('id', 'size', 'qty'))
        if qty < 1 or qty > 99 or not 36 <= size <= 44:
            raise ValueError('Số lượng hoặc size không hợp lệ')
        merged[pid, size] = merged.get((pid, size), 0) + qty
        if merged[pid, size] > 99:
            raise ValueError('Số lượng tối đa 99 đôi cho mỗi biến thể')
    return [(pid, size, qty) for (pid, size), qty in merged.items()]


def quote(c, data, structured=False):
    items = []
    for pid, size, qty in normalize_lines(data.get('items')):
        row = c.execute('SELECT p.price,p.unit_cost,v.stock FROM products p JOIN variants v ON p.id=v.product_id WHERE p.id=? AND v.size=? AND p.active=1', (pid, size)).fetchone()
        if not row or row['stock'] < qty:
            raise ValueError('Sản phẩm không đủ tồn kho hoặc đã ngừng bán')
        items.append((pid, size, qty, row['price'], row['unit_cost']))
    subtotal = sum(qty * price for _, _, qty, price, _ in items)
    code = str(data.get('voucher', '')).strip().upper()
    discount = ext.discount(c, code, subtotal)
    # Local demo policy; free shipping from 1.5m before discount. Legacy clients retain old fee.
    shipping = 30000 if structured and subtotal < 1500000 else 0
    return {'subtotal': subtotal, 'discount': discount, 'shipping_fee': shipping,
            'total': subtotal - discount + shipping, 'voucher': code}, items


def delivery(data):
    def field(key, limit, required=True):
        value = str(data.get(key, '')).strip()
        if len(value) > limit or required and not value:
            raise ValueError('Kiểm tra thông tin giao hàng: ' + key)
        return value
    name = field('recipient', 200)
    phone = field('phone', 30)
    if not re.fullmatch(r'(?:0|\+84)[0-9]{9}', re.sub(r'[ .-]', '', phone)):
        raise ValueError('Số điện thoại Việt Nam không hợp lệ')
    return name, phone, field('province', 100), field('ward', 100), field('address', 700), field('note', 500, False)
