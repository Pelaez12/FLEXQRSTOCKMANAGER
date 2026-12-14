import { epoch, fail, DEFAULT_COMPANY_ID, random, isSuperAdminUser } from "./auth.mjs";
import { all, first, mutate, companyOf, hasMultiCompany } from "./db.mjs";
import { renderQrSvg } from "./qr_voucher.mjs";
import { getCompanySubscription, assertFeatureUnlocked } from "./plans.mjs";

const _pushSchemaChecked = new WeakSet();

export const SUPPORTED_BANK_APPS = [
  {
    id: "yape",
    label: "Yape",
    badge: "YAPE VERÍDICO",
    packages: ["com.bcp.innovacxion.yapeapp"],
  },
  {
    id: "interbank",
    label: "Interbank / Plin",
    badge: "PLIN INTERBANK VERÍDICO",
    packages: ["pe.com.interbank.mobilebanking"],
  },
  {
    id: "bbva",
    label: "BBVA / Plin",
    badge: "BBVA VERÍDICO",
    packages: ["com.bbva.nxt_peru", "com.bbva.bbvacontinental", "pe.com.bbva.lukita"],
  },
  {
    id: "bcp",
    label: "BCP Móvil",
    badge: "BCP VERÍDICO",
    packages: ["com.bcp.bank.bcp"],
  },
  {
    id: "scotiabank",
    label: "Scotiabank / Plin",
    badge: "SCOTIABANK VERÍDICO",
    packages: ["pe.com.scotiabank.blpm.android.client"],
  },
];

const PACKAGE_TO_BANK = new Map();
for (const app of SUPPORTED_BANK_APPS) {
  for (const pkg of app.packages) PACKAGE_TO_BANK.set(pkg.toLowerCase(), app);
}
const ID_TO_BANK = new Map(SUPPORTED_BANK_APPS.map((a) => [a.id, a]));

export async function ensurePaymentPushSchema(db) {
  const cacheKey = db?._rawDb || db;
  if (!cacheKey || typeof db !== "object" || _pushSchemaChecked.has(cacheKey)) return;
  try {
    const locCols = (await db.prepare("SELECT name FROM pragma_table_info('locations')").all())?.results || [];
    const colSet = new Set(locCols.map((c) => c.name));
    if (!colSet.has("lat")) await db.prepare("ALTER TABLE locations ADD COLUMN lat REAL").run().catch(() => {});
    if (!colSet.has("lng")) await db.prepare("ALTER TABLE locations ADD COLUMN lng REAL").run().catch(() => {});
    if (!colSet.has("geofence_radius_m")) {
      await db.prepare("ALTER TABLE locations ADD COLUMN geofence_radius_m INTEGER NOT NULL DEFAULT 150").run().catch(() => {});
    }

    const cfgCols = (await db.prepare("SELECT name FROM pragma_table_info('payment_push_config')").all())?.results || [];
    const cfgSet = new Set(cfgCols.map((c) => c.name));
    if (cfgCols.length) {
      if (!cfgSet.has("last_heartbeat_at")) await db.prepare("ALTER TABLE payment_push_config ADD COLUMN last_heartbeat_at INTEGER").run().catch(() => {});
      if (!cfgSet.has("last_device_info")) await db.prepare("ALTER TABLE payment_push_config ADD COLUMN last_device_info TEXT DEFAULT ''").run().catch(() => {});
    }

    const ddl = [
      `CREATE TABLE IF NOT EXISTS payment_push_config (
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
        last_heartbeat_at INTEGER,
        last_device_info TEXT DEFAULT '',
        updated_at INTEGER NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS payment_push_events (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        app_id TEXT NOT NULL DEFAULT '',
        accepted INTEGER NOT NULL DEFAULT 0 CHECK (accepted IN (0, 1)),
        reason TEXT NOT NULL DEFAULT '',
        raw_summary TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_ppe_company_created ON payment_push_events(company_id, created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS verified_push_payments (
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
      )`,
      `CREATE INDEX IF NOT EXISTS idx_vpp_company_received ON verified_push_payments(company_id, received_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_vpp_company_dedup ON verified_push_payments(company_id, dedup_key, received_at DESC)`,
    ];
    for (const sql of ddl) await db.prepare(sql).run();
    _pushSchemaChecked.add(cacheKey);
  } catch {
    // non-fatal
  }
}

const cleanStr = (v, max = 200) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function isWithinWorkHoursLima(cfg, nowEpoch = epoch()) {
  if (!cfg || !Number(cfg.require_work_hours)) return true;
  // America/Lima is fixed UTC-5 (no DST)
  const limaDate = new Date((Number(nowEpoch) - 5 * 3600) * 1000);
  const day = limaDate.getUTCDay(); // 0=Dom..6=Sáb
  const hh = String(limaDate.getUTCHours()).padStart(2, "0");
  const mm = String(limaDate.getUTCMinutes()).padStart(2, "0");
  const hhmm = `${hh}:${mm}`;

  let workDays = [1, 2, 3, 4, 5, 6];
  try {
    const parsed = JSON.parse(cfg.work_days_json || "[1,2,3,4,5,6]");
    if (Array.isArray(parsed)) workDays = parsed.map(Number);
  } catch {}
  if (!workDays.includes(day)) return false;

  const start = String(cfg.work_start_hhmm || "09:00").slice(0, 5);
  const end = String(cfg.work_end_hhmm || "21:00").slice(0, 5);
  if (start <= end) {
    return hhmm >= start && hhmm <= end;
  }
  // Overnight shift (e.g. 20:00 -> 04:00)
  return hhmm >= start || hhmm <= end;
}

