import tempfile,pathlib,threading,json,urllib.request,urllib.error,http.cookiejar
import app
from unittest.mock import patch
from backend.services import password_otp
from tests.sql_test_database import reset_test_database
from http.server import ThreadingHTTPServer
with tempfile.TemporaryDirectory() as t:
 reset_test_database();app.init();s=ThreadingHTTPServer(('127.0.0.1',0),app.API);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}/api/'
 def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def call(c,p,d=None):return json.load(c.open(urllib.request.Request(base+p,data=None if d is None else json.dumps(d).encode(),headers={'Content-Type':'application/json'})))
 def fail(c,p,d,status):
  try:call(c,p,d);raise AssertionError('Unexpected success')
  except urllib.error.HTTPError as e:assert e.code==status,e.code
 c=client();a=client();g=client();call(c,'login',{'email':'demo@sneaker.local','password':'CustomerDemo@123'});call(a,'login',{'email':'admin@sneaker.local','password':'AdminDemo@123'});p=call(g,'products')[0];stock=p['variants'][4]['stock'];body={'address':'Hanoi demo','items':[{'id':p['id'],'size':40,'qty':1}],'payment_method':'DEMO_ONLINE','voucher':'DEMO10'};r=call(c,'orders',body);oid=r['id'];assert r['discount']==p['price']//10;fail(a,'admin/orders',{'id':oid,'status':'Đã xác nhận'},400);fail(g,'demo/payment',{'id':oid,'action':'pay'},403);call(c,'demo/payment',{'id':oid,'action':'pay'});fail(c,'demo/payment',{'id':oid,'action':'pay'},400);call(a,'admin/orders',{'id':oid,'status':'Đã xác nhận'});call(a,'admin/orders',{'id':oid,'status':'Đã hủy'});assert call(c,'orders')[0]['payment_status']=='REFUNDED';assert call(g,'products')[0]['variants'][4]['stock']==stock
 r=call(c,'orders',body);call(c,'demo/payment',{'id':r['id'],'action':'cancel'});assert call(g,'products')[0]['variants'][4]['stock']==stock;assert call(a,'admin/vouchers')[0]['used']==0
 with patch.object(password_otp,'smtp_ready',return_value=True), patch.object(password_otp,'send_code') as sent:
  r=call(g,'forgot',{'email':'demo@sneaker.local'});assert r=={'ok':True};email,code=sent.call_args.args;assert email=='demo@sneaker.local';body={'email':email,'code':code,'password':'NewDemoPass123'};call(g,'reset-otp',body);fail(g,'reset-otp',body,400)
 assert call(c,'me') is None;call(c,'login',{'email':'demo@sneaker.local','password':'NewDemoPass123'});print('PASS online demo / authorization / duplicate payment / refund / cancel / stock / voucher restoration / OTP reset / session revocation');s.shutdown()
