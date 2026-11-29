-- D1 · FLEXQR / Xiliana Boutique · migración 0017
-- Simplificar calificación de proveedores a escala 1 a 3 (1 = Mala, 2 = Bueno, 3 = Excelente)

UPDATE suppliers
SET rating = CASE
  WHEN rating >= 8 THEN 3
  WHEN rating >= 4 THEN 2
  WHEN rating >= 1 THEN 1
  ELSE NULL
END
WHERE rating IS NOT NULL;

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0017-suppliers-rating-1-to-3');
