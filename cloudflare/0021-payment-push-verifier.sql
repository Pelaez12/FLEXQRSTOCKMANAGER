ALTER TABLE locations ADD COLUMN lat REAL;
ALTER TABLE locations ADD COLUMN lng REAL;
ALTER TABLE locations ADD COLUMN geofence_radius_m INTEGER NOT NULL DEFAULT 150;

CREATE TABLE IF NOT EXISTS payment_push_config (
  company_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  webhook_token TEXT NOT NULL,
  work_days_json TEXT NOT NULL DEFAULT '[1,2,3,4,5,6]',
  work_start_hhmm TEXT NOT NULL DEFAULT '09:00',
  work_end_hhmm TEXT NOT NULL DEFAULT '21:00',
  require_work_hours INTEGER NOT NULL DEFAULT 1 CHECK (require_work_hours IN (0, 1)),
  allowed_apps_json TEXT NOT NULL DEFAULT '["yape","interbank","bbva","bcp","scotiabank"]',
  default_location_id TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS verified_push_payments (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'company-xiliana',
  location_id TEXT,
  location_name TEXT NOT NULL DEFAULT '',
  app_id TEXT NOT NULL,
  app_label TEXT NOT NULL,
  package_name TEXT NOT NULL DEFAULT '',
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  sender_name TEXT NOT NULL DEFAULT '',
  security_code TEXT NOT NULL DEFAULT '',
  raw_title TEXT NOT NULL DEFAULT '',
  raw_message TEXT NOT NULL DEFAULT '',
  dedup_key TEXT NOT NULL,
  device_lat REAL,
  device_lng REAL,
  gps_distance_m INTEGER,
  is_test INTEGER NOT NULL DEFAULT 0 CHECK (is_test IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'unclaimed' CHECK (status IN ('unclaimed', 'claimed', 'dismissed')),
  claimed_by TEXT,
  claimed_location_id TEXT,
  claimed_location_name TEXT,
  claimed_order_id TEXT,
  claimed_at INTEGER,
  received_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vpp_company_received
  ON verified_push_payments(company_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_vpp_company_dedup
  ON verified_push_payments(company_id, dedup_key, received_at DESC);
