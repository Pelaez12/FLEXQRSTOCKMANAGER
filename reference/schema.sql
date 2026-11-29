-- Modelo SQLite de referencia para pruebas locales. No migración de producción.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS items (
  sku TEXT PRIMARY KEY,
  price_cents INTEGER NOT NULL CHECK(price_cents >= 0),
  on_hand INTEGER CHECK(on_hand >= 0),
  reserved INTEGER NOT NULL DEFAULT 0 CHECK(reserved >= 0),
  CHECK(on_hand IS NOT NULL OR reserved = 0),
  CHECK(on_hand IS NULL OR reserved <= on_hand)
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK(channel IN ('web','store')),
  state TEXT NOT NULL CHECK(state IN ('reserved','expired','paid','paid_stock_conflict')),
  total_cents INTEGER NOT NULL CHECK(total_cents > 0),
  currency TEXT NOT NULL CHECK(currency = 'PEN'),
  fingerprint TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE TABLE IF NOT EXISTS order_lines (
  order_id TEXT NOT NULL REFERENCES orders(id),
  sku TEXT NOT NULL REFERENCES items(sku),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents >= 0),
  PRIMARY KEY(order_id,sku)
);
CREATE TABLE IF NOT EXISTS payments (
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
CREATE TABLE IF NOT EXISTS events (
  event_key TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  order_id TEXT NOT NULL REFERENCES orders(id)
);
CREATE TABLE IF NOT EXISTS stock_movements (
  effect_key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  sku TEXT NOT NULL REFERENCES items(sku),
  delta INTEGER NOT NULL CHECK(delta < 0)
);
CREATE TABLE IF NOT EXISTS financial_entries (
  effect_key TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','refund')),
  amount_cents INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  CHECK((kind = 'receipt' AND amount_cents > 0) OR (kind = 'refund' AND amount_cents < 0))
);
CREATE TABLE IF NOT EXISTS refunds (
  id TEXT PRIMARY KEY,
  payment_key TEXT NOT NULL REFERENCES payments(payment_key),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  status TEXT NOT NULL CHECK(status IN ('pending','completed'))
);
