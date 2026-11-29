-- D1 · FLEXQR / Xiliana Boutique · migración 0010
-- Adición de columna note para descripción de prendas sincronizadas con catálogo web

ALTER TABLE products ADD COLUMN note TEXT;

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0010-product-note');
