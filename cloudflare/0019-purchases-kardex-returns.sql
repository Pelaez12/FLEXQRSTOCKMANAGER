-- D1 · FLEXQR Stock Manager · migración 0019
-- Compras Híbridas a Proveedores (2 velocidades + Flete + Costo Promedio), Mermas, Kárdex Valorizado SUNAT 13.1, Pagos Mixtos y Notas de Crédito Electrónicas UBL 2.1 (07)

ALTER TABLE sale_meta ADD COLUMN split_payments_json TEXT;

CREATE TABLE IF NOT EXISTS supplier_purchases (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  purchase_code TEXT NOT NULL,
  supplier_id TEXT REFERENCES suppliers(id),
  location_id TEXT NOT NULL REFERENCES locations(id),
  doc_type TEXT NOT NULL DEFAULT '00',
  doc_serie TEXT NOT NULL DEFAULT '',
  doc_number TEXT NOT NULL DEFAULT '',
  payment_condition TEXT NOT NULL DEFAULT 'cash' CHECK(payment_condition IN ('cash', 'credit')),
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK(payment_status IN ('paid', 'partial', 'pending')),
  subtotal_cents INTEGER NOT NULL DEFAULT 0 CHECK(subtotal_cents >= 0),
  igv_cents INTEGER NOT NULL DEFAULT 0 CHECK(igv_cents >= 0),
  freight_cents INTEGER NOT NULL DEFAULT 0 CHECK(freight_cents >= 0),
  total_cents INTEGER NOT NULL DEFAULT 0 CHECK(total_cents >= 0),
  paid_cents INTEGER NOT NULL DEFAULT 0 CHECK(paid_cents >= 0),
  due_date TEXT,
  note TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_supplier_purchases_company ON supplier_purchases(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_supplier_purchases_supplier ON supplier_purchases(supplier_id, payment_status);

CREATE TABLE IF NOT EXISTS supplier_purchase_lines (
  id TEXT PRIMARY KEY,
  purchase_id TEXT NOT NULL REFERENCES supplier_purchases(id) ON DELETE CASCADE,
  sku TEXT NOT NULL REFERENCES products(sku),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_cost_cents INTEGER NOT NULL CHECK(unit_cost_cents >= 0),
  freight_unit_cents INTEGER NOT NULL DEFAULT 0 CHECK(freight_unit_cents >= 0),
  effective_unit_cost_cents INTEGER NOT NULL CHECK(effective_unit_cost_cents >= 0),
  prev_stock INTEGER NOT NULL DEFAULT 0,
  prev_cost_cents INTEGER NOT NULL DEFAULT 0,
  new_avg_cost_cents INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_supplier_purchase_lines_purchase ON supplier_purchase_lines(purchase_id);
CREATE INDEX IF NOT EXISTS idx_supplier_purchase_lines_sku ON supplier_purchase_lines(sku);

CREATE TABLE IF NOT EXISTS inventory_adjustments (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  sku TEXT NOT NULL REFERENCES products(sku),
  location_id TEXT NOT NULL REFERENCES locations(id),
  reason_code TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(unit_cost_cents >= 0),
  note TEXT NOT NULL,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inventory_adjustments_company ON inventory_adjustments(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_adjustments_sku ON inventory_adjustments(sku, created_at DESC);

CREATE TABLE IF NOT EXISTS kardex_ledger (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  sku TEXT NOT NULL REFERENCES products(sku),
  location_id TEXT NOT NULL REFERENCES locations(id),
  op_type TEXT NOT NULL,
  direction TEXT NOT NULL CHECK(direction IN ('in', 'out', 'adjust')),
  quantity INTEGER NOT NULL CHECK(quantity >= 0),
  unit_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(unit_cost_cents >= 0),
  total_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(total_cost_cents >= 0),
  balance_qty INTEGER NOT NULL DEFAULT 0,
  avg_cost_cents INTEGER NOT NULL DEFAULT 0,
  balance_value_cents INTEGER NOT NULL DEFAULT 0,
  doc_type TEXT NOT NULL DEFAULT '00',
  doc_serie TEXT NOT NULL DEFAULT '',
  doc_number TEXT NOT NULL DEFAULT '',
  reference_id TEXT,
  note TEXT,
  actor_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_kardex_company_sku ON kardex_ledger(company_id, sku, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_kardex_company_created ON kardex_ledger(company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS credit_notes (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  order_id TEXT NOT NULL REFERENCES orders(id),
  original_doc_type TEXT NOT NULL,
  original_number TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT '07',
  serie TEXT NOT NULL,
  correlativo INTEGER NOT NULL CHECK(correlativo > 0),
  number_formatted TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'test',
  issuer_ruc TEXT NOT NULL,
  customer_doc_type TEXT NOT NULL,
  customer_doc_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  reason_code TEXT NOT NULL DEFAULT '01',
  reason_text TEXT NOT NULL,
  refund_method TEXT NOT NULL DEFAULT 'cash',
  subtotal_cents INTEGER NOT NULL CHECK(subtotal_cents >= 0),
  igv_cents INTEGER NOT NULL CHECK(igv_cents >= 0),
  total_cents INTEGER NOT NULL CHECK(total_cents > 0),
  restock_items_json TEXT NOT NULL DEFAULT '[]',
  sunat_status TEXT NOT NULL DEFAULT 'internal',
  sunat_code TEXT,
  sunat_description TEXT,
  digest_value TEXT,
  xml_signed TEXT,
  cdr_xml TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_credit_notes_company ON credit_notes(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_notes_order ON credit_notes(order_id);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0019-purchases-kardex-returns');
