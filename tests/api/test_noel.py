import tempfile,pathlib,threading,json,urllib.request,urllib.error,http.cookiejar
import app
from tests.sql_test_database import reset_test_database
from http.server import ThreadingHTTPServer
with tempfile.TemporaryDirectory() as t:
 reset_test_database();app.init();s=ThreadingHTTPServer(('127.0.0.1',0),app.API);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}/api/'
 def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def call(c,p,d=None):return json.load(c.open(urllib.request.Request(base+p,data=None if d is None else json.dumps(d).encode(),headers={'Content-Type':'application/json'})))
 def fail(c,p,d,status):
  try:call(c,p,d);raise AssertionError('Unexpected success')
  except urllib.error.HTTPError as e:assert e.code==status,e.code
 c=client();a=client();g=client();ps=call(g,'products');assert len(ps)==100;call(c,'login',{'email':'demo@sneaker.local','password':'CustomerDemo@123'});call(a,'login',{'email':'admin@sneaker.local','password':'AdminDemo@123'});p=ps[0];r=call(c,'orders',{'address':'Demo Hanoi','items':[{'id':p['id'],'size':40,'qty':1}],'payment_method':'BANK_QR','voucher':'DEMO10'});oid=r['id'];data={'id':oid,'reference':'TEST-ONLY-1','amount':r['total']};fail(c,'admin/bank-confirm',data,403);fail(a,'admin/orders',{'id':oid,'status':'Đã xác nhận'},400);fail(a,'admin/bank-confirm',{**data,'amount':1},400);call(a,'admin/bank-confirm',data);fail(a,'admin/bank-confirm',data,400);assert call(c,'orders')[0]['payment_status']=='PAID';call(a,'admin/orders',{'id':oid,'status':'Đã xác nhận'});r=call(g,'chat',{'message':'Nike trắng size 40 dưới 2 triệu'});assert r['products'] and all(x['brand']=='Nike' and 'Trắng' in x['name'] and x['price']<=2000000 and any(v['size']==40 and v['stock']>0 for v in x['variants']) for x in r['products']);assert 'đăng nhập' in call(g,'chat',{'message':'tra cứu đơn hàng'})['reply'];print('PASS 100 products, QR admin-only verification, amount validation, duplicate prevention, filtered AI, private order lookup (synthetic transaction only)');s.shutdown()
