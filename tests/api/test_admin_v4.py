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
 a=client();g=client();b=client();call(a,'login',{'email':'admin@sneaker.local','password':'AdminDemo@123'});call(b,'login',{'email':'demo@sneaker.local','password':'CustomerDemo@123'});ps=call(a,'admin/products');assert len(ps)==100;p=ps[0];v=p['variants'][0];d={'id':p['id'],'size':v['size'],'delta':5,'reason':'Test nhập hàng'};fail(g,'admin/inventory',d,403);fail(b,'admin/inventory',d,403);assert call(a,'admin/inventory',d)['stock']==v['stock']+5;fail(a,'admin/inventory',{**d,'delta':-9999},400);fail(a,'admin/inventory',{**d,'reason':''},400);logs=call(a,'admin/inventory');assert len(logs)==1 and logs[0]['before_qty']==v['stock'] and logs[0]['after_qty']==v['stock']+5;assert call(a,'admin/receipts')==[];fail(b,'admin/receipts',None,403);r=call(b,'orders',{'address':'Test Hanoi','items':[{'id':p['id'],'size':v['size'],'qty':1}],'payment_method':'BANK_QR'});call(a,'admin/bank-confirm',{'id':r['id'],'reference':'V4-TEST','amount':r['total']});assert call(a,'admin/receipts')[0]['reference']=='V4-TEST';assert call(a,'admin/receipts')[0]['total']==r['total'];print('PASS admin-only inventory and receipts, stock delta, negative stock rejection, reason required, persistent audit, QR reconciliation');s.shutdown()
