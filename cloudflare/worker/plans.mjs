// Gestión de Planes SaaS (.90), Prueba Gratuita de 3 días (Emprendedor base), Add-ons y Candados por módulo.
// Regla estricta: CERO emojis Unicode en este archivo.

import { epoch, fail, DEFAULT_COMPANY_ID, isSuperAdminUser } from "./auth.mjs";

export const TRIAL_SECONDS = 3 * 86400; // 72 horas

export const PLAN_CATALOG = {
  emprendedor: {
    id: "emprendedor",
    name: "Emprendedor QR",
    monthly_cents: 6990,
    annual_cents: 69900,
    setup_cents: 19000,
    base_locations: 1,
    max_users: 2,
    max_sunat_cpe_month: 300,
    tagline: "POS, Etiquetas QR, Cierre Ciego y hasta 300 comprobantes SUNAT/mes.",
  },
  negocio: {
    id: "negocio",
    name: "Negocio Anti-Estafas",
    monthly_cents: 11990,
    annual_cents: 119900,
    setup_cents: 35000,
    base_locations: 1,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "APK Detector Yape/Plin con Voz + Arqueo Z Anti-Robo, Separados QR, Compras y Kárdex.",
  },
  omnicanal: {
    id: "omnicanal",
    name: "Omnicanal + Catálogo Web",
    monthly_cents: 16990,
    annual_cents: 169900,
    setup_cents: 65000,
    base_locations: 2,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "Todo Negocio + hasta 2 sedes activas y Catálogo Web en vivo sincronizado al stock.",
  },
  multisede: {
    id: "multisede",
    name: "Multi-Sede Pro + GPS",
    monthly_cents: 26990,
    annual_cents: 269900,
    setup_cents: 140000,
    base_locations: 3,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "Hasta 3 sedes con Geocerca GPS automática para pagos Yape/Plin y soporte prioritario.",
  },
};

export const ADDON_CATALOG = {
  whatsapp_ai: {
    id: "whatsapp_ai",
    name: "Bot Vendedor WhatsApp con IA",
    monthly_cents: 9990,
    setup_cents: 45000,
    description: "Responde stock, tallas y reservas por WhatsApp leyendo FLEXQR en vivo.",
  },
  extra_locations: {
    id: "extra_locations",
    name: "Sede Adicional",
    monthly_cents: 5990,
    setup_cents: 15000,
    description: "Suma +1 sucursal activa con inventario independiente a tu plan.",
  },
  extra_companies: {
    id: "extra_companies",
    name: "Empresa / RUC Adicional",
    monthly_cents: 7990,
    setup_cents: 20000,
    description: "Administra otra razón social / RUC independiente desde el mismo Gmail.",
  },
};

const _subSchemaChecked = new WeakSet();

