-- D1 · FLEXQR / Xiliana Boutique · migración 0014
-- Precio real (antes) para productos en Liquidación: almacenamiento en base de datos

ALTER TABLE products ADD COLUMN original_price_cents INTEGER CHECK(original_price_cents IS NULL OR original_price_cents>=0);

-- Poblar los precios reales históricos (originalPrice estático) de Liquidación en D1
UPDATE products SET original_price_cents = 38900 WHERE catalog_id = 'XL-005' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 22900 WHERE catalog_id = 'XL-010' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 32900 WHERE catalog_id = 'XL-016' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 38900 WHERE catalog_id = 'XL-017' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 24900 WHERE catalog_id = 'XL-080' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 38900 WHERE catalog_id = 'XL-125' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 18900 WHERE catalog_id = 'XL-155' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 23900 WHERE catalog_id = 'XL-172' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 38900 WHERE catalog_id = 'XL-174' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 28900 WHERE catalog_id = 'XL-181' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 24900 WHERE catalog_id = 'XL-185' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 26900 WHERE catalog_id = 'XL-198' AND original_price_cents IS NULL;
UPDATE products SET original_price_cents = 18900 WHERE catalog_id = 'XL-202' AND original_price_cents IS NULL;

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0014-original-price');
