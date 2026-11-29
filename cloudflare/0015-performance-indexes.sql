-- D1 · FLEXQR / Xiliana Boutique · migración 0015
-- Índices para eliminar escaneos completos en proveedores, sedes, imágenes públicas, catálogos web y verificación de duplicados

CREATE INDEX IF NOT EXISTS idx_products_sku_norm
  ON products(LOWER(TRIM(sku)));

CREATE INDEX IF NOT EXISTS idx_products_supplier
  ON products(supplier_id);

CREATE INDEX IF NOT EXISTS idx_stock_levels_location
  ON stock_levels(location_id, on_hand);

CREATE INDEX IF NOT EXISTS idx_products_web_active
  ON products(web_published, archived_at, catalog_id);

CREATE INDEX IF NOT EXISTS idx_products_image
  ON products(image);

CREATE INDEX IF NOT EXISTS idx_product_images_source
  ON product_images(source_path);

CREATE INDEX IF NOT EXISTS idx_product_images_url
  ON product_images(url);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0015-performance-indexes');
