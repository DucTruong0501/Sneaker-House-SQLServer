"""Optional synthetic order history for the final presentation. Run only on a demo database."""
import datetime, random
import app
if __name__ == '__main__':
    if not app.ext.DEMO:
        raise SystemExit('Chỉ được chạy khi DEMO_MODE=1')
    if input('Tạo dữ liệu giả lập cho đồ án (không phải giao dịch thật)? Nhập DEMO: ').strip() != 'DEMO':
        raise SystemExit('Đã hủy.')
    app.init()
    rng = random.Random(2026)
    with app.db() as c:
        c.begin_write()
        if c.execute("SELECT 1 FROM users WHERE email='dashboard-demo-1@example.invalid'").fetchone():
            raise SystemExit('Đã có dữ liệu mẫu dashboard; không tạo trùng.')
        users = []
        for i in range(1, 9):
            users.append(c.insert('INSERT INTO users(email,name,pw) VALUES(?,?,?)', (f'dashboard-demo-{i}@example.invalid', f'Khách mẫu DEMO {i:02}', app.password(app.secrets.token_urlsafe(30)))))
        count = 0
        for day in range(45):
            for k in range(rng.randint(0, 4)):
                candidates = c.execute('SELECT p.id,p.price,v.size,v.stock FROM products p JOIN variants v ON p.id=v.product_id WHERE p.active=1 AND v.stock>=1').fetchall()
                if not candidates:
                    break
                p = rng.choice(candidates)
                qty = min(p['stock'], rng.choice([1, 1, 2]))
                total = p['price'] * qty
                state = 'Đã giao' if day > 4 else rng.choice(['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy'])
                pay = 'CANCELLED' if state == 'Đã hủy' else 'UNPAID' if state == 'Chờ xác nhận' else 'PAID'
                when = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=day, hours=rng.randint(0, 10))).strftime('%Y-%m-%d %H:%M:%S')
                oid = c.insert('INSERT INTO orders(user_id,address,total,status,created,payment_method,payment_status,discount) VALUES(?,?,?,?,?,?,?,0)', (rng.choice(users), 'Địa chỉ giả lập — DEMO', total, state, when, 'DEMO_ONLINE', pay))
                c.execute('INSERT INTO items(order_id,product_id,size,qty,price) VALUES(?,?,?,?,?)', (oid, p['id'], p['size'], qty, p['price']))
                if state != 'Đã hủy':
                    c.execute('UPDATE variants SET stock=stock-? WHERE product_id=? AND size=?', (qty, p['id'], p['size']))
                count += 1
        c.commit()
    print(f'Đã tạo {count} đơn DEMO, 8 khách mẫu. Không có giao dịch ngân hàng thật.')
