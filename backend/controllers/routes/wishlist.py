"""Handle wishlist endpoints; authorization is enforced by the API controller."""


from .common import NOT_HANDLED


def handle(self, c, p, method, d, u, lock):
    if p == '/api/wishlist':
        if method == 'POST':
            i = int(d['id'])
            r = c.execute('SELECT 1 FROM wishlist WHERE user_id=? AND product_id=?', (u['id'], i)).fetchone()
            c.execute('DELETE FROM wishlist WHERE user_id=? AND product_id=?' if r else 'INSERT INTO wishlist VALUES(?,?)', (u['id'], i))
        return self.out([r[0] for r in c.execute('SELECT product_id FROM wishlist WHERE user_id=?', (u['id'],))])
    return NOT_HANDLED
