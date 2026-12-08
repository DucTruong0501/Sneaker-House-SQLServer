# Sample catalog, not verified manufacturer inventory.
MODELS = {'Nike': ['Air Force 1', 'Dunk Low', 'Air Max 90', 'Air Max 270', 'Pegasus 40'], 'Adidas': ['Samba OG', 'Gazelle', 'Campus 00s', 'Superstar', 'Ultraboost'], 'PUMA': ['Speedcat', 'Suede Classic', 'Palermo', 'RS-X', 'Velocity Nitro'], 'New Balance': ['550', '574', '530', '9060', 'Fresh Foam 1080'], 'Asics': ['GEL-1130', 'GEL-Kayano 14', 'GEL-Lyte III', 'GEL-Nimbus', 'GT-2000']}
COLORS = [('Trắng kem', '#e5dfd1'), ('Đen', '#292c33'), ('Đỏ burgundy', '#9b233c'), ('Xanh navy', '#364b70')]

def seed(c):
    for bi, (brand, models) in enumerate(MODELS.items()):
        for mi, model in enumerate(models):
            for ci, (color, hexcolor) in enumerate(COLORS):
                name = f'{model} – {color}'
                if c.execute('SELECT 1 FROM products WHERE name=? AND brand=?', (name, brand)).fetchone():
                    continue
                price = 790000 + bi * 170000 + mi * 260000 + ci * 50000
                id = c.insert('INSERT INTO products(name,brand,category,color,price,old_price,description) VALUES(?,?,?,?,?,?,?)', (name, brand, 'Chạy bộ' if mi == 4 or (brand == 'Asics' and mi >= 3) else 'Lifestyle' if mi < 2 else 'Sneakers', hexcolor, price, price + 300000 + mi * 100000, 'Danh mục mẫu phục vụ demo; phối màu, giá và tồn kho giả định. Chọn size phù hợp và kiểm tra tồn kho trước khi đặt hàng.'))
                c.executemany('INSERT INTO variants VALUES(?,?,?)', [(id, s, (bi + mi + ci + s) % 9) for s in range(36, 45)])
