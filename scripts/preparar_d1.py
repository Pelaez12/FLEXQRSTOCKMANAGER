"""Genera migración y catálogo D1 sin copiar ventas o existencias de demostración."""
import hashlib,json,sqlite3,sys
from pathlib import Path
from urllib.parse import urljoin
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from store import Store
OUT=ROOT/'cloudflare';OUT.mkdir(exist_ok=True)
records=json.loads((ROOT/'data/catalogo-importacion.json').read_text(encoding='utf-8'))
text=(ROOT/'data/catalogo-web-2026-10-28.js').read_text(encoding='utf-8-sig')
garments=json.JSONDecoder().raw_decode(text[text.index('['):])[0]
garments={f"XL-{p['id']:03}":p for p in garments}
accessories=json.loads((ROOT.parent/'data/accessories.json').read_text(encoding='utf-8'))
accessories={str(p['numero_visible']).upper():p for p in accessories}
store=Store(':memory:')
schema=[r['sql']+';' for r in store.db.execute("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND type IN ('table','index','trigger') ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END,rowid")]
store.close()
extra='''
CREATE TABLE IF NOT EXISTS business_settings(key TEXT PRIMARY KEY,value_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS categories(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS product_images(sku TEXT NOT NULL REFERENCES products(sku),position INTEGER NOT NULL CHECK(position>=0),source_path TEXT NOT NULL,url TEXT NOT NULL,view TEXT,width INTEGER,height INTEGER,sha256 TEXT,PRIMARY KEY(sku,position));
CREATE TABLE IF NOT EXISTS catalog_source(sku TEXT PRIMARY KEY REFERENCES products(sku),kind TEXT NOT NULL CHECK(kind IN ('garment','accessory')),web_code TEXT,record_status TEXT NOT NULL,count_state TEXT NOT NULL,checkout_enabled INTEGER NOT NULL DEFAULT 0 CHECK(checkout_enabled IN(0,1)),source_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS import_runs(id TEXT PRIMARY KEY,source_sha256 TEXT NOT NULL,garments INTEGER NOT NULL,accessories INTEGER NOT NULL,images INTEGER NOT NULL,imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_orders_paid_at ON orders(paid_at);
CREATE INDEX IF NOT EXISTS idx_stock_movements_sku ON stock_movements(sku);
CREATE INDEX IF NOT EXISTS idx_financial_entries_created ON financial_entries(created_at);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_sku ON inventory_audit(sku,created_at);
'''
schema_sql='-- D1 · FLEXQR / Xiliana Boutique · migración 0001\n'+'\n'.join(schema)+'\n'+extra
schema_path=OUT/'0001-schema.sql'
# Una migración ya aplicada es inmutable. Los cambios van en 0002, 0003, etc.
if schema_path.exists():schema_sql=schema_path.read_text(encoding='utf-8')
else:schema_path.write_text(schema_sql,encoding='utf-8')
batch=[]
def add(sql,*params):batch.append(dict(sql=sql,params=list(params)))
for category in sorted({p['category'] for p in records}):add('INSERT OR IGNORE INTO categories(name) VALUES(?)',category)
base='https://xilianaboutique.comunidadfortaleza.com/'
images=0
for p in records:
    sku=p['inventory_code'];raw=garments[p['catalog_id']] if p['kind']=='garment' else accessories.get(p['web_code'])
    if raw is None:raise ValueError('Falta fuente original '+p['catalog_id'])
    if p['kind']=='accessory':
        assert raw['nombre']==p['name'] and round(raw['precio_pen']*100)==p['price_cents'],p['catalog_id']
        photos=[dict(src=src) for src in raw['fotos_web']]
    else:photos=raw['photos']
    add('INSERT OR IGNORE INTO items(sku,price_cents,on_hand,reserved) VALUES(?,?,NULL,0)',sku,p['price_cents'])
    add('INSERT OR IGNORE INTO products(sku,catalog_id,name,category,image) VALUES(?,?,?,?,?)',sku,p['catalog_id'],p['name'],p['category'],photos[0]['src'].removeprefix('./'))
    add('INSERT OR IGNORE INTO catalog_source VALUES(?,?,?,?,?,?,?)',sku,p['kind'],p['web_code'],'Confirmado','pending',0,json.dumps(raw,ensure_ascii=False,separators=(',',':')))
    for i,photo in enumerate(photos):
        path=photo['src'].removeprefix('./').lstrip('/')
        assert (ROOT.parent/path).is_file(),path
        add('INSERT OR IGNORE INTO product_images VALUES(?,?,?,?,?,?,?,?)',sku,i,path,urljoin(base,path),photo.get('view'),photo.get('width'),photo.get('height'),photo.get('sha256'))
        images+=1
settings=dict(business=dict(name='Xiliana Boutique',currency='PEN',timezone='America/Lima',website=base,shopping_center='Centro Comercial EL REY',address='Av. Horacio Urteaga 1438, Tienda 166',district='Jesús María, Lima, Perú',phone='+51 930 527 248',email='xilianaboutique@gmail.com'),integration=dict(web_connected=False,manager_connected=False,culqi_connected=False,checkout_enabled=False,connection_strategy='Private Worker API shared by public web and FLEXQR; provider verification before stock/payment finalization'))
for key,value in settings.items():add('INSERT OR IGNORE INTO business_settings VALUES(?,?)',key,json.dumps(value,ensure_ascii=False))
source_hash=hashlib.sha256((ROOT/'data/catalogo-importacion.json').read_bytes()).hexdigest()
add('INSERT OR IGNORE INTO schema_migrations(version) VALUES(?)','0001-flexqr-xiliana')
add('INSERT OR IGNORE INTO import_runs(id,source_sha256,garments,accessories,images) VALUES(?,?,?,?,?)','catalog-2026-10-28',source_hash,179,57,images)
(OUT/'catalog-batch.json').write_text(json.dumps(batch,ensure_ascii=False),encoding='utf-8')
# Verificación local del mismo esquema y lote antes de escribir en Cloudflare.
db=sqlite3.connect(':memory:');db.execute('PRAGMA foreign_keys=ON');db.executescript(schema_sql)
for migration in sorted(OUT.glob('000[2-9]-*.sql')):db.executescript(migration.read_text(encoding='utf-8'))
with db:
    for stmt in batch:db.execute(stmt['sql'],stmt['params'])
assert not db.execute('PRAGMA foreign_key_check').fetchall()
assert db.execute('SELECT COUNT(*) FROM items WHERE on_hand IS NULL AND reserved=0').fetchone()[0]==236
assert db.execute('SELECT COUNT(*) FROM orders').fetchone()[0]==0
result=dict(products=236,garments=179,accessories=57,images=images,categories=db.execute('SELECT COUNT(*) FROM categories').fetchone()[0],tables=db.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table'").fetchone()[0],statements=len(batch),catalog_sha256=source_hash,foreign_keys_valid=True,unknown_stock=236,synthetic_sales_imported=0)
(OUT/'import-manifest.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
