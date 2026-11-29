-- D1 · FLEXQR / Xiliana Boutique · migración 0012
-- Registro de transferencias de inventario entre sedes físicas (Requisito R3)

CREATE TABLE IF NOT EXISTS stock_transfers (
  id TEXT PRIMARY KEY,
  transfer_code TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL REFERENCES products(sku),
  from_location_id TEXT NOT NULL REFERENCES locations(id),
  to_location_id TEXT NOT NULL REFERENCES locations(id),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  note TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stock_transfers_sku 
  ON stock_transfers(sku);

CREATE INDEX IF NOT EXISTS idx_stock_transfers_locations 
  ON stock_transfers(from_location_id, to_location_id);

CREATE INDEX IF NOT EXISTS idx_stock_transfers_created_at 
  ON stock_transfers(created_at);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0012-stock-transfers');
