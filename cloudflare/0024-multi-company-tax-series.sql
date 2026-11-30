-- D1 · FLEXQR Stock Manager · migración 0024: Aislamiento multi-empresa de series SUNAT y tax_documents por company_id

CREATE TABLE IF NOT EXISTS tax_series_v2 (
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  serie TEXT NOT NULL,
  doc_type TEXT NOT NULL CHECK(doc_type IN ('01','03','NV')),
  current_number INTEGER NOT NULL DEFAULT 0 CHECK(current_number >= 0),
  PRIMARY KEY(company_id, serie)
);

INSERT OR IGNORE INTO tax_series_v2(company_id, serie, doc_type, current_number)
SELECT 'company-xiliana', serie, doc_type, current_number FROM tax_series;

DROP TABLE tax_series;
ALTER TABLE tax_series_v2 RENAME TO tax_series;

CREATE INDEX IF NOT EXISTS idx_tax_series_company ON tax_series(company_id, doc_type);

CREATE TABLE IF NOT EXISTS tax_documents_v2 (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  doc_type TEXT NOT NULL CHECK(doc_type IN ('01','03','NV')),
  serie TEXT NOT NULL,
  correlativo INTEGER NOT NULL CHECK(correlativo > 0),
  number_formatted TEXT NOT NULL,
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
  sent_at INTEGER,
  UNIQUE(company_id, number_formatted)
);

INSERT INTO tax_documents_v2(
  id, company_id, order_id, doc_type, serie, correlativo, number_formatted,
  environment, issuer_ruc, customer_doc_type, customer_doc_number, customer_name, customer_address,
  currency, tax_mode, subtotal_cents, igv_cents, total_cents,
  sunat_status, sunat_code, sunat_description, digest_value, xml_signed, cdr_xml, issued_at, sent_at
)
SELECT
  t.id,
  COALESCE((SELECT m.company_id FROM sale_meta m WHERE m.order_id = t.order_id LIMIT 1), 'company-xiliana'),
  t.order_id, t.doc_type, t.serie, t.correlativo, t.number_formatted,
  t.environment, t.issuer_ruc, t.customer_doc_type, t.customer_doc_number, t.customer_name, t.customer_address,
  t.currency, t.tax_mode, t.subtotal_cents, t.igv_cents, t.total_cents,
  t.sunat_status, t.sunat_code, t.sunat_description, t.digest_value, t.xml_signed, t.cdr_xml, t.issued_at, t.sent_at
FROM tax_documents t;

DROP TABLE tax_documents;
ALTER TABLE tax_documents_v2 RENAME TO tax_documents;

CREATE INDEX IF NOT EXISTS idx_tax_documents_order ON tax_documents(order_id);
CREATE INDEX IF NOT EXISTS idx_tax_documents_issued ON tax_documents(issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_tax_documents_company ON tax_documents(company_id, issued_at DESC);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0024-multi-company-tax-series');
