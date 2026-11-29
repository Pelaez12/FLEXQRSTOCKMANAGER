-- D1 · FLEXQR / Xiliana Boutique · migración 0013
-- Calificación y clasificación de proveedores (escala 1 a 10)

ALTER TABLE suppliers ADD COLUMN rating INTEGER CHECK(rating IS NULL OR (rating BETWEEN 1 AND 10));

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0013-suppliers-rating');