export async function ensureSubscriptionSchema(db) {
  if (!db || typeof db !== "object" || _subSchemaChecked.has(db)) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS company_subscriptions (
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
        )`,
      )
      .run();
    await db
      .prepare(
        `INSERT OR IGNORE INTO company_subscriptions(
          company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
          addon_whatsapp_ai, addon_extra_locations, addon_extra_companies, notes, updated_by, updated_at
        ) VALUES ('company-xiliana', 'omnicanal', 'active', 'monthly', 16990, 0, 0, 0, 'Plan Omnicanal + Catálogo Web activo', 'system-ensure', ?)`,
      )
      .bind(epoch())
      .run();
    _subSchemaChecked.add(db);
  } catch {
    // non-fatal
  }
}

function limaMonthStartEpoch(nowTs) {
  const limaDate = new Date((nowTs - 18000) * 1000);
  const year = limaDate.getUTCFullYear();
  const month = limaDate.getUTCMonth();
  return Math.floor(Date.UTC(year, month, 1, 5, 0, 0) / 1000);
}

export async function getCompanySubscription(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env?.XILIANA_DB;
  const cid = String(companyId || DEFAULT_COMPANY_ID).trim() || DEFAULT_COMPANY_ID;
  const now = epoch();
  if (!db) {
    const plan = PLAN_CATALOG.omnicanal;
    return {
      company_id: cid,
      plan_id: plan.id,
      plan_name: plan.name,
      plan_status: "active",
      billing_cycle: "monthly",
      monthly_price_cents: plan.monthly_cents,
      total_monthly_cents: plan.monthly_cents,
      is_trial: false,
      trial_expired: false,
      requires_activation: false,
      trial_started_at: null,
      trial_ends_at: null,
      trial_remaining_seconds: 0,
      trial_remaining_days: 0,
      plan,
      addons: { whatsapp_ai: false, extra_locations: 0, extra_companies: 0 },
      features: {
        yape_detector: true,
        layaways: true,
        purchases_kardex: true,
        credit_notes: true,
        web_catalog: true,
        gps_multisede: false,
        whatsapp_ai: false,
        extra_companies: false,
      },
      limits: {
        max_locations: 2,
        active_locations_count: 1,
        can_add_location: true,
        max_users: 999,
        active_users_count: 1,
        can_add_user: true,
        max_sunat_cpe_month: null,
        used_sunat_cpe_month: 0,
        can_emit_sunat_cpe: true,
      },
    };
  }

  await ensureSubscriptionSchema(db);
  let row = await db
    .prepare("SELECT * FROM company_subscriptions WHERE company_id = ? LIMIT 1")
    .bind(cid)
    .first()
    .catch(() => null);

  if (!row) {
    if (cid === DEFAULT_COMPANY_ID) {
      row = {
        company_id: cid,
        plan_id: "omnicanal",
        plan_status: "active",
        billing_cycle: "monthly",
        monthly_price_cents: 16990,
        trial_started_at: null,
        trial_ends_at: null,
        addon_whatsapp_ai: 0,
        addon_extra_locations: 0,
        addon_extra_companies: 0,
        notes: "Plan Omnicanal + Catálogo Web activo",
      };
    } else {
      const co = await db
        .prepare("SELECT created_at FROM companies WHERE id = ? LIMIT 1")
        .bind(cid)
        .first()
        .catch(() => null);
      const tStart = Number(co?.created_at || now);
      const tEnd = tStart + TRIAL_SECONDS;
      row = {
        company_id: cid,
        plan_id: "emprendedor",
        plan_status: "trial",
        billing_cycle: "monthly",
        monthly_price_cents: 6990,
        trial_started_at: tStart,
        trial_ends_at: tEnd,
        addon_whatsapp_ai: 0,
        addon_extra_locations: 0,
        addon_extra_companies: 0,
        notes: "Prueba gratuita de 3 días",
      };
      await db
        .prepare(
          `INSERT OR IGNORE INTO company_subscriptions(
            company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
            trial_started_at, trial_ends_at, addon_whatsapp_ai, addon_extra_locations, addon_extra_companies,
            notes, updated_by, updated_at
          ) VALUES (?, 'emprendedor', 'trial', 'monthly', 6990, ?, ?, 0, 0, 0, 'Prueba gratuita de 3 días', 'system-auto', ?)`,
        )
        .bind(cid, tStart, tEnd, now)
        .run()
        .catch(() => {});
    }
  }

  const planId = PLAN_CATALOG[row.plan_id] ? row.plan_id : "emprendedor";
  const plan = PLAN_CATALOG[planId];
  const addonWhatsapp = Boolean(Number(row.addon_whatsapp_ai || 0));
  const addonExtraLocations = Math.max(0, Number(row.addon_extra_locations || 0));
  const addonExtraCompanies = Math.max(0, Number(row.addon_extra_companies || 0));

  let activeLocations = 1;
  let activeUsers = 1;
  let usedSunatMonth = 0;
  try {
    const monthStart = limaMonthStartEpoch(now);
    const hasMcLoc = await db
      .prepare("SELECT 1 AS ok FROM pragma_table_info('locations') WHERE name='company_id'")
      .first()
      .then((r) => Boolean(r?.ok))
      .catch(() => false);
    const [locRow, userRow, cpeRow] = await Promise.all([
      hasMcLoc
        ? db.prepare("SELECT COUNT(*) AS n FROM locations WHERE company_id=? AND active=1").bind(cid).first()
        : db.prepare("SELECT COUNT(*) AS n FROM locations WHERE active=1").first(),
      hasMcLoc
        ? db.prepare("SELECT COUNT(*) AS n FROM company_memberships cm JOIN users u ON u.id=cm.user_id WHERE cm.company_id=? AND cm.active=1 AND u.active=1 AND LOWER(u.email)<>'fabrizziopelaez91@gmail.com'").bind(cid).first()
        : db.prepare("SELECT COUNT(*) AS n FROM users WHERE active=1").first(),
      hasMcLoc
        ? db.prepare("SELECT COUNT(*) AS n FROM tax_documents t LEFT JOIN sale_meta m ON m.order_id=t.order_id WHERE COALESCE(m.company_id,?)=? AND t.doc_type IN ('01','03') AND t.issued_at>=?").bind(DEFAULT_COMPANY_ID, cid, monthStart).first()
        : db.prepare("SELECT COUNT(*) AS n FROM tax_documents WHERE doc_type IN ('01','03') AND issued_at>=?").bind(monthStart).first(),
    ]);
    activeLocations = Number(locRow?.n || 0);
    activeUsers = Math.max(Number(userRow?.n || 0), cid === DEFAULT_COMPANY_ID ? 1 : 0);
    usedSunatMonth = Number(cpeRow?.n || 0);
  } catch {}

  const isTrial = row.plan_status === "trial";
  const trialEndsAt = row.trial_ends_at ? Number(row.trial_ends_at) : null;
  const trialStartedAt = row.trial_started_at ? Number(row.trial_started_at) : null;
  const remainingSec = trialEndsAt ? Math.max(0, trialEndsAt - now) : 0;
  const remainingDays = trialEndsAt ? Math.max(0, Math.ceil(remainingSec / 86400)) : 0;
  const trialExpired =
    (isTrial && trialEndsAt !== null && now > trialEndsAt) ||
    row.plan_status === "expired" ||
    row.plan_status === "suspended";

  const maxLocations = plan.base_locations + addonExtraLocations;
  const totalMonthlyCents =
    plan.monthly_cents +
    (addonWhatsapp ? ADDON_CATALOG.whatsapp_ai.monthly_cents : 0) +
    addonExtraLocations * ADDON_CATALOG.extra_locations.monthly_cents +
    addonExtraCompanies * ADDON_CATALOG.extra_companies.monthly_cents;

  return {
    company_id: cid,
    plan_id: planId,
    plan_name: plan.name,
    plan_status: trialExpired && isTrial ? "expired" : row.plan_status,
    billing_cycle: row.billing_cycle || "monthly",
    monthly_price_cents: plan.monthly_cents,
    total_monthly_cents: totalMonthlyCents,
    is_trial: isTrial,
    trial_expired: trialExpired,
    requires_activation: isTrial || trialExpired,
    trial_started_at: trialStartedAt,
    trial_ends_at: trialEndsAt,
    trial_remaining_seconds: remainingSec,
    trial_remaining_days: remainingDays,
    notes: row.notes || "",
    plan,
    addons: {
      whatsapp_ai: addonWhatsapp,
      extra_locations: addonExtraLocations,
      extra_companies: addonExtraCompanies,
    },
    features: {
      yape_detector: ["negocio", "omnicanal", "multisede"].includes(planId),
      layaways: ["negocio", "omnicanal", "multisede"].includes(planId),
      purchases_kardex: ["negocio", "omnicanal", "multisede"].includes(planId),
      credit_notes: ["negocio", "omnicanal", "multisede"].includes(planId),
      web_catalog: ["omnicanal", "multisede"].includes(planId),
      gps_multisede: planId === "multisede",
      whatsapp_ai: addonWhatsapp,
      extra_companies: addonExtraCompanies > 0,
    },
    limits: {
      max_locations: maxLocations,
      active_locations_count: activeLocations,
      can_add_location: activeLocations < maxLocations,
      max_users: plan.max_users,
      active_users_count: activeUsers,
      can_add_user: activeUsers < plan.max_users,
      max_sunat_cpe_month: plan.max_sunat_cpe_month,
      used_sunat_cpe_month: usedSunatMonth,
      can_emit_sunat_cpe: plan.max_sunat_cpe_month === null || usedSunatMonth < plan.max_sunat_cpe_month,
    },
  };
}

export function assertFeatureUnlocked(sub, featureKey, customMsg) {
  if (!sub || !sub.features || !sub.features[featureKey]) {
    fail(403, customMsg || "Esta función requiere activar un plan superior o complemento en /citas.");
  }
}

export async function updateCompanySubscriptionByAdmin(env, user, p = {}) {
  if (!isSuperAdminUser(user)) {
    fail(403, "Solo el Soporte Oficial FLEXQR puede activar o cambiar planes de suscripción.");
  }
  const db = env.XILIANA_DB;
  await ensureSubscriptionSchema(db);
  const cid = String(p.company_id || user.companyId || DEFAULT_COMPANY_ID).trim() || DEFAULT_COMPANY_ID;
  const planId = PLAN_CATALOG[p.plan_id] ? p.plan_id : "emprendedor";
  const planStatus = ["trial", "active", "expired", "suspended"].includes(p.plan_status)
    ? p.plan_status
    : "active";
  const billingCycle = ["monthly", "annual"].includes(p.billing_cycle) ? p.billing_cycle : "monthly";
  const addonWhatsapp = p.addon_whatsapp_ai ? 1 : 0;
  const addonLocations = Math.max(0, Math.min(50, Math.round(Number(p.addon_extra_locations || 0))));
  const addonCompanies = Math.max(0, Math.min(50, Math.round(Number(p.addon_extra_companies || 0))));
  const notes = String(p.notes || "").trim().slice(0, 240);
  const now = epoch();

  const existing = await db
    .prepare("SELECT * FROM company_subscriptions WHERE company_id=?")
    .bind(cid)
    .first()
    .catch(() => null);

  let trialStart = existing?.trial_started_at ?? null;
  let trialEnd = existing?.trial_ends_at ?? null;
  const extendDays = Number(p.extend_trial_days || 0);
  if (planStatus === "trial") {
    const days = extendDays > 0 ? Math.min(90, extendDays) : 3;
    trialStart = trialStart || now;
    trialEnd = extendDays > 0 ? Math.max(now, Number(trialEnd || now)) + days * 86400 : (trialEnd || now + days * 86400);
  }

  const planPriceCents = PLAN_CATALOG[planId].monthly_cents;
  await db
    .prepare(
      `INSERT INTO company_subscriptions(
        company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
        trial_started_at, trial_ends_at, addon_whatsapp_ai, addon_extra_locations,
        addon_extra_companies, notes, updated_by, updated_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(company_id) DO UPDATE SET
        plan_id=excluded.plan_id,
        plan_status=excluded.plan_status,
        billing_cycle=excluded.billing_cycle,
        monthly_price_cents=excluded.monthly_price_cents,
        trial_started_at=excluded.trial_started_at,
        trial_ends_at=excluded.trial_ends_at,
        addon_whatsapp_ai=excluded.addon_whatsapp_ai,
        addon_extra_locations=excluded.addon_extra_locations,
        addon_extra_companies=excluded.addon_extra_companies,
        notes=excluded.notes,
        updated_by=excluded.updated_by,
        updated_at=excluded.updated_at`,
    )
    .bind(
      cid,
      planId,
      planStatus,
      billingCycle,
      planPriceCents,
      trialStart,
      trialEnd,
      addonWhatsapp,
      addonLocations,
      addonCompanies,
      notes,
      user.email,
      now,
    )
    .run();

  const auditId = crypto.randomUUID();
  await db
    .prepare("INSERT INTO audit_log VALUES(?,?,?,?,?,?,?,?,?)")
    .bind(
      auditId,
      user.id,
      user.email,
      "subscription.admin.update",
      "company_subscription",
      cid,
      existing ? JSON.stringify({ plan_id: existing.plan_id, plan_status: existing.plan_status }) : null,
      JSON.stringify({ plan_id: planId, plan_status: planStatus, addonWhatsapp, addonLocations, addonCompanies }),
      now,
    )
    .run()
    .catch(() => {});

  const subscription = await getCompanySubscription(env, cid);
  return {
    ok: true,
    subscription,
    message: `Suscripción actualizada: ${subscription.plan_name} (${planStatus})`,
  };
}
