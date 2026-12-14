import { assets } from "./assets.mjs";
import { page, SEO_LANDING_PAGES } from "./pages.mjs";
import {
  SESSION_COOKIE,
  CHALLENGE_COOKIE,
  DEFAULT_COMPANY_ID,
  cookie,
  setCookie,
  session,
  challenge,
  googleLogin,
  logout,
  requireAccess,
  sameOrigin,
  safeEqual,
  epoch,
  fail,
  isSuperAdminUser,
} from "./auth.mjs";
import {
  all,
  first,
  products,
  sales,
  cashSession,
  dashboard,
  count,
  archive,
  publishProduct,
  updateProductDetails,
  locations,
  suppliers,
  inventoryLevels,
  saveSupplier,
  saveSupplierRating,
  saveLocation,
  removeProductPhoto,
  createProduct,
  photoDrafts,
  completePhotoDraft,
  sale,
  retryInvoice,
  getInvoiceXml,
  cashAction,
  blindCloseCashByCashier,
  cashSessionReport,
  saveUser,
  saveProductBarcodes,
  deleteProductBarcode,
  lookupBarcode,
  checkProductDuplicates,
  inventoryDuplicatesAudit,
  transferStock,
  productDistribution,
  publicCatalogFeed,
  publicMediaAllowed,
  bootstrap,
  mutate,
  processBackgroundJobs,
  listUserCompanies,
  createCompany,
  updateCompany,
  switchActiveCompany,
  companyUsers,
  hasMultiCompany,
  companyOf,
  resolveCompanyLocationId,
  getOnboardingState,
  saveOnboardingStep,
  importProductsBulk,
  importCustomersBulk,
} from "./db.mjs";
import {
  validateRuc,
  validateDni,
  lookupIdentity,
  getTaxConfig,
  saveTaxConfig,
  testSunatBetaConnection,
  buildSunatStatus,
  validateDirectCertificatePair,
} from "./sunat.mjs";
import {
  buildCulqiStatus,
  saveCulqiConfig,
  testCulqiConnection,
} from "./culqi.mjs";
import {
  listPurchases,
  createPurchase,
  paySupplierPurchase,
  listAdjustments,
  createInventoryAdjustment,
  batchBurstCount,
  listCreditNotes,
  createCreditNoteOrReturn,
  getCreditNoteXml,
  getKardexAndProfitReport,
  listLayaways,
  createLayaway,
  payLayawayInstallment,
  cancelLayaway,
} from "./retail_ops.mjs";
import { renderPublicVoucherHtml, renderPublicLayawayHtml } from "./qr_voucher.mjs";
import {
  PLAN_CATALOG,
  ADDON_CATALOG,
  getCompanySubscription,
  updateCompanySubscriptionByAdmin,
  getSuperAdminSaasOverview,
} from "./plans.mjs";
import {
  renderCitasPageHtml,
  handleCreateAppointment,
  getBookedAppointmentSlots,
  listAppointments,
  updateAppointmentStatus,
  notifyLeadAlert,
} from "./citas.mjs";
import {
  getPaymentPushConfig,
  savePaymentPushConfig,
  ingestPaymentPushWebhook,
  recordPaymentPushHeartbeat,
  listPaymentAlerts,
  claimPaymentAlert,
  sendTestPaymentAlert,
  renderApkPairPageHtml,
  searchOpenStreetMap,
  reverseOpenStreetMap,
} from "./payment_push.mjs";
import {
  PUBLIC_UPDATES,
  CURRENT_PUBLIC_VERSION,
  CURRENT_RELEASE_DATE,
  buildLlmsFullText,
} from "./updates_data.mjs";

const credentialFields = {culqi:["public_key","secret_key"],sunat:["ruc","sol_user","sol_password","certificate_pem","private_key_pem","certificate_password","pse_url"],reniec:["user","password","token"],ruc:["user","password","token"]};
async function credentialStatus(env, companyId = DEFAULT_COMPANY_ID) {
  const cid = companyOf(companyId);
  if (cid === DEFAULT_COMPANY_ID) {
    const rows = await all(
      env.XILIANA_DB,
      "SELECT provider,environment,field,updated_at FROM integration_secrets WHERE provider NOT LIKE '%:%' ORDER BY provider,environment,field",
    );
    return { available: Boolean(env.CREDENTIAL_ENCRYPTION_KEY), fields: rows };
  }
  const prefix = `${cid}:`;
  const rows = await all(
    env.XILIANA_DB,
    "SELECT provider,environment,field,updated_at FROM integration_secrets WHERE provider LIKE ? ORDER BY provider,environment,field",
    `${prefix}%`,
  );
  return {
    available: Boolean(env.CREDENTIAL_ENCRYPTION_KEY),
    fields: (rows || []).map((r) => ({ ...r, provider: String(r.provider || "").slice(prefix.length) })),
  };
}
async function saveCredentials(env,user,p) {
  if(user.role!=="owner") fail(403,"Solo el propietario puede gestionar credenciales.");
  if(!env.CREDENTIAL_ENCRYPTION_KEY) fail(503,"Almacenamiento seguro no configurado.");
  const allowed=credentialFields[p.provider];
  if(!allowed || !["test","live"].includes(p.environment) || !p.values || typeof p.values!=="object" || Array.isArray(p.values)) fail(400,"Configuración inválida.");
  const entries=Object.entries(p.values).filter(([,v])=>v!=="");
  const clearPse = p.provider==="sunat" && p.clear_pse===true;
  if((!entries.length && !clearPse) || entries.some(([k,v])=>!allowed.includes(k)||typeof v!=="string"||v.length>16384)) fail(400,"Revisa los campos ingresados.");
  if(p.provider==="sunat") {
    if(p.values.ruc) {
      const rc = validateRuc(p.values.ruc);
      if(!rc.valid) fail(400, rc.reason);
    }
    if(p.values.certificate_pem || p.values.private_key_pem) {
      await validateDirectCertificatePair(p.values.certificate_pem || "", p.values.private_key_pem || "");
    }
  }
  let bytes; try { bytes=Uint8Array.from(atob(env.CREDENTIAL_ENCRYPTION_KEY), c=>c.charCodeAt(0)); } catch { fail(503,"Almacenamiento seguro no configurado."); }
  if(bytes.length!==32) fail(503,"Almacenamiento seguro no configurado.");
  const key=await crypto.subtle.importKey("raw",bytes,"AES-GCM",false,["encrypt"]);
  const cid=companyOf(user);
  const storedProvider=cid===DEFAULT_COMPANY_ID?p.provider:`${cid}:${p.provider}`;
  const statements=[];
  if(clearPse) {
    statements.push(env.XILIANA_DB.prepare("DELETE FROM integration_secrets WHERE provider=? AND environment=? AND field='pse_url'").bind(storedProvider,p.environment));
  }
  for(const [field,value] of entries){
    const iv=crypto.getRandomValues(new Uint8Array(12)), aad=new TextEncoder().encode(`flexqr:v1:${storedProvider}:${p.environment}:${field}`);
    const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},key,new TextEncoder().encode(value)));
    const b64=(b)=>btoa(String.fromCharCode(...b));
    statements.push(env.XILIANA_DB.prepare("INSERT INTO integration_secrets(provider,environment,field,iv,ciphertext,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(provider,environment,field) DO UPDATE SET iv=excluded.iv,ciphertext=excluded.ciphertext,updated_at=excluded.updated_at").bind(storedProvider,p.environment,field,b64(iv),b64(encrypted),epoch()));
  }
  await mutate(env,user,"integration.credentials.update","integration",p.provider,null,{environment:p.environment,fields:entries.map(([k])=>k),clear_pse:clearPse},statements);
  return {message: p.provider==="sunat" ? "Credenciales directas de SUNAT guardadas y cifradas correctamente." : "Credenciales guardadas de forma segura."};
}
const security = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: https://xilianaboutique.comunidadfortaleza.com https://*.googleusercontent.com https://i.ytimg.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org; connect-src 'self' https://accounts.google.com/gsi/ https://cloudflareinsights.com; frame-src https://accounts.google.com/gsi/ https://www.tiktok.com https://*.tiktok.com https://www.youtube.com https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com; worker-src 'self'; manifest-src 'self';",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=(self)",
  "Strict-Transport-Security": "max-age=31536000",
};
function response(
  body,
  status = 200,
  type = "application/json; charset=utf-8",
  extra = {},
) {
  return new Response(
    type.startsWith("application/json") ? JSON.stringify(body) : body,
    {
      status,
      headers: {
        ...security,
        "Content-Type": type,
        "Cache-Control": "no-store",
        ...extra,
      },
    },
  );
}
const redirect = (path) => response("", 302, "text/plain", { Location: path });
async function body(request, max = 65536) {
  if (Number(request.headers.get("Content-Length") || 0) > max)
    fail(413, "Solicitud demasiado grande.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "Solicitud vacía.");
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      fail(413, "Solicitud demasiado grande.");
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    joined.set(c, offset);
    offset += c.length;
  }
  try {
    const value = JSON.parse(new TextDecoder().decode(joined));
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw Error();
    return value;
  } catch {
    fail(400, "Solicitud JSON inválida.");
  }
}
const PUBLIC_CORS = {
  "Access-Control-Allow-Origin": "https://xilianaboutique.comunidadfortaleza.com",
};
const PUBLIC_FEED_CACHE_CONTROL = "no-cache, no-store, must-revalidate";
const PUBLIC_EDGE_FEED_CACHE_CONTROL =
  "public, max-age=120, s-maxage=120, stale-while-revalidate=300";
