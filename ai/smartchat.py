"""Extract catalog constraints separately from the trained intent classifier."""
import re
import unicodedata


def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD', str(s).lower().replace('đ', 'd')) if unicodedata.category(c) != 'Mn')


MONEY = re.compile(r'(?<!\w)(\d{1,3}(?:[.,]\d{3}){1,3}|\d+(?:[.,]\d+)?)\s*(trieu|tr\b|k\b|nghin|ngan|vnd|d\b)?')


def parse_price(match):
    raw, unit = match.groups()
    if unit in ('trieu', 'tr', 'k', 'nghin', 'ngan'):
        return int(float(raw.replace(',', '.')) * (1000000 if unit in ('trieu','tr') else 1000)) if raw.count('.')+raw.count(',') <= 1 else None
    number = int(re.sub(r'[.,]', '', raw))
    return number if number >= 10000 else None


def criteria(q, ps, previous=None):
    t = norm(q)
    out = dict(previous or {})
    brands = sorted({p['brand'] for p in ps})
    models = sorted({p['name'].split(' – ')[0] for p in ps}, key=len, reverse=True)
    def contains(x):
        return bool(re.search(r'(?<!\w)' + re.escape(norm(x)) + r'(?!\w)',t))
    found = [b for b in brands if contains(b)]
    if found:
        if out.get('brands') != found: out.pop('model',None)
        out['brands'] = found
    model = next((m for m in models if contains(m) or len(m.split())>1 and contains(m.split()[0]) and not m.split()[0].isdigit()),None)
    if model:
        out['model'] = model
        if not found: out.pop('brands',None)
    color = next((v for k,v in [('trang','trang'),('den','den'),('burgundy','burgundy'),('do','do'),('navy','navy'),('xanh','xanh')] if contains(k)),None)
    if color: out['color'] = color
    size = re.search(r'\b(?:size|co|sz)\s*(3[6-9]|4[0-4])\b',t)
    if size: out['size'] = int(size[1])
    nums = [(m, parse_price(m)) for m in MONEY.finditer(t)]
    nums = [(m,n) for m,n in nums if n is not None]
    if len(nums)>=2 and re.search(r'\b(tu|den|khoang)\b',t):
        out['min_price'],out['max_price'] = sorted([nums[0][1],nums[1][1]])
    elif nums:
        m, n = nums[0]
        if re.search(r'(tren|hon|tu|it nhat|toi thieu)\s*$',t[:m.start()]):
            out['min_price']=n;out.pop('max_price',None)
        else:
            out['max_price']=n;out.pop('min_price',None)
    if any(x in t for x in ('chay bo','running','marathon')): out['category']='Chạy bộ'
    elif any(x in t for x in ('di hoc','di choi','hang ngay','lifestyle')): out['category']='Lifestyle'
    if any(x in t for x in ('giam gia','khuyen mai','sale','uu dai')): out['sale']=True
    if 'bo loc' in t or 'tim lai' in t: return criteria(q,ps) if previous else out
    return out


def search(q, ps, previous=None):
    f = criteria(q,ps,previous)
    matched = [p for p in ps if
        (not f.get('brands') or p['brand'] in f['brands']) and
        (not f.get('model') or p['name'].split(' – ')[0] == f['model']) and
        (not f.get('color') or f['color'] in norm(p['name'].split(' – ')[-1])) and
        (not f.get('size') or any(v['size']==f['size'] and v['stock']>0 for v in p['variants'])) and
        p['price'] >= f.get('min_price',0) and p['price'] <= f.get('max_price',10**15) and
        (not f.get('category') or p['category']==f['category']) and
        (not f.get('sale') or p['old_price']>p['price']) and any(v['stock']>0 for v in p['variants'])]
    matched.sort(key=lambda p:p['price'])
    return matched[:5], ('Tìm thấy '+str(len(matched))+' mẫu còn hàng phù hợp. Sắp xếp giá thấp trước.' if matched else 'Không có mẫu phù hợp tất cả điều kiện. Thử đổi size, màu hoặc ngân sách.')
