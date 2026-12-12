// Gestión de Planes SaaS (.90), Prueba Gratuita de 3 días (Emprendedor base), Add-ons y Candados por módulo.
// Regla estricta: CERO emojis Unicode en este archivo.

import { epoch, fail, DEFAULT_COMPANY_ID, isSuperAdminUser } from "./auth.mjs";

export const TRIAL_SECONDS = 3 * 86400; // 72 horas

export const PLAN_CATALOG = {
  emprendedor: {
    id: "emprendedor",
    name: "Emprendedor QR",
    monthly_cents: 9990,
    annual_cents: 99900,
    setup_cents: 39000,
    base_locations: 1,
    max_users: 2,
    max_sunat_cpe_month: 300,
    tagline: "POS, Etiquetas QR, Cierre Ciego y hasta 300 comprobantes SUNAT/mes.",
  },
  negocio: {
    id: "negocio",
    name: "Negocio Anti-Estafas",
    monthly_cents: 16990,
    annual_cents: 169900,
    setup_cents: 79000,
    base_locations: 1,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "APK Detector Yape/Plin con Voz + Arqueo Z Anti-Robo, Separados QR, Compras y Kárdex.",
  },
  omnicanal: {
    id: "omnicanal",
    name: "Omnicanal + Catálogo Web",
    monthly_cents: 24990,
    annual_cents: 249900,
    setup_cents: 159000,
    base_locations: 2,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "Todo Negocio + hasta 2 sedes activas y Catálogo Web SEO en vivo sincronizado al stock.",
  },
  multisede: {
    id: "multisede",
    name: "Multi-Sede Pro + GPS",
    monthly_cents: 37990,
    annual_cents: 379900,
    setup_cents: 259000,
    base_locations: 3,
    max_users: 999,
    max_sunat_cpe_month: null,
    tagline: "Hasta 3 sedes con Geocerca GPS automática para pagos Yape/Plin, SEO Pro y soporte prioritario.",
  },
};

export const ADDON_CATALOG = {
  whatsapp_ai: {
    id: "whatsapp_ai",
    name: "Bot Vendedor WhatsApp con IA",
    monthly_cents: 12990,
    setup_cents: 65000,
    description: "Responde stock, tallas y reservas por WhatsApp leyendo FLEXQR en vivo.",
  },
  extra_locations: {
    id: "extra_locations",
    name: "Sede Adicional",
    monthly_cents: 7990,
    setup_cents: 25000,
    description: "Suma +1 sucursal activa con inventario independiente a tu plan.",
  },
  extra_companies: {
    id: "extra_companies",
    name: "Empresa / RUC Adicional",
    monthly_cents: 9990,
    setup_cents: 30000,
    description: "Administra otra razón social / RUC independiente desde el mismo Gmail.",
  },
};

const _subSchemaChecked = new WeakSet();

