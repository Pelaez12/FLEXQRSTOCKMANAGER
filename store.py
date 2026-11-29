"""FLEXQR Stock Manager: servicio local persistente, sin cobros externos."""
from pathlib import Path
import base64,binascii,hashlib,csv,io,json,random,re,sqlite3,sys,unicodedata,uuid
from datetime import datetime,timedelta,timezone
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'reference'))
from ledger import Ledger,VerifiedPayment
LIMA=timezone(timedelta(hours=-5))

def now():return int(datetime.now(timezone.utc).timestamp())
def norm_code_key(raw):
    return str(raw or '').strip().lower()
def norm_name_key(raw):
    text = unicodedata.normalize('NFD', str(raw or ''))
    text = ''.join(ch for ch in text if unicodedata.category(ch) != 'Mn')
    text = re.sub(r'[^a-z0-9]+', ' ', text.lower()).strip()
    return text
def names_are_similar(norm_a, norm_b):
    if not norm_a or not norm_b:
        return False
    if norm_a == norm_b:
        return True
    if len(norm_a) >= 10 and len(norm_b) >= 10 and (norm_a in norm_b or norm_b in norm_a):
        return True
    ta = [t for t in norm_a.split(' ') if len(t) >= 2]
    tb = [t for t in norm_b.split(' ') if len(t) >= 2]
    if len(ta) >= 3 and len(tb) >= 3:
        sb = set(tb)
        overlap = sum(1 for t in ta if t in sb)
        union = len(set(ta) | sb)
        if union > 0 and overlap / union >= 0.8:
            return True
    return False
def money(value):
    if type(value) is not int or value<0:raise ValueError('El importe debe ser un número entero de céntimos mayor o igual a cero.')
    return value

class AppError(Exception):
    """Base application exception carrying an HTTP status code."""
    def __init__(self, status_code, message):
        super().__init__(message)
        self.status_code = status_code
        self.message = message

class BadRequestError(AppError):
    def __init__(self, message="Solicitud inválida"):
        super().__init__(400, message)

class ForbiddenError(AppError):
    def __init__(self, message="Acceso no permitido"):
        super().__init__(403, message)

class NotFoundError(AppError):
    def __init__(self, message="Recurso no encontrado"):
        super().__init__(404, message)

class ConflictError(AppError):
    def __init__(self, message="Conflicto en la operación"):
        super().__init__(409, message)

class AtomicLedger(Ledger):
    """Permite incluir reserva, pago y metadatos en una única transacción POS."""
    @contextmanager
    def transaction(self):
        if not self.db.in_transaction:
            with super().transaction():yield
            return
        name='nested_'+uuid.uuid4().hex
        self.db.execute('SAVEPOINT '+name)
        try:
            yield
            self.db.execute('RELEASE SAVEPOINT '+name)
        except BaseException:
            self.db.execute('ROLLBACK TO SAVEPOINT '+name)
            self.db.execute('RELEASE SAVEPOINT '+name)
            raise

