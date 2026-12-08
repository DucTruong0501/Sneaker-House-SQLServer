"""Handle catalog endpoints; authorization is enforced by the API controller."""

import re
from backend.repositories.products import products
from .common import NOT_HANDLED


def handle(self, c, p, method, d, u, lock):
    if p == '/api/products' and method == 'GET':
        return self.out(products(c))
    if p == '/api/admin/products' and method == 'GET':
        return self.out(products(c, True))
    if p == '/api/admin/products' and method == 'POST':
        name = str(d['name']).strip()
        brand = str(d['brand']).strip()
        category = str(d['category']).strip()
        price = int(d['price'])
        old = int(d['old_price'])
        color = str(d.get('color', '#333333'))
        desc = str(d.get('description', ''))
        stock = int(d.get('stock', 0))
        active = int(bool(d.get('active', True)))
        image = str(d.get('image', ''))
        if not name or not brand or (not category) or (price < 0) or (old < price) or (stock < 0) or (not re.fullmatch('#[0-9a-fA-F]{6}', color)) or (image and (not (image.startswith('https://') or re.fullmatch('/uploads/[a-f0-9]{32}\\.jpg', image)))):
            raise ValueError('Dữ liệu sản phẩm không hợp lệ')
        vals = (name, brand, category, color, price, old, desc, active, image)
        if d.get('id'):
            i = int(d['id'])
            if not c.execute('SELECT 1 FROM products WHERE id=?', (i,)).fetchone():
                raise ValueError('Sản phẩm không tồn tại')
            c.execute('UPDATE products SET name=?,brand=?,category=?,color=?,price=?,old_price=?,description=?,active=?,image=? WHERE id=?', vals + (i,))
        else:
            i = c.insert('INSERT INTO products(name,brand,category,color,price,old_price,description,active,image) VALUES(?,?,?,?,?,?,?,?,?)', vals)
        if not d.get('id'):
            c.executemany('INSERT INTO variants VALUES(?,?,?)', [(i, s, stock) for s in range(36, 45)])
        elif 'stock' in d:
            raise ValueError('Điều chỉnh tồn kho qua phân hệ Kho hàng')
        if 'images' in d:
            from backend.services.commerce import image_url
            images = d['images']
            if not isinstance(images, list) or len(images) > 12:
                raise ValueError('Tối đa 12 ảnh album')
            images = [image_url(url) for url in images]
            c.execute('DELETE FROM product_images WHERE product_id=?',(i,))
            if images:
                c.executemany('INSERT INTO product_images(product_id,image,position) VALUES(?,?,?)',[(i,url,n) for n,url in enumerate(images)])
        for kind, value in [('brands',brand),('categories',category)]:
            if not c.execute(f'SELECT id FROM {kind} WHERE name=?',(value,)).fetchone():
                c.execute(f'INSERT INTO {kind}(name) VALUES(?)',(value,))
        c.commit()
        return self.out({'id': i})
    return NOT_HANDLED