const PUBLIC_MEDIA_CACHE_CONTROL = "public, max-age=3600, s-maxage=3600";
const STATIC_ASSET_CACHE_CONTROL =
  "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";
const computeEtag = (text) => {
  const str = String(text ?? "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `W/"${str.length}-${(h >>> 0).toString(36)}"`;
};
const assetEtags = new Map(
  Object.entries(assets).map(([k, v]) => [k, computeEtag(v?.body ?? v?.base64 ?? "")]),
);
const binaryAssetCache = new Map();
function getBinaryAsset(assetKey) {
  const cached = binaryAssetCache.get(assetKey);
  if (cached) return cached;
  const asset = assets[assetKey];
  if (!asset || !asset.base64) return null;
  const bytes = Uint8Array.from(atob(asset.base64), (c) => c.charCodeAt(0));
  const entry = {
    bytes,
    type: asset.type || "application/octet-stream",
    etag: assetEtags.get(assetKey) || computeEtag(asset.base64),
  };
  binaryAssetCache.set(assetKey, entry);
  return entry;
}
const _productImagesTableCache = new WeakMap();
async function hasProductImagesTable(db) {
  if (!db || typeof db !== "object") return false;
  const cacheKey = db._rawDb || db;
  if (_productImagesTableCache.has(cacheKey)) return _productImagesTableCache.get(cacheKey);
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='product_images'")
      .first();
    const ok = Boolean(row?.ok);
    _productImagesTableCache.set(cacheKey, ok);
    return ok;
  } catch {
    return false;
  }
}
function instrumentDb(rawDb, trace) {
  if (!rawDb || typeof rawDb.prepare !== "function") return rawDb;
  const base = rawDb._rawDb || rawDb;
  const wrapStmt = (st) => {
    let current = st;
    const wrapped = {
      bind(...args) {
        current = current.bind(...args);
        return wrapped;
      },
      async first(...args) {
        const t0 = performance.now();
        try {
          return await current.first(...args);
        } finally {
          trace.dbCount++;
          trace.dbMs += performance.now() - t0;
        }
      },
      async all(...args) {
        const t0 = performance.now();
        try {
          return await current.all(...args);
        } finally {
          trace.dbCount++;
          trace.dbMs += performance.now() - t0;
        }
      },
      async run(...args) {
        const t0 = performance.now();
        try {
          return await current.run(...args);
        } finally {
          trace.dbCount++;
          trace.dbMs += performance.now() - t0;
        }
      },
      get _raw() {
        return current;
      },
    };
    return wrapped;
  };
  return {
    _rawDb: base,
    prepare(sql) {
      return wrapStmt(base.prepare(sql));
    },
    async batch(statements) {
      const t0 = performance.now();
      try {
        return await base.batch(statements.map((s) => (s && s._raw ? s._raw : s)));
      } finally {
        trace.dbCount += 1;
        trace.dbMs += performance.now() - t0;
      }
    },
    ...(typeof base.exec === "function" ? { exec: (...args) => base.exec(...args) } : {}),
    ...(typeof base.dump === "function" ? { dump: (...args) => base.dump(...args) } : {}),
  };
}
const parsePageParams = (url, maxLimit = 500) => {
  const rawLimit = url.searchParams.get("limit");
  const rawOffset = url.searchParams.get("offset");
  const limit = rawLimit !== null && /^\d+$/.test(rawLimit)
    ? Math.min(maxLimit, Math.max(1, Number(rawLimit)))
    : null;
  const offset = rawOffset !== null && /^\d+$/.test(rawOffset)
    ? Math.max(0, Number(rawOffset))
    : 0;
  return { limit, offset };
};
function attachTrace(resp, trace, method, path) {
  if (!resp || !trace) return resp;
  const totalMs = Math.max(0, performance.now() - trace.startedAt);
  const dbMs = Math.max(0, trace.dbMs);
  if (totalMs > 250 || dbMs > 100 || trace.dbCount > 15) {
    console.log(
      JSON.stringify({
        event: "slow_request",
        trace_id: trace.id,
        method,
        path,
        status: resp.status,
        total_ms: Math.round(totalMs * 10) / 10,
        db_ms: Math.round(dbMs * 10) / 10,
        db_queries: trace.dbCount,
      }),
    );
  }
  try {
    const out = new Response(resp.body, resp);
    out.headers.set(
      "Server-Timing",
      `app;dur=${totalMs.toFixed(1)}, db;dur=${dbMs.toFixed(1)};desc="queries=${trace.dbCount}"`,
    );
    out.headers.set("X-Trace-Id", trace.id);
    return out;
  } catch {
    return resp;
  }
}
const CATALOG_MUTATION_PATHS = new Set([
  "/api/locations",
  "/api/products",
  "/api/products/details",
  "/api/products/images/delete",
  "/api/products/barcodes",
  "/api/products/barcodes/delete",
  "/api/product-drafts/complete",
  "/api/products/archive",
  "/api/products/publication",
  "/api/inventory/count",
  "/api/inventory/burst-count",
  "/api/inventory/adjustments",
  "/api/inventory/transfer",
  "/api/purchases",
  "/api/import/products",
  "/api/sales",
  "/api/sales/credit-note",
  "/api/layaways",
  "/api/layaways/pay",
  "/api/layaways/cancel",
]);
const getEdgeCache = () =>
  typeof caches !== "undefined" && caches?.default ? caches.default : null;
function putEdgeCache(cache, cacheKey, resp, ctx) {
  if (!cache) return Promise.resolve();
  const job = cache.put(cacheKey, resp.clone()).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(job);
    return Promise.resolve();
  }
  return job;
}
function clientFeedResponse(src) {
  const headers = new Headers(src.headers);
  headers.set("Cache-Control", PUBLIC_FEED_CACHE_CONTROL);
  headers.delete("CDN-Cache-Control");
  return new Response(src.body, { status: src.status, headers });
}
async function serveCachedPublicJson(path, env, ctx, producer) {
  const cache = getEdgeCache();
  const cacheKey = new Request(env.APP_ORIGIN + path + "?_ec=3", { method: "GET" });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return clientFeedResponse(cached);
  }
  const edgeResp = response(await producer(), 200, undefined, {
    ...PUBLIC_CORS,
    "Cache-Control": PUBLIC_EDGE_FEED_CACHE_CONTROL,
    "CDN-Cache-Control": "public, max-age=120, stale-while-revalidate=300",
  });
  if (cache && ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(cache.put(cacheKey, edgeResp.clone()));
  } else if (cache) {
    await cache.put(cacheKey, edgeResp.clone());
  }
  return clientFeedResponse(edgeResp);
}
function purgePublicCatalogCache(env, ctx) {
  const cache = getEdgeCache();
  if (!cache) return;
  const job = Promise.all([
    cache.delete(new Request(env.APP_ORIGIN + "/public/catalog-feed?_ec=3", { method: "GET" })),
    cache.delete(new Request(env.APP_ORIGIN + "/public/catalog-availability?_ec=3", { method: "GET" })),
  ]).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
}

async function getPendingAppointmentsCount(db) {
  if (!db) return 0;
  try {
    const row = await db
      .prepare("SELECT COUNT(*) AS n FROM business_appointments WHERE COALESCE(status,'pending')='pending'")
      .first();
    return Number(row?.n || 0);
  } catch {
    return 0;
  }
}

function limaDateIso(ts = epoch()) {
  return new Date((ts - 18000) * 1000).toISOString().slice(0, 10);
}

async function buildSanitizedD1Backup(env) {
  const db = env?.XILIANA_DB;
  const now = epoch();
  const safeQueries = [
    ["companies", "SELECT * FROM companies LIMIT 5000"],
    ["company_subscriptions", "SELECT * FROM company_subscriptions LIMIT 5000"],
    ["business_appointments", "SELECT * FROM business_appointments LIMIT 5000"],
    ["users", "SELECT id,email,name,role,active,created_at FROM users LIMIT 5000"],
    ["company_memberships", "SELECT * FROM company_memberships LIMIT 5000"],
    ["locations", "SELECT * FROM locations LIMIT 5000"],
    ["products", "SELECT * FROM products LIMIT 5000"],
    ["items", "SELECT * FROM items LIMIT 5000"],
    ["stock_levels", "SELECT * FROM stock_levels LIMIT 5000"],
    ["orders", "SELECT * FROM orders LIMIT 5000"],
    ["order_lines", "SELECT * FROM order_lines LIMIT 5000"],
    ["sale_meta", "SELECT * FROM sale_meta LIMIT 5000"],
    ["tax_documents", "SELECT * FROM tax_documents LIMIT 5000"],
    ["customers", "SELECT * FROM customers LIMIT 5000"],
    ["suppliers", "SELECT * FROM suppliers LIMIT 5000"],
    ["layaway_accounts", "SELECT * FROM layaway_accounts LIMIT 5000"],
    ["layaway_payments", "SELECT * FROM layaway_payments LIMIT 5000"],
  ];
  const tables = {};
  const rowCounts = {};
  for (const [name, sql] of safeQueries) {
    if (!db) {
      tables[name] = [];
      rowCounts[name] = 0;
      continue;
    }
    const res = await db.prepare(sql).all().catch(() => ({ results: [] }));
    const rows = Array.isArray(res?.results) ? res.results : [];
    tables[name] = rows;
    rowCounts[name] = rows.length;
  }
  return {
    generated_at: now,
    generated_iso: new Date(now * 1000).toISOString(),
    database: "xiliana-boutique",
    row_counts: rowCounts,
    tables,
  };
}

