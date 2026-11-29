-- Visibilidad explícita en la boutique. Los productos del catálogo actual
-- conservan su publicación; las altas nuevas quedan ocultas hasta confirmarlas.
ALTER TABLE products ADD COLUMN web_published INTEGER NOT NULL DEFAULT 0 CHECK(web_published IN(0,1));
ALTER TABLE products ADD COLUMN web_risk_ack INTEGER NOT NULL DEFAULT 0 CHECK(web_risk_ack IN(0,1));
UPDATE products SET web_published=1
WHERE catalog_id GLOB 'XL-[0-9]*' OR catalog_id GLOB 'ACC:[0-9]*' OR catalog_id='ACC:ACC-057';
INSERT OR IGNORE INTO schema_migrations(version) VALUES('0007-web-publication');