export async function ensureSubscriptionSchema(db) {
  const cacheKey = db?._rawDb || db;
  if (!cacheKey || typeof db !== "object" || _subSchemaChecked.has(cacheKey)) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS company_subscriptions (
          company_id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL DEFAULT 'emprendedor' CHECK(plan_id IN ('emprendedor', 'negocio', 'omnicanal', 'multisede')),
          plan_status TEXT NOT NULL DEFAULT 'trial' CHECK(plan_status IN ('trial', 'active', 'expired', 'suspended')),
          billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK(billing_cycle IN ('monthly', 'annual')),
          monthly_price_cents INTEGER NOT NULL DEFAULT 9990,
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
        ) VALUES ('company-xiliana', 'omnicanal', 'active', 'monthly', 24990, 0, 0, 0, 'Plan Omnicanal + Catálogo Web activo', 'system-ensure', ?)`,
      )
      .bind(epoch())
      .run();
    _subSchemaChecked.add(cacheKey);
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
      current_period_ends_at: null,
      trial_remaining_seconds: 0,
      trial_remaining_days: 0,
      billing_remaining_days: 0,
      billing_due_soon: false,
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
        monthly_price_cents: 24990,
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
        monthly_price_cents: 9990,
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
          ) VALUES (?, 'emprendedor', 'trial', 'monthly', 9990, ?, ?, 0, 0, 0, 'Prueba gratuita de 3 días', 'system-auto', ?)`,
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
  const currentPeriodEndsAt = row.current_period_ends_at ? Number(row.current_period_ends_at) : null;
  const remainingSec = trialEndsAt ? Math.max(0, trialEndsAt - now) : 0;
  const remainingDays = trialEndsAt ? Math.max(0, Math.ceil(remainingSec / 86400)) : 0;
  const billingRemainingSec = currentPeriodEndsAt ? Math.max(0, currentPeriodEndsAt - now) : 0;
  const billingRemainingDays = currentPeriodEndsAt ? Math.max(0, Math.ceil(billingRemainingSec / 86400)) : 0;
  const billingDueSoon =
    row.plan_status === "active" &&
    currentPeriodEndsAt !== null &&
    currentPeriodEndsAt - now <= 5 * 86400;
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
    current_period_ends_at: currentPeriodEndsAt,
    trial_remaining_seconds: remainingSec,
    trial_remaining_days: remainingDays,
    billing_remaining_days: billingRemainingDays,
    billing_due_soon: billingDueSoon,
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
  let currentPeriodEndsAt = existing?.current_period_ends_at ? Number(existing.current_period_ends_at) : null;
  const extendDays = Number(p.extend_trial_days || 0);
  if (planStatus === "trial") {
    const days = extendDays > 0 ? Math.min(90, extendDays) : 3;
    trialStart = trialStart || now;
    trialEnd = extendDays > 0 ? Math.max(now, Number(trialEnd || now)) + days * 86400 : (trialEnd || now + days * 86400);
  }
  if (p.current_period_ends_at !== undefined && p.current_period_ends_at !== null && p.current_period_ends_at !== "") {
    const rawPeriod = String(p.current_period_ends_at).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawPeriod)) {
      const parsed = Math.floor(Date.parse(`${rawPeriod}T23:59:59-05:00`) / 1000);
      if (Number.isFinite(parsed) && parsed > 0) currentPeriodEndsAt = parsed;
    } else if (Number.isFinite(Number(rawPeriod)) && Number(rawPeriod) > 0) {
      currentPeriodEndsAt = Math.round(Number(rawPeriod));
    }
  } else {
    const paidDays = Number(p.paid_days || 0);
    if (planStatus === "active" && Number.isFinite(paidDays) && paidDays > 0) {
      const baseTs = Math.max(now, Number(currentPeriodEndsAt || now));
      currentPeriodEndsAt = baseTs + Math.min(730, Math.round(paidDays)) * 86400;
    } else if (planStatus === "active" && !currentPeriodEndsAt) {
      currentPeriodEndsAt = now + 30 * 86400;
    }
  }

  const planPriceCents = PLAN_CATALOG[planId].monthly_cents;
  await db
    .prepare(
      `INSERT INTO company_subscriptions(
        company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
        trial_started_at, trial_ends_at, current_period_ends_at, addon_whatsapp_ai, addon_extra_locations,
        addon_extra_companies, notes, updated_by, updated_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(company_id) DO UPDATE SET
        plan_id=excluded.plan_id,
        plan_status=excluded.plan_status,
        billing_cycle=excluded.billing_cycle,
        monthly_price_cents=excluded.monthly_price_cents,
        trial_started_at=excluded.trial_started_at,
        trial_ends_at=excluded.trial_ends_at,
        current_period_ends_at=excluded.current_period_ends_at,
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
      currentPeriodEndsAt,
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
      existing ? JSON.stringify({ plan_id: existing.plan_id, plan_status: existing.plan_status, current_period_ends_at: existing.current_period_ends_at ?? null }) : null,
      JSON.stringify({ plan_id: planId, plan_status: planStatus, current_period_ends_at: currentPeriodEndsAt, addonWhatsapp, addonLocations, addonCompanies }),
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

export async function getSuperAdminSaasOverview(env, user) {
  if (!isSuperAdminUser(user)) {
    fail(403, "Solo el Soporte Oficial FLEXQR puede consultar el panel maestro SaaS.");
  }
  const db = env.XILIANA_DB;
  await ensureSubscriptionSchema(db);
  const now = epoch();

  const rows = (
    await db
      .prepare(
        `SELECT
          c.id, c.name, c.slug, c.industry, c.phone, c.contact_email, c.ruc, c.created_at,
          cs.plan_id, cs.plan_status, cs.billing_cycle, cs.trial_started_at, cs.trial_ends_at,
          cs.current_period_ends_at, cs.addon_whatsapp_ai, cs.addon_extra_locations, cs.addon_extra_companies,
          cs.notes, cs.updated_at,
          (SELECT COUNT(*) FROM products p WHERE COALESCE(p.company_id,'company-xiliana')=c.id AND p.archived_at IS NULL) AS product_count,
          (SELECT COUNT(*) FROM locations l WHERE COALESCE(l.company_id,'company-xiliana')=c.id AND l.active=1) AS location_count
        FROM companies c
        LEFT JOIN company_subscriptions cs ON cs.company_id = c.id
        WHERE c.active = 1
        ORDER BY c.created_at ASC`,
      )
      .all()
      .catch(() => ({ results: [] }))
  )?.results || [];

  const ownerRows = (
    await db
      .prepare(
        `SELECT cm.company_id, u.email, u.name
        FROM company_memberships cm
        JOIN users u ON u.id = cm.user_id
        WHERE cm.active = 1 AND u.active = 1 AND cm.role = 'owner'
          AND LOWER(u.email) <> 'fabrizziopelaez91@gmail.com'
        ORDER BY u.created_at ASC`,
      )
      .all()
      .catch(() => ({ results: [] }))
  )?.results || [];

  const ownersByCompany = new Map();
  for (const o of ownerRows) {
    if (!ownersByCompany.has(o.company_id)) ownersByCompany.set(o.company_id, o);
  }

  const apptRow = await db
    .prepare("SELECT COUNT(*) AS n FROM business_appointments WHERE COALESCE(status,'pending')='pending'")
    .first()
    .catch(() => ({ n: 0 }));

  let mrrCents = 0;
  let activeCount = 0;
  let trialCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;

  const companies = rows.map((r) => {
    const planId = PLAN_CATALOG[r.plan_id] ? r.plan_id : (r.id === DEFAULT_COMPANY_ID ? "omnicanal" : "emprendedor");
    const plan = PLAN_CATALOG[planId];
    const rawStatus = r.plan_status || (r.id === DEFAULT_COMPANY_ID ? "active" : "trial");
    const addonWa = Boolean(Number(r.addon_whatsapp_ai || 0));
    const addonLocs = Math.max(0, Number(r.addon_extra_locations || 0));
    const addonCos = Math.max(0, Number(r.addon_extra_companies || 0));
    const totalMonthlyCents =
      plan.monthly_cents +
      (addonWa ? ADDON_CATALOG.whatsapp_ai.monthly_cents : 0) +
      addonLocs * ADDON_CATALOG.extra_locations.monthly_cents +
      addonCos * ADDON_CATALOG.extra_companies.monthly_cents;

    const trialEndsAt = r.trial_ends_at ? Number(r.trial_ends_at) : null;
    const periodEndsAt = r.current_period_ends_at ? Number(r.current_period_ends_at) : null;
    const isTrial = rawStatus === "trial";
    const isTrialExpired = isTrial && trialEndsAt !== null && now > trialEndsAt;
    const effectiveStatus = isTrialExpired ? "expired" : rawStatus;

    let dueDays = null;
    let isDueSoon = false;
    if (effectiveStatus === "trial" && trialEndsAt) {
      dueDays = Math.ceil((trialEndsAt - now) / 86400);
      isDueSoon = trialEndsAt - now <= 86400;
    } else if (effectiveStatus === "active" && periodEndsAt) {
      dueDays = Math.ceil((periodEndsAt - now) / 86400);
      isDueSoon = periodEndsAt - now <= 5 * 86400;
    }

    if (effectiveStatus === "active") {
      activeCount += 1;
      mrrCents += totalMonthlyCents;
      if (isDueSoon) expiringSoonCount += 1;
    } else if (effectiveStatus === "trial") {
      trialCount += 1;
      if (isDueSoon) expiringSoonCount += 1;
    } else {
      expiredCount += 1;
    }

    const owner = ownersByCompany.get(r.id);
    const urgencyRank =
      effectiveStatus === "expired" || effectiveStatus === "suspended"
        ? 1
        : isDueSoon
          ? 2
          : effectiveStatus === "trial"
            ? 3
            : periodEndsAt
              ? 4
              : 5;

    return {
      company_id: r.id,
      name: r.name,
      industry: r.industry || "general",
      ruc: r.ruc || "",
      phone: r.phone || "",
      owner_name: owner?.name || "",
      owner_email: owner?.email || r.contact_email || "",
      plan_id: planId,
      plan_name: plan.name,
      plan_status: effectiveStatus,
      billing_cycle: r.billing_cycle || "monthly",
      total_monthly_cents: totalMonthlyCents,
      trial_ends_at: trialEndsAt,
      current_period_ends_at: periodEndsAt,
      due_days: dueDays,
      is_due_soon: isDueSoon,
      addons: {
        whatsapp_ai: addonWa,
        extra_locations: addonLocs,
        extra_companies: addonCos,
      },
      product_count: Number(r.product_count || 0),
      location_count: Number(r.location_count || 0),
      notes: r.notes || "",
      urgency_rank: urgencyRank,
    };
  });

  companies.sort((a, b) => a.urgency_rank - b.urgency_rank || (a.due_days ?? 999) - (b.due_days ?? 999));

  return {
    generated_at: now,
    mrr_cents: mrrCents,
    counts: {
      total: companies.length,
      active: activeCount,
      trial: trialCount,
      expiring_soon: expiringSoonCount,
      expired: expiredCount,
      pending_appointments: Number(apptRow?.n || 0),
    },
    companies,
  };
}
