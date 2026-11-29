-- D1 · FLEXQR / Xiliana Boutique · migración 0001
CREATE TABLE items (
  sku TEXT PRIMARY KEY,
  price_cents INTEGER NOT NULL CHECK(price_cents >= 0),
  on_hand INTEGER CHECK(on_hand >= 0),
  reserved INTEGER NOT NULL DEFAULT 0 CHECK(reserved >= 0),
  CHECK(on_hand IS NOT NULL OR reserved = 0),
  CHECK(on_hand IS NULL OR reserved <= on_hand)
);
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK(channel IN ('web','store')),
  state TEXT NOT NULL CHECK(state IN ('reserved','expired','paid','paid_stock_conflict')),
  total_cents INTEGER NOT NULL CHECK(total_cents > 0),
  currency TEXT NOT NULL CHECK(currency = 'PEN'),
  fingerprint TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE TABLE order_lines (
  order_id TEXT NOT NULL REFERENCES orders(id),
  sku TEXT NOT NULL REFERENCES items(sku),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents >= 0),
  PRIMARY KEY(order_id,sku)
);
CREATE TABLE payments (
  payment_key TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_ref TEXT NOT NULL,
  environment TEXT NOT NULL CHECK(environment IN ('test','live')),
  order_id TEXT NOT NULL REFERENCES orders(id),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  refunded_cents INTEGER NOT NULL DEFAULT 0,
  disposition TEXT NOT NULL CHECK(disposition IN ('allocated','unallocated')),
  created_at INTEGER NOT NULL,
  UNIQUE(provider,environment,provider_ref),
  CHECK(refunded_cents >= 0 AND refunded_cents <= amount_cents)
);
CREATE TABLE events (
  event_key TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  order_id TEXT NOT NULL REFERENCES orders(id)
);
CREATE TABLE stock_movements (
  effect_key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  sku TEXT NOT NULL REFERENCES items(sku),
  delta INTEGER NOT NULL CHECK(delta < 0)
);
CREATE TABLE financial_entries (
  effect_key TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','refund')),
  amount_cents INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  CHECK((kind = 'receipt' AND amount_cents > 0) OR (kind = 'refund' AND amount_cents < 0))
);
CREATE TABLE refunds (
  id TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  status TEXT NOT NULL CHECK(status IN ('pending','completed'))
);
CREATE TABLE products(sku TEXT PRIMARY KEY REFERENCES items(sku),catalog_id TEXT NOT NULL UNIQUE,name TEXT NOT NULL,category TEXT NOT NULL,image TEXT,cost_cents INTEGER,version INTEGER NOT NULL DEFAULT 0,size TEXT,color TEXT);
CREATE TABLE customers(id TEXT PRIMARY KEY,name TEXT NOT NULL,phone TEXT,email TEXT);
CREATE TABLE cash_sessions(id TEXT PRIMARY KEY,opened_at INTEGER NOT NULL,opening_cents INTEGER NOT NULL CHECK(opening_cents>=0),closed_at INTEGER,counted_cents INTEGER,expected_cents INTEGER);
CREATE TABLE cash_movements(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES cash_sessions(id),amount_cents INTEGER NOT NULL,note TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE sale_meta(order_id TEXT PRIMARY KEY REFERENCES orders(id),customer TEXT NOT NULL,method TEXT NOT NULL,session_id TEXT REFERENCES cash_sessions(id),received_cents INTEGER NOT NULL,change_cents INTEGER NOT NULL, payment_reference TEXT);
CREATE TABLE inventory_audit(id TEXT PRIMARY KEY,sku TEXT NOT NULL,old_quantity INTEGER,new_quantity INTEGER,note TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE UNIQUE INDEX single_open_cash ON cash_sessions((1)) WHERE closed_at IS NULL;
CREATE UNIQUE INDEX unique_manual_payment ON sale_meta(method,payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>'';
CREATE TRIGGER stock_revision AFTER UPDATE OF on_hand,reserved ON items BEGIN UPDATE products SET version=version+1 WHERE sku=NEW.sku; END;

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
