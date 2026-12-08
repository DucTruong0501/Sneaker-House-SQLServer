"""New management endpoints. /api/admin/* is guarded centrally."""
from .common import NOT_HANDLED
from backend.services import commerce as svc


def handle(self,c,p,method,d,u,lock):
    if p == '/api/storefront' and method == 'GET':
        return self.out({k:svc.rows(c,f'SELECT * FROM {k} WHERE active=1 ORDER BY '+('priority DESC,id' if k=='banners' else 'name')) for k in ('categories','brands','banners')})
    if p == '/api/admin/margin' and method == 'GET':
        return self.out(svc.margin(c))
    for k in ('categories','brands','banners','suppliers','receiving'):
        if p != '/api/admin/'+k:
            continue
        if method == 'GET':
            if k == 'receiving':
                data = svc.rows(c,'SELECT r.*,s.name AS supplier FROM receiving r JOIN suppliers s ON s.id=r.supplier_id ORDER BY r.id DESC')
                for r in data:
                    r['lines'] = svc.rows(c,'SELECT l.*,p.name FROM receiving_lines l JOIN products p ON p.id=l.product_id WHERE receipt_id=?',(r['id'],))
            else:
                data = svc.rows(c,f'SELECT * FROM {k} ORDER BY id DESC')
            return self.out(data)
        if method != 'POST':
            return NOT_HANDLED
        if k in ('categories','brands'):
            result = {'id':svc.save_named(c,k,d)}
        elif k == 'receiving':
            result = svc.receive(c,d,u)
        else:
            if k == 'suppliers':
                columns = ['name','contact','phone','active']
                values = (svc.text(d,'name',200),svc.text(d,'contact',200,False),svc.text(d,'phone',40,False),int(bool(d.get('active',True))))
            else:
                columns = ['title','subtitle','image','active','priority']
                values = (svc.text(d,'title',150),svc.text(d,'subtitle',350,False),svc.image_url(d['image']),int(bool(d.get('active',True))),int(d.get('priority',0)))
            if d.get('id'):
                ident = int(d['id'])
                if not c.execute(f'SELECT id FROM {k} WHERE id=?',(ident,)).fetchone():
                    raise ValueError('Không tìm thấy bản ghi')
                c.execute(f'UPDATE {k} SET '+','.join(x+'=?' for x in columns)+' WHERE id=?',values+(ident,))
            else:
                ident = c.insert(f'INSERT INTO {k}('+','.join(columns)+') VALUES('+','.join('?' for _ in columns)+')',values)
            result = {'id':ident}
        c.commit()
        return self.out(result)
    return NOT_HANDLED