export function parseBankPushNotification({ package_name = "", app_id = "", title = "", text = "" }) {
  const pkg = cleanStr(package_name, 140).toLowerCase();
  const explicitApp = cleanStr(app_id, 40).toLowerCase();
  const rawTitle = cleanStr(title, 180);
  const rawText = cleanStr(text, 500);
  const combined = `${rawTitle} ${rawText}`.trim();

  let bank = PACKAGE_TO_BANK.get(pkg) || ID_TO_BANK.get(explicitApp) || null;
  if (!bank) {
    const low = combined.toLowerCase();
    if (low.includes("yape")) bank = ID_TO_BANK.get("yape");
    else if (low.includes("interbank")) bank = ID_TO_BANK.get("interbank");
    else if (low.includes("bbva") || low.includes("lukita")) bank = ID_TO_BANK.get("bbva");
    else if (low.includes("scotiabank")) bank = ID_TO_BANK.get("scotiabank");
    else if (low.includes("bcp")) bank = ID_TO_BANK.get("bcp");
  }
  if (!bank) return { ok: false, reason: "unsupported_app" };

  // Reject outgoing payments or marketing promos
  const lowBody = combined.toLowerCase();
  if (
    /\b(enviaste|yapeaste|plineaste|transferiste|pagaste|retiraste|compraste)\b/.test(lowBody) &&
    !/\b(recibiste|te envi[oó]|te yape[oó]|te pline[oó]|te transfiri[oó]|abono)\b/.test(lowBody)
  ) {
    return { ok: false, reason: "outgoing_or_non_income" };
  }
  const hasPromoKeyword =
    /\b(bono|sorteo|ganaste|promoci[oó]n|cup[oó]n|cashback|descuento|participa|premio)\b/i.test(combined);
  const hasExplicitMonetaryConfirmation =
    /(?:\bte\s+(?:envi[oó]|yape[oó]|pline[oó]|transfiri[oó]|yapearon|plinearon)\b|\brecibiste\s+(?:un\s+pago|una\s+transferencia|un\s+yapeo?|un\s+plin|S\/))/i.test(combined) &&
    /(?:S\/\.?\s*[\d,]+(?:\.\d{1,2})?|[\d,]+(?:\.\d{1,2})?\s*soles\b)/i.test(combined);
  if (hasPromoKeyword && !hasExplicitMonetaryConfirmation) {
    return { ok: false, reason: "promo_or_marketing" };
  }

  // Extract amount in Soles (S/ 180.00, S/120, S/. 45.50, S/ 1,250.50, or "120.00 soles")
  const amtMatch =
    combined.match(/S\/\.?\s*([\d,]+(?:\.\d{1,2})?)/i) ||
    combined.match(/([\d,]+(?:\.\d{1,2})?)\s*soles\b/i);
  if (!amtMatch) return { ok: false, reason: "no_amount_found" };
  const amountNum = Number(amtMatch[1].replace(/,/g, ""));
  if (!Number.isFinite(amountNum) || amountNum <= 0 || amountNum > 500000) {
    return { ok: false, reason: "invalid_amount" };
  }
  const amountCents = Math.round(amountNum * 100);

  // Extract 3-digit Yape security code if present
  let securityCode = "";
  const codeMatch = combined.match(/(?:c[oó]d(?:igo)?\.?\s*(?:de\s*)?seguridad\s*(?:es)?\s*:?\s*|clave\s*:?\s*)(\d{3})\b/i);
  if (codeMatch) securityCode = codeMatch[1];

  // Extract sender name across real Yape / Plin / BBVA / Interbank / BCP / Scotiabank templates
  let senderName = "";
  const m1 = combined.match(/(?:¡?Yape!?\s*)?([A-ZÁÉÍÓÚÑa-záéíóúñ][A-ZÁÉÍÓÚÑa-záéíóúñ\s\.]{1,65}?)\s+te\s+(?:envi[oó]|yape[oó]|pline[oó]|transfiri[oó])/i);
  const m2 = combined.match(/remitente\s*:\s*([A-ZÁÉÍÓÚÑa-záéíóúñ][A-ZÁÉÍÓÚÑa-záéíóúñ\s\.]{1,65}?)(?:\s+(?:con\s+plin|en\s+tu|por\s+S\/|el\s+)|\s*[\.\n]|$)/i);
  const m3 = combined.match(/(?:recibiste|yapeo|yapearon|plinearon|abono|plin|transferencia|pago)[^A-Za-zÁÉÍÓÚÑ]*.*?\bde\s+([A-ZÁÉÍÓÚÑa-záéíóúñ][A-ZÁÉÍÓÚÑa-záéíóúñ\s\.]{1,65}?)(?:\s+(?:con\s+plin|en\s+tu|por\s+S\/|el\s+)|\s*\.\s*|\s*$)/i);
  const rawSender = (m1 && m1[1]) || (m2 && m2[1]) || (m3 && m3[1]) || "";
  if (rawSender) {
    senderName = cleanStr(
      rawSender.replace(/\s+(?:con\s+plin|en\s+tu\s+cuenta|por\s+yape)$/i, ""),
      90,
    );
  } else {
    senderName = "Cliente verificado";
  }

  return {
    ok: true,
    app_id: bank.id,
    app_label: bank.label,
    app_badge: bank.badge,
    package_name: pkg || bank.packages[0],
    amount_cents: amountCents,
    sender_name: senderName,
    security_code: securityCode,
    raw_title: rawTitle,
    raw_message: rawText,
  };
}

