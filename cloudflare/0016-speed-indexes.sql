-- D1 · FLEXQR / Xiliana Boutique · migración 0016: índices de velocidad y cola durable de tareas
CREATE INDEX IF NOT EXISTS idx_orders_state_paid_at ON orders(state, paid_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_sale_meta_location ON sale_meta(location_id, order_id);
CREATE INDEX IF NOT EXISTS idx_order_lines_order ON order_lines(order_id);
CREATE INDEX IF NOT EXISTS idx_order_lines_sku ON order_lines(sku);
CREATE INDEX IF NOT EXISTS idx_cash_sessions_loc ON cash_sessions(location_id, closed_at, opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_cash_movements_session ON cash_movements(session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customers_doc_number ON customers(doc_number);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_suppliers_sort ON suppliers(active DESC, rating DESC, name);

CREATE TABLE IF NOT EXISTS background_jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  run_after INTEGER NOT NULL,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_background_jobs_pending ON background_jobs(status, run_after);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0016-speed-indexes');