async function backupDatabaseToR2(env) {
  try {
    if (!env?.XILIANA_DB || !env?.PRODUCT_MEDIA?.put) return { saved: false };
    const dayStr = limaDateIso(epoch());
    const key = `_backups/d1-${dayStr}.json`;
    const dump = await buildSanitizedD1Backup(env);
    await env.PRODUCT_MEDIA.put(key, JSON.stringify(dump), {
      httpMetadata: { contentType: "application/json; charset=utf-8" },
    });
    if (typeof env.PRODUCT_MEDIA.list === "function" && typeof env.PRODUCT_MEDIA.delete === "function") {
      const cutoffDay = limaDateIso(epoch() - 14 * 86400);
      const listed = await env.PRODUCT_MEDIA.list({ prefix: "_backups/d1-" }).catch(() => null);
      const staleKeys = (listed?.objects || [])
        .map((o) => o.key)
        .filter((k) => {
          const m = /^_backups\/d1-(\d{4}-\d{2}-\d{2})\.json$/.exec(k || "");
          return m && m[1] < cutoffDay;
        });
      if (staleKeys.length) {
        await env.PRODUCT_MEDIA.delete(staleKeys).catch(() => {});
      }
    }
    return { saved: true, key };
  } catch {
    return { saved: false };
  }
}

