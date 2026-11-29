CREATE TABLE suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  contact_name TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE locations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  address TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN(0,1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX one_default_location ON locations(is_default) WHERE is_default=1;

CREATE TABLE stock_levels (
  sku TEXT NOT NULL REFERENCES items(sku),
  location_id TEXT NOT NULL REFERENCES locations(id),
  on_hand INTEGER CHECK(on_hand IS NULL OR on_hand>=0),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(sku,location_id)
);

ALTER TABLE products ADD COLUMN minimum_stock INTEGER NOT NULL DEFAULT 2 CHECK(minimum_stock>=0);
ALTER TABLE products ADD COLUMN supplier_id TEXT REFERENCES suppliers(id);
ALTER TABLE sale_meta ADD COLUMN location_id TEXT REFERENCES locations(id);
ALTER TABLE stock_movements ADD COLUMN location_id TEXT REFERENCES locations(id);
ALTER TABLE cash_sessions ADD COLUMN location_id TEXT REFERENCES locations(id);

INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at)
VALUES('location-main','Tienda principal','Centro Comercial El Rey · Tienda 166 · Jesús María, Lima',1,1,unixepoch(),unixepoch());

INSERT INTO stock_levels(sku,location_id,on_hand,updated_at)
SELECT sku,'location-main',on_hand,unixepoch() FROM items;

UPDATE sale_meta SET location_id='location-main' WHERE location_id IS NULL;
UPDATE stock_movements SET location_id='location-main' WHERE location_id IS NULL;
UPDATE cash_sessions SET location_id='location-main' WHERE location_id IS NULL;
CREATE UNIQUE INDEX one_open_cash_per_location ON cash_sessions(location_id) WHERE closed_at IS NULL;

INSERT INTO schema_migrations(version) VALUES('0008-cost-suppliers-locations');