class Store:
    def __init__(self,path,demo=False):
        self.ledger=AtomicLedger(str(path));self.db=self.ledger.db;self.demo=demo
        self.db.executescript('''
        CREATE TABLE IF NOT EXISTS suppliers(id TEXT PRIMARY KEY,name TEXT NOT NULL COLLATE NOCASE UNIQUE,contact_name TEXT,phone TEXT,email TEXT,notes TEXT,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS locations(id TEXT PRIMARY KEY,name TEXT NOT NULL COLLATE NOCASE UNIQUE,address TEXT,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN(0,1)),created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY REFERENCES items(sku),catalog_id TEXT NOT NULL UNIQUE,name TEXT NOT NULL,category TEXT NOT NULL,image TEXT,cost_cents INTEGER,version INTEGER NOT NULL DEFAULT 0,size TEXT,color TEXT,note TEXT DEFAULT '',supplier_id TEXT REFERENCES suppliers(id),minimum_stock INTEGER DEFAULT 2,web_published INTEGER DEFAULT 0,web_risk_ack INTEGER DEFAULT 0);
        CREATE UNIQUE INDEX IF NOT EXISTS one_default_location ON locations(is_default) WHERE is_default=1;
        CREATE TABLE IF NOT EXISTS stock_levels(sku TEXT NOT NULL REFERENCES items(sku),location_id TEXT NOT NULL REFERENCES locations(id),on_hand INTEGER CHECK(on_hand IS NULL OR on_hand>=0),updated_at INTEGER NOT NULL,PRIMARY KEY(sku,location_id));
        CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY,name TEXT NOT NULL,phone TEXT,email TEXT);
        CREATE TABLE IF NOT EXISTS cash_sessions(id TEXT PRIMARY KEY,opened_at INTEGER NOT NULL,opening_cents INTEGER NOT NULL CHECK(opening_cents>=0),closed_at INTEGER,counted_cents INTEGER,expected_cents INTEGER);
        CREATE UNIQUE INDEX IF NOT EXISTS single_open_cash ON cash_sessions((1)) WHERE closed_at IS NULL;
        CREATE TABLE IF NOT EXISTS cash_movements(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES cash_sessions(id),amount_cents INTEGER NOT NULL,note TEXT NOT NULL,created_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS sale_meta(order_id TEXT PRIMARY KEY REFERENCES orders(id),customer TEXT NOT NULL,method TEXT NOT NULL,session_id TEXT REFERENCES cash_sessions(id),received_cents INTEGER NOT NULL,change_cents INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS inventory_audit(id TEXT PRIMARY KEY,sku TEXT NOT NULL,old_quantity INTEGER,new_quantity INTEGER,note TEXT NOT NULL,created_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS product_images(sku TEXT NOT NULL REFERENCES products(sku),position INTEGER NOT NULL CHECK(position>=0),source_path TEXT NOT NULL,url TEXT NOT NULL,view TEXT,width INTEGER,height INTEGER,sha256 TEXT,PRIMARY KEY(sku,position));
        CREATE TABLE IF NOT EXISTS business_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS product_barcodes(id TEXT PRIMARY KEY,sku TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,barcode TEXT NOT NULL COLLATE NOCASE,location_id TEXT REFERENCES locations(id),label TEXT,created_at INTEGER NOT NULL);
        CREATE UNIQUE INDEX IF NOT EXISTS uniq_product_barcodes_universal ON product_barcodes(barcode COLLATE NOCASE) WHERE location_id IS NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS uniq_product_barcodes_branch ON product_barcodes(barcode COLLATE NOCASE, location_id) WHERE location_id IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_product_barcodes_sku ON product_barcodes(sku);
        CREATE INDEX IF NOT EXISTS idx_product_barcodes_location ON product_barcodes(location_id);
        CREATE TABLE IF NOT EXISTS tax_series(doc_type TEXT NOT NULL,series TEXT NOT NULL,correlativo INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(doc_type,series));
        CREATE TABLE IF NOT EXISTS tax_documents(id TEXT PRIMARY KEY,order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),doc_type TEXT NOT NULL,series TEXT NOT NULL,correlativo INTEGER NOT NULL,number_formatted TEXT NOT NULL,customer_doc_type TEXT NOT NULL,customer_doc_number TEXT NOT NULL,customer_name TEXT NOT NULL,customer_address TEXT,subtotal_cents INTEGER NOT NULL,igv_cents INTEGER NOT NULL,total_cents INTEGER NOT NULL,sunat_status TEXT NOT NULL,sunat_code TEXT,sunat_description TEXT,digest_value TEXT,created_at INTEGER NOT NULL);
        INSERT OR IGNORE INTO tax_series VALUES('01','F001',0),('03','B001',0),('NV','NV01',0);
        CREATE TABLE IF NOT EXISTS stock_transfers(id TEXT PRIMARY KEY,transfer_code TEXT NOT NULL UNIQUE,sku TEXT NOT NULL REFERENCES products(sku),from_location_id TEXT NOT NULL REFERENCES locations(id),to_location_id TEXT NOT NULL REFERENCES locations(id),quantity INTEGER NOT NULL CHECK(quantity > 0),note TEXT,created_by TEXT,created_at INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_stock_transfers_sku ON stock_transfers(sku);
        CREATE INDEX IF NOT EXISTS idx_stock_transfers_locations ON stock_transfers(from_location_id, to_location_id);
        CREATE INDEX IF NOT EXISTS idx_stock_transfers_created ON stock_transfers(created_at DESC);
        CREATE TRIGGER IF NOT EXISTS stock_revision AFTER UPDATE OF on_hand,reserved ON items BEGIN UPDATE products SET version=version+1 WHERE sku=NEW.sku; END;
        ''')
        cust_cols={r['name'] for r in self.db.execute('PRAGMA table_info(customers)')}
        for col,dfn in [('doc_type',"TEXT DEFAULT '1'"),('doc_number',"TEXT DEFAULT ''"),('fiscal_address',"TEXT DEFAULT ''")]:
            if col not in cust_cols:self.db.execute(f'ALTER TABLE customers ADD COLUMN {col} {dfn}')
        if 'payment_reference' not in {r['name'] for r in self.db.execute('PRAGMA table_info(sale_meta)')}:
            self.db.execute('ALTER TABLE sale_meta ADD COLUMN payment_reference TEXT')
        prod_cols = {r['name'] for r in self.db.execute('PRAGMA table_info(products)')}
        for col, dfn in [
            ('archived_at', 'INTEGER'),
            ('note', "TEXT DEFAULT ''"),
            ('supplier_id', 'TEXT REFERENCES suppliers(id)'),
            ('minimum_stock', 'INTEGER DEFAULT 2'),
            ('web_published', 'INTEGER DEFAULT 0'),
            ('web_risk_ack', 'INTEGER DEFAULT 0'),
            ('original_price_cents', 'INTEGER'),
        ]:
            if col not in prod_cols: self.db.execute(f'ALTER TABLE products ADD COLUMN {col} {dfn}')
        self.db.execute("CREATE UNIQUE INDEX IF NOT EXISTS unique_manual_payment ON sale_meta(method,payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>''")

        # Seed default location if empty
        if not self.db.execute("SELECT 1 FROM locations WHERE id='location-main'").fetchone():
            ts = now()
            self.db.execute(
                "INSERT OR IGNORE INTO locations(id,name,address,active,is_default,created_at,updated_at) "
                "VALUES('location-main','Tienda principal','Centro Comercial El Rey · Tienda 166 · Jesús María, Lima',1,1,?,?)",
                (ts, ts)
            )

        # Seed initial stock_levels for existing items
        self.db.execute(
            "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) "
            "SELECT sku,'location-main',on_hand,? FROM items",
            (now(),)
        )
        if not self.db.execute('SELECT 1 FROM products LIMIT 1').fetchone():
            with self.ledger.transaction():self.seed()
    def close(self):self.ledger.close()
    def seed(self):
        records=json.loads((ROOT/'data/catalogo-importacion.json').read_text(encoding='utf-8'))
        for p in records:
            sku=p['inventory_code'];self.ledger.item(sku,p['price_cents'])
            image=p['source_images'][0].removeprefix('./').removeprefix('/')
            self.db.execute('INSERT INTO products(sku,catalog_id,name,category,image) VALUES(?,?,?,?,?)',(sku,p['catalog_id'],p['name'],p['category'],image))
        self.db.execute(
            "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) "
            "SELECT sku,'location-main',on_hand,? FROM items",
            (now(),)
        )
        if self.demo:self.seed_demo(records)
    def seed_demo(self,records):
        rng=random.Random(8249);today=datetime.now(LIMA).replace(hour=12,minute=0,second=0,microsecond=0)
        for p in records:
            qty=rng.randint(8,18)
            self.db.execute('UPDATE items SET on_hand=? WHERE sku=?',(qty,p['inventory_code']))
            self.db.execute('UPDATE products SET cost_cents=? WHERE sku=?',(int(p['price_cents']*.52),p['inventory_code']))
            self.db.execute('INSERT OR REPLACE INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?)', (p['inventory_code'],'location-main',qty,now()))
        names=['María Fernández','Lucía Torres','Andrea Rojas','Camila Sánchez','Valeria Mendoza','Sofía García']
        for i,name in enumerate(names):self.db.execute('INSERT INTO customers(id,name,phone,email) VALUES(?,?,?,?)',(str(i),name,'',''))
        # Solo esta base de demostración contiene operaciones sintéticas.
        pool=[p for p in records if p['kind']=='garment'][:45]
        for index in range(100):
            product=pool[index%len(pool)];ts=int((today-timedelta(days=rng.randrange(58),hours=rng.randrange(5))).timestamp())
            order=f'DEMO-{index+1:04}';channel='web' if index%3==0 else 'store';method='culqi' if channel=='web' else ('cash' if index%2 else 'transfer')
            self.ledger.reserve(order,[(product['inventory_code'],1)],now=ts,channel=channel)
            self.ledger.confirm(VerifiedPayment(order,order,product['price_cents'],provider=method),order,now=ts+1)
            self.db.execute('INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents) VALUES(?,?,?,?,?,?)',(order,names[index%len(names)],method,None,product['price_cents'],0))
        # Algunas operaciones de hoy para explicar el dashboard.
        for index in range(7):
            product=pool[index];ts=int(today.replace(hour=9+index).timestamp());order=f'DEMO-HOY-{index}'
            self.ledger.reserve(order,[(product['inventory_code'],1)],now=ts,channel='web' if index%3==0 else 'store')
            method='culqi' if index%3==0 else 'cash'
            self.ledger.confirm(VerifiedPayment(order,order,product['price_cents'],provider=method),order,now=ts+1)
            self.db.execute('INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents) VALUES(?,?,?,?,?,?)',(order,names[index%len(names)],method,None,product['price_cents'],0))
        self.db.execute('UPDATE items SET on_hand=1 WHERE sku=?',(records[4]['inventory_code'],))
        self.db.execute('UPDATE items SET on_hand=0 WHERE sku=?',(records[7]['inventory_code'],))
    def products(self):
        prod_rows = self.db.execute(
            "SELECT p.*, s.name AS supplier_name, i.price_cents, i.on_hand, i.reserved, "
            "CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand - i.reserved END AS available "
            "FROM products p "
            "JOIN items i USING(sku) "
            "LEFT JOIN suppliers s ON s.id = p.supplier_id "
            "ORDER BY CASE WHEN p.category='Accesorios' THEN 1 ELSE 0 END, p.catalog_id"
        ).fetchall()
        try:
            barcodes_rows = self.db.execute(
                "SELECT id, sku, barcode, location_id, label, created_at FROM product_barcodes ORDER BY created_at ASC"
            ).fetchall()
        except Exception:
            barcodes_rows = []
        barcodes_by_sku = {}
        for r in barcodes_rows:
            barcodes_by_sku.setdefault(r['sku'], []).append(dict(r))
        locked_skus = set()
        for q in (
            "SELECT DISTINCT sku FROM order_lines UNION SELECT DISTINCT sku FROM stock_movements",
            "SELECT DISTINCT sku FROM stock_transfers",
        ):
            try:
                for lr in self.db.execute(q).fetchall():
                    locked_skus.add(lr[0])
            except Exception:
                pass
        output = []
        for r in prod_rows:
            d = dict(r)
            d['sku_locked'] = 1 if d['sku'] in locked_skus else 0
            d['barcodes'] = barcodes_by_sku.get(d['sku'], [])
            output.append(d)
        return output

    def find_code_conflict(self, raw_code, exclude_sku=''):
        code = str(raw_code or '').strip()[:80]
        if not code:
            return None
        sku_row = self.db.execute(
            "SELECT sku, name, category, catalog_id, archived_at FROM products WHERE LOWER(TRIM(sku))=LOWER(?) AND sku<>? LIMIT 1",
            (code, exclude_sku)
        ).fetchone()
        if sku_row:
            return dict(
                code=code,
                match_kind='sku',
                sku=sku_row['sku'],
                name=sku_row['name'],
                category=sku_row['category'],
                catalog_id=sku_row['catalog_id'],
                archived_at=sku_row['archived_at'],
            )
        try:
            bc_row = self.db.execute(
                "SELECT pb.sku, pb.barcode, pb.location_id, l.name AS location_name, p.name, p.category, p.catalog_id, p.archived_at "
                "FROM product_barcodes pb JOIN products p USING(sku) LEFT JOIN locations l ON l.id=pb.location_id "
                "WHERE LOWER(TRIM(pb.barcode))=LOWER(?) AND pb.sku<>? LIMIT 1",
                (code, exclude_sku)
            ).fetchone()
        except Exception:
            bc_row = None
        if bc_row:
            return dict(
                code=code,
                match_kind='barcode',
                barcode=bc_row['barcode'],
                location_id=bc_row['location_id'],
                location_name=bc_row['location_name'],
                sku=bc_row['sku'],
                name=bc_row['name'],
                category=bc_row['category'],
                catalog_id=bc_row['catalog_id'],
                archived_at=bc_row['archived_at'],
            )
        return None

    def check_product_duplicates(self, sku='', name='', exclude_sku='', branch_codes=None):
        codes = [str(sku or '').strip()] + [str(c or '').strip() for c in (branch_codes or [])]
        seen = set()
        code_conflicts = []
        for c in codes:
            ck = norm_code_key(c)
            if not ck or ck in seen:
                continue
            seen.add(ck)
            conflict = self.find_code_conflict(c, exclude_sku)
            if conflict:
                code_conflicts.append(conflict)
        norm_in = norm_name_key(name)
        name_matches = []
        if len(norm_in) >= 2:
            rows = self.db.execute(
                "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents "
                "FROM products p JOIN items i USING(sku) WHERE p.sku<>?",
                (exclude_sku,)
            ).fetchall()
            for r in rows:
                rn = norm_name_key(r['name'])
                if not rn:
                    continue
                exact = (rn == norm_in)
                if exact or names_are_similar(norm_in, rn):
                    name_matches.append(dict(
                        sku=r['sku'],
                        catalog_id=r['catalog_id'],
                        name=r['name'],
                        category=r['category'],
                        image='/' + str(r['image']).lstrip('/') if r['image'] else '',
                        price_cents=int(r['price_cents'] or 0),
                        archived_at=r['archived_at'],
                        match_type='exact' if exact else 'similar',
                    ))
            name_matches.sort(key=lambda x: (0 if x['match_type'] == 'exact' else 1, x['name']))
        return dict(ok=True, code_conflicts=code_conflicts, name_matches=name_matches[:8])

    def inventory_duplicates_audit(self):
        prod_rows = self.db.execute(
            "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents, i.on_hand "
            "FROM products p JOIN items i USING(sku) ORDER BY p.name ASC"
        ).fetchall()
        try:
            bc_rows = self.db.execute(
                "SELECT pb.id, pb.sku, pb.barcode, pb.location_id, pb.label, l.name AS location_name "
                "FROM product_barcodes pb LEFT JOIN locations l ON l.id=pb.location_id"
            ).fetchall()
        except Exception:
            bc_rows = []
        prod_by_sku = {}
        sku_groups = {}
        name_groups_map = {}
        for r in prod_rows:
            item = dict(
                sku=r['sku'],
                catalog_id=r['catalog_id'],
                name=r['name'],
                category=r['category'],
                image='/' + str(r['image']).lstrip('/') if r['image'] else '',
                archived_at=r['archived_at'],
                price_cents=int(r['price_cents'] or 0),
                on_hand=r['on_hand'],
            )
            prod_by_sku[r['sku']] = item
            ck = norm_code_key(r['sku'])
            if ck:
                sku_groups.setdefault(ck, []).append({**item, 'source': 'sku'})
            nk = norm_name_key(r['name'])
            if nk:
                name_groups_map.setdefault(nk, []).append(item)
        for b in bc_rows:
            bk = norm_code_key(b['barcode'])
            owner = prod_by_sku.get(b['sku'])
            if not bk or not owner:
                continue
            sku_groups.setdefault(bk, []).append({
                **owner,
                'source': 'barcode',
                'barcode': b['barcode'],
                'location_id': b['location_id'],
                'location_name': b['location_name'],
            })
        code_conflicts = []
        for ck, entries in sku_groups.items():
            if len({e['sku'] for e in entries}) > 1:
                code_conflicts.append(dict(
                    code_key=ck,
                    display_code=entries[0].get('barcode') or entries[0]['sku'],
                    entries=entries,
                ))
        name_groups = [
            dict(name_key=nk, display_name=entries[0]['name'], entries=entries)
            for nk, entries in name_groups_map.items()
            if len(entries) > 1
        ]
        return dict(
            ok=True,
            total_products=len(prod_rows),
            total_barcodes=len(bc_rows),
            code_conflicts=code_conflicts,
            name_groups=name_groups,
            summary=dict(
                code_conflict_count=len(code_conflicts),
                name_group_count=len(name_groups),
                has_duplicates=bool(code_conflicts or name_groups),
            ),
        )
    def locations(self):
        return [dict(r) for r in self.db.execute(
            "SELECT l.id, l.name, l.address, l.active, l.is_default, "
            "(SELECT COUNT(*) FROM stock_levels s WHERE s.location_id=l.id AND s.on_hand IS NOT NULL) AS counted_products "
            "FROM locations l ORDER BY l.is_default DESC, l.active DESC, l.name"
        )]
    def suppliers(self):
        return [dict(r) for r in self.db.execute(
            "SELECT s.id, s.name, s.contact_name, s.phone, s.email, s.notes, s.active, "
            "(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id) AS product_count "
            "FROM suppliers s ORDER BY s.active DESC, s.name"
        )]
    def inventory_levels(self, location_id=None):
        loc = str(location_id or 'location-main').strip()
        exists = self.db.execute("SELECT id,is_default FROM locations WHERE id=? AND active=1", (loc,)).fetchone()
        if not exists:
            loc = 'location-main'
            exists = self.db.execute("SELECT id,is_default FROM locations WHERE id='location-main'").fetchone()
        is_def = exists['is_default'] if exists else 1
        return [dict(r) for r in self.db.execute(
            "SELECT l.sku, l.location_id, l.on_hand, "
            "CASE WHEN l.on_hand IS NULL THEN NULL ELSE l.on_hand - CASE WHEN ?=1 THEN i.reserved ELSE 0 END END AS available, "
            "l.updated_at FROM stock_levels l JOIN items i USING(sku) WHERE l.location_id=?",
            (is_def, loc)
        )]
    def save_supplier(self, p):
        name = str(p.get('name', '')).strip()[:140]
        if not name: raise ValueError('Escribe el nombre del proveedor.')
        sid = str(p.get('id', '')).strip() or uuid.uuid4().hex
        contact = str(p.get('contact_name', '')).strip()[:100]
        phone = str(p.get('phone', '')).strip()[:40]
        email = str(p.get('email', '')).strip()[:180]
        notes = str(p.get('notes', '')).strip()[:500]
        active = 1 if p.get('active') is not False else 0
        ts = now()
        with self.ledger.transaction():
            existing = self.db.execute("SELECT id FROM suppliers WHERE id=?", (sid,)).fetchone()
            if existing:
                self.db.execute("UPDATE suppliers SET name=?,contact_name=?,phone=?,email=?,notes=?,active=?,updated_at=? WHERE id=?",
                                (name, contact, phone, email, notes, active, ts, sid))
            else:
                self.db.execute("INSERT INTO suppliers(id,name,contact_name,phone,email,notes,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)",
                                (sid, name, contact, phone, email, notes, active, ts, ts))
        return dict(message='Proveedor guardado', id=sid)
    def save_location(self, p):
        name = str(p.get('name', '')).strip()[:120]
        if not name: raise ValueError('Escribe el nombre de la sede.')
        lid = str(p.get('id', '')).strip() or uuid.uuid4().hex
        address = str(p.get('address', '')).strip()[:240]
        active = 1 if p.get('active') is not False else 0
        ts = now()
        with self.ledger.transaction():
            existing = self.db.execute("SELECT id, is_default FROM locations WHERE id=?", (lid,)).fetchone()
            if existing and existing['is_default'] and not active:
                raise ValueError('La sede principal no se puede desactivar.')
            if existing:
                self.db.execute("UPDATE locations SET name=?,address=?,active=?,updated_at=? WHERE id=?",
                                (name, address, active, ts, lid))
            else:
                self.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES(?,?,?,?,0,?,?)",
                                (lid, name, address, active, ts, ts))
        return dict(message='Sede guardada', id=lid)
    def images(self,sku):
        rows=[dict(r) for r in self.db.execute('SELECT url,position FROM product_images WHERE sku=? ORDER BY position',(sku,))]
        if rows:return rows
        for p in json.loads((ROOT/'data/catalogo-importacion.json').read_text(encoding='utf-8')):
            if p['inventory_code']==sku:return [dict(url='/media/'+path.removeprefix('./').lstrip('/'),position=i) for i,path in enumerate(p['source_images'])]
        return []
    def session(self):
        r=self.db.execute('SELECT * FROM cash_sessions WHERE closed_at IS NULL').fetchone()
        if not r:return None
        d=dict(r);sid=d['id']
        received=self.db.execute("SELECT COALESCE(SUM(f.amount_cents),0) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=? AND p.provider='cash'",(sid,)).fetchone()[0]
        movements=self.db.execute('SELECT COALESCE(SUM(amount_cents),0) FROM cash_movements WHERE session_id=?',(sid,)).fetchone()[0]
        d['expected_cents']=d['opening_cents']+received+movements;d['sales_cents']=received;d['movements_cents']=movements
        return d
    def dashboard(self,period='month'):
        current=datetime.now(LIMA);day=current.replace(hour=0,minute=0,second=0,microsecond=0)
        start=day if period=='today' else day-timedelta(days=6 if period=='week' else 29) if period=='30days' or period=='week' else day.replace(day=1)
        end=day+timedelta(days=1);start_ts=int(start.timestamp());end_ts=int(end.timestamp());duration=end_ts-start_ts
        sales=[s for s in self.sales() if s['state']=='paid'];selected=[s for s in sales if start_ts<=s['paid_at']<end_ts];previous=[s for s in sales if start_ts-duration<=s['paid_at']<start_ts]
        total=sum(s['total_cents'] for s in selected);prev=sum(s['total_cents'] for s in previous)
        units=sum(s['units'] for s in selected);products=[p for p in self.products() if p['archived_at'] is None]
        receipts=self.db.execute('SELECT COALESCE(SUM(amount_cents),0) FROM financial_entries WHERE created_at>=? AND created_at<?',(start_ts,end_ts)).fetchone()[0]
        trend=[]
        for i in range((end-start).days):
            date=start+timedelta(days=i);lo=int(date.timestamp());hi=int((date+timedelta(days=1)).timestamp())
            trend.append(dict(date=date.date().isoformat(),amount=sum(s['total_cents'] for s in selected if lo<=s['paid_at']<hi)))
        category={};methods={};top={}
        for s in selected:
            methods[s['method']]=methods.get(s['method'],0)+s['total_cents']
            for line in s['lines']:
                category[line['category']]=category.get(line['category'],0)+line['quantity']*line['unit_price_cents']
                entry=top.setdefault(line['sku'],dict(name=line['name'],image=line['image'],sku=line['sku'],units=0,amount=0))
                entry['units']+=line['quantity'];entry['amount']+=line['quantity']*line['unit_price_cents']
        return dict(total_cents=total,receipts_cents=receipts,units=units,orders=len(selected),average_cents=round(total/len(selected)) if selected else 0,
                    change_pct=round((total-prev)/prev*100,1) if prev else None,trend=trend,
                    top=sorted(top.values(),key=lambda p:p['amount'],reverse=True)[:5],categories=category,methods=methods,recent=selected[:6],
                    unknown_stock=sum(p['on_hand'] is None for p in products),low_stock=sum(p['available'] is not None and 0<p['available']<=2 for p in products),
                    out_of_stock=sum(p['available']==0 for p in products),counted=sum(p['on_hand'] is not None for p in products),product_count=len(products),
                    stock_units=sum(p['on_hand'] or 0 for p in products),inventory_value_cents=sum((p['on_hand'] or 0)*p['price_cents'] for p in products),
                    cash=self.session(),period_start=start.date().isoformat(),period_end=day.date().isoformat())
    def sales(self):
        rows=self.db.execute("SELECT o.*,m.customer,m.method,m.session_id,m.received_cents,m.change_cents,m.payment_reference,t.doc_type,t.series,t.correlativo,t.number_formatted,t.customer_doc_type,t.customer_doc_number,t.customer_address,t.subtotal_cents,t.igv_cents,t.sunat_status,t.sunat_code,t.sunat_description,t.digest_value FROM orders o LEFT JOIN sale_meta m ON o.id=m.order_id LEFT JOIN tax_documents t ON o.id=t.order_id WHERE o.state IN ('paid','paid_stock_conflict') ORDER BY o.paid_at DESC,o.id DESC").fetchall()
        output=[]
        for row in rows:
            d=dict(row);lines=[dict(r) for r in self.db.execute('SELECT l.*,p.name,p.image,p.category FROM order_lines l JOIN products p USING(sku) WHERE l.order_id=?',(d['id'],))]
            d['lines']=lines;d['units']=sum(l['quantity'] for l in lines);d['customer']=d['customer'] or 'Cliente general';d['method']=d['method'] or 'culqi';output.append(d)
        return output
    def count(self,payload):
        sku=str(payload.get('sku',''));quantity=payload.get('quantity');version=payload.get('version');note=str(payload.get('note','Conteo físico')).strip()
        location_id=str(payload.get('location_id','location-main')).strip() or 'location-main'
        if type(quantity) is not int or quantity<0 or not note:raise ValueError('Ingresa una cantidad entera válida y un motivo.')
        if location_id and not self.db.execute("SELECT 1 FROM locations WHERE id=? AND active=1", (location_id,)).fetchone():
            raise ValueError("Selecciona una sede activa.")
        with self.ledger.transaction():
            p=self.db.execute('SELECT i.on_hand,i.reserved,p.version,p.archived_at FROM items i JOIN products p USING(sku) WHERE sku=?',(sku,)).fetchone()
            if not p:raise ValueError('Producto no encontrado.')
            if p['archived_at'] is not None:raise ValueError('Restaura el producto antes de ajustar su stock.')
            if version!=p['version']:raise ValueError('El producto cambió. Actualiza la lista antes de guardar.')
            if quantity<p['reserved']:raise ValueError('Hay unidades reservadas. No puedes contar menos que la reserva activa.')
            self.db.execute('INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at',(sku,location_id,quantity,now()))
            self.db.execute('UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?',(sku,sku))
            self.db.execute('UPDATE products SET version=version+1 WHERE sku=?',(sku,))
            self.db.execute('INSERT INTO inventory_audit VALUES(?,?,?,?,?,?)',(uuid.uuid4().hex,sku,p['on_hand'],quantity,note,now()))
        return dict(message='Stock actualizado')

    def transfer_stock(self, p):
        sku = str(p.get('sku', '') or '').strip()
        from_loc = str(p.get('from_location_id', '') or '').strip()
        to_loc = str(p.get('to_location_id', '') or '').strip()
        quantity = p.get('quantity')

        if not sku or not from_loc or not to_loc:
            raise BadRequestError("Parámetros de traslado incompletos.")
        if from_loc == to_loc:
            raise BadRequestError("La sede de origen y destino deben ser distintas.")
        if type(quantity) is not int or quantity <= 0:
            raise BadRequestError("La cantidad a trasladar debe ser un número entero mayor a 0.")

        note = str(p.get('note', '') or '').strip()[:240]
        created_by = str(p.get('created_by', '') or 'local_user').strip()[:80]

        with self.ledger.transaction():
            prod = self.db.execute(
                "SELECT p.sku, p.name, p.version, p.archived_at, i.on_hand, i.reserved "
                "FROM products p JOIN items i USING(sku) WHERE p.sku = ?",
                (sku,)
            ).fetchone()
            if not prod:
                raise NotFoundError(f"Producto '{sku}' no encontrado.")
            if prod['archived_at'] is not None:
                raise ConflictError("Producto no disponible o archivado.")

            origin = self.db.execute(
                "SELECT id, name, active, is_default FROM locations WHERE id = ?",
                (from_loc,)
            ).fetchone()
            dest = self.db.execute(
                "SELECT id, name, active, is_default FROM locations WHERE id = ?",
                (to_loc,)
            ).fetchone()

            if not origin or not dest:
                raise NotFoundError("Una de las sedes no existe.")
            if not origin['active'] or not dest['active']:
                raise ConflictError("Una de las sedes no está activa.")

            origin_level = self.db.execute(
                "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?",
                (sku, from_loc)
            ).fetchone()
            if not origin_level or origin_level['on_hand'] is None:
                raise ConflictError(f"La sede de origen ({origin['name']}) no tiene stock contado para este producto.")

            origin_stock = origin_level['on_hand']
            origin_reserved = prod['reserved'] if origin['is_default'] else 0
            origin_available = origin_stock - origin_reserved

            if origin_available < quantity:
                raise ConflictError(f"Stock insuficiente en {origin['name']}. Disponible: {origin_available}, solicitado: {quantity}.")
            if origin_stock < quantity:
                raise ConflictError(f"Stock en mano insuficiente en {origin['name']}.")

            ts = now()
            cur = self.db.execute(
                "UPDATE stock_levels SET on_hand = on_hand - ?, updated_at = ? WHERE sku = ? AND location_id = ? AND on_hand >= ?",
                (quantity, ts, sku, from_loc, quantity)
            )
            if cur.rowcount == 0:
                raise ConflictError("Stock insuficiente en la sede de origen al momento de ejecutar el traslado.")

            self.db.execute(
                "INSERT INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, ?, ?) "
                "ON CONFLICT(sku, location_id) DO UPDATE SET on_hand = COALESCE(stock_levels.on_hand, 0) + excluded.on_hand, updated_at = excluded.updated_at",
                (sku, to_loc, quantity, ts)
            )

            self.db.execute(
                "UPDATE items SET on_hand = (SELECT CASE WHEN COUNT(on_hand) = 0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku = ?) WHERE sku = ?",
                (sku, sku)
            )

            self.db.execute("UPDATE products SET version = version + 1 WHERE sku = ?", (sku,))

            date_str = datetime.now(LIMA).strftime('%Y%m%d')
            transfer_code = None
            for _ in range(10):
                suffix = uuid.uuid4().hex[:6].upper()
                candidate = f"TR-{date_str}-{suffix}"
                if not self.db.execute("SELECT 1 FROM stock_transfers WHERE transfer_code = ?", (candidate,)).fetchone():
                    transfer_code = candidate
                    break
            if not transfer_code:
                transfer_code = f"TR-{date_str}-{uuid.uuid4().hex[:6].upper()}"

            transfer_id = uuid.uuid4().hex

            self.db.execute(
                "INSERT INTO stock_transfers(id, transfer_code, sku, from_location_id, to_location_id, quantity, note, created_by, created_at) "
                "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (transfer_id, transfer_code, sku, from_loc, to_loc, quantity, note or None, created_by, ts)
            )

            audit_note = f"Traslado de {origin['name']} a {dest['name']}: {quantity} unid. ({transfer_code})" + (f" · {note}" if note else "")
            self.db.execute(
                "INSERT INTO inventory_audit(id, sku, old_quantity, new_quantity, note, created_at) VALUES(?, ?, ?, ?, ?, ?)",
                (uuid.uuid4().hex, sku, origin_stock, origin_stock - quantity, audit_note, ts)
            )

            dest_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, to_loc)).fetchone()
            dest_on_hand = dest_row['on_hand'] if dest_row else quantity
            dest_reserved = prod['reserved'] if dest['is_default'] else 0
            origin_new_on_hand = origin_stock - quantity

            return {
                "ok": True,
                "transfer": {
                    "id": transfer_id,
                    "transfer_code": transfer_code,
                    "sku": sku,
                    "from_location_id": from_loc,
                    "to_location_id": to_loc,
                    "quantity": quantity,
                    "note": note,
                    "created_by": created_by,
                    "created_at": ts
                },
                "origin_stock": {
                    "on_hand": origin_new_on_hand,
                    "reserved": origin_reserved
                },
                "destination_stock": {
                    "on_hand": dest_on_hand,
                    "reserved": dest_reserved
                }
            }

    def product_distribution(self, sku):
        clean_sku = str(sku or '').strip()
        if not clean_sku:
            raise BadRequestError("Código SKU requerido.")

        prod = self.db.execute(
            "SELECT p.sku, p.name, p.archived_at, i.on_hand, i.reserved "
            "FROM products p JOIN items i USING(sku) WHERE p.sku = ?",
            (clean_sku,)
        ).fetchone()
        if not prod:
            raise NotFoundError(f"Producto '{clean_sku}' no encontrado.")

        rows = self.db.execute('''
            SELECT
              l.id AS location_id,
              l.name AS location_name,
              l.is_default,
              l.active AS is_active,
              sl.on_hand
            FROM locations l
            LEFT JOIN stock_levels sl ON sl.location_id = l.id AND sl.sku = ?
            WHERE l.active = 1
            ORDER BY l.is_default DESC, l.name ASC
        ''', (clean_sku,)).fetchall()

        distribution = []
        for r in rows:
            on_hand = r['on_hand'] if r['on_hand'] is not None else None
            reserved = prod['reserved'] if r['is_default'] else 0
            available = None if on_hand is None else max(0, on_hand - reserved)
            distribution.append({
                "location_id": r['location_id'],
                "location_name": r['location_name'],
                "on_hand": on_hand,
                "reserved": reserved,
                "available": available,
                "is_default": r['is_default'],
                "is_active": r['is_active']
            })

        return {
            "ok": True,
            "sku": prod['sku'],
            "total_on_hand": prod['on_hand'],
            "distribution": distribution
        }

    def save_barcodes(self, sku, barcodes, increment_version=True, exclude_sku=None):
        sku = str(sku or '').strip()
        ex_sku = str(exclude_sku or sku).strip()
        if not sku: raise ValueError('Código SKU requerido.')
        if not isinstance(barcodes, list): raise ValueError('Lista de códigos de barra inválida.')
        if not self.db.execute("SELECT 1 FROM products WHERE sku=?", (sku,)).fetchone():
            raise ValueError('Producto no encontrado.')

        cleaned = []
        seen_universal = set()
        seen_branch = set()
        seen_branch_codes = set()
        ts = now()
        for b in barcodes:
            if isinstance(b, str):
                code = b.strip()
                loc_id = None
                label = ''
            elif isinstance(b, dict):
                code = str(b.get('barcode', '')).strip()
                loc_id = str(b.get('location_id', '') or '').strip() or None
                label = str(b.get('label', '') or '').strip()[:80]
            else:
                continue
            if not code:
                raise ValueError('El código de barras no puede estar vacío.')
            if loc_id and not self.db.execute("SELECT 1 FROM locations WHERE id=? AND active=1", (loc_id,)).fetchone():
                raise ValueError(f"Sede '{loc_id}' no existe o no está activa.")

            lower_code = code.lower()
            if sku and lower_code == sku.lower():
                raise ValueError(f"El código '{code}' es idéntico al SKU principal del producto.")
            other_sku = self.db.execute(
                "SELECT sku, name FROM products WHERE LOWER(TRIM(sku))=LOWER(?) AND sku<>? LIMIT 1",
                (code, ex_sku)
            ).fetchone()
            if other_sku:
                raise ValueError(f"El código '{code}' ya está registrado como código principal de \"{other_sku['name']}\" ({other_sku['sku']}).")

            if loc_id is None:
                if lower_code in seen_universal:
                    raise ValueError(f"Código universal duplicado en la lista: '{code}'")
                if lower_code in seen_branch_codes:
                    raise ValueError(f"El código '{code}' no puede ser Universal y específico de sede a la vez.")
                seen_universal.add(lower_code)
            else:
                if lower_code in seen_universal:
                    raise ValueError(f"El código '{code}' ya está definido como Universal.")
                branch_key = (lower_code, loc_id)
                if branch_key in seen_branch:
                    raise ValueError(f"Código duplicado para la misma sede en la lista: '{code}'")
                seen_branch.add(branch_key)
                seen_branch_codes.add(lower_code)

            if loc_id is None:
                conflict = self.db.execute(
                    "SELECT sku FROM product_barcodes WHERE barcode=? COLLATE NOCASE AND location_id IS NULL AND sku<>?",
                    (code, ex_sku)
                ).fetchone()
                if conflict:
                    raise ValueError(f"El código universal '{code}' ya está registrado para el producto '{conflict['sku']}'.")
            else:
                conflict = self.db.execute(
                    "SELECT sku FROM product_barcodes WHERE barcode=? COLLATE NOCASE AND location_id=? AND sku<>?",
                    (code, loc_id, ex_sku)
                ).fetchone()
                if conflict:
                    raise ValueError(f"El código '{code}' ya está asignado a otro producto en esta sede.")

            bid = b.get('id') if isinstance(b, dict) and b.get('id') else uuid.uuid4().hex
            cleaned.append((bid, sku, code, loc_id, label, ts))

        with self.ledger.transaction():
            self.db.execute("DELETE FROM product_barcodes WHERE sku=?", (sku,))
            for row in cleaned:
                self.db.execute(
                    "INSERT INTO product_barcodes(id, sku, barcode, location_id, label, created_at) VALUES(?,?,?,?,?,?)",
                    row
                )
            if increment_version:
                self.db.execute("UPDATE products SET version=version+1 WHERE sku=?", (sku,))
        return dict(message="Códigos de barra actualizados", sku=sku, count=len(cleaned))

    def create_product(self, p, upload_dir=None):
        name = str(p.get('name', '')).strip()
        category = str(p.get('category', '')).strip()
        price = money(p.get('price_cents'))
        quantity = p.get('quantity')
        if not name or not category or len(name) > 180 or (quantity is not None and (type(quantity) is not int or quantity < 0)):
            raise ValueError('Revisa el nombre, categoría y cantidad.')
        sku = str(p.get('sku', '')).strip() or 'FX-' + uuid.uuid4().hex[:7].upper()
        conflict = self.find_code_conflict(sku, '')
        if conflict and (conflict['match_kind'] == 'barcode' or conflict['sku'] != sku):
            raise ValueError(f"El código '{sku}' ya está registrado en \"{conflict['name']}\" ({conflict['sku']}).")
        cost = money(p['cost_cents']) if p.get('cost_cents') is not None and p.get('cost_cents') != '' else None
        orig_raw = p.get('original_price_cents')
        original_price = money(orig_raw) if orig_raw is not None and orig_raw != '' else None
        note = str(p.get('note', '') or '').strip()
        supplier_id = str(p.get('supplier_id', '') or '').strip() or None
        location_id = str(p.get('location_id', '') or '').strip() or 'location-main'
        if supplier_id and not self.db.execute("SELECT 1 FROM suppliers WHERE id=? AND active=1", (supplier_id,)).fetchone():
            raise ValueError("Selecciona un proveedor activo.")
        if location_id and not self.db.execute("SELECT 1 FROM locations WHERE id=? AND active=1", (location_id,)).fetchone():
            raise ValueError("Selecciona una sede activa.")
        minimum_stock = int(p.get('minimum_stock', 2)) if p.get('minimum_stock') is not None else 2

        images = p.get('images', [])
        if not isinstance(images, list) or len(images) > 3:
            raise ValueError('Puedes añadir hasta 3 fotografías.')
        decoded = []; total_bytes = 0
        for image in images:
            if not isinstance(image, dict) or not isinstance(image.get('data'), str):
                raise ValueError('Fotografía inválida.')
            try: blob = base64.b64decode(image['data'], validate=True)
            except (ValueError, binascii.Error): raise ValueError('No se pudo leer la fotografía.')
            if not blob or len(blob) > 5 * 1024 * 1024: raise ValueError('Cada fotografía debe pesar hasta 5 MB.')
            extension = image_extension(blob); total_bytes += len(blob); decoded.append((blob, extension))
        if total_bytes > 10 * 1024 * 1024: raise ValueError('Las fotografías deben pesar hasta 10 MB en total.')

        folder = Path(upload_dir) if upload_dir else ROOT / 'var/uploads' / ('demo' if self.demo else 'real')
        created = []; paths = []
        try:
            if decoded: folder.mkdir(parents=True, exist_ok=True)
            for blob, extension in decoded:
                filename = uuid.uuid4().hex + extension; target = folder / filename
                target.write_bytes(blob); created.append(target)
                paths.append(('uploads/' + ('demo' if self.demo else 'real') + '/' + filename, hashlib.sha256(blob).hexdigest()))
            catalog_id = str(p.get('catalog_id') or '').strip()
            if not catalog_id:
                if category != 'Accesorios':
                    rows = self.db.execute("SELECT catalog_id FROM products WHERE catalog_id GLOB 'XL-[0-9]*'").fetchall()
                    nums = [int(r[0].split('-')[1]) for r in rows if len(r[0].split('-')) > 1 and r[0].split('-')[1].isdigit()]
                    next_num = max(nums) + 1 if nums else 233
                    if next_num == 173: next_num = 174
                    catalog_id = f"XL-{next_num:03d}"
                else:
                    catalog_id = 'CUSTOM-' + uuid.uuid4().hex

            with self.ledger.transaction():
                self.db.execute('INSERT INTO items(sku,price_cents,on_hand) VALUES(?,?,?)', (sku, price, quantity))
                self.db.execute(
                    'INSERT INTO products(sku,catalog_id,name,category,image,size,color,cost_cents,original_price_cents,note,supplier_id,minimum_stock) '
                    'VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
                    (sku, catalog_id, name, category, paths[0][0] if paths else None,
                     str(p.get('size', '')), str(p.get('color', '')), cost, original_price, note, supplier_id, minimum_stock)
                )
                if isinstance(p.get('branch_stocks'), list) and p['branch_stocks']:
                    self.db.execute(
                        'INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,NULL,? FROM locations',
                        (sku, now())
                    )
                    for bs in p['branch_stocks']:
                        b_loc = str(bs.get('location_id', '')).strip()
                        if not b_loc: continue
                        b_qty = None if bs.get('enabled') is False else bs.get('quantity')
                        b_qty = int(b_qty) if b_qty is not None and b_qty != '' else None
                        self.db.execute(
                            'INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) '
                            'ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at',
                            (sku, b_loc, b_qty, now())
                        )
                    self.db.execute(
                        'UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?',
                        (sku, sku)
                    )
                else:
                    self.db.execute(
                        'INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?)',
                        (sku, location_id, quantity, now())
                    )
                for i, (path, sha) in enumerate(paths):
                    self.db.execute('INSERT INTO product_images VALUES(?,?,?,?,NULL,NULL,NULL,?)', (sku, i, path, '/' + path, sha))
                if p.get('barcodes') is not None and isinstance(p.get('barcodes'), list):
                    self.save_barcodes(sku, p['barcodes'], increment_version=False)
        except BaseException:
            for target in created:
                if folder.resolve() in target.resolve().parents: target.unlink(missing_ok=True)
            raise
        return dict(message='Producto creado', sku=sku)

    def update_product(self, p, upload_dir=None):
        sku = str(p.get('sku', '')).strip()
        if not sku: raise ValueError('Código SKU requerido.')
        with self.ledger.transaction():
            old = self.db.execute(
                "SELECT p.*, i.price_cents, i.on_hand, i.reserved FROM products p JOIN items i USING(sku) WHERE p.sku=?",
                (sku,)
            ).fetchone()
            if not old: raise ValueError('Producto no encontrado.')
            if p.get('version') is not None and p.get('version') != old['version']:
                raise ValueError('El producto cambió. Actualiza la lista antes de guardar.')
            name = str(p.get('name', old['name'])).strip()
            category = str(p.get('category', old['category'])).strip()
            if not name or not category or len(name) > 180:
                raise ValueError('Revisa el nombre y categoría.')
            price = money(p.get('price_cents', old['price_cents']))
            cost = money(p['cost_cents']) if ('cost_cents' in p and p['cost_cents'] is not None and p['cost_cents'] != '') else (None if ('cost_cents' in p and (p['cost_cents'] is None or p['cost_cents'] == '')) else old['cost_cents'])
            note = str(p.get('note', old['note'] if 'note' in old.keys() and old['note'] else '') or '').strip()
            supplier_id = str(p.get('supplier_id', '') or '').strip() or None
            if supplier_id and not self.db.execute("SELECT 1 FROM suppliers WHERE id=? AND active=1", (supplier_id,)).fetchone():
                raise ValueError("Selecciona un proveedor activo.")
            minimum_stock = int(p.get('minimum_stock', 2)) if p.get('minimum_stock') is not None else (old['minimum_stock'] if 'minimum_stock' in old.keys() else 2)

            images = p.get('images')
            image_path = str(p['cover_image']).removeprefix('/') if p.get('cover_image') else old['image']
            if images:
                if not isinstance(images, list) or len(images) > 3:
                    raise ValueError('Puedes añadir hasta 3 fotografías.')
                folder = Path(upload_dir) if upload_dir else ROOT / 'var/uploads' / ('demo' if self.demo else 'real')
                created = []
                final_photos = []
                try:
                    for img in images:
                        if not isinstance(img, dict): continue
                        if 'data' in img and isinstance(img['data'], str):
                            try: blob = base64.b64decode(img['data'], validate=True)
                            except (ValueError, binascii.Error): raise ValueError('No se pudo leer la fotografía.')
                            if not blob or len(blob) > 5 * 1024 * 1024: raise ValueError('Cada fotografía debe pesar hasta 5 MB.')
                            extension = image_extension(blob)
                            folder.mkdir(parents=True, exist_ok=True)
                            filename = uuid.uuid4().hex + extension
                            target = folder / filename
                            target.write_bytes(blob)
                            created.append(target)
                            rel_path = 'uploads/' + ('demo' if self.demo else 'real') + '/' + filename
                            final_photos.append((rel_path, '/' + rel_path, hashlib.sha256(blob).hexdigest()))
                        elif 'url' in img or 'source_path' in img or 'src' in img:
                            u = str(img.get('url') or img.get('src') or img.get('source_path') or '').strip()
                            sp = str(img.get('source_path') or u.removeprefix('/')).strip()
                            sha = str(img.get('sha256') or '')
                            final_photos.append((sp, '/' + sp.removeprefix('/'), sha))
                    if any('data' in img for img in images) and not any('url' in img or 'source_path' in img or 'src' in img for img in images):
                        existing_rows = self.db.execute("SELECT source_path, url, sha256 FROM product_images WHERE sku=? ORDER BY position", (sku,)).fetchall()
                        combined = [(r['source_path'], r['url'], r['sha256']) for r in existing_rows] + final_photos
                        final_photos = combined[:3]
                    if final_photos:
                        self.db.execute("DELETE FROM product_images WHERE sku=?", (sku,))
                        for i, (sp, u, sha) in enumerate(final_photos):
                            self.db.execute("INSERT INTO product_images VALUES(?,?,?,?,NULL,NULL,NULL,?)", (sku, i, sp, u, sha))
                        image_path = final_photos[0][0]
                except BaseException:
                    for target in created:
                        if folder.resolve() in target.resolve().parents: target.unlink(missing_ok=True)
                    raise

            self.db.execute("UPDATE items SET price_cents=? WHERE sku=?", (price, sku))

            new_qty = p.get('quantity')
            location_id = str(p.get('location_id', '') or '').strip() or 'location-main'
            if location_id and not self.db.execute("SELECT 1 FROM locations WHERE id=? AND active=1", (location_id,)).fetchone():
                raise ValueError("Selecciona una sede activa.")
            if isinstance(p.get('branch_stocks'), list) and p['branch_stocks']:
                for bs in p['branch_stocks']:
                    b_loc = str(bs.get('location_id', '')).strip()
                    if not b_loc: continue
                    b_qty = bs.get('quantity')
                    b_qty = int(b_qty) if b_qty is not None and b_qty != '' else None
                    self.db.execute(
                        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) "
                        "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
                        (sku, b_loc, b_qty, now())
                    )
                self.db.execute(
                    "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
                    (sku, sku)
                )
            elif new_qty is not None and type(new_qty) is int and new_qty >= 0:
                if new_qty < old['reserved']:
                    raise ValueError('Hay unidades reservadas. No puedes contar menos que la reserva activa.')
                self.db.execute(
                    "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) "
                    "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
                    (sku, location_id, new_qty, now())
                )
                self.db.execute(
                    "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
                    (sku, sku)
                )
                self.db.execute(
                    "INSERT INTO inventory_audit VALUES(?,?,?,?,?,?)",
                    (uuid.uuid4().hex, sku, old['on_hand'], new_qty, f'Ajuste en edición ({location_id})', now())
                )

            self.db.execute(
                "UPDATE products SET name=?, category=?, cost_cents=?, note=?, supplier_id=?, minimum_stock=?, image=?, version=version+1 WHERE sku=?",
                (name, category, cost, note, supplier_id, minimum_stock, image_path, sku)
            )
            if 'barcodes' in p and p['barcodes'] is not None and isinstance(p['barcodes'], list):
                self.save_barcodes(sku, p['barcodes'], increment_version=False)
        return dict(message='Producto actualizado', sku=sku)

    def remove_product_photo(self, p):
        sku = str(p.get('sku', '')).strip()
        position = p.get('position')
        if type(position) is not int or position < 0: raise ValueError('Posición de foto inválida.')
        with self.ledger.transaction():
            product = self.db.execute("SELECT sku,name,image,version FROM products WHERE sku=?", (sku,)).fetchone()
            photo = self.db.execute("SELECT source_path,url FROM product_images WHERE sku=? AND position=?", (sku, position)).fetchone()
            if not product or not photo: raise ValueError('La foto ya no está disponible.')
            if p.get('version') is not None and product['version'] != p.get('version'):
                raise ValueError('El producto cambió. Actualiza la galería e inténtalo otra vez.')
            replacement = None
            if product['image'] == photo['source_path']:
                rep_row = self.db.execute("SELECT source_path FROM product_images WHERE sku=? AND position<>? ORDER BY position LIMIT 1", (sku, position)).fetchone()
                replacement = rep_row['source_path'] if rep_row else None
            self.db.execute("DELETE FROM product_images WHERE sku=? AND position=?", (sku, position))
            self.db.execute("UPDATE product_images SET position=position-1 WHERE sku=? AND position>?", (sku, position))
            self.db.execute("UPDATE products SET image=CASE WHEN image=? THEN ? ELSE image END, version=version+1 WHERE sku=?",
                            (photo['source_path'], replacement, sku))
        return dict(message='Foto eliminada')

    def update_product_details(self, p):
        sku = str(p.get('sku', '')).strip()
        if not sku: raise ValueError('Código SKU requerido.')
        with self.ledger.transaction():
            old = self.db.execute(
                "SELECT p.*, i.price_cents, i.on_hand, i.reserved "
                "FROM products p JOIN items i USING(sku) WHERE p.sku=?",
                (sku,)
            ).fetchone()
            if not old: raise ValueError('Producto no encontrado.')
            if p.get('version') is not None and p.get('version') != old['version']:
                raise ValueError('El producto cambió. Actualiza e inténtalo otra vez.')
            requested_new_sku = str(p['new_sku']).strip()[:80] if 'new_sku' in p and p['new_sku'] is not None else old['sku']
            if not requested_new_sku:
                raise ValueError('El código de la prenda no puede estar vacío.')
            is_renaming = (requested_new_sku != old['sku'])
            if is_renaming:
                for lq in (
                    "SELECT 1 FROM order_lines WHERE sku=? UNION ALL SELECT 1 FROM stock_movements WHERE sku=? LIMIT 1",
                    "SELECT 1 FROM stock_transfers WHERE sku=? LIMIT 1",
                ):
                    try:
                        params_q = (old['sku'], old['sku']) if 'UNION ALL' in lq else (old['sku'],)
                        if self.db.execute(lq, params_q).fetchone():
                            raise ConflictError("No puedes cambiar el código porque esta prenda ya tiene ventas, traslados o movimientos registrados.")
                    except sqlite3.OperationalError:
                        pass
                dup = self.find_code_conflict(requested_new_sku, old['sku'])
                if dup:
                    raise ConflictError(f"El código '{requested_new_sku}' ya está registrado en \"{dup['name']}\" ({dup['sku']}).")
            effective_sku = requested_new_sku
            name = str(p.get('name', old['name'])).strip() if p.get('name') is not None else old['name']
            if not name: raise ValueError('El nombre del producto no puede estar vacío.')
            category = str(p.get('category', old['category'])).strip() if p.get('category') is not None else old['category']
            if not category: raise ValueError('La categoría no puede estar vacía.')
            price = money(p['price_cents']) if p.get('price_cents') is not None else old['price_cents']
            cost = money(p['cost_cents']) if ('cost_cents' in p and p['cost_cents'] is not None and p['cost_cents'] != '') else (None if ('cost_cents' in p and (p['cost_cents'] is None or p['cost_cents'] == '')) else old['cost_cents'])
            original_price = money(p['original_price_cents']) if ('original_price_cents' in p and p['original_price_cents'] is not None and p['original_price_cents'] != '') else (None if ('original_price_cents' in p and (p['original_price_cents'] is None or p['original_price_cents'] == '')) else (old['original_price_cents'] if 'original_price_cents' in old.keys() else None))
            minimum = int(p.get('minimum_stock', 2)) if p.get('minimum_stock') is not None else (old['minimum_stock'] if 'minimum_stock' in old.keys() else 2)
            supplier_id = str(p.get('supplier_id', '') or '').strip() or None
            if supplier_id and not self.db.execute("SELECT 1 FROM suppliers WHERE id=? AND active=1", (supplier_id,)).fetchone():
                raise ValueError("Selecciona un proveedor activo.")
            note = str(p.get('note', old['note'] if 'note' in old.keys() and old['note'] else '') or '').strip() if p.get('note') is not None else (old['note'] if 'note' in old.keys() else '')
            size_val = str(p.get('size', old['size'] or '')).strip()[:30] if 'size' in p else (old['size'] or '')
            color_val = str(p.get('color', old['color'] or '')).strip()[:40] if 'color' in p else (old['color'] or '')

            if is_renaming:
                self.db.execute("UPDATE products SET catalog_id=? WHERE sku=?", ('__MIG__' + uuid.uuid4().hex, old['sku']))
                self.db.execute("INSERT INTO items(sku,price_cents,on_hand,reserved) VALUES(?,?,?,?)", (effective_sku, price, old['on_hand'], old['reserved']))
                self.db.execute(
                    "INSERT INTO products(sku,catalog_id,name,category,image,cost_cents,original_price_cents,version,size,color,note,supplier_id,minimum_stock,archived_at,web_published,web_risk_ack) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        effective_sku, old['catalog_id'], name, category, old['image'],
                        cost, original_price, int(old['version'] or 0) + 1, size_val, color_val, note,
                        supplier_id, minimum,
                        old['archived_at'] if 'archived_at' in old.keys() else None,
                        old['web_published'] if 'web_published' in old.keys() else 0,
                        old['web_risk_ack'] if 'web_risk_ack' in old.keys() else 0,
                    )
                )
                for tbl in ('stock_levels', 'product_images', 'product_barcodes', 'catalog_source', 'inventory_audit'):
                    try:
                        self.db.execute(f"UPDATE {tbl} SET sku=? WHERE sku=?", (effective_sku, old['sku']))
                    except sqlite3.OperationalError:
                        pass
                self.db.execute("DELETE FROM products WHERE sku=?", (old['sku'],))
                self.db.execute("DELETE FROM items WHERE sku=?", (old['sku'],))
            else:
                self.db.execute("UPDATE items SET price_cents=? WHERE sku=?", (price, effective_sku))
                self.db.execute(
                    "UPDATE products SET name=?, category=?, size=?, color=?, cost_cents=?, original_price_cents=?, minimum_stock=?, supplier_id=?, note=?, version=version+1 WHERE sku=?",
                    (name, category, size_val, color_val, cost, original_price, minimum, supplier_id, note, effective_sku)
                )

            # Location stock count if provided
            branch_stocks = p.get('branch_stocks')
            if isinstance(branch_stocks, list) and branch_stocks:
                self.db.execute(
                    "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,NULL,? FROM locations",
                    (effective_sku, now())
                )
                for bs in branch_stocks:
                    b_loc = str(bs.get('location_id', '') or '').strip()
                    if not b_loc: continue
                    b_qty = None if bs.get('enabled') is False else bs.get('quantity')
                    b_qty = money(int(b_qty)) if b_qty is not None and b_qty != '' else None
                    self.db.execute(
                        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) "
                        "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
                        (effective_sku, b_loc, b_qty, now())
                    )
                self.db.execute(
                    "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
                    (effective_sku, effective_sku)
                )
            else:
                location_id = str(p.get('location_id', '') or '').strip()
                if location_id and not self.db.execute("SELECT 1 FROM locations WHERE id=? AND active=1", (location_id,)).fetchone():
                    raise ValueError("Selecciona una sede activa.")
                qty = p.get('quantity')
                if location_id and qty is not None and type(qty) is int and qty >= 0:
                    self.db.execute(
                        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) "
                        "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
                        (effective_sku, location_id, qty, now())
                    )
                    self.db.execute(
                        "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
                        (effective_sku, effective_sku)
                    )
            if 'barcodes' in p and p['barcodes'] is not None and isinstance(p['barcodes'], list):
                self.save_barcodes(effective_sku, p['barcodes'], increment_version=False, exclude_sku=old['sku'])
        return dict(message='Producto actualizado correctamente', sku=effective_sku)
    def archive(self,p):
        sku=str(p.get('sku',''));archived=p.get('archived')
        if type(archived) is not bool:raise ValueError('Estado de archivo inválido.')
        with self.ledger.transaction():
            product=self.db.execute('SELECT p.version,p.archived_at,i.reserved,i.on_hand FROM products p JOIN items i USING(sku) WHERE sku=?',(sku,)).fetchone()
            if not product:raise ValueError('Producto no encontrado.')
            if product['version']!=p.get('version'):raise ValueError('El producto cambió. Actualiza antes de continuar.')
            if archived and product['reserved']>0:raise ValueError('El producto tiene reservas activas. Resuélvelas antes de archivar.')
            self.db.execute('UPDATE products SET archived_at=?,version=version+1 WHERE sku=?',(now() if archived else None,sku))
            self.db.execute('INSERT INTO inventory_audit VALUES(?,?,?,?,?,?)',(uuid.uuid4().hex,sku,product['on_hand'],product['on_hand'],'Producto archivado' if archived else 'Producto restaurado',now()))
        return dict(message='Producto archivado' if archived else 'Producto restaurado')
    def sale(self,p):
        with self.ledger.transaction():return self._sale(p)
    def _sale(self,p):
        order=str(p.get('request_id',''));lines=p.get('items');method=p.get('method');customer=str(p.get('customer','Cliente general')).strip() or 'Cliente general'
        if not re_valid_id(order) or not isinstance(lines,list) or method not in ('cash','transfer','terminal'):raise ValueError('Venta inválida. Selecciona un medio de pago presencial.')
        reference=str(p.get('payment_reference','')).strip()[:100] if method!='cash' else None
        if method!='cash' and not reference:raise ValueError('Ingresa la referencia del pago recibido.')
        quantities={}
        for x in lines:
            if not isinstance(x,dict) or type(x.get('quantity')) is not int or x['quantity']<=0:raise ValueError('Cantidad inválida.')
            sku=str(x['sku']);quantities[sku]=quantities.get(sku,0)+x['quantity']
        pairs=sorted(quantities.items())
        previous=self.db.execute('SELECT * FROM sale_meta WHERE order_id=?',(order,)).fetchone()
        if previous:
            expected=[(r['sku'],r['quantity']) for r in self.db.execute('SELECT sku,quantity FROM order_lines WHERE order_id=? ORDER BY sku',(order,))]
            if pairs!=expected or method!=previous['method'] or customer!=previous['customer'] or reference!=previous['payment_reference'] or (method=='cash' and p.get('received_cents')!=previous['received_cents']):raise ValueError('La referencia de venta corresponde a otra operación.')
            return next(s for s in self.sales() if s['id']==order)
        session=self.session()
        if method=='cash' and not session:raise ValueError('Abre la caja antes de registrar una venta en efectivo.')
        # Validar efectivo antes de reservar; precios y disponibilidad se vuelven a leer en servidor.
        total=0
        for sku,quantity in pairs:
            if type(quantity) is not int or quantity<=0:raise ValueError('Cantidad inválida.')
            item=self.db.execute('SELECT i.price_cents,p.archived_at FROM items i JOIN products p USING(sku) WHERE sku=?',(sku,)).fetchone()
            if not item:raise ValueError('Producto no encontrado.')
            if item['archived_at'] is not None:raise ValueError('Este producto está archivado y no puede venderse.')
            total+=item['price_cents']*quantity
        received=money(p.get('received_cents',total))
        if method=='cash' and received<total:raise ValueError('El efectivo recibido no cubre la venta.')
        self.ledger.reserve(order,pairs,now=now(),channel='store')
        self.ledger.confirm(VerifiedPayment(order,order,total,provider='cash' if method=='cash' else 'transfer'),order,now=now())
        self.db.execute('INSERT INTO sale_meta VALUES(?,?,?,?,?,?,?)',(order,customer,method,session['id'] if session else None,received if method=='cash' else total,received-total if method=='cash' else 0,reference))
        doc_type=str(p.get('doc_type') or '03') if p.get('doc_type') in ('01','03','NV') else '03'
        doc_num=''.join(ch for ch in str(p.get('customer_doc_number','')) if ch.isdigit())
        cust_addr=str(p.get('customer_address','')).strip()[:240]
        if doc_type=='01':
            if not validate_ruc(doc_num):raise ValueError('Para emitir Factura Electrónica debes ingresar un RUC válido de 11 dígitos.')
            if customer.lower() in ('cliente general','clientes varios'):raise ValueError('Para emitir Factura Electrónica debes ingresar la Razón Social del cliente.')
        elif doc_type=='03' and total>=70000 and len(doc_num)!=8:
            raise ValueError('Para Boletas de venta mayores o iguales a S/ 700.00 es obligatorio ingresar el DNI (8 dígitos) del cliente.')
        series='F001' if doc_type=='01' else 'B001' if doc_type=='03' else 'NV01'
        self.db.execute('INSERT OR IGNORE INTO tax_series VALUES(?,?,0)',(doc_type,series))
        self.db.execute('UPDATE tax_series SET correlativo=correlativo+1 WHERE doc_type=? AND series=?',(doc_type,series))
        correlativo=self.db.execute('SELECT correlativo FROM tax_series WHERE doc_type=? AND series=?',(doc_type,series)).fetchone()[0]
        tc=self.tax_config()
        subtotal=total if tc.get('tax_mode')=='exonerated' else round(total/1.18)
        igv=0 if tc.get('tax_mode')=='exonerated' else total-subtotal
        cust_doc_type='6' if doc_type=='01' else ('1' if len(doc_num)==8 else ('6' if len(doc_num)==11 else '0'))
        status='internal' if doc_type=='NV' else 'accepted'
        desc='Nota de venta interna (sin envío tributario).' if doc_type=='NV' else f'El comprobante {series}-{correlativo} ha sido aceptado (Simulación local)'
        digest=hashlib.sha256(f'{order}:{series}:{correlativo}:{total}'.encode()).hexdigest()[:28]+'='
        self.db.execute('INSERT INTO tax_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(uuid.uuid4().hex,order,doc_type,series,correlativo,f'{series}-{correlativo:08d}',cust_doc_type,doc_num or '00000000',customer,cust_addr,subtotal,igv,total,status,'0' if doc_type!='NV' else '',desc,digest,now()))
        return next(s for s in self.sales() if s['id']==order)
    def cash_action(self,p):
        action=p.get('action')
        with self.ledger.transaction():
            session=self.session()
            if action=='open':
                if session:raise ValueError('La caja ya está abierta.')
                self.db.execute('INSERT INTO cash_sessions(id,opened_at,opening_cents) VALUES(?,?,?)',(uuid.uuid4().hex,now(),money(p.get('amount_cents'))))
            elif action=='movement':
                if not session:raise ValueError('Abre una caja para registrar movimientos.')
                amount=money(p.get('amount_cents'));note=str(p.get('note','')).strip()
                if not amount or not note:raise ValueError('Ingresa importe y motivo.')
                if p.get('direction') not in ('in','out'):raise ValueError('Tipo de movimiento inválido.')
                if p['direction']=='out' and amount>session['expected_cents']:raise ValueError('El retiro supera el efectivo esperado.')
                self.db.execute('INSERT INTO cash_movements VALUES(?,?,?,?,?)',(uuid.uuid4().hex,session['id'],amount if p['direction']=='in' else -amount,note,now()))
            elif action=='close':
                if not session:raise ValueError('No hay una caja abierta.')
                counted=money(p.get('amount_cents'))
                expected=session['expected_cents']
                self.db.execute('UPDATE cash_sessions SET closed_at=?,counted_cents=?,expected_cents=? WHERE id=?',(now(),counted,expected,session['id']))
                closed_session=dict(self.db.execute('SELECT * FROM cash_sessions WHERE id=?',(session['id'],)).fetchone())
                return dict(message='Cierre registrado',session=closed_session,expected_cents=expected,counted_cents=counted,difference_cents=counted-expected)
            else:raise ValueError('Acción no disponible.')
        return dict(message={'open':'Caja abierta','close':'Cierre registrado','movement':'Movimiento registrado'}[action])
    def cash_report(self,session_id):
        s_row=self.db.execute('SELECT * FROM cash_sessions WHERE id=?',(session_id,)).fetchone()
        if not s_row:raise ValueError('Sesión de caja no encontrada.')
        s=dict(s_row)
        payments_rows=self.db.execute("SELECT m.method as provider,COUNT(DISTINCT o.id) as orders_count,COALESCE(SUM(o.total_cents),0) as amount_cents FROM orders o JOIN sale_meta m ON o.id=m.order_id WHERE m.session_id=? AND o.state IN ('paid','paid_stock_conflict') GROUP BY m.method",(s['id'],)).fetchall()
        payments=[dict(r) for r in payments_rows]
        docs_rows=self.db.execute("SELECT t.doc_type,COUNT(*) as count,COALESCE(SUM(t.total_cents),0) as total_cents FROM tax_documents t JOIN sale_meta m ON m.order_id=t.order_id WHERE m.session_id=? GROUP BY t.doc_type",(s['id'],)).fetchall()
        documents=[dict(r) for r in docs_rows]
        moves_rows=self.db.execute('SELECT * FROM cash_movements WHERE session_id=? ORDER BY created_at ASC',(s['id'],)).fetchall()
        movements=[dict(r) for r in moves_rows]
        cash_sales=next((p['amount_cents'] for p in payments if p['provider']=='cash'),0)
        net_moves=sum(m['amount_cents'] for m in movements)
        total_sales=sum(p['amount_cents'] for p in payments)
        total_orders=sum(p['orders_count'] for p in payments)
        expected=s['expected_cents'] if s.get('expected_cents') is not None else (s['opening_cents']+cash_sales+net_moves)
        counted=s.get('counted_cents')
        diff=counted-expected if counted is not None else None
        return dict(session=s,payments=payments,documents=documents,movements=movements,total_sales_cents=total_sales,total_orders_count=total_orders,cash_sales_cents=cash_sales,net_movements_cents=net_moves,expected_cents=expected,counted_cents=counted,difference_cents=diff)
    def cash_data(self):
        history=[dict(r) for r in self.db.execute('SELECT * FROM cash_sessions ORDER BY opened_at DESC LIMIT 30')]
        moves=[dict(r) for r in self.db.execute('SELECT * FROM cash_movements ORDER BY created_at DESC LIMIT 50')]
        return dict(current=self.session(),history=history,movements=moves)
    def customers(self):
        return [dict(r) for r in self.db.execute('SELECT * FROM customers ORDER BY name')]
    def customer(self,p):
        name=str(p.get('name','')).strip()
        if not name or len(name)>160:raise ValueError('Ingresa un nombre válido.')
        doc_num=''.join(ch for ch in str(p.get('doc_number','')) if ch.isdigit())[:15]
        doc_type='6' if len(doc_num)==11 else ('1' if len(doc_num)==8 else str(p.get('doc_type','1'))[:2])
        self.db.execute('INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address) VALUES(?,?,?,?,?,?,?)',(uuid.uuid4().hex,name,str(p.get('phone',''))[:30],str(p.get('email',''))[:180],doc_type,doc_num,str(p.get('fiscal_address',''))[:240]))
        return dict(message='Cliente creado')
    def tax_config(self):
        default=dict(ruc='20000000001',business_name='XILIANA BOUTIQUE S.A.C.',trade_name='Xiliana Boutique',fiscal_address='Av. Larco 123, Miraflores, Lima, Perú',ubigeo='150122',tax_mode='igv18',igv_rate=18,environment='test',auto_send_sunat=True)
        row=self.db.execute("SELECT value FROM business_settings WHERE key='tax_config'").fetchone()
        if not row:return default
        try:return {**default,**json.loads(row[0])}
        except Exception:return default
    def save_tax_config(self,p):
        current=self.tax_config()
        ruc=''.join(ch for ch in str(p.get('ruc',current['ruc'])) if ch.isdigit())
        if not validate_ruc(ruc):raise ValueError('Ingresa un RUC válido de 11 dígitos.')
        updated={**current,'ruc':ruc,'business_name':str(p.get('business_name',current['business_name'])).strip()[:160],'trade_name':str(p.get('trade_name',current['trade_name'])).strip()[:120],'fiscal_address':str(p.get('fiscal_address',current['fiscal_address'])).strip()[:240],'ubigeo':str(p.get('ubigeo',current['ubigeo'])).strip()[:6],'tax_mode':'exonerated' if p.get('tax_mode')=='exonerated' else 'igv18','igv_rate':0 if p.get('tax_mode')=='exonerated' else 18,'environment':'live' if p.get('environment')=='live' else 'test','auto_send_sunat':bool(p.get('auto_send_sunat',True))}
        self.db.execute("INSERT INTO business_settings(key,value,updated_at) VALUES('tax_config',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",(json.dumps(updated,ensure_ascii=False),now()))
        return dict(message='Configuración tributaria guardada',config=updated)
    def lookup_identity(self,p):
        num=''.join(ch for ch in str(p.get('number') or p.get('doc_number') or '') if ch.isdigit())
        is_ruc=p.get('doc_type') in ('6','RUC') or len(num)==11
        if is_ruc:
            if not validate_ruc(num):raise ValueError('El RUC ingresado no es válido (verifica los 11 dígitos y el dígito verificador Módulo 11 de SUNAT).')
            fixtures={'20000000001':('XILIANA BOUTIQUE S.A.C.','AV. LARCO 123 MIRAFLORES LIMA LIMA'),'20100070970':('SUPERMERCADOS PERUANOS SOCIEDAD ANONIMA','CAL. MORELLI NRO. 181 SAN BORJA LIMA LIMA'),'20552103816':('CORPORACION TEXTIL GAMARRA S.A.C.','JR. ANTONIO BAZO NRO. 745 LA VICTORIA LIMA LIMA'),'20601234567':('INVERSIONES MODA PERU S.A.C.','AV. JAVIER PRADO ESTE NRO. 4200 SURCO LIMA LIMA'),'10456789011':('VALERIA SOFIA MENDOZA ROJAS','AV. CONQUISTADORES 450 SAN ISIDRO LIMA LIMA')}
            name,addr=fixtures.get(num,(f'CONTRIBUYENTE RUC {num} (MODO PRUEBA)','LIMA - LIMA - PERU'))
            return dict(ok=True,doc_type='6',number=num,name=name,address=addr,state='ACTIVO',condition='HABIDO',source='sandbox')
        if len(num)!=8 or num=='00000000':raise ValueError('El DNI debe tener exactamente 8 dígitos numéricos.')
        dni_fix={'45678901':'VALERIA SOFIA MENDOZA ROJAS','10203040':'CAMILA ANDREA SANCHEZ TORRES','72345678':'LUCIA FERNANDA GOMEZ VARGAS','40506070':'MARIA ELENA FERNANDEZ CASTRO','00000001':'CLIENTE PRUEBA RENIEC'}
        return dict(ok=True,doc_type='1',number=num,name=dni_fix.get(num,f'CIUDADANO DNI {num} (MODO PRUEBA)'),address='',state='ACTIVO',condition='VERIFICADO',source='sandbox')

    def catalog_availability(self):
        sql = """
        SELECT p.catalog_id,
          CASE
            WHEN p.archived_at IS NOT NULL THEN 'archived'
            WHEN l.on_hand IS NOT NULL AND l.on_hand-i.reserved<=0 THEN 'sold_out'
            WHEN p.web_published=0 OR (p.web_risk_ack=0 AND (trim(p.name)='' OR trim(p.category)='' OR p.image IS NULL OR trim(p.image)='' OR l.on_hand IS NULL OR i.price_cents IS NULL)) THEN 'unpublished'
            WHEN l.on_hand IS NULL THEN 'unknown'
            ELSE 'available'
          END AS status
        FROM products p
        JOIN items i USING(sku)
        JOIN stock_levels l ON l.sku=p.sku
        JOIN locations lo ON lo.id=l.location_id AND lo.is_default=1
        WHERE (p.web_published = 1 OR p.catalog_id GLOB 'XL-[0-9]*' OR p.catalog_id GLOB 'ACC:[0-9]*' OR p.catalog_id = 'ACC:ACC-057')
        """
        return [dict(r) for r in self.db.execute(sql).fetchall()]

    def publish_product(self, p):
        sku = str(p.get('sku', '')).strip()
        if not sku: raise ValueError('Código SKU requerido.')
        published = bool(p.get('published'))
        risk_confirmed = bool(p.get('risk_confirmed'))
        with self.ledger.transaction():
            old = self.db.execute(
                "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.version, p.web_published, p.web_risk_ack, "
                "i.price_cents, i.on_hand, i.reserved, "
                "CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand - i.reserved END AS available "
                "FROM products p JOIN items i USING(sku) WHERE p.sku=?",
                (sku,)
            ).fetchone()
            if not old: raise AppError('Producto no encontrado.', 404)
            if p.get('version') is not None and p.get('version') != old['version']:
                raise AppError('Actualiza el producto y vuelve a intentarlo.', 409)
            if published and old['available'] == 0:
                raise AppError('No se puede mostrar un producto sin unidades disponibles.', 409)

            missing = []
            if not str(old['name'] or '').strip(): missing.append('nombre')
            if not str(old['category'] or '').strip(): missing.append('categoría')
            if old['price_cents'] is None: missing.append('precio')
            if not str(old['image'] or '').strip(): missing.append('fotografía principal')
            if old['on_hand'] is None: missing.append('stock sin contar')

            if published and missing and not risk_confirmed:
                raise AppError(f"Confirma el riesgo: falta {', '.join(missing)}.", 400)

            web_published = 1 if published else 0
            web_risk_ack = 1 if (published and missing) else 0

            self.db.execute(
                "UPDATE products SET web_published=?, web_risk_ack=?, version=version+1 WHERE sku=?",
                (web_published, web_risk_ack, sku)
            )
            return dict(
                message='Producto publicado en la web' if published else 'Producto oculto de la web',
                missing=missing
            )

def validate_ruc(value):
    s=''.join(ch for ch in str(value or '') if ch.isdigit())
    if len(s)!=11 or s[:2] not in ('10','15','17','20'):return False
    weights=[5,4,3,2,7,6,5,4,3,2]
    total=sum(int(s[i])*weights[i] for i in range(10))
    check=11-(total%11)
    digit=0 if check==11 else (1 if check==10 else check)
    return digit==int(s[10])

def re_valid_id(value):
    import re
    return bool(re.fullmatch(r'[A-Za-z0-9_-]{8,80}',value))

def image_extension(blob):
    """Solo imágenes raster con cabecera y final coherentes; nunca SVG/HTML."""
    if blob.startswith(b'\x89PNG\r\n\x1a\n') and len(blob)>32 and blob[12:16]==b'IHDR' and blob[-8:-4]==b'IEND':
        width=int.from_bytes(blob[16:20],'big');height=int.from_bytes(blob[20:24],'big')
        if not 0<width*height<=32000000:raise ValueError('La imagen tiene dimensiones no admitidas.')
        return '.png'
    if blob.startswith(b'\xff\xd8\xff') and blob.endswith(b'\xff\xd9'):return '.jpg'
    if blob.startswith(b'RIFF') and blob[8:12]==b'WEBP' and int.from_bytes(blob[4:8],'little')+8==len(blob):return '.webp'
    raise ValueError('Usa una fotografía PNG, JPG o WebP válida.')
