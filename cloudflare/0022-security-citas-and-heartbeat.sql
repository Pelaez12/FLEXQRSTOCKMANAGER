-- Migración 0022: Heartbeat de APK, bitácora diagnóstica de notificaciones y agenda /citas segura

ALTER TABLE payment_push_config ADD COLUMN last_heartbeat_at INTEGER;
ALTER TABLE payment_push_config ADD COLUMN last_device_info TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS payment_push_events (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  app_id TEXT NOT NULL DEFAULT '',
  accepted INTEGER NOT NULL DEFAULT 0 CHECK (accepted IN (0, 1)),
  reason TEXT NOT NULL DEFAULT '',
  raw_summary TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ppe_company_created
  ON payment_push_events(company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS business_appointments (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  business_name TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT 'Boutique / Moda',
  modality TEXT NOT NULL DEFAULT 'Remota (Meet / Zoom)',
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL,
  budget_pen INTEGER NOT NULL DEFAULT 650,
  budget_tier TEXT NOT NULL DEFAULT 'negocio-web',
  wants_web_catalog TEXT NOT NULL DEFAULT 'Sí, quiero catálogo web tipo Xiliana Boutique',
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'citas-web',
  status TEXT NOT NULL DEFAULT 'pending',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bapp_date_time
  ON business_appointments(appointment_date, appointment_time);

CREATE INDEX IF NOT EXISTS idx_bapp_created
  ON business_appointments(created_at DESC);

INSERT OR IGNORE INTO schema_migrations(version, applied_at)
VALUES ('0022-security-citas-and-heartbeat', CAST(unixepoch() AS INTEGER));
