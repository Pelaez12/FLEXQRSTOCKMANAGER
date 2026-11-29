-- Aditiva: conserva todas las identidades, fotos, existencias y ventas.
ALTER TABLE products ADD COLUMN archived_at INTEGER;
CREATE INDEX IF NOT EXISTS idx_products_archived_at ON products(archived_at);
INSERT OR IGNORE INTO schema_migrations(version) VALUES('0002-product-archive');
