import tempfile,pathlib,hashlib,os,base64,io
import app
from tests.sql_test_database import reset_test_database
from backend.services import integrations as ext
with tempfile.TemporaryDirectory() as t:
 reset_test_database();app.init()
 with app.db() as c:
  ext.save_voucher(c,dict(code='SALE10',kind='PERCENT',value=10,min_total=100000,max_uses=1,expires='2099-01-01',active=True));assert ext.discount(c,'SALE10',1000000)==100000
  c.execute("UPDATE vouchers SET used=1 WHERE code='SALE10'")
  try:ext.discount(c,'SALE10',1000000);raise AssertionError()
  except ValueError:pass
  c.execute("INSERT INTO users(email,name,pw) VALUES(?,?,?)",('test@example.org','Test',app.password('OldPass123')));uid=c.execute("SELECT id FROM users WHERE email='test@example.org'").fetchone()[0];c.execute('INSERT INTO resets VALUES(?,?,DATEDIFF_BIG(SECOND, CONVERT(datetime2, \'1970-01-01\'), SYSUTCDATETIME())+900)',(hashlib.sha256(b'test-token').hexdigest(),uid));c.commit()
  ext.reset(c,'test-token','NewPass123',app.password);c.commit();assert c.execute('SELECT count(*) FROM resets').fetchone()[0]==0
  try:ext.reset(c,'test-token','AnotherPass123',app.password);raise AssertionError()
  except ValueError:c.rollback()
 print('PASS voucher value / usage limit / password reset / single-use token')
 from PIL import Image
 b=io.BytesIO();Image.new('RGB',(12,12),'red').save(b,'PNG');url=ext.image_upload({'data':base64.b64encode(b.getvalue()).decode()});assert (ext.FRONTEND/url.lstrip('/')).exists();(ext.FRONTEND/url.lstrip('/')).unlink();print('PASS image upload')
