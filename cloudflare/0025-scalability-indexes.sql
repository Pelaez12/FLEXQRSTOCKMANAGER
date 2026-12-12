-- 0025: Scalability and hot-path indexes (verified against schema 0001..0024)

CREATE INDEX IF NOT EXISTS idx_sale_meta_session
  ON sale_meta(session_id);

CREATE INDEX IF NOT EXISTS idx_payments_order_provider
  ON payments(order_id, provider);

CREATE INDEX IF NOT EXISTS idx_financial_entries_payment_key
  ON financial_entries(payment_key);

CREATE INDEX IF NOT EXISTS idx_products_company_archived
  ON products(company_id, archived_at);

CREATE INDEX IF NOT EXISTS idx_customers_company_doc
  ON customers(company_id, doc_number);

CREATE INDEX IF NOT EXISTS idx_vpp_company_status_received
  ON verified_push_payments(company_id, status, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_credit_notes_company_serie
  ON credit_notes(company_id, serie, correlativo);
