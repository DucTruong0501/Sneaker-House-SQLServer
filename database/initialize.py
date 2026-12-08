"""Initialize a real SQL Server database and seed demo catalog once."""
import os
from backend.config import ROOT
from backend.services import integrations as ext
from ai.model import load


def initialize(db, password):
    with db() as c:
        c.begin_write()
        c.executescript((ROOT / 'database/schema.sql').read_text(encoding='utf-8'))
        c.executescript((ROOT / 'database/commerce.sql').read_text(encoding='utf-8'))
        c.executescript((ROOT / 'database/checkout.sql').read_text(encoding='utf-8'))
        c.executescript((ROOT / 'database/password_otp.sql').read_text(encoding='utf-8'))
        if not c.execute("SELECT 1 FROM users WHERE role=N'ADMIN'").fetchone():
            c.execute('INSERT INTO users(email,name,pw,role) VALUES(?,?,?,?)',
                      ('admin@sneaker.local', 'Quản trị', password(os.environ.get('ADMIN_PASSWORD', 'AdminDemo@123')), 'ADMIN'))
        if not c.execute('SELECT 1 FROM products').fetchone():
            from backend.repositories.catalog import seed
            seed(c)
        for kind, field in [('categories', 'category'), ('brands', 'brand')]:
            c.execute(f'INSERT INTO {kind}(name) SELECT DISTINCT {field} FROM products p WHERE NOT EXISTS(SELECT 1 FROM {kind} t WHERE t.name=p.{field})')
        if not c.execute("SELECT 1 FROM categories WHERE name=N'Bóng rổ'").fetchone():
            c.execute("INSERT INTO categories(name) VALUES(N'Bóng rổ')")
        if ext.DEMO:
            if not c.execute("SELECT 1 FROM vouchers WHERE code=N'DEMO10'").fetchone():
                c.execute("INSERT INTO vouchers(code,kind,value,min_total,max_uses,expires,active) VALUES(N'DEMO10',N'PERCENT',10,0,1000,'2099-01-01',1)")
            if not c.execute("SELECT 1 FROM users WHERE email=N'demo@sneaker.local'").fetchone():
                c.execute('INSERT INTO users(email,name,pw) VALUES(?,?,?)',
                          ('demo@sneaker.local', 'Khách hàng Demo', password('CustomerDemo@123')))
    load()
