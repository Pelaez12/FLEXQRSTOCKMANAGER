"""Auditar instantánea web frente al inventario confirmado. No escribir en la web."""
from pathlib import Path
from decimal import Decimal
import collections,hashlib,html,json,re,zipfile,xml.etree.ElementTree as E

ROOT=Path(__file__).resolve().parents[1]
WORKSPACE=ROOT.parent.parent
EXCEL=WORKSPACE/'outputs/xiliana-inventario-20261027/Xiliana-Inventario-Actual-2026-10-27.xlsx'
DATA=ROOT/'data'
N={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

def read_sheet(z,index,shared):
    root=E.fromstring(z.read(f'xl/worksheets/sheet{index}.xml'))
    rows={}
    for row in root.findall('m:sheetData/m:row',N):
        values={}
        for cell in row:
            value=cell.find('m:v',N)
            v=value.text if value is not None else None
            if cell.get('t')=='s':v=shared[int(v)]
            elif cell.get('t')=='inlineStr':v=''.join(cell.find('m:is',N).itertext())
            values[re.sub(r'\d','',cell.get('r'))]=v
        rows[int(row.get('r'))]=values
    return rows

def cents(value):return int(Decimal(str(value))*100)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()

with zipfile.ZipFile(EXCEL) as z:
    shared=[''.join(e.itertext()) for e in E.fromstring(z.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in z.namelist() else []
    garment_rows={r['B']:r for i,r in read_sheet(z,1,shared).items() if i>=10 and r.get('B')}
    accessory_rows={r['B']:r for i,r in read_sheet(z,2,shared).items() if i>=10 and r.get('B')}
text=(DATA/'catalogo-web-2026-10-28.js').read_text(encoding='utf-8-sig')
web=json.JSONDecoder().raw_decode(text[text.index('['):])[0]
seed=[];discrepancies=[]
for product in web:
    identity=f"XL-{product['id']:03}"
    row=garment_rows.get(identity)
    if row is None:
        discrepancies.append(dict(id=identity,issue='Falta en Excel'));continue
    if row['D']!=product['name'] or row['E']!=product['category'] or cents(row['F'])!=cents(product['price']):
        discrepancies.append(dict(id=identity,issue='Nombre, categoría o precio difiere de la web'))
    seed.append(dict(catalog_id=identity,kind='garment',inventory_code=row['C'],web_code=product.get('catalogCode'),
                     name=product['name'],category=product['category'],price_cents=cents(product['price']),currency='PEN',
                     source_images=[p['src'] for p in product['photos']],count_state='pending',stock_quantity=None,
                     cost_cents=None,variant_attributes=None,checkout_enabled=False))
page=(DATA/'accesorios-web-2026-10-28.html').read_text(encoding='utf-8')
for card in re.findall(r'<article class="product-card accessory-card".*?</article>',page,re.S):
    path=html.unescape(re.search(r'href="([^"]+)"',card).group(1))
    code=re.match(r'(acc-\d+|\d+)',path.split('/')[2]).group(1).upper()
    name=html.unescape(re.search(r'<h2 class="product-name">(.*?)</h2>',card).group(1))
    price=html.unescape(re.search(r'<span class="price">(.*?)</span>',card).group(1))
    amount=cents(re.sub(r'[^0-9.]','',price));row=accessory_rows.get(code)
    if not row or row['C']!=name or cents(row['D'])!=amount:
        discrepancies.append(dict(id=code,issue='Accesorio ausente o diferente en Excel'))
    seed.append(dict(catalog_id='ACC:'+code,kind='accessory',inventory_code=code,web_code=code,name=name,
                     category='Accesorios',price_cents=amount,currency='PEN',
                     source_images=[html.unescape(re.search(r'<img src="([^"]+)"',card).group(1))],
                     count_state='pending',stock_quantity=None,cost_cents=None,variant_attributes=None,checkout_enabled=False))
ids=[p['catalog_id'] for p in seed];codes=[p['inventory_code'] for p in seed]
assert len(ids)==len(set(ids)), 'Identidades repetidas'
assert len(codes)==len(set(codes)) and all(codes), 'Códigos repetidos o incompletos'
assert all(p['stock_quantity'] is None and p['checkout_enabled'] is False for p in seed)
published_ids={f"XL-{p['id']:03}" for p in web}
for extra in set(garment_rows)-published_ids:discrepancies.append(dict(id=extra,issue='Está en Excel y no en la web'))
report=dict(checked_date='2026-10-28',garments=len(web),accessories=len(seed)-len(web),total=len(seed),
            stock_unknown=sum(p['stock_quantity'] is None for p in seed),unique_codes=len(set(codes)),
            sales_history_available=False,costs_available=False,discrepancies=discrepancies,
            source_sha256={p.name:sha(p) for p in [EXCEL,DATA/'catalogo-web-2026-10-28.js',DATA/'accesorios-web-2026-10-28.html']})
(DATA/'catalogo-importacion.json').write_text(json.dumps(seed,ensure_ascii=False,indent=2),encoding='utf-8')
(DATA/'auditoria-datos.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='source_sha256'},ensure_ascii=True))
if discrepancies:raise SystemExit(1)
