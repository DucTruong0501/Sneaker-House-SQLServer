import unittest
from binascii import crc_hqx
from backend.services.checkout import normalize_lines, delivery, quote
from backend.services.vietqr import payload, png_uri
from ai.smartchat import search, criteria


class Result:
    def __init__(self, row): self.row = row
    def fetchone(self): return self.row


class CatalogFixture:
    # Explicit unit fixture, never used in the running application.
    def execute(self, sql, params):
        if 'FROM vouchers' in sql:
            return Result({'min_total': 0, 'kind': 'PERCENT', 'value': 10})
        return Result({'stock':2,'price':500000,'unit_cost':300000})


class Workflows(unittest.TestCase):
    def setUp(self):
        self.ps = [dict(id=1,brand='Nike',name='Air Force 1 – Trắng kem',price=900000,old_price=1200000,category='Lifestyle',variants=[dict(size=42,stock=2)]),dict(id=2,brand='Nike',name='Pegasus 40 – Đen',price=1800000,old_price=2000000,category='Chạy bộ',variants=[dict(size=42,stock=3)])]
    def test_merge(self):
        self.assertEqual(normalize_lines([dict(id=1,size=42,qty=1)]*2),[(1,42,2)])
    def test_qty(self):
        with self.assertRaises(ValueError): normalize_lines([dict(id=1,size=42,qty=99)]*2)
    def test_quote(self):
        q,_=quote(CatalogFixture(),{'items':[dict(id=1,size=42,qty=2)],'voucher':'DEMO10'},True)
        self.assertEqual((q['subtotal'],q['discount'],q['shipping_fee'],q['total']),(1000000,100000,30000,930000))
    def test_stock(self):
        with self.assertRaises(ValueError): quote(CatalogFixture(),{'items':[dict(id=1,size=42,qty=3)]},True)
    def test_delivery(self):
        self.assertEqual(delivery(dict(recipient='Khách',phone='0912345678',province='Hà Nội',ward='Phường A',address='Số 1'))[1],'0912345678')
        with self.assertRaises(ValueError): delivery(dict(recipient='A',phone='123',province='B',ward='C',address='D'))
    def test_qr(self):
        q=payload(42,930000)
        self.assertEqual(q[-4:],f'{crc_hqx(q[:-4].encode(),0xffff):04X}')
        self.assertIn('5406930000',q);self.assertIn('0804SH42',q)
        self.assertTrue(png_uri(42,930000).startswith('data:image/png;base64,'))
    def test_ai(self):
        for q,ids in [('Nike dưới 1 triệu',[1]),('Nike trên 1 triệu',[2]),('Tìm Pegasus',[2]),('Nike dưới 1.500.000',[1]),('Nike từ 1 triệu đến 2 triệu',[2])]:
            self.assertEqual([p['id'] for p in search(q,self.ps)[0]],ids,q)
        previous=criteria('Nike dưới 2 triệu',self.ps)
        self.assertEqual([p['id'] for p in search('Đi học trắng size 42',self.ps,previous)[0]],[1])

if __name__=='__main__': unittest.main()
