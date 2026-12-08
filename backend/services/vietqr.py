"""Build a local VietQR from the supplied bank QR's verified account fields."""
from binascii import crc_hqx
from io import BytesIO
import base64


def tlv(tag, value):
    if len(value) > 99:
        raise ValueError('Trường QR quá dài')
    return tag + f'{len(value):02d}' + value


def payload(order_id, amount):
    if not 0 < int(amount) <= 9999999999999 or int(order_id) <= 0:
        raise ValueError('Số tiền hoặc mã đơn không hợp lệ')
    # Original supplied QR: NAPAS AID, Techcombank BIN and account, QRIBFTTA.
    consumer = tlv('00','970407') + tlv('01','79798386699')
    account = tlv('00','A000000727') + tlv('01',consumer) + tlv('02','QRIBFTTA')
    body = (tlv('00','01') + tlv('01','12') + tlv('38',account) + tlv('53','704')
            + tlv('54',str(int(amount))) + tlv('58','VN') + tlv('62',tlv('08',f'SH{int(order_id)}')) + '6304')
    return body + f'{crc_hqx(body.encode(),0xffff):04X}'


def png_uri(order_id, amount):
    import qrcode
    img = qrcode.make(payload(order_id, amount))
    stream = BytesIO()
    img.save(stream, format='PNG')
    return 'data:image/png;base64,' + base64.b64encode(stream.getvalue()).decode()
