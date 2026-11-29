ALTER TABLE stock_levels ADD COLUMN reserved INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS layaway_accounts (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  location_id TEXT NOT NULL,
  code TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'layaway' CHECK (kind IN ('layaway', 'credit')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  customer_doc_type TEXT NOT NULL DEFAULT '1',
  customer_doc_number TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  paid_cents INTEGER NOT NULL DEFAULT 0 CHECK (paid_cents >= 0),
  balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
  due_date TEXT,
  doc_preference TEXT NOT NULL DEFAULT '03',
  sale_id TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  cancelled_at INTEGER,
  cancel_reason TEXT
);

CREATE TABLE IF NOT EXISTS layaway_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  layaway_id TEXT NOT NULL REFERENCES layaway_accounts(id) ON DELETE CASCADE,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
);

CREATE TABLE IF NOT EXISTS layaway_payments (
  id TEXT PRIMARY KEY,
  layaway_id TEXT NOT NULL REFERENCES layaway_accounts(id) ON DELETE CASCADE,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  location_id TEXT NOT NULL,
  session_id TEXT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  provider TEXT NOT NULL DEFAULT 'cash',
  reference TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_layaway_accounts_company_status
  ON layaway_accounts(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_layaway_lines_layaway
  ON layaway_lines(layaway_id);
CREATE INDEX IF NOT EXISTS idx_layaway_payments_layaway
  ON layaway_payments(layaway_id, created_at ASC);