async function ensureCompanyPushConfig(db, companyId) {
  const cid = companyOf(companyId);
  let row = await first(db, "SELECT * FROM payment_push_config WHERE company_id = ?", cid);
  if (!row) {
    const token = "FXP-" + random(16);
    const now = epoch();
    await db
      .prepare(
        `INSERT INTO payment_push_config(company_id,enabled,paused,webhook_token,work_days_json,work_start_hhmm,work_end_hhmm,require_work_hours,allowed_apps_json,updated_at)
         VALUES(?,0,0,?,'[1,2,3,4,5,6]','09:00','21:00',1,'["yape","interbank","bbva","bcp","scotiabank"]',?)`,
      )
      .bind(cid, token, now)
      .run();
    row = await first(db, "SELECT * FROM payment_push_config WHERE company_id = ?", cid);
  }
  return row;
}

function formatConfigForOwner(env, row, recentEvents = []) {
  const origin = env.APP_ORIGIN || "https://stock.comunidadfortaleza.com";
  const webhookUrl = `${origin}/api/webhooks/payment-push`;
  const pairPayload = JSON.stringify({
    url: webhookUrl,
    token: row.webhook_token,
    company_id: row.company_id,
    work_start: row.work_start_hhmm,
    work_end: row.work_end_hhmm,
  });
  let workDays = [1, 2, 3, 4, 5, 6];
  let allowedApps = ["yape", "interbank", "bbva", "bcp", "scotiabank"];
  try { workDays = JSON.parse(row.work_days_json || "[1,2,3,4,5,6]"); } catch {}
  try { allowedApps = JSON.parse(row.allowed_apps_json || '["yape","interbank","bbva","bcp","scotiabank"]'); } catch {}
  return {
    enabled: Boolean(row.enabled),
    paused: Boolean(row.paused),
    webhook_token: row.webhook_token,
    webhook_url: webhookUrl,
    work_days: workDays,
    work_start_hhmm: row.work_start_hhmm,
    work_end_hhmm: row.work_end_hhmm,
    require_work_hours: Boolean(row.require_work_hours),
    allowed_apps: allowedApps,
    default_location_id: row.default_location_id || "",
    is_within_work_hours: isWithinWorkHoursLima(row),
    last_heartbeat_at: row.last_heartbeat_at || null,
    last_device_info: row.last_device_info || "",
    recent_events: recentEvents,
    pair_qr_svg: renderQrSvg(pairPayload, 168),
    supported_apps: SUPPORTED_BANK_APPS,
  };
}

export async function getPaymentPushConfig(env, user) {
  if (user.role !== "owner" && !isSuperAdminUser(user)) fail(403, "Solo el propietario puede ver o vincular la APK de Yape / Bancos.");
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const cid = companyOf(user);
  const [row, events] = await Promise.all([
    ensureCompanyPushConfig(db, cid),
    all(db, "SELECT id,app_id,accepted,reason,raw_summary,created_at FROM payment_push_events WHERE company_id=? ORDER BY created_at DESC LIMIT 10", cid).catch(() => []),
  ]);
  return formatConfigForOwner(env, row, events || []);
}

