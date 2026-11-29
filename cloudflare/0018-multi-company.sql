-- D1 · FLEXQR Stock Manager · migración 0018 (Multi-Empresas con aislamiento por company_id)

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT 'Tu negocio, en orden',
  industry TEXT NOT NULL DEFAULT 'general',
  ruc TEXT,
  address TEXT,
  phone TEXT,
  contact_email TEXT,
  onboarding_completed INTEGER NOT NULL DEFAULT 1 CHECK(onboarding_completed IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO companies(id, slug, name, tagline, industry, address, phone, contact_email, onboarding_completed, active, created_at, updated_at)
VALUES(
  'company-xiliana',
  'xiliana-boutique',
  'Xiliana Boutique',
  'Moda que te hace lucir',
  'boutique',
  'Centro Comercial EL REY, Av. Horacio Urteaga 1438, Tienda 166, Jesús María, Lima',
  '+51 930 527 248',
  'xilianaboutique@gmail.com',
  1,
  1,
  unixepoch(),
  unixepoch()
);

CREATE TABLE IF NOT EXISTS company_memberships (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('owner', 'support', 'cashier', 'inventory')),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_company_memberships_company ON company_memberships(company_id, active);

CREATE TABLE IF NOT EXISTS session_companies (
  session_id_hash TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_companies (
  audit_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_companies_company ON audit_companies(company_id);

ALTER TABLE users ADD COLUMN default_company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE products ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE locations ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE locations ADD COLUMN display_name TEXT;
ALTER TABLE suppliers ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE suppliers ADD COLUMN display_name TEXT;
ALTER TABLE sale_meta ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE customers ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE cash_sessions ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';
ALTER TABLE product_drafts ADD COLUMN company_id TEXT NOT NULL DEFAULT 'company-xiliana';

DROP INDEX IF EXISTS one_default_location;
CREATE UNIQUE INDEX IF NOT EXISTS one_default_location_per_company ON locations(company_id, is_default) WHERE is_default = 1;

DROP INDEX IF EXISTS single_open_cash;

CREATE INDEX IF NOT EXISTS idx_products_company ON products(company_id, catalog_id);
CREATE INDEX IF NOT EXISTS idx_locations_company ON locations(company_id, is_default DESC, active DESC);
CREATE INDEX IF NOT EXISTS idx_suppliers_company ON suppliers(company_id, active DESC);
CREATE INDEX IF NOT EXISTS idx_sale_meta_company ON sale_meta(company_id, location_id);
CREATE INDEX IF NOT EXISTS idx_customers_company ON customers(company_id, name);
CREATE INDEX IF NOT EXISTS idx_cash_sessions_company ON cash_sessions(company_id, location_id, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_drafts_company ON product_drafts(company_id, created_at DESC);

INSERT OR IGNORE INTO company_memberships(user_id, company_id, role, active, created_at, updated_at)
SELECT u.id, 'company-xiliana', COALESCE(uro.role, u.role), u.active, u.created_at, u.updated_at
FROM users u
LEFT JOIN user_role_overrides uro ON uro.user_id = u.id;

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0018-multi-company');
