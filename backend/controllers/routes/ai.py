"""Handle ai endpoints; authorization is enforced by the API controller."""

import json
from ai.model import train, load, predict
from backend.config import ROOT, DATASET, AI_MODELS
from backend.repositories.products import products
from backend.services import integrations as ext
from .common import NOT_HANDLED


def handle(self, c, p, method, d, u, lock):
    if p == '/api/admin/phobert' and method == 'POST':
        return self.out(ext.start_training())
    if p == '/api/admin/phobert' and method == 'GET':
        f = AI_MODELS / 'phobert-model/metrics.json'
        log = ROOT / 'ai/logs/phobert.log'
        return self.out({'running': ext.TRAIN_LOCK.locked(), 'metrics': json.loads(f.read_text()) if f.exists() else None, 'log': log.read_text(encoding='utf-8', errors='replace')[-4000:] if log.exists() else ''})
    if p == '/api/admin/model' and method == 'GET':
        return self.out(load()['report'])
    if p == '/api/admin/train' and method == 'POST':
        with lock:
            return self.out(train())
    if p == '/api/admin/dataset' and method == 'GET':
        return self.out({'csv': DATASET.read_text(encoding='utf-8')})
    if p == '/api/admin/dataset' and method == 'POST':
        import csv, io
        raw = str(d.get('csv', ''))
        reader = csv.DictReader(io.StringIO(raw))
        rows = list(reader)
        allowed = {'SEARCH_PRODUCT', 'RECOMMEND_PRODUCT', 'CHECK_STOCK', 'TRACK_ORDER', 'FIND_PROMOTION', 'RETURN_POLICY'}
        if reader.fieldnames != ['text', 'label'] or not rows or any((not r.get('text') or r.get('label') not in allowed for r in rows)):
            raise ValueError('CSV phải gồm text,label và nhãn hợp lệ')
        from collections import Counter
        import unicodedata
        unique = {}
        for row in rows:
            key = ' '.join(unicodedata.normalize('NFC', row['text']).split()).casefold()
            if not key or (key in unique and unique[key] != row['label']):
                raise ValueError('Câu hỏi rỗng hoặc trùng với nhãn khác')
            unique[key] = row['label']
        counts = Counter(unique.values())
        if set(counts) != allowed or min(counts.values()) < 4:
            raise ValueError('Cần ít nhất 4 câu khác nhau cho từng nhãn')
        with lock:
            DATASET.write_text(raw, encoding='utf-8')
        return self.out({'ok': True})
    if p == '/api/chat' and method == 'POST':
        q = str(d.get('message', ''))[:500].strip().lower()
        label, confidence = predict(q, load())
        ps = products(c)
        # Release read transaction before inference or external API request.
        c.commit()
        result = []
        if ext.config()['phobert']:
            from ai.phobert import predict as pp
            try:
                label, confidence = pp(q)
            except Exception:
                pass
        from ai.smartchat import search, norm, criteria
        nq = norm(q)
        # Only product search context, never order/account details. Untrusted history is bounded.
        history = d.get('context', [])
        if not isinstance(history, list): history = []
        previous = {}
        for message in history[-5:]:
            if isinstance(message, str): previous = criteria(message[:500], ps, previous)
        filters = criteria(q, ps, previous)
        if any((x in nq for x in ('don hang', 'ma don', 'dang giao', 'tra cuu don'))) or (label == 'TRACK_ORDER' and not filters):
            label = 'TRACK_ORDER'
            if not u:
                msg = 'Bạn cần đăng nhập để tra cứu đơn hàng của chính mình.'
            else:
                rows = c.execute('SELECT TOP (5) id,status,payment_status FROM orders WHERE user_id=? ORDER BY id DESC', (u['id'],)).fetchall()
                msg = '; '.join((f'Đơn #{r[0]}: {r[1]} / {r[2]}' for r in rows)) or 'Bạn chưa có đơn hàng.'
        elif 'doi tra' in nq or 'doi size' in nq or (label == 'RETURN_POLICY' and not filters):
            msg = 'Chính sách demo: liên hệ cửa hàng trong 7 ngày để yêu cầu đổi size, sản phẩm chưa sử dụng.'
        elif nq in ('chao', 'xin chao', 'hello', 'hi'):
            msg = 'Chào bạn! Hãy cho mình biết hãng, ngân sách, size hoặc nhu cầu sử dụng.'
        else:
            result, msg = search(q, ps, previous)
        if label != 'TRACK_ORDER' and result and (confidence < 0.35 or d.get('advanced') is True) and ext.config()['openai']:
            try:
                msg = ext.ai_reply(q, result or ps[:12]) or msg
            except Exception:
                pass
        return self.out({'reply': msg, 'intent': label, 'confidence': round(confidence, 3), 'products': result, 'filters': filters if result or label in ('SEARCH_PRODUCT','RECOMMEND_PRODUCT','CHECK_STOCK','FIND_PROMOTION') else {}})
    return NOT_HANDLED