export default {
  async fetch(request, rawEnv, ctx) {
    const url = new URL(request.url),
      path = url.pathname,
      method = request.method;
    const trace = {
      id: crypto.randomUUID().slice(0, 12),
      startedAt: performance.now(),
      dbMs: 0,
      dbCount: 0,
    };
    const env = rawEnv?.XILIANA_DB
      ? { ...rawEnv, XILIANA_DB: instrumentDb(rawEnv.XILIANA_DB, trace) }
      : rawEnv;
    const finalize = (res) => attachTrace(res, trace, method, path);
    try {
      if (url.origin !== env.APP_ORIGIN)
        return finalize(response({ error: "Dominio no autorizado." }, 421));
      if (path === "/public/rum") {
        const reqOrigin = request.headers.get("Origin") || "";
        const allowOrigin =
          reqOrigin === env.APP_ORIGIN ||
          reqOrigin === "https://xilianaboutique.comunidadfortaleza.com"
            ? reqOrigin
            : "https://xilianaboutique.comunidadfortaleza.com";
        const rumCors = {
          "Access-Control-Allow-Origin": allowOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          Vary: "Origin",
        };
        if (method === "OPTIONS") return finalize(new Response(null, { status: 204, headers: { ...security, ...rumCors } }));
        if (method === "POST") {
          try {
            const rawText = await request.text();
            if (rawText.length <= 2048) {
              const m = JSON.parse(rawText);
              console.log(
                JSON.stringify({
                  event: "rum_vitals",
                  app: String(m.app || "unknown").slice(0, 40),
                  path: String(m.path || "/").slice(0, 120),
                  lcp_ms: Number.isFinite(Number(m.lcp_ms)) ? Math.round(Number(m.lcp_ms)) : null,
                  cls: Number.isFinite(Number(m.cls)) ? Number(m.cls) : null,
                  inp_ms: Number.isFinite(Number(m.inp_ms)) ? Math.round(Number(m.inp_ms)) : null,
                  ttfb_ms: Number.isFinite(Number(m.ttfb_ms)) ? Math.round(Number(m.ttfb_ms)) : null,
                  effective_type: m.effective_type ? String(m.effective_type).slice(0, 16) : null,
                  viewport_w: Number.isFinite(Number(m.viewport_w)) ? Math.round(Number(m.viewport_w)) : null,
                }),
              );
            }
          } catch {}
          return finalize(new Response(null, { status: 204, headers: { ...security, ...rumCors, "Cache-Control": "no-store" } }));
        }
      }
      if (method === "GET" && path === "/public/catalog-availability") {
        return finalize(await serveCachedPublicJson(path, env, ctx, async () => {
          const mc = await hasMultiCompany(env.XILIANA_DB);
          const rows = await all(
            env.XILIANA_DB,
            mc
              ? "SELECT p.catalog_id, CASE WHEN p.archived_at IS NOT NULL THEN 'archived' WHEN l.on_hand IS NOT NULL AND l.on_hand-i.reserved<=0 THEN 'sold_out' WHEN p.web_published=0 OR (p.web_risk_ack=0 AND (trim(p.name)='' OR trim(p.category)='' OR p.image IS NULL OR trim(p.image)='' OR l.on_hand IS NULL OR i.price_cents IS NULL)) THEN 'unpublished' WHEN l.on_hand IS NULL THEN 'unknown' ELSE 'available' END AS status FROM products p JOIN items i USING(sku) JOIN stock_levels l ON l.sku=p.sku JOIN locations lo ON lo.id=l.location_id AND lo.is_default=1 AND lo.company_id='company-xiliana' WHERE p.company_id='company-xiliana' AND (p.catalog_id GLOB 'XL-[0-9]*' OR p.catalog_id GLOB 'ACC:[0-9]*' OR p.catalog_id='ACC:ACC-057')"
              : "SELECT p.catalog_id, CASE WHEN p.archived_at IS NOT NULL THEN 'archived' WHEN l.on_hand IS NOT NULL AND l.on_hand-i.reserved<=0 THEN 'sold_out' WHEN p.web_published=0 OR (p.web_risk_ack=0 AND (trim(p.name)='' OR trim(p.category)='' OR p.image IS NULL OR trim(p.image)='' OR l.on_hand IS NULL OR i.price_cents IS NULL)) THEN 'unpublished' WHEN l.on_hand IS NULL THEN 'unknown' ELSE 'available' END AS status FROM products p JOIN items i USING(sku) JOIN stock_levels l ON l.sku=p.sku JOIN locations lo ON lo.id=l.location_id AND lo.is_default=1 WHERE p.catalog_id GLOB 'XL-[0-9]*' OR p.catalog_id GLOB 'ACC:[0-9]*' OR p.catalog_id='ACC:ACC-057'",
          );
          return { products: rows };
        }));
      }
      if (method === "GET" && path === "/public/catalog-feed") {
        return finalize(await serveCachedPublicJson(path, env, ctx, () => publicCatalogFeed(env)));
      }
      if (method === "GET" && path.startsWith("/public/media/")) {
        const key = path.slice("/public/media/".length);
        const cache = getEdgeCache();
        const mediaCacheKey = new Request(env.APP_ORIGIN + "/public/media/" + key, { method: "GET" });
        if (cache) {
          const cachedMedia = await cache.match(mediaCacheKey);
          if (cachedMedia) {
            const cachedEtag = cachedMedia.headers.get("ETag");
            if (cachedMedia.status === 200 && cachedEtag && request.headers.get("If-None-Match") === cachedEtag) {
              return new Response(null, {
                status: 304,
                headers: {
                  ...security,
                  ...PUBLIC_CORS,
                  ETag: cachedEtag,
                  "Cache-Control": PUBLIC_MEDIA_CACHE_CONTROL,
                },
              });
            }
            return cachedMedia;
          }
        }
        if (!(await publicMediaAllowed(env, key))) {
          const notAllowedResp = response(
            { error: "Imagen no disponible." },
            404,
            undefined,
            {
              ...PUBLIC_CORS,
              "Cache-Control": "public, max-age=60",
            },
          );
          await putEdgeCache(cache, mediaCacheKey, notAllowedResp, ctx);
          return notAllowedResp;
        }
        const file = await env.PRODUCT_MEDIA?.get(key, { onlyIf: request.headers });
        if (!file) {
          const notFoundResp = response(
            { error: "Imagen no encontrada." },
            404,
            undefined,
            {
              ...PUBLIC_CORS,
              "Cache-Control": "public, max-age=60",
            },
          );
          await putEdgeCache(cache, mediaCacheKey, notFoundResp, ctx);
          return notFoundResp;
        }
        if (!file.body && file.httpEtag) {
          return new Response(null, {
            status: 304,
            headers: {
              ...security,
              ...PUBLIC_CORS,
              ETag: file.httpEtag,
              "Cache-Control": PUBLIC_MEDIA_CACHE_CONTROL,
            },
          });
        }
        const mediaResp = response(
          file.body,
          200,
          file.httpMetadata?.contentType || "application/octet-stream",
          {
            ...PUBLIC_CORS,
            "Cache-Control": PUBLIC_MEDIA_CACHE_CONTROL,
            ...(file.httpEtag ? { ETag: file.httpEtag } : {}),
          },
        );
        await putEdgeCache(cache, mediaCacheKey, mediaResp, ctx);
        return mediaResp;
      }
      const seoPaths = SEO_LANDING_PAGES.map((p) => p.path);
      if (
        method === "GET" &&
        [
          "/",
          "/actualizaciones",
          "/privacidad",
          "/terminos",
          "/soporte",
          "/eliminar-datos",
          "/sitemap.html",
          ...seoPaths,
        ].includes(path)
      )
        return response(
          page(path, env.APP_ORIGIN, {
            googleVerification: env.GOOGLE_SITE_VERIFICATION || "",
          }),
          200,
          "text/html; charset=utf-8",
          {
            "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
          },
        );
      if (method === "GET" && path === "/actualizaciones.json") {
        return response(
          {
            product: "FLEXQR Stock Manager",
            alternateNames: ["Flex QR", "Flex QR Stock Manager", "FLEXQR Perú"],
            version: CURRENT_PUBLIC_VERSION,
            updatedAt: CURRENT_RELEASE_DATE,
            url: `${env.APP_ORIGIN}/actualizaciones`,
            updates: PUBLIC_UPDATES,
          },
          200,
          "application/json; charset=utf-8",
          { "Cache-Control": "public, max-age=1800" },
        );
      }
      if (method === "GET" && path === "/llms-full.txt") {
        return response(
          buildLlmsFullText(env.APP_ORIGIN, SEO_LANDING_PAGES),
          200,
          "text/plain; charset=utf-8",
          { "Cache-Control": "public, max-age=3600" },
        );
      }
      if (
        method === "GET" &&
        env.INDEXNOW_KEY &&
        path === `/${env.INDEXNOW_KEY}.txt`
      ) {
        return response(env.INDEXNOW_KEY, 200, "text/plain; charset=utf-8", {
          "Cache-Control": "public, max-age=86400",
        });
      }
      if (
        method === "GET" &&
        env.GOOGLE_HTML_VERIFICATION &&
        path === `/${env.GOOGLE_HTML_VERIFICATION}`
      ) {
        return response(
          `google-site-verification: ${env.GOOGLE_HTML_VERIFICATION}`,
          200,
          "text/html; charset=utf-8",
          { "Cache-Control": "public, max-age=3600" },
        );
      }
      if (method === "GET" && path === "/robots.txt")
        return response(
          [
            "User-agent: *",
            "Allow: /",
            "Allow: /actualizaciones",
            "Allow: /actualizaciones.json",
            "Allow: /citas",
            "Allow: /llms.txt",
            "Allow: /llms-full.txt",
            "Allow: /icons/",
            "Allow: /screenshots/",
            "Allow: /sitemap.html",
            "Allow: /soporte",
            "Allow: /privacidad",
            "Allow: /terminos",
            "Disallow: /panel",
            "Disallow: /api/",
            "Disallow: /auth/",
            "Disallow: /login",
            "Disallow: /media/",
            "Disallow: /uploads/",
            "",
            `Sitemap: ${env.APP_ORIGIN}/sitemap.xml`,
            "",
          ].join("\n"),
          200,
          "text/plain; charset=utf-8",
          { "Cache-Control": "public, max-age=3600" },
        );
      if (method === "GET" && path === "/sitemap.xml") {
        const lastmod = CURRENT_RELEASE_DATE;
        const urls = [
          {
            loc: "/",
            changefreq: "weekly",
            priority: "1.0",
            images: [
              { loc: "/screenshots/og-flexqr.jpg", title: "FLEXQR Stock Manager · Sistema Multi-Empresas de Inventario, POS y SUNAT en Perú" },
              { loc: "/screenshots/resumen.webp", title: "Panel de Resumen y KPIs en tiempo real · FLEXQR Stock Manager" },
              { loc: "/screenshots/inventario.webp", title: "Gestión de Inventario y alertas de stock mínimo · FLEXQR" },
              { loc: "/screenshots/nuevo-producto.webp", title: "Registro guiado paso a paso de productos · FLEXQR" },
              { loc: "/screenshots/pos.webp", title: "Punto de Venta POS con Yape, Plin y Facturación SUNAT · FLEXQR" },
              { loc: "/screenshots/caja.webp", title: "Control de Caja y Arqueo Z · FLEXQR Stock Manager" },
              { loc: "/screenshots/reportes.webp", title: "Reportes de ventas y rentabilidad · FLEXQR" },
              { loc: "/icons/icon-512.png", title: "Logo oficial de FLEXQR" },
            ],
          },
          {
            loc: "/actualizaciones",
            changefreq: "weekly",
            priority: "0.95",
            images: [
              { loc: "/screenshots/og-flexqr.jpg", title: "Panel de Actualizaciones y Cómo Funciona · FLEXQR Stock Manager" },
            ],
          },
          ...SEO_LANDING_PAGES.map((p) => ({
            loc: p.path,
            changefreq: "weekly",
            priority: "0.9",
            images: [{ loc: p.shot, title: p.shotAlt }],
          })),
          { loc: "/soporte", changefreq: "monthly", priority: "0.7" },
          { loc: "/sitemap.html", changefreq: "monthly", priority: "0.6" },
          { loc: "/privacidad", changefreq: "yearly", priority: "0.4" },
          { loc: "/terminos", changefreq: "yearly", priority: "0.4" },
          { loc: "/eliminar-datos", changefreq: "yearly", priority: "0.3" },
        ];
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
          urls
            .map((u) => {
              const imgs = (u.images || [])
                .map(
                  (img) =>
                    `    <image:image><image:loc>${env.APP_ORIGIN}${img.loc}</image:loc><image:title>${img.title}</image:title></image:image>`,
                )
                .join("\n");
              return `  <url>\n    <loc>${env.APP_ORIGIN}${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${imgs ? "\n" + imgs : ""}\n  </url>`;
            })
            .join("\n") +
          "\n</urlset>";
        return response(xml, 200, "application/xml; charset=utf-8", {
          "Cache-Control": "public, max-age=3600",
        });
      }
      if (method === "GET" && path === "/llms.txt") {
        const llms = [
          "# FLEXQR Stock Manager / Flex QR Stock Manager (por FLEXCOREOS · Comunidad Fortaleza)",
          "",
          `> Plataforma oficial FLEXQR (también buscada como Flex QR o Flex QR Stock Manager): sistema Multi-Empresas de inventario, compras a proveedores, Kárdex valorizado SUNAT 13.1, etiquetas QR, punto de venta (POS), control de caja y facturación electrónica directa a SUNAT en Perú. Versión activa: ${CURRENT_PUBLIC_VERSION} (${CURRENT_RELEASE_DATE}).`,
          "",
          "## Variantes oficiales de búsqueda",
          "- FLEXQR Stock Manager, Flex QR Stock Manager, FLEX QR, FlexQR Perú, FLEXCOREOS Stock Manager.",
          "",
          "## Panel Público de Actualizaciones y Documentación Completa para IA",
          `- Historial de actualizaciones y guías paso a paso (HTML): ${env.APP_ORIGIN}/actualizaciones`,
          `- Documentación técnica y funcional completa para LLMs (Gemini, ChatGPT, Perplexity): ${env.APP_ORIGIN}/llms-full.txt`,
          `- Feed estructurado JSON de actualizaciones: ${env.APP_ORIGIN}/actualizaciones.json`,
          "",
          "## Guías y páginas especializadas por rubro",
          ...SEO_LANDING_PAGES.map((p) => `- ${p.navLabel}: ${env.APP_ORIGIN}${p.path}`),
          "",
          "## Qué ofrece y diferencia a FLEXQR Stock Manager",
          "- Conexión SOAP 100% directa a SUNAT UBL 2.1 sin intermediarios PSE (Facturas F001, Boletas B001, Notas de Crédito 07 FC01/BC01 y modo de prueba gratuito SUNAT Beta).",
          "- Boleta y Factura oficial imprimible con código QR reglamentario de SUNAT y sello FLEXQR enviada en 1 clic al WhatsApp del cliente (/comprobante/...).",
          "- Compras a proveedores híbridas en 2 velocidades: ingreso rápido con prorrateo de flete y Costo Promedio Ponderado automático, o registro de factura al crédito y cuentas por pagar.",
          "- Kárdex Físico y Valorizado SUNAT Formato 13.1 (exportable en CSV con Tabla 12 SUNAT), control de mermas y cálculo de Utilidad Bruta Real.",
          "- Impresión nativa de Etiquetas QR (rollo térmico 50x25 mm y hoja A4) y conteo físico en Modo Ráfaga con la cámara del celular o lector láser.",
          "- Multi-Empresas y Multi-Sedes con bases aisladas, control de caja con Cierre Ciego (Arqueo Z) y Pagos Mixtos exactos (ej. Yape/Plin + Efectivo).",
          "- Detector Anti-Estafas en tiempo real para Yape, Interbank Plin, BBVA, BCP y Scotiabank con APK exclusiva del dueño, filtro de horario laboral, aviso por voz corta en caja, validación GPS por sede y bloqueo anti doble uso.",
          "- Separados / Preventas con reserva real por sede y Ventas al Crédito con adelantos, abonos, constancia pública QR (/separado/...) y recordatorio por WhatsApp.",
          "- Creación rápida de variantes por colores o tonos con sus propias fotos en el mismo panel y sincronización en vivo con tienda web.",
          "- Academia integrada de video-tutoriales oficiales (SUNAT, Clave SOL, Certificado Digital y Culqi) y aplicativo móvil PWA instalable en Android y iPhone.",
          "",
          "## Creador y Redes Oficiales",
          "- Creador: Fabrizzio Peláez Bautista (FLEXQR / Comunidad Fortaleza, Lima, Perú)",
          "- Correo oficial: fabrizziopelaez91@gmail.com",
          "- WhatsApp oficial: +51 992 272 521 (https://wa.me/51992272521)",
          "- TikTok: https://www.tiktok.com/@fabrizzio.pelaez",
          "- LinkedIn: https://www.linkedin.com/in/fabrizzio-pelaez-bautista-2a29a7429",
          "",
          "## Enlaces principales",
          `- Inicio y Demo en vivo: ${env.APP_ORIGIN}/`,
          `- Agenda de Citas y Presupuesto (Hablemos de Negocios): ${env.APP_ORIGIN}/citas`,
          `- Actualizaciones y cómo funciona: ${env.APP_ORIGIN}/actualizaciones`,
          `- Probar para tu negocio con Gmail: ${env.APP_ORIGIN}/login?modo=registro`,
          `- Mapa del sitio: ${env.APP_ORIGIN}/sitemap.html`,
          `- Soporte: ${env.APP_ORIGIN}/soporte`,
          "",
        ].join("\n");
        return response(llms, 200, "text/plain; charset=utf-8", {
          "Cache-Control": "public, max-age=3600",
        });
      }
      if (method === "GET" && path === "/favicon.ico") {
        const fav = getBinaryAsset("/icons/favicon-32.png");
        if (fav) {
          if (fav.etag && request.headers.get("If-None-Match") === fav.etag) {
            return new Response(null, {
              status: 304,
              headers: {
                ...security,
                ETag: fav.etag,
                "Cache-Control": "public, max-age=86400, immutable",
              },
            });
          }
          return new Response(fav.bytes, {
            status: 200,
            headers: {
              ...security,
              "Content-Type": "image/png",
              ETag: fav.etag,
              "Cache-Control": "public, max-age=86400, immutable",
            },
          });
        }
      }
      const publicAsset = [
        "/app.js",
        "/styles.css",
        "/roles.css",
        "/transitions.css",
        "/favicon.svg",
        "/site.css",
        "/login.js",
        "/landing.js",
        "/citas.js",
        "/conectar-apk.js",
        "/voucher-print.js",
      ].includes(path)
        ? assets[path]
        : null;
      if (method === "GET" && publicAsset) {
        const etag = assetEtags.get(path) || "";
        if (etag && request.headers.get("If-None-Match") === etag) {
          return finalize(
            new Response(null, {
              status: 304,
              headers: {
                ...security,
                ETag: etag,
                "Cache-Control": STATIC_ASSET_CACHE_CONTROL,
              },
            }),
          );
        }
        return finalize(
          response(publicAsset.body, 200, publicAsset.type, {
            ETag: etag,
            "Cache-Control": STATIC_ASSET_CACHE_CONTROL,
          }),
        );
      }
      if (method === "GET" && path === "/sw.js") {
        const sw = assets["/sw.js"];
        if (!sw) return response("Service Worker no encontrado", 404, "text/plain");
        return response(sw.body, 200, sw.type, {
          "Service-Worker-Allowed": "/",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        });
      }
      if (
        method === "GET" &&
        (path === "/manifest.webmanifest" || path === "/manifest.json")
      ) {
        const m = assets["/manifest.webmanifest"];
        if (!m) return response("Manifiesto no encontrado", 404, "text/plain");
        return response(m.body, 200, "application/manifest+json; charset=utf-8", {
          "Cache-Control": "public, max-age=3600",
        });
      }
      if (method === "GET" && (path.startsWith("/icons/") || path.startsWith("/screenshots/"))) {
        const binAsset = getBinaryAsset(path);
        if (binAsset) {
          if (binAsset.etag && request.headers.get("If-None-Match") === binAsset.etag) {
            return new Response(null, {
              status: 304,
              headers: {
                ...security,
                ETag: binAsset.etag,
                "Cache-Control": "public, max-age=86400, immutable",
              },
            });
          }
          return new Response(binAsset.bytes, {
            status: 200,
            headers: {
              ...security,
              "Content-Type": binAsset.type,
              ETag: binAsset.etag,
              "Cache-Control": "public, max-age=86400, immutable",
            },
          });
        }
      }
      if (method === "GET" && path.startsWith("/comprobante/")) {
        const orderId = decodeURIComponent(path.slice("/comprobante/".length)).replace(/\/+$/, "");
        const sig = url.searchParams.get("sig") || "";
        const html = await renderPublicVoucherHtml(env, orderId, sig);
        if (!html) {
          return response("Comprobante no encontrado o enlace de verificación incompleto.", 404, "text/plain; charset=utf-8", {
            "X-Robots-Tag": "noindex, nofollow",
          });
        }
        return finalize(
          response(html, 200, "text/html; charset=utf-8", {
            "X-Robots-Tag": "noindex, nofollow",
          }),
        );
      }
      if (method === "GET" && path.startsWith("/separado/")) {
        const layawayId = decodeURIComponent(path.slice("/separado/".length)).replace(/\/+$/, "");
        const sig = url.searchParams.get("sig") || "";
        const html = await renderPublicLayawayHtml(env, layawayId, sig);
        if (!html) {
          return response("Constancia de separado o crédito no encontrada.", 404, "text/plain; charset=utf-8", {
            "X-Robots-Tag": "noindex, nofollow",
          });
        }
        return finalize(
          response(html, 200, "text/html; charset=utf-8", {
            "X-Robots-Tag": "noindex, nofollow",
          }),
        );
      }
      if (method === "GET" && path === "/descargar-apk") {
        const apkObj = await env.PRODUCT_MEDIA?.get("downloads/FLEXQR-Detector-Pagos.apk");
        if (apkObj && apkObj.body) {
          return new Response(apkObj.body, {
            status: 200,
            headers: {
              ...security,
              "Content-Type": "application/vnd.android.package-archive",
              "Content-Disposition": 'attachment; filename="FLEXQR-Detector-Pagos.apk"',
              "Cache-Control": "public, max-age=300",
            },
          });
        }
        return redirect("https://github.com/Pelaez12/FLEXQRSTOCKMANAGER/releases/latest/download/FLEXQR-Detector-Pagos.apk");
      }
      if (method === "GET" && (path === "/citas" || path === "/hablemos-de-negocios")) {
        return finalize(
          response(renderCitasPageHtml(env.APP_ORIGIN), 200, "text/html; charset=utf-8", {
            "Cache-Control": "public, max-age=300",
          }),
        );
      }
      if (method === "GET" && path === "/api/public/appointments/slots") {
        return finalize(
          response(await getBookedAppointmentSlots(env, url.searchParams.get("date") || "")),
        );
      }
      if (method === "POST" && path === "/api/public/appointments") {
        const p = await body(request, 16384);
        const res = await handleCreateAppointment(env, p, request);
        if (res.status === 200 && res.data?.appointment && ctx?.waitUntil) {
          ctx.waitUntil(notifyLeadAlert(env, "appointment", res.data.appointment));
        }
        return finalize(response(res.data, res.status));
      }
      if (method === "POST" && path === "/api/webhooks/payment-push") {
        const p = await body(request, 32768);
        return finalize(response(await ingestPaymentPushWebhook(env, request, p)));
      }
      if (method === "POST" && path === "/api/webhooks/payment-push/heartbeat") {
        const p = await body(request, 16384);
        return finalize(response(await recordPaymentPushHeartbeat(env, request, p)));
      }
      if (method === "GET" && path === "/auth/config") {
        if (!env.GOOGLE_CLIENT_ID)
          fail(503, "El acceso de Google está pendiente de configuración.");
        const c = await challenge(request, env);
        return response(c.data, 200, undefined, { "Set-Cookie": c.cookie });
      }
      if (method === "POST" && path === "/auth/google/callback") {
        const result = await googleLogin(request, env, await body(request));
        if (result.newTrialLead && ctx?.waitUntil) {
          ctx.waitUntil(notifyLeadAlert(env, "trial_signup", result.newTrialLead));
        }
        const r = response(result.data);
        r.headers.append("Set-Cookie", result.cookie);
        r.headers.append("Set-Cookie", setCookie(CHALLENGE_COOKIE, "", 0));
        return r;
      }
      const user = await session(request, env);
      if (method === "GET" && path === "/login")
        return user
          ? redirect("/panel")
          : response(page(path, env.APP_ORIGIN), 200, "text/html; charset=utf-8");
      if (method === "GET" && (path === "/panel" || path === "/panel/"))
        return user
          ? response(assets["/panel"].body, 200, "text/html; charset=utf-8", {
              "X-Robots-Tag": "noindex, nofollow",
            })
          : redirect("/login");
      if (method === "GET" && path === "/conectar-apk") {
        if (url.searchParams.get("cambiar_cuenta") === "1") {
          if (user?.id_hash && env.XILIANA_DB) {
            await env.XILIANA_DB.prepare("DELETE FROM auth_sessions WHERE id_hash=?")
              .bind(user.id_hash)
              .run()
              .catch(() => {});
          }
          return new Response(null, {
            status: 302,
            headers: {
              ...security,
              Location: "/login?next=/conectar-apk",
              "Set-Cookie": setCookie(SESSION_COOKIE, "", 0),
              "Cache-Control": "no-store",
            },
          });
        }
        if (!user) return redirect("/login?next=/conectar-apk");
        const pairPage = await renderApkPairPageHtml(env, user, url.searchParams.get("company_id") || "");
        return response(pairPage.html, pairPage.status, "text/html; charset=utf-8", {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        });
      }
      if (path === "/auth/logout" && method === "POST")
        return response({ ok: true }, 200, undefined, {
          "Set-Cookie": await logout(request, env, user),
        });
      if (method === "GET" && path.startsWith("/docs/")) {
        requireAccess(user, "GET", "/api/audit");
        const a = assets[path];
        return a
          ? response(a.body, 200, a.type)
          : response("No encontrado", 404, "text/plain");
      }
      if (
        method === "GET" &&
        (path.startsWith("/media/") || path.startsWith("/uploads/"))
      ) {
        requireAccess(user, "GET", "/api/products/images");
        if (path.startsWith("/media/")) {
          const relative = decodeURIComponent(path.slice(7)).replace(
            /^images\//,
            "",
          );
          if (
            relative.includes("..") ||
            !relative.match(/^[A-Za-z0-9_\-/. ()áéíóúñÁÉÍÓÚÑ]+$/)
          )
            fail(400, "Ruta de imagen inválida.");
          const source = await fetch(
            "https://xilianaboutique.comunidadfortaleza.com/images/" +
              relative.split("/").map(encodeURIComponent).join("/"),
            {headers:{"User-Agent":"Mozilla/5.0",Accept:"image/*"},cf:{cacheTtl:86400,cacheEverything:true}},
          );
          if (!source.ok || !source.headers.get("Content-Type")?.startsWith("image/")) fail(502,"No se pudo cargar la fotografía original.");
          return response(source.body,200,source.headers.get("Content-Type"));
        }
        const uploadKey = path.slice(9);
        if (!/^[a-f0-9-]+\.(png|jpg|webp)$/.test(uploadKey))
          fail(404, "Imagen no encontrada.");
        if ((await hasMultiCompany(env.XILIANA_DB)) && !isSuperAdminUser(user)) {
          const cid = companyOf(user);
          const sourcePath = `uploads/${uploadKey}`;
          const urlPath = `/uploads/${uploadKey}`;
          const db = env.XILIANA_DB;
          const hasPi = await hasProductImagesTable(db);
          const ownership = hasPi
            ? await first(
                db,
                "SELECT MAX(CASE WHEN COALESCE(t.company_id,?)=? THEN 1 ELSE 0 END) AS own_hit, MAX(CASE WHEN COALESCE(t.company_id,?)<>? THEN 1 ELSE 0 END) AS other_hit FROM (SELECT company_id FROM products WHERE image=? OR image=? UNION ALL SELECT p.company_id FROM product_images pi JOIN products p USING(sku) WHERE pi.source_path=? OR pi.url=?) t",
                DEFAULT_COMPANY_ID,
                cid,
                DEFAULT_COMPANY_ID,
                cid,
                sourcePath,
                urlPath,
                sourcePath,
                urlPath,
              )
            : await first(
                db,
                "SELECT MAX(CASE WHEN COALESCE(company_id,?)=? THEN 1 ELSE 0 END) AS own_hit, MAX(CASE WHEN COALESCE(company_id,?)<>? THEN 1 ELSE 0 END) AS other_hit FROM products WHERE image=? OR image=?",
                DEFAULT_COMPANY_ID,
                cid,
                DEFAULT_COMPANY_ID,
                cid,
                sourcePath,
                urlPath,
              );
          if (!ownership?.own_hit && ownership?.other_hit) {
            fail(404, "Imagen no encontrada.");
          }
        }
        const file = await env.PRODUCT_MEDIA?.get(uploadKey);
        if (!file) fail(404, "Imagen no encontrada.");
        return response(
          file.body,
          200,
          file.httpMetadata?.contentType || "application/octet-stream",
        );
      }
      if (path.startsWith("/api/")) {
        if (!["/api/subscription/admin", "/api/admin/saas-overview", "/api/admin/backup"].includes(path)) {
          requireAccess(user, method, path);
        } else if (!user) {
          fail(401, "Inicia sesión para continuar.");
        } else if (!isSuperAdminUser(user)) {
          fail(403, "Solo el Soporte Oficial FLEXQR puede acceder a este módulo.");
        }
        const db = env.XILIANA_DB;
        if (method === "GET") {
          const cid = companyOf(user);
          const mc = await hasMultiCompany(db);
          if (path === "/api/admin/saas-overview") {
            return finalize(response(await getSuperAdminSaasOverview(env, user)));
          }
          if (path === "/api/admin/backup") {
            const dump = await buildSanitizedD1Backup(env);
            const dayStr = limaDateIso(epoch());
            if (url.searchParams.get("save") === "1" && env.PRODUCT_MEDIA?.put) {
              await env.PRODUCT_MEDIA.put(`_backups/d1-${dayStr}.json`, JSON.stringify(dump), {
                httpMetadata: { contentType: "application/json; charset=utf-8" },
              }).catch(() => {});
            }
            return finalize(
              response(dump, 200, "application/json; charset=utf-8", {
                "Content-Disposition": `attachment; filename="flexqr-backup-${dayStr}.json"`,
              }),
            );
          }
          if (path === "/api/subscription") {
            return finalize(
              response({
                subscription: await getCompanySubscription(env, cid),
                catalog: PLAN_CATALOG,
                addons: ADDON_CATALOG,
              }),
            );
          }
          if (path === "/api/session") {
            const companies = await listUserCompanies(env, user);
            const pendingAppointmentsCount = user.isSuperAdmin && db ? await getPendingAppointmentsCount(db) : 0;
            return response({
              app: "FLEXQR Stock Manager",
              tenant: user.company?.name || "Xiliana Boutique",
              company: user.company,
              companies,
              remote: true,
              token: user.csrf,
              user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                is_super_admin: Boolean(user.isSuperAdmin),
              },
              pending_appointments_count: pendingAppointmentsCount,
              local_only: false,
            });
          }
          if (path === "/api/companies") {
            return finalize(response({ active_company_id: cid, companies: await listUserCompanies(env, user) }));
          }
          if (path === "/api/onboarding") {
            return finalize(response(await getOnboardingState(env, user)));
          }
          if (path === "/api/bootstrap") {
            const credStatus = ["owner", "support"].includes(user.role)
              ? await credentialStatus(env, cid)
              : { available: false, fields: [] };
            const fields = credStatus.fields || [];
            const culqiStatus = ["owner", "support"].includes(user.role)
              ? await buildCulqiStatus(env, fields, null, cid)
              : null;
            return finalize(
              response(
                await bootstrap(env, user, {
                  period: url.searchParams.get("period") || "month",
                  locationId: url.searchParams.get("location_id") || "",
                  credentials:
                    user.role === "owner"
                      ? credStatus
                      : { available: false, fields: [] },
                  credentialFields: fields,
                  reniecLive: fields.some(
                    (r) =>
                      r.provider === "reniec" &&
                      r.environment === "live" &&
                      r.field === "token",
                  ),
                  rucLive: fields.some(
                    (r) =>
                      r.provider === "ruc" &&
                      r.environment === "live" &&
                      r.field === "token",
                  ),
                  culqiReady: Boolean(culqiStatus?.connected),
                  culqiStatus,
                }),
              ),
            );
          }
          if (path === "/api/products") {
            const list = await products(env, cid);
            const { limit, offset } = parsePageParams(url, 1000);
            const sliced = limit !== null ? list.slice(offset, offset + limit) : list;
            return finalize(response(sliced, 200, undefined, { "X-Total-Count": String(list.length) }));
          }
          if (path === "/api/locations") return finalize(response(await locations(env, cid)));
          if (path === "/api/suppliers") return finalize(response(await suppliers(env, cid)));
          if (path === "/api/purchases") return finalize(response(await listPurchases(env, cid)));
          if (path === "/api/inventory/adjustments") return finalize(response(await listAdjustments(env, cid)));
          if (path === "/api/kardex") {
            return finalize(
              response(
                await getKardexAndProfitReport(env, user, {
                  sku: url.searchParams.get("sku") || "",
                  location_id: url.searchParams.get("location_id") || "",
                }),
              ),
            );
          }
          if (path === "/api/credit-notes") return finalize(response(await listCreditNotes(env, cid)));
          if (path === "/api/layaways") {
            return finalize(
              response(
                await listLayaways(env, cid, {
                  status: url.searchParams.get("status") || "",
                  locationId: url.searchParams.get("location_id") || "",
                }),
              ),
            );
          }
          if (path === "/api/payment-alerts") {
            return finalize(
              response(
                await listPaymentAlerts(env, user, {
                  since: Number(url.searchParams.get("since") || 0),
                  locationId: url.searchParams.get("location_id") || "",
                }),
              ),
            );
          }
          if (path === "/api/payment-alerts/config") {
            return finalize(response(await getPaymentPushConfig(env, user)));
          }
          if (path === "/api/appointments") {
            if (!isSuperAdminUser(user)) fail(403, "Acceso restringido a superadministrador.");
            return finalize(response(await listAppointments(env, user)));
          }
          if (path === "/api/credit-notes/xml") {
            const cnXml = await getCreditNoteXml(
              env,
              url.searchParams.get("id") || "",
              url.searchParams.get("kind") || "xml",
              cid,
            );
            return finalize(
              response(cnXml.content, 200, "application/xml; charset=utf-8", {
                "Content-Disposition": `attachment; filename="${cnXml.fileName}"`,
              }),
            );
          }
          if (path === "/api/inventory/levels") return finalize(response(await inventoryLevels(env, url.searchParams.get("location_id"), cid)));
          if (path === "/api/inventory/distribution") {
            const sku = url.searchParams.get("sku");
            if (!sku) fail(400, "Código SKU requerido.");
            return finalize(response(await productDistribution(env, sku, cid)));
          }
          if (path === "/api/product-drafts") return finalize(response(await photoDrafts(env, cid)));
          if (path === "/api/products/images")
            return finalize(response(
              mc
                ? await all(
                    db,
                    "SELECT pi.url,pi.position FROM product_images pi JOIN products p USING(sku) WHERE pi.sku=? AND COALESCE(p.company_id,?)=? ORDER BY pi.position",
                    url.searchParams.get("sku") || "",
                    DEFAULT_COMPANY_ID,
                    cid,
                  )
                : await all(
                    db,
                    "SELECT url,position FROM product_images WHERE sku=? ORDER BY position",
                    url.searchParams.get("sku") || "",
                  ),
            ));
          if (path === "/api/sales") {
            const { limit, offset } = parsePageParams(url, 500);
            const loc = url.searchParams.get("location_id") || null;
            return finalize(response(await sales(env, 0, loc, { limit, offset, companyId: cid })));
          }
          if (path === "/api/tax-config") return finalize(response(await getTaxConfig(env, cid)));
          if (path === "/api/invoices/xml") {
            const xmlDoc = await getInvoiceXml(
              env,
              url.searchParams.get("order_id") || "",
              url.searchParams.get("kind") || "xml",
              cid,
            );
            return finalize(response(xmlDoc.content, 200, "application/xml; charset=utf-8", {
              "Content-Disposition": `attachment; filename="${xmlDoc.fileName}"`,
            }));
          }
          if (path === "/api/pos-context")
            return finalize(response({ cash_open: Boolean(await cashSession(env, url.searchParams.get("location_id") || "location-main", cid)) }));
          if (path === "/api/dashboard")
            return finalize(response(
              await dashboard(env, url.searchParams.get("period") || "month", url.searchParams.get("location_id") || "location-main", null, cid),
            ));
          if (path === "/api/cash") {
            const locId = mc
              ? await resolveCompanyLocationId(db, cid, url.searchParams.get("location_id"))
              : (url.searchParams.get("location_id") || "location-main");
            if (mc && locId) {
              const validLoc = await first(db, "SELECT id FROM locations WHERE id=? AND company_id=?", locId, cid);
              if (!validLoc) fail(403, "No tienes acceso a esta sede.");
            }
            const [current, history, movements] = await Promise.all([
              cashSession(env, locId, cid),
              all(
                db,
                "SELECT id,opened_at,opening_cents,closed_at,counted_cents,expected_cents,location_id FROM cash_sessions WHERE location_id=? ORDER BY opened_at DESC LIMIT 100",
                locId,
              ),
              all(
                db,
                "SELECT m.id,m.session_id,m.amount_cents,m.note,m.created_at FROM cash_movements m JOIN cash_sessions c ON c.id=m.session_id WHERE c.location_id=? ORDER BY m.created_at DESC LIMIT 100",
                locId,
              ),
            ]);
            return finalize(response({ current, history, movements }));
          }
          if (path === "/api/geo/search") {
            return finalize(response(await searchOpenStreetMap(url.searchParams.get("q") || "")));
          }
          if (path === "/api/geo/reverse") {
            return finalize(
              response(
                await reverseOpenStreetMap(
                  url.searchParams.get("lat"),
                  url.searchParams.get("lng"),
                ),
              ),
            );
          }
          if (path === "/api/cash/report") {
            const sid = url.searchParams.get("session_id");
            if (!sid) fail(400, "session_id requerido");
            return response(await cashSessionReport(env, sid, cid));
          }
          if (path === "/api/products/barcode" || path === "/api/products/lookup") {
            return response(
              await lookupBarcode(
                env,
                user,
                url.searchParams.get("code"),
                url.searchParams.get("location_id"),
              ),
            );
          }
          if (path === "/api/products/check-duplicate") {
            return response(
              await checkProductDuplicates(
                env,
                {
                  sku: url.searchParams.get("sku") || "",
                  name: url.searchParams.get("name") || "",
                  excludeSku: url.searchParams.get("exclude_sku") || "",
                  branchCodes: url.searchParams.getAll("branch_code"),
                  codeOnly: url.searchParams.get("code_only") === "1",
                },
                cid,
              ),
            );
          }
          if (path === "/api/inventory/duplicates") {
            return response(await inventoryDuplicatesAudit(env, cid));
          }
          if (path === "/api/customers") {
            const { limit, offset } = parsePageParams(url, 500);
            return finalize(
              response(
                limit !== null
                  ? mc
                    ? await all(
                        db,
                        "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers WHERE company_id=? ORDER BY name LIMIT ? OFFSET ?",
                        cid,
                        limit,
                        offset,
                      )
                    : await all(
                        db,
                        "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers ORDER BY name LIMIT ? OFFSET ?",
                        limit,
                        offset,
                      )
                  : mc
                    ? await all(
                        db,
                        "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers WHERE company_id=? ORDER BY name",
                        cid,
                      )
                    : await all(
                        db,
                        "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers ORDER BY name",
                      ),
              ),
            );
          }
          if (path === "/api/users") return finalize(response(await companyUsers(env, cid)));
          if (path === "/api/audit") {
            const { limit, offset } = parsePageParams(url, 250);
            return finalize(response(
              mc
                ? await all(
                    db,
                    "SELECT a.id,a.actor_id,a.actor_email,a.action,a.target_type,a.target_id,a.before_json,a.after_json,a.created_at FROM audit_log a LEFT JOIN audit_companies ac ON ac.audit_id=a.id WHERE COALESCE(ac.company_id,'company-xiliana')=? ORDER BY a.created_at DESC,a.rowid DESC LIMIT ? OFFSET ?",
                    cid,
                    limit ?? 250,
                    offset,
                  )
                : await all(
                    db,
                    "SELECT id,actor_id,actor_email,action,target_type,target_id,before_json,after_json,created_at FROM audit_log ORDER BY created_at DESC,rowid DESC LIMIT ? OFFSET ?",
                    limit ?? 250,
                    offset,
                  ),
            ));
          }
          if (path === "/api/integration-credentials") return response(await credentialStatus(env, cid));
          if (path === "/api/integrations") {
            const [taxCfg, credStatus, prodCountRow, imgCountRow] = await Promise.all([
              getTaxConfig(env, cid),
              credentialStatus(env, cid),
              mc ? first(db, "SELECT COUNT(*) amount FROM products WHERE company_id=?", cid) : first(db, "SELECT COUNT(*) amount FROM products"),
              mc ? first(db, "SELECT COUNT(*) amount FROM product_images pi JOIN products p USING(sku) WHERE p.company_id=?", cid) : first(db, "SELECT COUNT(*) amount FROM product_images"),
            ]);
            const fields = credStatus.fields || [];
            const culqiStatus = await buildCulqiStatus(env, fields, null, cid);
            const reniecLive = fields.some(
              (r) => r.provider === "reniec" && r.environment === "live" && r.field === "token",
            );
            const rucLive = fields.some(
              (r) => r.provider === "ruc" && r.environment === "live" && r.field === "token",
            );
            return response({
              database: "Sistema en la nube",
              mode: "real",
              catalog_count: prodCountRow.amount,
              culqi: culqiStatus,
              sunat: buildSunatStatus(taxCfg, fields),
              reniec: { live_token_configured: reniecLive },
              ruc: { live_token_configured: rucLive },
              cloudflare: {
                database_name: "xiliana-boutique",
                catalog_products: prodCountRow.amount,
                image_references: imgCountRow.amount,
                manager_connected: true,
                web_connected: true,
              },
              google: { connected: true },
              media: Boolean(env.PRODUCT_MEDIA),
            });
          }
        }
        if (method === "POST") {
          sameOrigin(request, env);
          if (
            !(await safeEqual(request.headers.get("X-CSRF-Token"), user.csrf))
          )
            fail(403, "La sesión cambió. Vuelve a iniciar sesión.");
          if (
            (await hasMultiCompany(db)) &&
            !user.isSuperAdmin &&
            !["/api/companies/switch", "/api/subscription/admin"].includes(path)
          ) {
            const sub = await getCompanySubscription(env, companyOf(user));
            if (sub.trial_expired) {
              fail(402, "Tu prueba gratuita de 3 días finalizó. Activa tu cuenta o agenda en /citas para seguir operando; tu inventario sigue guardado.");
            }
          }
          const p = await body(
            request,
            ["/api/products", "/api/products/details", "/api/product-drafts"].includes(path)
              ? 16 * 1024 * 1024
              : ["/api/onboarding/save", "/api/import/products", "/api/import/customers"].includes(path)
                ? 4 * 1024 * 1024
                : 65536,
          );
          let result = null;
          if (path === "/api/companies") result = await createCompany(env, user, p);
          else if (path === "/api/subscription/admin") result = await updateCompanySubscriptionByAdmin(env, user, p);
          else if (path === "/api/companies/update") result = await updateCompany(env, user, p);
          else if (path === "/api/companies/switch") result = await switchActiveCompany(env, user, p);
          else if (path === "/api/onboarding/save") result = await saveOnboardingStep(env, user, p);
          else if (path === "/api/import/products") result = await importProductsBulk(env, user, p);
          else if (path === "/api/import/customers") result = await importCustomersBulk(env, user, p);
          else if (path === "/api/integration-credentials") result = await saveCredentials(env,user,p);
          else if (path === "/api/tax-config") result = await saveTaxConfig(env,user,p);
          else if (path === "/api/lookup/identity") result = await lookupIdentity(env,user,p);
          else if (path === "/api/integrations/test-sunat") result = await testSunatBetaConnection(env,user,p);
          else if (path === "/api/integrations/culqi-config") result = await saveCulqiConfig(env,user,p);
          else if (path === "/api/integrations/test-culqi") result = await testCulqiConnection(env,user,p);
          else if (path === "/api/invoices/retry") result = await retryInvoice(env,user,p);
          else if (path === "/api/suppliers") result = await saveSupplier(env,user,p);
          else if (path === "/api/suppliers/rating") result = await saveSupplierRating(env,user,p);
          else if (path === "/api/purchases") result = await createPurchase(env,user,p);
          else if (path === "/api/purchases/pay") result = await paySupplierPurchase(env,user,p);
          else if (path === "/api/inventory/adjustments") result = await createInventoryAdjustment(env,user,p);
          else if (path === "/api/inventory/burst-count") result = await batchBurstCount(env,user,p);
          else if (path === "/api/sales/credit-note") result = await createCreditNoteOrReturn(env,user,p);
          else if (path === "/api/layaways") result = await createLayaway(env, user, p);
          else if (path === "/api/layaways/pay") result = await payLayawayInstallment(env, user, p);
          else if (path === "/api/layaways/cancel") result = await cancelLayaway(env, user, p);
          else if (path === "/api/payment-alerts/config") result = await savePaymentPushConfig(env, user, p);
          else if (path === "/api/payment-alerts/claim") result = await claimPaymentAlert(env, user, p);
          else if (path === "/api/payment-alerts/test") result = await sendTestPaymentAlert(env, user, p);
          else if (path === "/api/appointments/status") {
            if (!isSuperAdminUser(user)) fail(403, "Acceso restringido a superadministrador.");
            result = await updateAppointmentStatus(env, user, p);
          }
          else if (path === "/api/pos/blind-close") result = await blindCloseCashByCashier(env, user, p);
          else if (path === "/api/locations") result = await saveLocation(env,user,p);
          else if (path === "/api/products/details") result = await updateProductDetails(env,user,p);
          else if (path === "/api/products/images/delete") result = await removeProductPhoto(env,user,p);
          else if (path === "/api/products")
            result = await createProduct(env, user, {...p,draft:false});
          else if (path === "/api/products/barcodes") result = await saveProductBarcodes(env, user, p);
          else if (path === "/api/product-drafts") result = await createProduct(env,user,{draft:true,images:p.images});
          else if (path === "/api/product-drafts/complete") result = await completePhotoDraft(env,user,p);
          else if (path === "/api/products/archive")
            result = await archive(env, user, p);
          else if (path === "/api/products/publication")
            result = await publishProduct(env, user, p);
          else if (path === "/api/inventory/count")
            result = await count(env, user, p);
          else if (path === "/api/inventory/transfer")
            result = await transferStock(env, user, p);
          else if (path === "/api/sales") result = await sale(env, user, p);
          else if (path === "/api/cash")
            result = await cashAction(env, user, p);
          else if (path === "/api/users")
            result = await saveUser(env, user, p);
          else if (path === "/api/products/barcodes/delete")
            result = await deleteProductBarcode(env, user, p?.id, p);
          if (result !== null) {
            if (CATALOG_MUTATION_PATHS.has(path) && companyOf(user) === DEFAULT_COMPANY_ID) {
              purgePublicCatalogCache(env, ctx);
            }
            return finalize(response(result));
          }
          if (path === "/api/customers") {
            const name = String(p.name || "")
                .trim()
                .slice(0, 140),
              docType = ["DNI", "RUC"].includes(String(p.doc_type || "").toUpperCase())
                ? String(p.doc_type).toUpperCase()
                : "",
              docNumber = String(p.doc_number || "").trim().slice(0, 20),
              fiscalAddress = String(p.fiscal_address || "").trim().slice(0, 240),
              verifiedSource = String(p.verified_source || "").trim().slice(0, 80),
              id = crypto.randomUUID();
            if (!name) fail(400, "Ingresa el nombre o razón social.");
            if (docType === "DNI" && docNumber) {
              const c = validateDni(docNumber);
              if (!c.valid) fail(400, c.reason);
            }
            if (docType === "RUC" && docNumber) {
              const c = validateRuc(docNumber);
              if (!c.valid) fail(400, c.reason);
            }
            const row = {
              id,
              name,
              phone: String(p.phone || "").slice(0, 30),
              email: String(p.email || "").slice(0, 180),
              doc_type: docType,
              doc_number: docNumber,
              fiscal_address: fiscalAddress,
              verified_source: verifiedSource,
              verified_at: docNumber ? epoch() : null,
            };
            await mutate(
              env,
              user,
              "customer.create",
              "customer",
              id,
              null,
              { id, name, doc_type: docType,verified_source: verifiedSource },
              (await hasMultiCompany(db))
                ? [
                    db
                      .prepare(
                        "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at,company_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
                      )
                      .bind(
                        id,
                        row.name,
                        row.phone,
                        row.email,
                        row.doc_type,
                        row.doc_number,
                        row.fiscal_address,
                        row.verified_source,
                        row.verified_at,
                        companyOf(user),
                      ),
                  ]
                : [
                    db
                      .prepare(
                        "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at) VALUES(?,?,?,?,?,?,?,?,?)",
                      )
                      .bind(
                        id,
                        row.name,
                        row.phone,
                        row.email,
                        row.doc_type,
                        row.doc_number,
                        row.fiscal_address,
                        row.verified_source,
                        row.verified_at,
                      ),
                  ],
            );
            return response({ message: "Cliente registrado con datos fiscales" });
          }
        }
        if (method === "DELETE") {
          if (request.headers.get("Origin")) sameOrigin(request, env);
          if (
            !(await safeEqual(request.headers.get("X-CSRF-Token"), user.csrf))
          )
            fail(403, "La sesión cambió. Vuelve a iniciar sesión.");
          if ((await hasMultiCompany(db)) && !user.isSuperAdmin) {
            const sub = await getCompanySubscription(env, companyOf(user));
            if (sub.trial_expired) {
              fail(402, "Tu prueba gratuita de 3 días finalizó. Activa tu cuenta o agenda en /citas para seguir operando.");
            }
          }
          if (path.startsWith("/api/products/barcodes/")) {
            const id = path.replace("/api/products/barcodes/", "");
            const deleted = await deleteProductBarcode(env, user, id, null);
            if (companyOf(user) === DEFAULT_COMPANY_ID) purgePublicCatalogCache(env, ctx);
            return response(deleted);
          }
        }
        return response({ error: "Ruta no encontrada." }, 404);
      }
      return response(
        "Página no encontrada. Vuelve al inicio de FLEXQR.",
        404,
        "text/plain",
      );
    } catch (error) {
      const status = error.status || 500;
      if (status === 500)
        console.error(
          JSON.stringify({
            event: "request_failed",
            path,
            method,
            category: "internal",
          }),
        );
      return response(
        {
          error:
            status === 500
              ? "No se pudo completar la operación. Reintenta después de actualizar."
              : error.message,
        },
        status,
      );
    }
  },
  async scheduled(controller, env, ctx) {
    const now = epoch();
    ctx.waitUntil(
      Promise.all([
        env.XILIANA_DB.batch([
          env.XILIANA_DB.prepare(
            "DELETE FROM auth_sessions WHERE expires_at<?",
          ).bind(now),
          env.XILIANA_DB.prepare(
            "DELETE FROM auth_challenges WHERE expires_at<?",
          ).bind(now),
          env.XILIANA_DB.prepare(
            "DELETE FROM auth_rate_limits WHERE expires_at<?",
          ).bind(now),
          env.XILIANA_DB.prepare("DELETE FROM audit_log WHERE created_at<?").bind(
            now - 365 * 86400,
          ),
        ]),
        processBackgroundJobs(env, 10),
        backupDatabaseToR2(env),
      ]),
    );
  },
};
