-- Migración 0023: Planes SaaS (.90), Prueba Gratuita de 3 días (Emprendedor base), Add-ons y Xiliana Boutique en Plan Omnicanal S/ 169.90/mes

CREATE TABLE IF NOT EXISTS company_subscriptions (
  company_id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL DEFAULT 'emprendedor' CHECK(plan_id IN ('emprendedor', 'negocio', 'omnicanal', 'multisede')),
  plan_status TEXT NOT NULL DEFAULT 'trial' CHECK(plan_status IN ('trial', 'active', 'expired', 'suspended')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK(billing_cycle IN ('monthly', 'annual')),
  monthly_price_cents INTEGER NOT NULL DEFAULT 6990,
  trial_started_at INTEGER,
  trial_ends_at INTEGER,
  current_period_ends_at INTEGER,
  addon_whatsapp_ai INTEGER NOT NULL DEFAULT 0 CHECK(addon_whatsapp_ai IN (0, 1)),
  addon_extra_locations INTEGER NOT NULL DEFAULT 0 CHECK(addon_extra_locations >= 0),
  addon_extra_companies INTEGER NOT NULL DEFAULT 0 CHECK(addon_extra_companies >= 0),
  notes TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);

INSERT OR REPLACE INTO company_subscriptions(
  company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
  trial_started_at, trial_ends_at, current_period_ends_at,
  addon_whatsapp_ai, addon_extra_locations, addon_extra_companies,
  notes, updated_by, updated_at
) VALUES (
  'company-xiliana', 'omnicanal', 'active', 'monthly', 16990,
  NULL, NULL, NULL,
  0, 0, 0,
  'Plan Omnicanal + Catálogo Web activo (S/ 169.90/mes)', 'system-seed', CAST(unixepoch() AS INTEGER)
);

INSERT OR IGNORE INTO company_subscriptions(
  company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
  trial_started_at, trial_ends_at,
  addon_whatsapp_ai, addon_extra_locations, addon_extra_companies,
  notes, updated_by, updated_at
)
SELECT
  id,
  'emprendedor',
  'trial',
  'monthly',
  6990,
  COALESCE(created_at, CAST(unixepoch() AS INTEGER)),
  COALESCE(created_at, CAST(unixepoch() AS INTEGER)) + 259200,
  0, 0, 0,
  'Prueba gratuita de 3 días', 'system-backfill', CAST(unixepoch() AS INTEGER)
FROM companies
WHERE id <> 'company-xiliana';

INSERT OR IGNORE INTO schema_migrations(version, applied_at)
VALUES ('0023-plans-trials-and-addons', CAST(unixepoch() AS INTEGER));
