import hashlib, secrets

def password(p, s=None):
    s = s or secrets.token_hex(16)
    return s + ':' + hashlib.pbkdf2_hmac('sha256', p.encode(), bytes.fromhex(s), 210000).hex()
