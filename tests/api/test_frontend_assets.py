"""Verify the reorganized frontend files are actually served by the backend."""
import pathlib, re, tempfile, threading, urllib.request
from http.server import ThreadingHTTPServer
import app
from tests.sql_test_database import reset_test_database

with tempfile.TemporaryDirectory() as tmp:
    reset_test_database()
    app.init()
    server = ThreadingHTTPServer(('127.0.0.1', 0), app.API)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with urllib.request.urlopen(base) as res:
            html = res.read().decode('utf-8')
        assets = re.findall(r'(?:src|href)="(/[^"#]+)"', html) + ['/shared/assets/bank-qr.png']
        assert len(assets) >= 20 and len(assets) == len(set(assets)), assets
        for path in assets:
            with urllib.request.urlopen(base + path) as res:
                assert res.status == 200 and res.read(), path
        print(f'PASS entry page and all {len(assets)} frontend asset URLs')
    finally:
        server.shutdown()
