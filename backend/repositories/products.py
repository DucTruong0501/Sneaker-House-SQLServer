def products(c, admin=False):
    rows = [dict(r) for r in c.execute('SELECT * FROM products' + ('' if admin else ' WHERE active=1') + ' ORDER BY id DESC')]
    # Two bulk reads instead of one query per product.
    variants, images = {}, {}
    for v in c.execute('SELECT product_id,size,stock FROM variants ORDER BY size'):
        variants.setdefault(v['product_id'], []).append({'size':v['size'],'stock':v['stock']})
    for i in c.execute('SELECT product_id,image FROM product_images ORDER BY position,id'):
        images.setdefault(i['product_id'], []).append(i['image'])
    for r in rows:
        r['variants'] = variants.get(r['id'], [])
        r['images'] = images.get(r['id'], [])
        if not admin:
            r.pop('unit_cost',None)
    return rows
