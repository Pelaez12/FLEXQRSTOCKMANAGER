-- D1 · FLEXQR / Xiliana Boutique · migración 0009: Identidad RENIEC/SUNAT y Comprobantes Electrónicos UBL 2.1
ALTER TABLE customers ADD COLUMN doc_type TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN doc_number TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN fiscal_address TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN verified_source TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN verified_at INTEGER;

CREATE INDEX IF NOT EXISTS idx_customers_doc ON customers(doc_type, doc_number);

CREATE TABLE IF NOT EXISTS tax_series (
  serie TEXT PRIMARY KEY,
  doc_type TEXT NOT NULL CHECK(doc_type IN ('01','03','NV')),
  current_number INTEGER NOT NULL DEFAULT 0 CHECK(current_number >= 0)
);

INSERT OR IGNORE INTO tax_series(serie, doc_type, current_number) VALUES
  ('F001', '01', 0),
  ('B001', '03', 0),
  ('NV01', 'NV', 0);

CREATE TABLE IF NOT EXISTS tax_documents (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  doc_type TEXT NOT NULL CHECK(doc_type IN ('01','03','NV')),
  serie TEXT NOT NULL,
  correlativo INTEGER NOT NULL CHECK(correlativo > 0),
  number_formatted TEXT NOT NULL UNIQUE,
  environment TEXT NOT NULL CHECK(environment IN ('test','live')) DEFAULT 'test',
  issuer_ruc TEXT NOT NULL,
  customer_doc_type TEXT NOT NULL,
  customer_doc_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_address TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'PEN',
  tax_mode TEXT NOT NULL CHECK(tax_mode IN ('igv18','exonerated')) DEFAULT 'igv18',
  subtotal_cents INTEGER NOT NULL CHECK(subtotal_cents >= 0),
  igv_cents INTEGER NOT NULL CHECK(igv_cents >= 0),
  total_cents INTEGER NOT NULL CHECK(total_cents > 0),
  sunat_status TEXT NOT NULL CHECK(sunat_status IN ('internal','pending','accepted','observed','rejected','error')),
  sunat_code TEXT,
  sunat_description TEXT,
  digest_value TEXT,
  xml_signed TEXT,
  cdr_xml TEXT,
  issued_at INTEGER NOT NULL,
  sent_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_tax_documents_order ON tax_documents(order_id);
CREATE INDEX IF NOT EXISTS idx_tax_documents_issued ON tax_documents(issued_at DESC);

INSERT OR IGNORE INTO business_settings(key, value_json)
VALUES ('tax_config', '{"ruc":"20000000001","legal_name":"XILIANA BOUTIQUE S.A.C.","trade_name":"XILIANA BOUTIQUE","address":"AV. HORACIO URTEAGA 1438 TIENDA 166, JESUS MARIA, LIMA","ubigeo":"150113","tax_mode":"igv18","environment":"test","auto_send_sunat":true}');

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0009-sunat-reniec-invoicing');
