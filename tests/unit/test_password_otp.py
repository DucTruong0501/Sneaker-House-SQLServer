import sqlite3
import time
import unittest
from unittest.mock import patch
from backend.services import password_otp as otp
from backend.security.passwords import password


class Fixture:
    def __init__(self):
        self.db = sqlite3.connect(':memory:')
        self.db.row_factory = sqlite3.Row
        self.db.executescript('''CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT,pw TEXT);
            CREATE TABLE reset_limits(email TEXT PRIMARY KEY,last INTEGER);
            CREATE TABLE password_otps(user_id INTEGER PRIMARY KEY,digest TEXT,expires INTEGER,attempts INTEGER);
            CREATE TABLE resets(user_id INTEGER); CREATE TABLE sessions(user_id INTEGER);''')
        self.db.execute('INSERT INTO users VALUES(1,?,?)', ('test@example.org',password('OldPass123')))
        self.db.execute('INSERT INTO sessions VALUES(1)')
        self.db.execute('INSERT INTO resets VALUES(1)')
        self.db.commit()
    def begin_write(self): pass
    def execute(self, sql, params=()): return self.db.execute(sql, params)
    def commit(self): self.db.commit()


class OTPTests(unittest.TestCase):
    def setUp(self):
        self.c = Fixture()
        self.ready = patch.object(otp,'smtp_ready',return_value=True)
        self.mail = patch.object(otp,'send_code')
        self.ready.start(); self.addCleanup(self.ready.stop)
        self.send = self.mail.start(); self.addCleanup(self.mail.stop)
        self.addCleanup(self.c.db.close)
    def request(self):
        otp.request_code(self.c,'TEST@example.org')
        return self.send.call_args.args[1]
    def test_real_recipient_hash_single_use_and_revocation(self):
        code = self.request(); self.assertRegex(code,r'^\d{6}$')
        self.assertEqual(self.send.call_args.args[0],'test@example.org')
        self.assertNotEqual(self.c.execute('SELECT digest FROM password_otps').fetchone()[0],code)
        otp.reset_with_code(self.c,'test@example.org',code,'NewPass123')
        stored=self.c.execute('SELECT pw FROM users').fetchone()[0]
        self.assertEqual(stored,password('NewPass123',stored.split(':')[0]))
        for table in ('sessions','resets','password_otps'):
            self.assertEqual(self.c.execute('SELECT count(*) FROM '+table).fetchone()[0],0)
        with self.assertRaises(ValueError): otp.reset_with_code(self.c,'test@example.org',code,'NewPass123')
    def test_rate_limit(self):
        self.request(); self.request(); self.assertEqual(self.send.call_count,1)
    def test_unknown_account(self):
        otp.request_code(self.c,'unknown@example.org'); self.send.assert_not_called()
    def test_five_attempts(self):
        code=self.request(); wrong='000000' if code!='000000' else '111111'
        for _ in range(5):
            with self.assertRaises(ValueError): otp.reset_with_code(self.c,'test@example.org',wrong,'NewPass123')
        self.assertEqual(self.c.execute('SELECT attempts FROM password_otps').fetchone()[0],5)
        with self.assertRaises(ValueError): otp.reset_with_code(self.c,'test@example.org',code,'NewPass123')
    def test_expiry(self):
        code=self.request(); self.c.execute('UPDATE password_otps SET expires=?',(int(time.time())-1,)); self.c.commit()
        with self.assertRaises(ValueError): otp.reset_with_code(self.c,'test@example.org',code,'NewPass123')
    def test_smtp_missing(self):
        with patch.object(otp,'smtp_ready',return_value=False):
            with self.assertRaises(ValueError): otp.request_code(self.c,'test@example.org')
        self.send.assert_not_called()
    def test_send_failure_removes_code(self):
        self.send.side_effect=OSError('offline'); otp.request_code(self.c,'test@example.org')
        self.assertEqual(self.c.execute('SELECT count(*) FROM password_otps').fetchone()[0],0)
    def test_new_code_invalidates_old(self):
        with patch.object(otp.secrets,'randbelow',side_effect=[123456,654321]):
            a=self.request(); self.c.execute('UPDATE reset_limits SET last=0'); self.c.commit(); b=self.request()
        self.assertNotEqual(a,b)
        with self.assertRaises(ValueError): otp.reset_with_code(self.c,'test@example.org',a,'NewPass123')
        otp.reset_with_code(self.c,'test@example.org',b,'NewPass123')
