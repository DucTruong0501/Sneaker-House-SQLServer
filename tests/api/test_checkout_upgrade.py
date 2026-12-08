"""Integration test: real SQL Server, disposable *_test database only."""
import http.cookiejar
import json
import threading
import urllib.request
import urllib.error
from http.server import ThreadingHTTPServer
import app
from tests.sql_test_database import reset_test_database

reset_test_database()
app.init()
server = ThreadingHTTPServer(('127.0.0.1',0),app.API)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/api/'

def client():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

def call(cl,path,body=None):
    req=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    return json.load(cl.open(req))

try:
    customer, admin, other = client(),client(),client()
    call(customer,'login',{'email':'demo@sneaker.local','password':'CustomerDemo@123'})
    call(admin,'login',{'email':'admin@sneaker.local','password':'AdminDemo@123'})
    call(other,'register',{'name':'Other','email':'other@example.invalid','password':'TestPass123'})
    p=next(p for p in call(customer,'products') if any(v['stock']>=2 for v in p['variants']))
    v=next(v for v in p['variants'] if v['stock']>=2)
    supplier=call(admin,'admin/suppliers',{'name':'TEST SUPPLIER'})['id']
    call(admin,'admin/receiving',{'supplier_id':supplier,'reference':'TEST-RECEIPT','lines':[{'product_id':p['id'],'size':v['size'],'qty':2,'unit_cost':100000}]})
    lines=[{'id':p['id'],'size':v['size'],'qty':1}]
    q=call(customer,'orders/quote',{'items':lines,'voucher':'DEMO10'})
    data={'items':lines,'voucher':'DEMO10','expected_total':q['total'],'recipient':'Test Customer','phone':'0912345678','province':'Hà Nội','ward':'Phường A','address':'Số 1','payment_method':'BANK_QR','request_key':'test-key-1234567890'}
    r=call(customer,'orders',data)
    assert call(customer,'orders',data)['id']==r['id']
    assert len(call(customer,'orders'))==1
    assert call(admin,'admin/orders')[0]['items'][0]['unit_cost']==100000
    assert call(customer,'orders/qr',{'id':r['id']})['total']==q['total']
    try:
        call(other,'orders/qr',{'id':r['id']});raise AssertionError('QR cross-account access')
    except urllib.error.HTTPError as exc: assert exc.code==400
    call(admin,'admin/order-shipping',{'id':r['id'],'carrier':'TEST','tracking_code':'TEST-001','admin_note':'PRIVATE'})
    assert call(customer,'orders')[0]['tracking_code']=='TEST-001'
    assert 'admin_note' not in call(customer,'orders')[0]
    print('PASS real SQL: receiving, cost snapshot, quote, idempotency, QR isolation, tracking')
finally:
    server.shutdown()
