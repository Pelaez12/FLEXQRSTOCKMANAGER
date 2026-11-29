-- D1 · FLEXQR / Xiliana Boutique · migración 0011
-- Gestión de multi-código de barras por sede y alcance universal (Requisito R2)

CREATE TABLE IF NOT EXISTS product_barcodes (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
  barcode TEXT NOT NULL COLLATE NOCASE,
  location_id TEXT REFERENCES locations(id), -- NULL = universal; NOT NULL = exclusivo de sede
  label TEXT, -- e.g. "Etiqueta Tienda", "Código Proveedor", "EAN-13"
  created_at INTEGER NOT NULL
);

-- Índice único para códigos universales (un código universal no puede repetirse en ningún producto)
CREATE UNIQUE INDEX IF NOT EXISTS uniq_product_barcodes_universal 
  ON product_barcodes(barcode COLLATE NOCASE) 
  WHERE location_id IS NULL;

-- Índice único para códigos por sede (un código puede repetirse en sedes distintas, pero no en la misma sede)
CREATE UNIQUE INDEX IF NOT EXISTS uniq_product_barcodes_branch 
  ON product_barcodes(barcode COLLATE NOCASE, location_id) 
  WHERE location_id IS NOT NULL;

-- Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_product_barcodes_sku 
  ON product_barcodes(sku);

CREATE INDEX IF NOT EXISTS idx_product_barcodes_location 
  ON product_barcodes(location_id);

INSERT OR IGNORE INTO schema_migrations(version) VALUES('0011-multi-barcode');
