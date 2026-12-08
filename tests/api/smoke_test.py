import tempfile, pathlib, threading, json, urllib.request, urllib.error, http.cookiejar
import app
from tests.sql_test_database import reset_test_database
from http.server import ThreadingHTTPServer
with tempfile.TemporaryDirectory() as tmp:
    reset_test_database();app.init();server=ThreadingHTTPServer(('127.0.0.1',0),app.API);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
    def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def call(cl,path,body=None):
        req=urllib.request.Request(base+'/api/'+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json'});return json.load(cl.open(req))
    def denied(cl,path,status):
        try:call(cl,path);assert False
        except urllib.error.HTTPError as e:assert e.code==status
    guest=client();ps=call(guest,'products');assert len(ps)==100;denied(guest,'admin/products',403);denied(guest,'orders',401);print('PASS guest / role enforcement')
    customer=client();assert call(customer,'register',{'name':'Test','email':'test@example.com','password':'TestPass123'})['role']=='CUSTOMER';denied(customer,'admin/model',403);p=ps[0];r=call(customer,'orders',{'address':'Hanoi','items':[{'id':p['id'],'size':40,'qty':1}]});assert call(customer,'orders')[0]['id']==r['id'];assert call(customer,'wishlist',{'id':p['id']})==[p['id']];print('PASS customer registration / checkout / wishlist')
    admin=client();assert call(admin,'login',{'email':'admin@sneaker.local','password':'AdminDemo@123'})['role']=='ADMIN';assert call(admin,'admin/orders')[0]['id']==r['id'];call(admin,'admin/orders',{'id':r['id'],'status':'Đã xác nhận'});assert call(customer,'orders')[0]['status']=='Đã xác nhận';assert next(x for x in call(guest,'products') if x['id']==p['id'])['variants'][4]['stock']==p['variants'][4]['stock']-1;print('PASS admin order / stock')
    assert call(admin,'admin/model')['samples']>=36;assert call(admin,'admin/train',{})['samples']>=36;assert call(customer,'chat',{'message':'tra cứu đơn hàng của tôi'})['intent']=='TRACK_ORDER';assert 'Đã xác nhận' in call(customer,'chat',{'message':'tra cứu đơn hàng của tôi'})['reply'];print('PASS AI training / authenticated order lookup')
    other=client();call(other,'register',{'name':'Other','email':'other@example.com','password':'TestPass123'});assert call(other,'orders')==[];print('PASS customer order isolation');server.shutdown()