export async function savePaymentPushConfig(env, user, p = {}) {
  if (user.role !== "owner") fail(403, "Solo el propietario puede configurar el detector de pagos.");
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const cid = companyOf(user);
  if (await hasMultiCompany(db)) {
    const sub = await getCompanySubscription(env, cid);
    assertFeatureUnlocked(sub, "yape_detector", "El Detector Anti-Estafas Yape/Plin con Voz pertenece al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const old = await ensureCompanyPushConfig(db, cid);

  const enabled = p.enabled !== undefined ? (p.enabled ? 1 : 0) : old.enabled;
  const paused = p.paused !== undefined ? (p.paused ? 1 : 0) : old.paused;
  const requireWorkHours = p.require_work_hours !== undefined ? (p.require_work_hours ? 1 : 0) : old.require_work_hours;
  const start = /^\d{2}:\d{2}$/.test(String(p.work_start_hhmm || "")) ? String(p.work_start_hhmm) : old.work_start_hhmm;
  const end = /^\d{2}:\d{2}$/.test(String(p.work_end_hhmm || "")) ? String(p.work_end_hhmm) : old.work_end_hhmm;

  let workDays = null;
  if (Array.isArray(p.work_days)) {
    workDays = [...new Set(p.work_days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  }
  const workDaysJson = workDays ? JSON.stringify(workDays) : old.work_days_json;

  let allowedApps = null;
  if (Array.isArray(p.allowed_apps)) {
    const valid = p.allowed_apps.map((x) => String(x).toLowerCase()).filter((x) => ID_TO_BANK.has(x));
    if (valid.length) allowedApps = [...new Set(valid)];
  }
  const allowedAppsJson = allowedApps ? JSON.stringify(allowedApps) : old.allowed_apps_json;
  const token = p.regenerate_token ? "FXP-" + random(16) : old.webhook_token;
  const defaultLocId = p.default_location_id !== undefined ? (cleanStr(p.default_location_id, 80) || null) : old.default_location_id;
  const now = epoch();

  await mutate(
    env,
    user,
    "payment_push.config.update",
    "payment_push_config",
    cid,
    { enabled: old.enabled, paused: old.paused, work_start_hhmm: old.work_start_hhmm, work_end_hhmm: old.work_end_hhmm },
    { enabled, paused, work_start_hhmm: start, work_end_hhmm: end, regenerate_token: Boolean(p.regenerate_token) },
    [
      db.prepare(
        `UPDATE payment_push_config
         SET enabled=?, paused=?, webhook_token=?, work_days_json=?, work_start_hhmm=?, work_end_hhmm=?,
             require_work_hours=?, allowed_apps_json=?, default_location_id=?, updated_at=?
         WHERE company_id=?`,
      ).bind(enabled, paused, token, workDaysJson, start, end, requireWorkHours, allowedAppsJson, defaultLocId, now, cid),
    ],
  );

  const updated = await first(db, "SELECT * FROM payment_push_config WHERE company_id = ?", cid);
  return {
    message: p.regenerate_token
      ? "Nuevo token de vinculación generado. Escanea el QR nuevamente en la APK del dueño."
      : "Configuración del Detector Anti-Estafas guardada.",
    config: formatConfigForOwner(env, updated),
  };
}

async function resolveLocationByGps(db, companyId, lat, lng, fallbackLocId = null) {
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const locs = mc
    ? await all(db, "SELECT id, COALESCE(display_name, name) AS name, lat, lng, geofence_radius_m FROM locations WHERE active=1 AND company_id=?", cid)
    : await all(db, "SELECT id, name, lat, lng, geofence_radius_m FROM locations WHERE active=1");

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    let best = null;
    for (const loc of locs || []) {
      if (loc.lat === null || loc.lat === undefined || loc.lng === null || loc.lng === undefined) continue;
      const dist = haversineMeters(lat, lng, Number(loc.lat), Number(loc.lng));
      const radius = Number(loc.geofence_radius_m || 150);
      if (dist <= radius && (!best || dist < best.distance)) {
        best = { id: loc.id, name: loc.name, distance: dist };
      }
    }
    if (best) return best;
  }

  if (fallbackLocId) {
    const fb = (locs || []).find((l) => l.id === fallbackLocId);
    if (fb) return { id: fb.id, name: fb.name, distance: null };
  }
  return { id: null, name: "", distance: null };
}

async function logPushEvent(db, cid, appId, accepted, reason, rawSummary, ts) {
  try {
    await db
      .prepare("INSERT INTO payment_push_events(id,company_id,app_id,accepted,reason,raw_summary,created_at) VALUES(?,?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), cid, cleanStr(appId, 40), accepted ? 1 : 0, cleanStr(reason, 60), cleanStr(rawSummary, 120), ts)
      .run();
  } catch {}
}

export async function recordPaymentPushHeartbeat(env, request, body = {}) {
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const token = cleanStr(request.headers.get("X-FLEXQR-TOKEN") || body.token, 120);
  if (!token) fail(401, "Token de vinculación FLEXQR requerido.");
  const cfg = await first(db, "SELECT company_id,enabled,paused FROM payment_push_config WHERE webhook_token = ? LIMIT 1", token);
  if (!cfg) fail(401, "Token de vinculación inválido o revocado.");
  const nowTs = epoch();
  const deviceInfo = cleanStr(body.device || body.app_version || "Android APK", 120);
  await db
    .prepare("UPDATE payment_push_config SET last_heartbeat_at=?, last_device_info=? WHERE company_id=?")
    .bind(nowTs, deviceInfo, cfg.company_id)
    .run();
  return {
    ok: true,
    enabled: Boolean(cfg.enabled),
    paused: Boolean(cfg.paused),
    server_time: nowTs,
  };
}

export async function ingestPaymentPushWebhook(env, request, body = {}) {
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const token = cleanStr(request.headers.get("X-FLEXQR-TOKEN") || body.token, 120);
  if (!token) fail(401, "Token de vinculación FLEXQR requerido.");

  const cfg = await first(db, "SELECT * FROM payment_push_config WHERE webhook_token = ? LIMIT 1", token);
  if (!cfg) fail(401, "Token de vinculación inválido o revocado.");
  const rawSummary = cleanStr(`${body.title || ""} ${body.text || body.message || ""}`, 120);
  const isUnitTest =
    env?.ALLOW_TEST_EPOCH === "1" ||
    env?.SUNAT_MOCK === "1" ||
    (typeof process !== "undefined" && Boolean(process.env?.NODE_TEST_CONTEXT));
  const isProdOrigin = String(env?.APP_ORIGIN || "").includes("comunidadfortaleza.com");
  const nowTs = (isUnitTest || !isProdOrigin) && Number.isInteger(body.test_epoch) ? body.test_epoch : epoch();
  await db.prepare("UPDATE payment_push_config SET last_heartbeat_at=? WHERE company_id=?").bind(nowTs, cfg.company_id).run().catch(() => {});

  if (!cfg.enabled) {
    await logPushEvent(db, cfg.company_id, body.app_id || "", false, "verifier_disabled", rawSummary, nowTs);
    return { ok: true, accepted: false, reason: "verifier_disabled" };
  }
  if (cfg.paused) {
    await logPushEvent(db, cfg.company_id, body.app_id || "", false, "verifier_paused", rawSummary, nowTs);
    return { ok: true, accepted: false, reason: "verifier_paused" };
  }

  if (!isWithinWorkHoursLima(cfg, nowTs)) {
    await logPushEvent(db, cfg.company_id, body.app_id || "", false, "outside_work_hours", rawSummary, nowTs);
    return { ok: true, accepted: false, reason: "outside_work_hours" };
  }

  const parsed = parseBankPushNotification({
    package_name: body.package_name || body.pkg || "",
    app_id: body.app_id || "",
    title: body.title || "",
    text: body.text || body.message || "",
  });
  if (!parsed.ok) {
    await logPushEvent(db, cfg.company_id, body.package_name || "", false, parsed.reason, rawSummary, nowTs);
    return { ok: true, accepted: false, reason: parsed.reason };
  }

  let allowedApps = ["yape", "interbank", "bbva", "bcp", "scotiabank"];
  try { allowedApps = JSON.parse(cfg.allowed_apps_json || "[]"); } catch {}
  if (!allowedApps.includes(parsed.app_id)) {
    await logPushEvent(db, cfg.company_id, parsed.app_id, false, "app_not_enabled", rawSummary, nowTs);
    return { ok: true, accepted: false, reason: "app_not_enabled" };
  }

  const dedupKey = `${parsed.app_id}:${parsed.amount_cents}:${parsed.sender_name.toLowerCase()}:${parsed.security_code}`;
  const recentDup = await first(
    db,
    "SELECT id FROM verified_push_payments WHERE company_id=? AND dedup_key=? AND received_at>=? LIMIT 1",
    cfg.company_id,
    dedupKey,
    nowTs - 90,
  );
  if (recentDup) {
    return { ok: true, accepted: true, duplicate: true, id: recentDup.id };
  }

  const devLat = body.lat !== undefined && body.lat !== null && body.lat !== "" ? Number(body.lat) : null;
  const devLng = body.lng !== undefined && body.lng !== null && body.lng !== "" ? Number(body.lng) : null;
  const locMatch = await resolveLocationByGps(db, cfg.company_id, devLat, devLng, cleanStr(body.location_id, 80) || cfg.default_location_id);

  const id = crypto.randomUUID();
  const insertRes = await db
    .prepare(
      `INSERT INTO verified_push_payments(
        id, company_id, location_id, location_name, app_id, app_label, package_name,
        amount_cents, sender_name, security_code, raw_title, raw_message, dedup_key,
        device_lat, device_lng, gps_distance_m, is_test, status, received_at
      )
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,'unclaimed',?
      WHERE NOT EXISTS (
        SELECT 1 FROM verified_push_payments
        WHERE company_id=? AND dedup_key=? AND received_at>=?
      )`,
    )
    .bind(
      id,
      cfg.company_id,
      locMatch.id,
      locMatch.name,
      parsed.app_id,
      parsed.app_label,
      parsed.package_name,
      parsed.amount_cents,
      parsed.sender_name,
      parsed.security_code,
      parsed.raw_title,
      parsed.raw_message,
      dedupKey,
      Number.isFinite(devLat) ? devLat : null,
      Number.isFinite(devLng) ? devLng : null,
      locMatch.distance,
      nowTs,
      cfg.company_id,
      dedupKey,
      nowTs - 90,
    )
    .run();

  if (!insertRes?.meta?.changes) {
    const dupRow = await first(
      db,
      "SELECT id FROM verified_push_payments WHERE company_id=? AND dedup_key=? AND received_at>=? ORDER BY received_at DESC LIMIT 1",
      cfg.company_id,
      dedupKey,
      nowTs - 90,
    );
    return { ok: true, accepted: true, duplicate: true, id: dupRow?.id || null };
  }

  await logPushEvent(db, cfg.company_id, parsed.app_id, true, "accepted", `${parsed.sender_name} · S/ ${(parsed.amount_cents / 100).toFixed(2)}`, nowTs);

  return {
    ok: true,
    accepted: true,
    payment: {
      id,
      app_id: parsed.app_id,
      app_label: parsed.app_label,
      amount_cents: parsed.amount_cents,
      sender_name: parsed.sender_name,
      security_code: parsed.security_code,
      location_id: locMatch.id,
      location_name: locMatch.name,
      gps_distance_m: locMatch.distance,
      received_at: nowTs,
    },
  };
}

export async function listPaymentAlerts(env, user, { since = 0, locationId = "" } = {}) {
  if (!["owner", "support", "cashier"].includes(user.role)) {
    fail(403, "Tu rol no tiene acceso a alertas de pagos.");
  }
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const cid = companyOf(user);
  const cfg = await first(db, "SELECT * FROM payment_push_config WHERE company_id = ?", cid);
  const now = epoch();
  const cleanLoc = cleanStr(locationId, 80);
  if (!cfg) {
    return {
      enabled: false,
      paused: false,
      is_within_work_hours: false,
      work_start_hhmm: "09:00",
      work_end_hhmm: "21:00",
      last_heartbeat_at: null,
      location_filter: cleanLoc,
      server_time: now,
      payments: [],
    };
  }
  const minTs = Math.max(Number(since) || 0, now - 43200);
  const rows = cleanLoc
    ? (await all(
        db,
        `SELECT id, location_id, location_name, app_id, app_label, amount_cents, sender_name,
                security_code, gps_distance_m, is_test, status, claimed_by, claimed_location_id,
                claimed_location_name, claimed_order_id, claimed_at, received_at
         FROM verified_push_payments
         WHERE company_id = ? AND received_at > ? AND status <> 'dismissed'
           AND (location_id IS NULL OR location_id = '' OR location_id = ?)
         ORDER BY received_at DESC
         LIMIT 50`,
        cid,
        minTs,
        cleanLoc,
      )) || []
    : (await all(
        db,
        `SELECT id, location_id, location_name, app_id, app_label, amount_cents, sender_name,
                security_code, gps_distance_m, is_test, status, claimed_by, claimed_location_id,
                claimed_location_name, claimed_order_id, claimed_at, received_at
         FROM verified_push_payments
         WHERE company_id = ? AND received_at > ? AND status <> 'dismissed'
         ORDER BY received_at DESC
         LIMIT 50`,
        cid,
        minTs,
      )) || [];

  return {
    enabled: Boolean(cfg?.enabled),
    paused: Boolean(cfg?.paused),
    is_within_work_hours: cfg ? isWithinWorkHoursLima(cfg) : false,
    work_start_hhmm: cfg?.work_start_hhmm || "09:00",
    work_end_hhmm: cfg?.work_end_hhmm || "21:00",
    last_heartbeat_at: cfg?.last_heartbeat_at || null,
    location_filter: cleanLoc,
    server_time: now,
    payments: rows.map((r) => ({
      ...r,
      app_badge: ID_TO_BANK.get(r.app_id)?.badge || `${String(r.app_label || "PAGO").toUpperCase()} VERÍDICO`,
    })),
  };
}

export async function claimPaymentAlert(env, user, p = {}) {
  if (!["owner", "support", "cashier"].includes(user.role)) {
    fail(403, "Tu rol no puede confirmar alertas de pago.");
  }
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const cid = companyOf(user);
  const id = cleanStr(p.id, 80);
  if (!id) fail(400, "Identificador de pago verídico requerido.");

  const existing = await first(
    db,
    "SELECT * FROM verified_push_payments WHERE id = ? AND company_id = ? LIMIT 1",
    id,
    cid,
  );
  if (!existing) fail(404, "Pago verídico no encontrado.");
  if (existing.status === "claimed") {
    fail(
      409,
      `Este pago ya fue cobrado en ${existing.claimed_location_name || "otra sede"} por ${existing.claimed_by || "un colaborador"}. No puede usarse dos veces.`,
    );
  }
  const orderId = cleanStr(p.order_id, 80) || null;
  if (Number(existing.is_test) === 1) {
    if (orderId || p.for_sale) {
      fail(400, "Este pago es una alerta de PRUEBA y no puede usarse para cobrar una venta real.");
    }
    await db
      .prepare("UPDATE verified_push_payments SET status='dismissed' WHERE id=? AND company_id=?")
      .bind(id, cid)
      .run();
    return { ok: true, dismissed: true, message: "Alerta de prueba descartada." };
  }
  const now = epoch();
  if (now - Number(existing.received_at) > 43200) {
    fail(409, "Este pago tiene más de 12 horas y expiró para cobro rápido en POS.");
  }

  const mc = await hasMultiCompany(db);
  const locId = cleanStr(p.location_id, 80) || existing.location_id || "location-main";
  const locRow = mc
    ? await first(db, "SELECT COALESCE(display_name, name) AS name FROM locations WHERE id=? AND company_id=?", locId, cid)
    : await first(db, "SELECT name FROM locations WHERE id=?", locId);
  const locName = locRow?.name || "Sede principal";

  const res = await db
    .prepare(
      `UPDATE verified_push_payments
       SET status='claimed', claimed_by=?, claimed_location_id=?, claimed_location_name=?, claimed_order_id=?, claimed_at=?
       WHERE id=? AND company_id=? AND status='unclaimed'`,
    )
    .bind(user.email, locId, locName, orderId, now, id, cid)
    .run();

  if (!res?.meta?.changes) {
    const fresh = await first(db, "SELECT claimed_location_name, claimed_by FROM verified_push_payments WHERE id=?", id);
    fail(409, `Este pago ya fue cobrado en ${fresh?.claimed_location_name || "otra sede"}.`);
  }

  return {
    ok: true,
    message: `Pago verídico asignado a ${locName}`,
    claimed_location_name: locName,
    claimed_at: now,
  };
}

export async function sendTestPaymentAlert(env, user, p = {}) {
  if (user.role !== "owner") fail(403, "Solo el propietario puede enviar alertas de prueba.");
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const cid = companyOf(user);
  if (await hasMultiCompany(db)) {
    const sub = await getCompanySubscription(env, cid);
    assertFeatureUnlocked(sub, "yape_detector", "El Detector Anti-Estafas Yape/Plin con Voz pertenece al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const appId = ID_TO_BANK.has(String(p.app_id || "").toLowerCase()) ? String(p.app_id).toLowerCase() : "yape";
  const bank = ID_TO_BANK.get(appId);
  const amountCents = Number.isInteger(Number(p.amount_cents)) && Number(p.amount_cents) > 0 ? Number(p.amount_cents) : 12000;
  const sender = cleanStr(p.sender_name || "María Pérez (Prueba)", 90);
  const secCode = String(Math.floor(100 + Math.random() * 900));
  const mc = await hasMultiCompany(db);
  const locId = cleanStr(p.location_id, 80) || null;
  const locRow = locId
    ? mc
      ? await first(db, "SELECT id, COALESCE(display_name, name) AS name FROM locations WHERE id=? AND company_id=?", locId, cid)
      : await first(db, "SELECT id, name FROM locations WHERE id=?", locId)
    : null;
  const now = epoch();
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO verified_push_payments(
        id, company_id, location_id, location_name, app_id, app_label, package_name,
        amount_cents, sender_name, security_code, raw_title, raw_message, dedup_key,
        is_test, status, received_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,'unclaimed',?)`,
    )
    .bind(
      id,
      cid,
      locRow?.id || null,
      locRow?.name || "",
      bank.id,
      bank.label,
      bank.packages[0],
      amountCents,
      sender,
      secCode,
      `${bank.label} · Prueba FLEXQR`,
      `${sender} te envió un pago por S/ ${(amountCents / 100).toFixed(2)}. El cód. de seguridad es: ${secCode}`,
      `test:${id}`,
      now,
    )
    .run();

  return {
    ok: true,
    message: `Alerta de prueba ${bank.badge} (S/ ${(amountCents / 100).toFixed(2)}) enviada a tu equipo.`,
    payment: {
      id,
      app_id: bank.id,
      app_label: bank.label,
      app_badge: bank.badge,
      amount_cents: amountCents,
      sender_name: sender,
      security_code: secCode,
      location_id: locRow?.id || null,
      location_name: locRow?.name || "",
      is_test: 1,
      status: "unclaimed",
      received_at: now,
    },
  };
}

export async function renderApkPairPageHtml(env, user, requestedCompanyId = "") {
  const escHtml = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  if (!user || (user.role !== "owner" && !isSuperAdminUser(user))) {
    return {
      status: 403,
      html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FLEXQR · Solo Propietario</title><style>body{font-family:system-ui,-apple-system,sans-serif;background:#f4f7f7;color:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px}.card{background:#fff;border-radius:16px;padding:24px;max-width:440px;width:100%;box-shadow:0 12px 30px rgba(0,0,0,.08);text-align:center;border:1px solid #e2ecea}.btn{display:block;width:100%;box-sizing:border-box;margin-top:12px;background:#0a6d62;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700}.btn-alt{background:#eef4f3;color:#0f2421}</style></head><body><div class="card"><h2>No estás registrado como dueño de este negocio</h2><p>Iniciaste sesión con <strong>${escHtml(user?.email || "otra cuenta")}</strong>, pero solo la cuenta Gmail del propietario puede vincular la APK detectora de Yape y Bancos.</p><a class="btn" href="/conectar-apk?cambiar_cuenta=1">Cambiar cuenta Gmail</a><a class="btn btn-alt" href="/panel">Volver a FLEXQR</a></div></body></html>`,
    };
  }
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);

  // List accessible companies where user is owner (or all active companies for super-admin)
  let accessibleCompanies = [];
  try {
    const isSuper = user.id === "owner-initial" || String(user.email || "").toLowerCase() === "fabrizziopelaez91@gmail.com";
    accessibleCompanies = isSuper
      ? (await all(db, "SELECT id, name FROM companies WHERE active=1 ORDER BY name")) || []
      : (await all(
          db,
          `SELECT DISTINCT c.id, c.name FROM companies c
           LEFT JOIN company_memberships cm ON cm.company_id = c.id AND cm.user_id = ?
           WHERE c.active=1 AND (c.id = ? OR (cm.role = 'owner' AND cm.active = 1))
           ORDER BY c.name`,
          user.id,
          companyOf(user),
        )) || [];
  } catch {
    accessibleCompanies = [];
  }

  const reqCid = cleanStr(requestedCompanyId, 80);
  const pickedCompany =
    (reqCid && accessibleCompanies.find((c) => c.id === reqCid)) ||
    accessibleCompanies.find((c) => c.id === companyOf(user)) ||
    accessibleCompanies[0] || { id: companyOf(user), name: "Mi Negocio FLEXQR" };

  const cid = pickedCompany.id;
  const companyName = pickedCompany.name || "Mi Negocio FLEXQR";

  let row = await ensureCompanyPushConfig(db, cid);
  if (!row.enabled) {
    await db
      .prepare("UPDATE payment_push_config SET enabled=1, updated_at=? WHERE company_id=?")
      .bind(epoch(), cid)
      .run();
    row = await first(db, "SELECT * FROM payment_push_config WHERE company_id = ?", cid);
  }
  const origin = env.APP_ORIGIN || "https://stock.comunidadfortaleza.com";
  const webhookUrl = `${origin}/api/webhooks/payment-push`;
  const deepLink =
    `flexqr://pair?url=${encodeURIComponent(webhookUrl)}` +
    `&token=${encodeURIComponent(row.webhook_token)}` +
    `&email=${encodeURIComponent(user.email || "")}` +
    `&company=${encodeURIComponent(companyName)}`;

  const companySelectorHtml =
    accessibleCompanies.length > 1
      ? `<div class="field-box"><label for="apk-company-select">Negocio a vincular en la APK:</label><select id="apk-company-select">${accessibleCompanies
          .map((c) => `<option value="${escHtml(c.id)}" ${c.id === cid ? "selected" : ""}>${escHtml(c.name)}</option>`)
          .join("")}</select></div>`
      : "";

  return {
    status: 200,
    html: `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>FLEXQR · Conectar APK del Dueño</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f2f7f6;color:#102320;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px}
    .card{background:#fff;border-radius:18px;padding:26px 22px;max-width:460px;width:100%;box-shadow:0 16px 40px rgba(8,46,41,.10);text-align:center;border:1px solid #d9ebe7}
    .pill{display:inline-block;background:#e6f6f2;color:#0a6d62;font-weight:800;font-size:12px;padding:5px 12px;border-radius:999px;margin-bottom:10px}
    h1{font-size:21px;margin:0 0 8px}
    p{font-size:14px;color:#465a56;line-height:1.45;margin:0 0 14px}
    .acct-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f6fbfa;border:1px solid #d8ebe6;border-radius:11px;padding:10px 12px;margin-bottom:14px;text-align:left;font-size:13px}
    .acct-bar strong{display:block;color:#0f2421;font-size:13px}
    .acct-bar a{color:#0a6d62;font-weight:700;text-decoration:none;white-space:nowrap;font-size:12px;padding:6px 10px;border-radius:8px;background:#e6f6f2}
    .field-box{text-align:left;margin-bottom:14px}
    .field-box label{display:block;font-size:12px;font-weight:700;color:#3d5450;margin-bottom:5px}
    .field-box select{width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #c5ddd7;font-size:14px;background:#fff;color:#0f2421;font-weight:600}
    .btn{display:block;width:100%;box-sizing:border-box;background:#0a6d62;color:#fff;text-decoration:none;padding:14px 18px;border-radius:12px;font-weight:800;font-size:15px;border:0;cursor:pointer}
    .btn:hover{background:#085950}
    .btn-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
    .btn-alt{flex:1 1 140px;background:#eef5f3;color:#0f2421;text-decoration:none;padding:10px 12px;border-radius:10px;font-weight:700;font-size:13px;border:1px solid #d2e4df;cursor:pointer;box-sizing:border-box}
    .apk-status{margin-top:12px;padding:11px 13px;border-radius:10px;font-size:13px;line-height:1.45;text-align:left}
    .apk-status.is-info{background:#e8f4fd;color:#0c4a6e;border:1px solid #bae6fd}
    .apk-status.is-warn{background:#fff8eb;color:#7c2d12;border:1px solid #fed7aa}
    .apk-status code{background:rgba(0,0,0,.06);padding:1px 5px;border-radius:4px;font-size:12px}
    .sec{display:inline-block;margin-top:14px;color:#0a6d62;font-size:13px;font-weight:600;text-decoration:none}
  </style>
</head>
<body>
  <div class="card">
    <div class="pill">CUENTA VERIFICADA DE DUEÑO</div>
    <h1>Conectar tu APK de FLEXQR</h1>
    <div class="acct-bar">
      <div><small style="color:#5c726e;">Sesión activa</small><strong>${escHtml(user.email || "")}</strong></div>
      <a href="/conectar-apk?cambiar_cuenta=1">Cambiar cuenta</a>
    </div>
    ${companySelectorHtml}
    <p>Se vinculará <strong>${escHtml(companyName)}</strong>. No tienes que configurar horarios ni GPS en la APK: todo se controla desde FLEXQR Web.</p>
    <a class="btn" id="btn-open-apk" href="${escHtml(deepLink)}" data-deeplink="${escHtml(deepLink)}">Abrir APK de FLEXQR ahora</a>
    <div id="apk-open-status" class="apk-status" hidden></div>
    <div style="margin-top:12px;padding:10px 12px;background:#f7fbfa;border:1px dashed #b9dbd3;border-radius:10px;text-align:left;font-size:12px;color:#39524d;line-height:1.45;">
      <strong>¿Usas Android 13, 14 o 15?</strong> Si el permiso de notificaciones sale gris («Ajustes restringidos»), toca primero esa opción, luego entra a <em>Ajustes &gt; Apps &gt; FLEXQR Detector Pagos &gt; menú ⋮ &gt; Permitir ajustes restringidos</em>.
    </div>
    <div class="btn-row">
      <a class="btn-alt" href="/descargar-apk">Descargar APK (FLEXQR-Detector-Pagos.apk)</a>
      <button type="button" class="btn-alt" id="btn-copy-apk-link">Copiar enlace para mi Android</button>
      <a class="btn-alt" href="/conectar-apk?cambiar_cuenta=1">Usar otro Gmail</a>
    </div>
    <a class="sec" href="/panel">Volver al panel web de FLEXQR</a>
  </div>
  <script src="/conectar-apk.js" defer></script>
</body>
</html>`,
  };
}

export async function searchOpenStreetMap(q = "") {
  const query = cleanStr(q, 140);
  if (query.length < 3) return { results: [] };
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=pe&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "FLEXQR-StockManager/1.0 (https://stock.comunidadfortaleza.com)",
      "Accept-Language": "es-PE,es;q=0.9",
    },
  });
  if (!res.ok) return { results: [] };
  const rows = await res.json();
  if (!Array.isArray(rows)) return { results: [] };
  return {
    results: rows
      .map((r) => ({
        display_name: cleanStr(r.display_name, 200),
        lat: Number(r.lat),
        lng: Number(r.lon),
        district: cleanStr(r.address?.suburb || r.address?.city_district || r.address?.town || r.address?.city || "", 80),
        road: cleanStr(r.address?.road || r.name || "", 100),
      }))
      .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng)),
  };
}

export async function reverseOpenStreetMap(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return { display_name: "" };
  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(nLat)}&lon=${encodeURIComponent(nLng)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "FLEXQR-StockManager/1.0 (https://stock.comunidadfortaleza.com)",
      "Accept-Language": "es-PE,es;q=0.9",
    },
  });
  if (!res.ok) return { display_name: "" };
  const data = await res.json();
  return {
    display_name: cleanStr(data?.display_name || "", 200),
    district: cleanStr(data?.address?.suburb || data?.address?.city_district || data?.address?.city || "", 80),
  };
}
