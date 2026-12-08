"""Import approved local photographs mapped to exact product names. No network required."""
import argparse
import csv
from pathlib import Path
import io
import base64
from backend.services.integrations import image_upload
import app


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path, help='CSV: brand,name,file,source')
    parser.add_argument('--apply', action='store_true', help='Without this flag, validate only')
    args = parser.parse_args()
    from PIL import Image
    entries = list(csv.DictReader(args.manifest.open(encoding='utf-8-sig', newline='')))
    if not entries:
        raise SystemExit('CSV không có dữ liệu')
    checked = []
    with app.db() as c:
        if args.apply:
            c.begin_write()
        seen = set()
        for row in entries:
            if not row.get('file'):
                continue
            file = args.manifest.parent / row['file']
            if not row.get('source'):
                raise ValueError('Phải ghi nguồn/quyền sử dụng ảnh')
            match = c.execute('SELECT id FROM products WHERE brand=? AND name=?',(row['brand'],row['name'])).fetchall()
            if len(match) != 1 or match[0]['id'] in seen:
                raise ValueError('Không khớp duy nhất hoặc trùng sản phẩm: '+row['name'])
            ident = match[0]['id']
            seen.add(ident)
            raw = file.read_bytes()
            if len(raw)>4000000:
                raise ValueError('Ảnh vượt 4 MB: '+str(file))
            with Image.open(io.BytesIO(raw)) as image:
                image.verify()
            checked.append((ident,raw,row['source']))
        if args.apply:
            for ident,raw,source in checked:
                url=image_upload({'data':base64.b64encode(raw).decode('ascii')})
                c.execute('UPDATE products SET image=? WHERE id=?',(url,ident))
                print(f'{ident}: {source}')
        print(f'{len(checked)}/{len(entries)} dòng có ảnh hợp lệ; '+('đã cập nhật SQL Server' if args.apply else 'chỉ kiểm tra, chưa cập nhật'))


if __name__=='__main__':
    main()
