import { epoch, hash, fail, roleNames, DEFAULT_COMPANY_ID, isSuperAdminUser, PLATFORM_OWNER_EMAIL, resolveSuperAdminCompanyRole } from "./auth.mjs";
import { validateRuc, validateDni, getTaxConfig, saveTaxConfig, transmitToSunat, buildSunatStatus } from "./sunat.mjs";
import { computeVoucherSigHmac } from "./qr_voucher.mjs";
import {
  ensureRetailSchema,
  listPurchases,
  listCreditNotes,
  listLayaways,
  purchaseListQuerySpec,
  purchaseLinesQuerySpec,
  formatPurchasesRows,
  creditNoteListQuerySpec,
  formatCreditNotesRows,
  layawayListQuerySpec,
  layawayDetailQuerySpecs,
  formatLayawaysData,
} from "./retail_ops.mjs";
import { ensurePaymentPushSchema } from "./payment_push.mjs";
import { getCompanySubscription, assertFeatureUnlocked, ensureSubscriptionSchema, PLAN_CATALOG, ADDON_CATALOG } from "./plans.mjs";

export const companyOf = (uOrId) => {
  if (!uOrId) return DEFAULT_COMPANY_ID;
  if (typeof uOrId === "string") return uOrId.trim() || DEFAULT_COMPANY_ID;
  return uOrId.companyId || DEFAULT_COMPANY_ID;
};

const _mcCache = new WeakMap();
export async function hasMultiCompany(db) {
  if (!db || typeof db !== "object") return false;
  const cacheKey = db._rawDb || db;
  if (_mcCache.has(cacheKey)) return _mcCache.get(cacheKey);
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='companies'")
      .first();
    const ok = Boolean(row?.ok);
    _mcCache.set(cacheKey, ok);
    return ok;
  } catch {
    return false;
  }
}

const _taxSeriesMcCache = new WeakMap();
export async function hasCompanyTaxSeries(db) {
  if (!db || typeof db !== "object") return false;
  const cacheKey = db._rawDb || db;
  if (_taxSeriesMcCache.has(cacheKey)) return _taxSeriesMcCache.get(cacheKey);
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM pragma_table_info('tax_series') WHERE name='company_id'")
      .first();
    const ok = Boolean(row?.ok);
    _taxSeriesMcCache.set(cacheKey, ok);
    return ok;
  } catch {
    return false;
  }
}

const scopedEntityKey = (cid, cleanName) =>
  cid === DEFAULT_COMPANY_ID ? cleanName : `${cid}::${cleanName}`;

export const all = async (db, sql, ...params) =>
  (
    await db
      .prepare(sql)
      .bind(...params)
      .all()
  ).results;
export const first = (db, sql, ...params) =>
  db
    .prepare(sql)
    .bind(...params)
    .first();

async function batchSelect(db, specs) {
  if (!specs.length) return [];
  if (typeof db?.batch === "function") {
    try {
      const res = await db.batch(specs.map((sp) => stmt(db, sp.sql, ...(sp.params || []))));
      if (
        Array.isArray(res) &&
        res.length === specs.length &&
        res.every((r) => Array.isArray(r?.results))
      ) {
        return specs.map((sp, i) => (sp.single ? res[i].results[0] || null : res[i].results));
      }
    } catch {
      // Fall back to Promise.all when fake D1 or non-D1 wrapper does not return results in batch()
    }
  }
  return Promise.all(
    specs.map((sp) => {
      const q = sp.single
        ? first(db, sp.sql, ...(sp.params || []))
        : all(db, sp.sql, ...(sp.params || []));
      return sp.optional ? q.catch(() => (sp.single ? null : [])) : q;
    }),
  );
}
const stmt = (db, sql, ...params) => db.prepare(sql).bind(...params);
const amount = (value) => {
  if (!Number.isSafeInteger(value) || value < 0) fail(400, "Importe inválido.");
  return value;
};
const text = (value, max = 180) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
const quant = (value) => {
  if (!Number.isSafeInteger(value) || value < 0)
    fail(400, "Cantidad inválida.");
  return value;
};
export async function mutate(
  env,
  user,
  action,
  targetType,
  targetId,
  before,
  after,
  statements,
  check = "1",
  params = [],
) {
  const db = env.XILIANA_DB,
    id = crypto.randomUUID(),
    auditId = crypto.randomUUID(),
    mc = await hasMultiCompany(db),
    cid = companyOf(user);
  try {
    const batchStmts = [
      stmt(
        db,
        `INSERT INTO mutation_guards SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM users WHERE id=? AND active=1 AND version=?) AND (${check}) THEN 1 ELSE 0 END`,
        id,
        user.id,
        user.version,
        ...params,
      ),
      ...statements,
      stmt(
        db,
        "INSERT INTO audit_log VALUES(?,?,?,?,?,?,?,?,?)",
        auditId,
        user.id,
        user.email,
        action,
        targetType,
        targetId,
        before === null ? null : JSON.stringify(before),
        after === null ? null : JSON.stringify(after),
        epoch(),
      ),
      ...(mc ? [stmt(db, "INSERT OR REPLACE INTO audit_companies(audit_id,company_id) VALUES(?,?)", auditId, cid)] : []),
      stmt(db, "DELETE FROM mutation_guards WHERE id=?", id),
    ];
    await db.batch(batchStmts);
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "mutation_failed",
        action,
        actor: user.id,
        category: "constraint_or_storage",
      }),
    );
    fail(
      409,
      "No se pudo guardar. Revisa el código o la referencia, el stock y si otro usuario cambió el registro.",
    );
  }
}
export const OFFICIAL_CATEGORIES = [
  "Vestidos largos de gala",
  "Vestidos largos",
  "Vestidos cortos con brillo",
  "Vestidos cortos",
  "Bandage",
  "Accesorios",
  "Brallete",
  "Faldas",
  "Enterizos",
  "Liquidación",
];
export const WEB_CARD_CATEGORIES = new Set([
  "Vestidos largos de gala",
  "Vestidos largos",
  "Vestidos cortos con brillo",
  "Vestidos cortos",
  "Bandage",
  "Accesorios",
  "Brallete",
  "Faldas",
  "Enterizos",
  "Liquidación",
]);
const CATEGORY_ALIAS_MAP = new Map([
  ["gala", "Vestidos largos de gala"],
  ["vestidos de gala", "Vestidos largos de gala"],
  ["vestidos largos de gala", "Vestidos largos de gala"],
  ["largos", "Vestidos largos"],
  ["vestidos largos", "Vestidos largos"],
  ["cortos con brillo", "Vestidos cortos con brillo"],
  ["vestido cortos brillos", "Vestidos cortos con brillo"],
  ["vestidos cortos brillos", "Vestidos cortos con brillo"],
  ["vestidos cortos con brillo", "Vestidos cortos con brillo"],
  ["cortos", "Vestidos cortos"],
  ["vestidos cortos", "Vestidos cortos"],
  ["bandage", "Bandage"],
  ["vestidos bandages", "Bandage"],
  ["vestido bandage", "Bandage"],
  ["accesorios", "Accesorios"],
  ["accesorios de fantasia", "Accesorios"],
  ["accesorios de fantasía", "Accesorios"],
  ["brallete", "Brallete"],
  ["brallette", "Brallete"],
  ["brallett", "Brallete"],
  ["bralette", "Brallete"],
  ["bralet", "Brallete"],
  ["faldas", "Faldas"],
  ["falda", "Faldas"],
  ["enterizos", "Enterizos"],
  ["enterizo", "Enterizos"],
  ["jumpsuit", "Enterizos"],
  ["jumpsuits", "Enterizos"],
  ["liquidacion", "Liquidación"],
  ["liquidación", "Liquidación"],
  ["vestidos en liquidacion", "Liquidación"],
  ["vestidos en liquidación", "Liquidación"],
]);
export function canonicalCategory(raw) {
  const clean = text(raw, 80).replace(/\s+/g, " ");
  if (!clean) return "";
  return CATEGORY_ALIAS_MAP.get(clean.toLowerCase()) || clean;
}
export const isWebCardCategory = (category) =>
  WEB_CARD_CATEGORIES.has(canonicalCategory(category));
const normalizeMediaSourcePath = (raw) => {
  const v = text(raw, 500);
  if (!v) return "";
  if (v.startsWith("https://xilianaboutique.comunidadfortaleza.com/")) {
    return v
      .slice("https://xilianaboutique.comunidadfortaleza.com/".length)
      .replace(/^\/+/, "");
  }
  if (v.startsWith("http://xilianaboutique.comunidadfortaleza.com/")) {
    return v
      .slice("http://xilianaboutique.comunidadfortaleza.com/".length)
      .replace(/^\/+/, "");
  }
  if (v.startsWith("/public/media/")) {
    return "uploads/" + v.slice("/public/media/".length);
  }
  if (v.startsWith("./images/")) {
    return v.slice(2);
  }
  return v.replace(/^\/+/, "");
};
const storageUrlForSourcePath = (raw) => {
  const clean = normalizeMediaSourcePath(raw);
  if (!clean) return "";
  if (clean.startsWith("uploads/")) return "/" + clean;
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith("images/")) {
    return "https://xilianaboutique.comunidadfortaleza.com/" + clean;
  }
  return "/" + clean;
};
const publicMediaPath = (raw) => {
  const v = String(raw || "").trim();
  if (!v) return "";
  if (v.startsWith("uploads/") || v.startsWith("/uploads/")) {
    return "/public/media/" + v.replace(/^\/?uploads\//, "");
  }
  if (v.startsWith("https://xilianaboutique.comunidadfortaleza.com/")) {
    return (
      "/" +
      v
        .slice("https://xilianaboutique.comunidadfortaleza.com/".length)
        .replace(/^\/+/, "")
    );
  }
  if (v.startsWith("./images/")) {
    return "/" + v.slice(2);
  }
  if (v.startsWith("images/")) {
    return "/" + v;
  }
  return v;
};

export function normalizeCodeKey(raw) {
  return String(raw ?? "").trim().toLowerCase();
}
export function normalizeNameKey(raw) {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function namesAreSimilar(normA, normB) {
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  if (normA.length >= 10 && normB.length >= 10 && (normA.includes(normB) || normB.includes(normA))) {
    return true;
  }
  const tokensA = normA.split(" ").filter((t) => t.length >= 2);
  const tokensB = normB.split(" ").filter((t) => t.length >= 2);
  if (tokensA.length >= 3 && tokensB.length >= 3) {
    const setB = new Set(tokensB);
    let overlap = 0;
    for (const t of tokensA) if (setB.has(t)) overlap++;
    const union = new Set([...tokensA, ...tokensB]).size;
    if (union > 0 && overlap / union >= 0.8) return true;
  }
  return false;
}
async function findCodeConflict(db, rawCode, excludeSku = "", companyId = null) {
  const code = text(rawCode, 80);
  if (!code) return null;
  const cid = companyId ? companyOf(companyId) : null;
  const mc = cid ? await hasMultiCompany(db) : false;
  const skuMatch = await first(
    db,
    mc
      ? "SELECT p.sku, p.name, p.category, p.catalog_id, p.archived_at, p.company_id FROM products p WHERE LOWER(TRIM(p.sku))=LOWER(?) AND p.sku<>? LIMIT 1"
      : "SELECT p.sku, p.name, p.category, p.catalog_id, p.archived_at FROM products p WHERE LOWER(TRIM(p.sku))=LOWER(?) AND p.sku<>? LIMIT 1",
    code,
    excludeSku,
  );
  if (skuMatch) {
    if (mc && cid && (skuMatch.company_id || DEFAULT_COMPANY_ID) !== cid) {
      return {
        code,
        match_kind: "sku",
        external_tenant: true,
        sku: null,
        name: "otra empresa registrada",
        category: null,
        catalog_id: null,
        archived_at: null,
      };
    }
    return {
      code,
      match_kind: "sku",
      sku: skuMatch.sku,
      name: skuMatch.name,
      category: canonicalCategory(skuMatch.category),
      catalog_id: skuMatch.catalog_id,
      archived_at: skuMatch.archived_at ?? null,
    };
  }
  const barcodeMatch = await first(
    db,
    mc
      ? "SELECT pb.sku, pb.barcode, pb.location_id, l.name AS location_name, p.name, p.category, p.catalog_id, p.archived_at, p.company_id FROM product_barcodes pb JOIN products p USING(sku) LEFT JOIN locations l ON l.id=pb.location_id WHERE LOWER(TRIM(pb.barcode))=LOWER(?) AND pb.sku<>? LIMIT 1"
      : "SELECT pb.sku, pb.barcode, pb.location_id, l.name AS location_name, p.name, p.category, p.catalog_id, p.archived_at FROM product_barcodes pb JOIN products p USING(sku) LEFT JOIN locations l ON l.id=pb.location_id WHERE LOWER(TRIM(pb.barcode))=LOWER(?) AND pb.sku<>? LIMIT 1",
    code,
    excludeSku,
  ).catch(() => null);
  if (barcodeMatch) {
    if (mc && cid && (barcodeMatch.company_id || DEFAULT_COMPANY_ID) !== cid) {
      return {
        code,
        match_kind: "barcode",
        external_tenant: true,
        barcode: barcodeMatch.barcode,
        location_id: null,
        location_name: null,
        sku: null,
        name: "otra empresa registrada",
        category: null,
        catalog_id: null,
        archived_at: null,
      };
    }
    return {
      code,
      match_kind: "barcode",
      barcode: barcodeMatch.barcode,
      location_id: barcodeMatch.location_id || null,
      location_name: barcodeMatch.location_name || null,
      sku: barcodeMatch.sku,
      name: barcodeMatch.name,
      category: canonicalCategory(barcodeMatch.category),
      catalog_id: barcodeMatch.catalog_id,
      archived_at: barcodeMatch.archived_at ?? null,
    };
  }
  return null;
}
async function assertUniqueProductCode(db, rawCode, excludeSku = "", companyId = null) {
  const conflict = await findCodeConflict(db, rawCode, excludeSku, companyId);
  if (!conflict) return;
  if (conflict.external_tenant) {
    fail(
      409,
      `El código '${conflict.code}' ya está reservado en el catálogo global. Elige otro SKU o código alternativo.`,
    );
  }
  const scopeLabel = conflict.match_kind === "barcode"
    ? `como código alternativo${conflict.location_name ? ` en ${conflict.location_name}` : ""} de`
    : "como código principal de";
  fail(
    409,
    `El código '${conflict.code}' ya está registrado ${scopeLabel} "${conflict.name}" (${conflict.sku}).`,
  );
}
async function findCodeConflictsBatch(db, rawCodes = [], excludeSku = "", companyId = null) {
  const unique = [];
  const seen = new Set();
  for (const raw of rawCodes) {
    const code = text(raw, 80);
    const key = normalizeCodeKey(code);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push({ code, key });
  }
  if (!unique.length) return [];
  const cid = companyId ? companyOf(companyId) : null;
  const mc = cid ? await hasMultiCompany(db) : false;
  const placeholders = unique.map(() => "?").join(",");
  const keys = unique.map((u) => u.key);
  const [skuRows, barcodeRows] = await Promise.all([
    all(
      db,
      mc
        ? `SELECT p.sku, p.name, p.category, p.catalog_id, p.archived_at, p.company_id FROM products p WHERE LOWER(TRIM(p.sku)) IN (${placeholders}) AND p.sku<>?`
        : `SELECT p.sku, p.name, p.category, p.catalog_id, p.archived_at FROM products p WHERE LOWER(TRIM(p.sku)) IN (${placeholders}) AND p.sku<>?`,
      ...keys,
      excludeSku,
    ).catch(() => []),
    all(
      db,
      mc
        ? `SELECT pb.sku, pb.barcode, pb.location_id, l.name AS location_name, p.name, p.category, p.catalog_id, p.archived_at, p.company_id FROM product_barcodes pb JOIN products p USING(sku) LEFT JOIN locations l ON l.id=pb.location_id WHERE LOWER(TRIM(pb.barcode)) IN (${placeholders}) AND pb.sku<>?`
        : `SELECT pb.sku, pb.barcode, pb.location_id, l.name AS location_name, p.name, p.category, p.catalog_id, p.archived_at FROM product_barcodes pb JOIN products p USING(sku) LEFT JOIN locations l ON l.id=pb.location_id WHERE LOWER(TRIM(pb.barcode)) IN (${placeholders}) AND pb.sku<>?`,
      ...keys,
      excludeSku,
    ).catch(() => []),
  ]);
  const skuByKey = new Map();
  for (const r of skuRows || []) {
    const k = normalizeCodeKey(r.sku);
    if (k && !skuByKey.has(k)) skuByKey.set(k, r);
  }
  const barcodeByKey = new Map();
  for (const r of barcodeRows || []) {
    const k = normalizeCodeKey(r.barcode);
    if (k && !barcodeByKey.has(k)) barcodeByKey.set(k, r);
  }
  const conflicts = [];
  for (const { code, key } of unique) {
    const skuMatch = skuByKey.get(key);
    if (skuMatch) {
      if (mc && cid && (skuMatch.company_id || DEFAULT_COMPANY_ID) !== cid) {
        conflicts.push({
          code,
          match_kind: "sku",
          external_tenant: true,
          sku: null,
          name: "Reservado en el catálogo global",
          category: null,
          catalog_id: null,
          archived_at: null,
        });
        continue;
      }
      conflicts.push({
        code,
        match_kind: "sku",
        sku: skuMatch.sku,
        name: skuMatch.name,
        category: canonicalCategory(skuMatch.category),
        catalog_id: skuMatch.catalog_id,
        archived_at: skuMatch.archived_at ?? null,
      });
      continue;
    }
    const barcodeMatch = barcodeByKey.get(key);
    if (barcodeMatch) {
      if (mc && cid && (barcodeMatch.company_id || DEFAULT_COMPANY_ID) !== cid) {
        conflicts.push({
          code,
          match_kind: "barcode",
          external_tenant: true,
          barcode: barcodeMatch.barcode,
          location_id: null,
          location_name: null,
          sku: null,
          name: "Reservado en el catálogo global",
          category: null,
          catalog_id: null,
          archived_at: null,
        });
        continue;
      }
      conflicts.push({
        code,
        match_kind: "barcode",
        barcode: barcodeMatch.barcode,
        location_id: barcodeMatch.location_id || null,
        location_name: barcodeMatch.location_name || null,
        sku: barcodeMatch.sku,
        name: barcodeMatch.name,
        category: canonicalCategory(barcodeMatch.category),
        catalog_id: barcodeMatch.catalog_id,
        archived_at: barcodeMatch.archived_at ?? null,
      });
    }
  }
  return conflicts;
}
export async function checkProductDuplicates(env, query = {}, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const excludeSku = text(query.excludeSku || "", 80);
  const rawCodes = [
    ...(query.sku ? [text(query.sku, 80)] : []),
    ...(Array.isArray(query.branchCodes) ? query.branchCodes.map((c) => text(c, 80)) : []),
  ].filter(Boolean);
  const codeOnly = Boolean(query.codeOnly);
  const rawName = text(query.name || "", 180);
  const normName = normalizeNameKey(rawName);
  const [codeConflicts, allProds] = await Promise.all([
    findCodeConflictsBatch(db, rawCodes, excludeSku, cid),
    !codeOnly && normName.length >= 2
      ? mc
        ? all(
            db,
            "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents FROM products p JOIN items i USING(sku) WHERE p.sku<>? AND p.company_id=?",
            excludeSku,
            cid,
          )
        : all(
            db,
            "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents FROM products p JOIN items i USING(sku) WHERE p.sku<>?",
            excludeSku,
          )
      : Promise.resolve([]),
  ]);
  const nameMatches = [];
  if (!codeOnly && normName.length >= 2) {
    for (const row of allProds || []) {
      const rowNorm = normalizeNameKey(row.name);
      if (!rowNorm) continue;
      const exact = rowNorm === normName;
      if (exact || namesAreSimilar(normName, rowNorm)) {
        nameMatches.push({
          sku: row.sku,
          catalog_id: row.catalog_id,
          name: row.name,
          category: canonicalCategory(row.category),
          image: publicMediaPath(row.image),
          price_cents: Number(row.price_cents || 0),
          archived_at: row.archived_at ?? null,
          match_type: exact ? "exact" : "similar",
        });
      }
    }
    nameMatches.sort((a, b) => Number(a.match_type !== "exact") - Number(b.match_type !== "exact") || String(a.name).localeCompare(String(b.name), "es"));
  }
  return {
    ok: true,
    code_conflicts: codeConflicts,
    name_matches: nameMatches.slice(0, 8),
  };
}
export async function inventoryDuplicatesAudit(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const [prodRows, barcodeRows] = await Promise.all([
    mc
      ? all(
          db,
          "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents, i.on_hand FROM products p JOIN items i USING(sku) WHERE p.company_id=? ORDER BY p.name ASC",
          cid,
        )
      : all(
          db,
          "SELECT p.sku, p.catalog_id, p.name, p.category, p.image, p.archived_at, i.price_cents, i.on_hand FROM products p JOIN items i USING(sku) ORDER BY p.name ASC",
        ),
    mc
      ? all(
          db,
          "SELECT pb.id, pb.sku, pb.barcode, pb.location_id, pb.label, COALESCE(l.display_name, l.name) AS location_name FROM product_barcodes pb JOIN products p ON p.sku=pb.sku LEFT JOIN locations l ON l.id=pb.location_id WHERE p.company_id=?",
          cid,
        ).catch(() => [])
      : all(
          db,
          "SELECT pb.id, pb.sku, pb.barcode, pb.location_id, pb.label, l.name AS location_name FROM product_barcodes pb LEFT JOIN locations l ON l.id=pb.location_id",
        ).catch(() => []),
  ]);
  const prodBySku = new Map();
  const skuKeyGroups = new Map();
  const nameKeyGroups = new Map();
  for (const r of prodRows || []) {
    const item = {
      sku: r.sku,
      catalog_id: r.catalog_id,
      name: r.name,
      category: canonicalCategory(r.category),
      image: publicMediaPath(r.image),
      archived_at: r.archived_at ?? null,
      price_cents: Number(r.price_cents || 0),
      on_hand: r.on_hand === null || r.on_hand === undefined ? null : Number(r.on_hand),
    };
    prodBySku.set(r.sku, item);
    const ck = normalizeCodeKey(r.sku);
    if (ck) {
      if (!skuKeyGroups.has(ck)) skuKeyGroups.set(ck, []);
      skuKeyGroups.get(ck).push({ ...item, source: "sku" });
    }
    const nk = normalizeNameKey(r.name);
    if (nk) {
      if (!nameKeyGroups.has(nk)) nameKeyGroups.set(nk, []);
      nameKeyGroups.get(nk).push(item);
    }
  }
  for (const b of barcodeRows || []) {
    const bk = normalizeCodeKey(b.barcode);
    const ownerProd = prodBySku.get(b.sku);
    if (!bk || !ownerProd) continue;
    if (!skuKeyGroups.has(bk)) skuKeyGroups.set(bk, []);
    skuKeyGroups.get(bk).push({
      ...ownerProd,
      source: "barcode",
      barcode: b.barcode,
      location_id: b.location_id || null,
      location_name: b.location_name || null,
    });
  }
  const codeConflicts = [];
  for (const [codeKey, entries] of skuKeyGroups.entries()) {
    const distinctSkus = new Set(entries.map((e) => e.sku));
    if (distinctSkus.size > 1) {
      codeConflicts.push({
        code_key: codeKey,
        display_code: entries[0].barcode || entries[0].sku,
        entries,
      });
    }
  }
  const nameGroups = [];
  for (const [nameKey, entries] of nameKeyGroups.entries()) {
    if (entries.length > 1) {
      nameGroups.push({
        name_key: nameKey,
        display_name: entries[0].name,
        entries,
      });
    }
  }
  return {
    ok: true,
    total_products: (prodRows || []).length,
    total_barcodes: (barcodeRows || []).length,
    code_conflicts: codeConflicts,
    name_groups: nameGroups,
    summary: {
      code_conflict_count: codeConflicts.length,
      name_group_count: nameGroups.length,
      has_duplicates: codeConflicts.length > 0 || nameGroups.length > 0,
    },
  };
}

function productsQuerySpecs(cid, mc) {
  return [
    {
      sql: mc
        ? "SELECT p.sku,p.catalog_id,p.name,p.category,p.note,p.image,p.version,p.size,p.color,p.archived_at,p.web_published,p.web_risk_ack,p.cost_cents,p.original_price_cents,p.minimum_stock,p.supplier_id,COALESCE(s.display_name,s.name) supplier_name,i.price_cents,i.on_hand,i.reserved,CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand-i.reserved END available FROM products p JOIN items i USING(sku) LEFT JOIN suppliers s ON s.id=p.supplier_id WHERE p.company_id=? ORDER BY p.catalog_id"
        : "SELECT p.sku,p.catalog_id,p.name,p.category,p.note,p.image,p.version,p.size,p.color,p.archived_at,p.web_published,p.web_risk_ack,p.cost_cents,p.original_price_cents,p.minimum_stock,p.supplier_id,s.name supplier_name,i.price_cents,i.on_hand,i.reserved,CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand-i.reserved END available FROM products p JOIN items i USING(sku) LEFT JOIN suppliers s ON s.id=p.supplier_id ORDER BY p.catalog_id",
      params: mc ? [cid] : [],
    },
    {
      sql: mc
        ? "SELECT pb.id, pb.sku, pb.barcode, pb.location_id, pb.label, pb.created_at FROM product_barcodes pb JOIN products p ON p.sku=pb.sku WHERE p.company_id=? ORDER BY pb.created_at ASC"
        : "SELECT id, sku, barcode, location_id, label, created_at FROM product_barcodes ORDER BY created_at ASC",
      params: mc ? [cid] : [],
      optional: true,
    },
    {
      sql: "SELECT DISTINCT sku FROM order_lines UNION SELECT DISTINCT sku FROM stock_movements",
      params: [],
      optional: true,
    },
    {
      sql: "SELECT DISTINCT sku FROM stock_transfers",
      params: [],
      optional: true,
    },
  ];
}

function formatProductsRows(productList, allBarcodes, baseLockedRows, transferLockedRows) {
  const lockedSkus = new Set([
    ...(baseLockedRows || []).map((r) => r.sku),
    ...(transferLockedRows || []).map((r) => r.sku),
  ]);
  const barcodesBySku = new Map();
  for (const b of allBarcodes || []) {
    let list = barcodesBySku.get(b.sku);
    if (!list) {
      list = [];
      barcodesBySku.set(b.sku, list);
    }
    list.push({
      id: b.id,
      sku: b.sku,
      barcode: b.barcode,
      location_id: b.location_id,
      label: b.label || "",
      created_at: b.created_at,
    });
  }
  return (productList || []).map((p) => ({
    ...p,
    category: canonicalCategory(p.category),
    sku_locked: lockedSkus.has(p.sku) ? 1 : 0,
    barcodes: barcodesBySku.get(p.sku) || [],
  }));
}

export async function products(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const specs = productsQuerySpecs(cid, mc);
  const [productList, allBarcodes, baseLockedRows, transferLockedRows] = await batchSelect(db, specs);
  return formatProductsRows(productList, allBarcodes, baseLockedRows, transferLockedRows);
}

function locationsQuerySpec(cid, mc) {
  return mc
    ? {
        sql: "SELECT l.id,COALESCE(l.display_name,l.name) AS name,l.address,l.lat,l.lng,l.geofence_radius_m,l.active,l.is_default,(SELECT COUNT(*) FROM stock_levels s JOIN products p ON p.sku=s.sku WHERE s.location_id=l.id AND s.on_hand IS NOT NULL AND p.company_id=?) counted_products FROM locations l WHERE l.company_id=? ORDER BY l.is_default DESC,l.active DESC,COALESCE(l.display_name,l.name)",
        params: [cid, cid],
      }
    : {
        sql: "SELECT l.id,l.name,l.address,l.lat,l.lng,l.geofence_radius_m,l.active,l.is_default,(SELECT COUNT(*) FROM stock_levels s WHERE s.location_id=l.id AND s.on_hand IS NOT NULL) counted_products FROM locations l ORDER BY l.is_default DESC,l.active DESC,l.name",
        params: [],
      };
}

export async function locations(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const mc = await hasMultiCompany(db);
  const spec = locationsQuerySpec(companyOf(companyId), mc);
  return all(db, spec.sql, ...spec.params);
}
export function parseSupplierRating(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw === "boolean") fail(400, "La calificación del proveedor debe ser 1 (Mala), 2 (Bueno) o 3 (Excelente).");
  const s = String(raw).trim();
  if (!/^\d+$/.test(s)) fail(400, "La calificación del proveedor debe ser 1 (Mala), 2 (Bueno) o 3 (Excelente).");
  const n = Number(s);
  if (!Number.isInteger(n) || n < 1 || n > 3) {
    fail(400, "La calificación del proveedor debe ser 1 (Mala), 2 (Bueno) o 3 (Excelente).");
  }
  return n;
}
export async function suppliers(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  if (await hasMultiCompany(db)) {
    const cid = companyOf(companyId);
    return all(
      db,
      "SELECT s.id,COALESCE(s.display_name,s.name) AS name,s.contact_name,s.phone,s.email,s.notes,s.active,s.rating,(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id AND p.company_id=?) product_count FROM suppliers s WHERE s.company_id=? ORDER BY s.active DESC,COALESCE(s.rating,0) DESC,COALESCE(s.display_name,s.name)",
      cid,
      cid,
    );
  }
  return all(
    db,
    "SELECT s.id,s.name,s.contact_name,s.phone,s.email,s.notes,s.active,s.rating,(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id) product_count FROM suppliers s ORDER BY s.active DESC,COALESCE(s.rating,0) DESC,s.name",
  );
}
export async function resolveCompanyLocationId(db, companyId, requestedId) {
  const cid = companyOf(companyId);
  const clean = text(requestedId, 80);
  const mc = await hasMultiCompany(db);
  if (clean && mc) {
    const ownLoc = await first(
      db,
      "SELECT id FROM locations WHERE id = ? AND company_id = ? LIMIT 1",
      clean,
      cid,
    );
    if (ownLoc?.id) return ownLoc.id;
  } else if (clean && clean !== "location-main") {
    return clean;
  }
  if (cid === DEFAULT_COMPANY_ID && !mc) return clean || "location-main";
  const def = await first(
    db,
    mc
      ? "SELECT id FROM locations WHERE company_id=? AND active=1 ORDER BY is_default DESC,created_at ASC LIMIT 1"
      : "SELECT id FROM locations WHERE active=1 ORDER BY is_default DESC,created_at ASC LIMIT 1",
    ...(mc ? [cid] : []),
  );
  return def?.id || (cid === DEFAULT_COMPANY_ID ? "location-main" : clean || "location-main");
}
function inventoryLevelsQuerySpec(location, isDefault, cid, mc) {
  const effResSql = `(COALESCE(l.reserved,0)+CASE WHEN ?=1 THEN MAX(0,i.reserved-COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku=l.sku),0)) ELSE 0 END)`;
  return mc
    ? {
        sql: `SELECT l.sku,l.location_id,l.on_hand,${effResSql} AS reserved,CASE WHEN l.on_hand IS NULL THEN NULL ELSE MAX(0,l.on_hand-${effResSql}) END AS available,l.updated_at FROM stock_levels l JOIN items i USING(sku) JOIN products p USING(sku) WHERE l.location_id=? AND p.company_id=?`,
        params: [isDefault, isDefault, location, cid],
        optional: true,
      }
    : {
        sql: `SELECT l.sku,l.location_id,l.on_hand,${effResSql} AS reserved,CASE WHEN l.on_hand IS NULL THEN NULL ELSE MAX(0,l.on_hand-${effResSql}) END AS available,l.updated_at FROM stock_levels l JOIN items i USING(sku) WHERE l.location_id=?`,
        params: [isDefault, isDefault, location],
        optional: true,
      };
}

export async function inventoryLevels(env, locationId, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const location = mc
    ? await resolveCompanyLocationId(db, cid, locationId)
    : text(locationId, 80) || "location-main";
  const exists = mc
    ? await first(db, "SELECT id,is_default FROM locations WHERE id=? AND active=1 AND company_id=?", location, cid)
    : await first(db, "SELECT id,is_default FROM locations WHERE id=? AND active=1", location);
  if (!exists) fail(404, "La sede seleccionada no está activa.");
  const spec = inventoryLevelsQuerySpec(location, exists.is_default, cid, mc);
  return all(db, spec.sql, ...spec.params);
}
const formatCashSessionRow = (s) => {
  if (!s) return null;
  const salesCents = Number(s.sales_cents || 0);
  const movesCents = Number(s.movements_cents || 0);
  return {
    id: s.id,
    opened_at: s.opened_at,
    opening_cents: s.opening_cents,
    closed_at: s.closed_at,
    counted_cents: s.counted_cents,
    expected_cents: s.opening_cents + salesCents + movesCents,
    location_id: s.location_id,
    sales_cents: salesCents,
    movements_cents: movesCents,
  };
};
export async function cashSession(env, locationId = "location-main", companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const loc = mc ? await resolveCompanyLocationId(db, cid, locationId) : locationId;
  const s = mc
    ? await first(
        db,
        `SELECT c.id,c.opened_at,c.opening_cents,c.closed_at,c.counted_cents,c.expected_cents,c.location_id,
                COALESCE((SELECT SUM(f.amount_cents) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=c.id AND p.provider='cash'),0) AS sales_cents,
                COALESCE((SELECT SUM(cm.amount_cents) FROM cash_movements cm WHERE cm.session_id=c.id),0) AS movements_cents
         FROM cash_sessions c
         WHERE c.closed_at IS NULL AND c.location_id=? AND c.company_id=?`,
        loc,
        cid,
      )
    : await first(
        db,
        `SELECT c.id,c.opened_at,c.opening_cents,c.closed_at,c.counted_cents,c.expected_cents,c.location_id,
                COALESCE((SELECT SUM(f.amount_cents) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=c.id AND p.provider='cash'),0) AS sales_cents,
                COALESCE((SELECT SUM(cm.amount_cents) FROM cash_movements cm WHERE cm.session_id=c.id),0) AS movements_cents
         FROM cash_sessions c
         WHERE c.closed_at IS NULL AND c.location_id=?`,
        loc,
      );
  return formatCashSessionRow(s);
}
const SALE_SELECT_COLS =
  "o.id,o.channel,o.state,o.total_cents,o.currency,o.paid_at,m.customer,m.method,m.session_id,m.received_cents,m.change_cents,m.payment_reference,m.split_payments_json,m.location_id,l.name location_name,t.doc_type,t.serie,t.correlativo,t.number_formatted,t.customer_doc_type,t.customer_doc_number,t.customer_address,t.subtotal_cents,t.igv_cents,t.tax_mode,t.sunat_status,t.sunat_code,t.sunat_description,t.digest_value,CASE WHEN t.xml_signed IS NOT NULL AND t.xml_signed<>'' THEN 1 ELSE 0 END has_xml,CASE WHEN t.cdr_xml IS NOT NULL AND t.cdr_xml<>'' THEN 1 ELSE 0 END has_cdr";
const formatSalesRows = async (rows, lines, secretSalt = "") => {
  const linesByOrder = new Map();
  for (const l of lines || []) {
    let list = linesByOrder.get(l.order_id);
    if (!list) {
      list = [];
      linesByOrder.set(l.order_id, list);
    }
    list.push(l);
  }
  return Promise.all((rows || []).map(async (r) => {
    const orderLines = linesByOrder.get(r.id) || [];
    let splitPayments = null;
    if (r.split_payments_json) {
      try {
        splitPayments = JSON.parse(r.split_payments_json);
      } catch {}
    }
    const sig = await computeVoucherSigHmac(r.id, r.paid_at, r.total_cents, secretSalt);
    return {
      ...r,
      customer: r.customer || "Cliente general",
      method: r.method || "culqi",
      split_payments: splitPayments,
      voucher_sig: sig,
      voucher_url: `/comprobante/${encodeURIComponent(r.id)}?sig=${encodeURIComponent(sig)}`,
      lines: orderLines,
      units: orderLines.reduce((n, l) => n + l.quantity, 0),
    };
  }));
};
export async function saleById(env, orderId) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const [row, lines] = await Promise.all([
    first(
      db,
      `SELECT ${SALE_SELECT_COLS} FROM orders o LEFT JOIN sale_meta m ON o.id=m.order_id LEFT JOIN locations l ON l.id=m.location_id LEFT JOIN tax_documents t ON t.order_id=o.id WHERE o.id=? LIMIT 1`,
      orderId,
    ),
    all(
      db,
      "SELECT l.order_id,l.sku,l.quantity,l.unit_price_cents,p.name,p.image,p.category FROM order_lines l JOIN products p USING(sku) WHERE l.order_id=?",
      orderId,
    ),
  ]);
  if (!row) return null;
  const formatted = await formatSalesRows([row], lines, env.CREDENTIAL_ENCRYPTION_KEY || "");
  return formatted[0];
}
export async function sales(env, after = 0, locationId = null, opts = {}) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(opts?.companyId);
  const limit = Number.isInteger(opts?.limit) && opts.limit > 0 ? Math.min(opts?.limit, 500) : null;
  const offset = Number.isInteger(opts?.offset) && opts.offset >= 0 ? opts.offset : 0;
  const saleColsMc = SALE_SELECT_COLS.replace("l.name location_name", "COALESCE(l.display_name,l.name) location_name");
  const companyFilter = mc ? " AND COALESCE(m.company_id,'company-xiliana')=?" : "";
  const salt = env.CREDENTIAL_ENCRYPTION_KEY || "";
  if (limit !== null) {
    const rows = await all(
      db,
      `SELECT ${mc ? saleColsMc : SALE_SELECT_COLS} FROM orders o LEFT JOIN sale_meta m ON o.id=m.order_id LEFT JOIN locations l ON l.id=m.location_id LEFT JOIN tax_documents t ON t.order_id=o.id WHERE o.state IN('paid','paid_stock_conflict') AND o.paid_at>=? AND (? IS NULL OR m.location_id=?)${companyFilter} ORDER BY o.paid_at DESC,o.id DESC LIMIT ? OFFSET ?`,
      after,
      locationId,
      locationId,
      ...(mc ? [cid] : []),
      limit,
      offset,
    );
    if (!rows || !rows.length) return [];
    const orderIds = rows.map((r) => r.id);
    const placeholders = orderIds.map(() => "?").join(",");
    const lines = await all(
      db,
      `SELECT l.order_id,l.sku,l.quantity,l.unit_price_cents,p.name,p.image,p.category FROM order_lines l JOIN products p USING(sku) WHERE l.order_id IN (${placeholders})`,
      ...orderIds,
    );
    return await formatSalesRows(rows, lines, salt);
  }
  const [rows, lines] = await Promise.all([
    all(
      db,
      `SELECT ${mc ? saleColsMc : SALE_SELECT_COLS} FROM orders o LEFT JOIN sale_meta m ON o.id=m.order_id LEFT JOIN locations l ON l.id=m.location_id LEFT JOIN tax_documents t ON t.order_id=o.id WHERE o.state IN('paid','paid_stock_conflict') AND o.paid_at>=? AND (? IS NULL OR m.location_id=?)${companyFilter} ORDER BY o.paid_at DESC,o.id DESC`,
      after,
      locationId,
      locationId,
      ...(mc ? [cid] : []),
    ),
    all(
      db,
      `SELECT l.order_id,l.sku,l.quantity,l.unit_price_cents,p.name,p.image,p.category FROM order_lines l JOIN products p USING(sku) JOIN orders o ON o.id=l.order_id LEFT JOIN sale_meta m ON m.order_id=o.id WHERE o.paid_at>=? AND o.state IN('paid','paid_stock_conflict') AND (? IS NULL OR m.location_id=?)${companyFilter}`,
      after,
      locationId,
      locationId,
      ...(mc ? [cid] : []),
    ),
  ]);
  return await formatSalesRows(rows, lines, salt);
}
function dashboardWindow(period = "month") {
  const day = Math.floor((epoch() - 18000) / 86400) * 86400 + 18000;
  const month = new Date((day - 18000) * 1000);
  month.setUTCDate(1);
  const start =
    period === "today"
      ? day
      : period === "week"
        ? day - 6 * 86400
        : period === "30days"
          ? day - 29 * 86400
          : Math.floor(month.getTime() / 1000) + 18000;
  const end = day + 86400;
  return { start, end, duration: end - start };
}

export async function dashboard(env, period = "month", locationId = "location-main", cache = null, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const resolvedLoc = cache?.resolvedLocationId
    ? cache.resolvedLocationId
    : (mc ? await resolveCompanyLocationId(db, cid, locationId) : locationId);
  const { start, end, duration } = dashboardWindow(period);
  const [salesSource, levels, rawProducts, receipts] = await Promise.all([
    Array.isArray(cache?.sales)
      ? Promise.resolve(
          cache.sales.filter(
            (s) => s.paid_at >= start - duration && (!resolvedLoc || s.location_id === resolvedLoc),
          ),
        )
      : sales(env, start - duration, resolvedLoc, { companyId: cid }),
    Array.isArray(cache?.levels)
      ? Promise.resolve(cache.levels)
      : inventoryLevels(env, resolvedLoc, cid).catch(() => []),
    Array.isArray(cache?.products)
      ? Promise.resolve(cache.products)
      : products(env, cid),
    cache?.receiptsAmount !== undefined
      ? Promise.resolve({ amount: cache.receiptsAmount })
      : first(
          env.XILIANA_DB,
          "SELECT COALESCE(SUM(f.amount_cents),0) amount FROM financial_entries f JOIN payments py USING(payment_key) JOIN sale_meta m ON m.order_id=py.order_id WHERE f.created_at>=? AND f.created_at<? AND m.location_id=?",
          start,
          end,
          resolvedLoc,
        ),
  ]);
  const allSales = salesSource.filter((s) => s.state === "paid"),
    selected = allSales.filter((s) => s.paid_at >= start && s.paid_at < end),
    previous = allSales.filter((s) => s.paid_at < start);
  const levelBySku = new Map(levels.map((l) => [l.sku, l]));
  const p = rawProducts.filter((product) => !product.archived_at).map((product) => {
    const level = levelBySku.get(product.sku);
    return level ? { ...product, on_hand: level.on_hand, available: level.available } : product;
  }),
    total = selected.reduce((n, s) => n + s.total_cents, 0),
    prev = previous.reduce((n, s) => n + s.total_cents, 0),
    methods = {},
    categories = {},
    top = {};
  for (const s of selected) {
    if (s.method === "mixed" && Array.isArray(s.split_payments)) {
      for (const sp of s.split_payments) {
        methods[sp.method] = (methods[sp.method] || 0) + Number(sp.amount_cents || 0);
      }
    } else {
      methods[s.method] = (methods[s.method] || 0) + s.total_cents;
    }
    for (const l of s.lines) {
      categories[l.category] =
        (categories[l.category] || 0) + l.quantity * l.unit_price_cents;
      const item = (top[l.sku] ??= {
        name: l.name,
        image: l.image,
        sku: l.sku,
        units: 0,
        amount: 0,
      });
      item.units += l.quantity;
      item.amount += l.quantity * l.unit_price_cents;
    }
  }
  const trend = [];
  for (let t = start; t < end; t += 86400)
    trend.push({
      date: new Date((t - 18000) * 1000).toISOString().slice(0, 10),
      amount: selected
        .filter((s) => s.paid_at >= t && s.paid_at < t + 86400)
        .reduce((n, s) => n + s.total_cents, 0),
    });
  return {
    total_cents: total,
    receipts_cents: receipts.amount,
    orders: selected.length,
    units: selected.reduce((n, s) => n + s.units, 0),
    average_cents: selected.length ? Math.round(total / selected.length) : 0,
    change_pct: prev ? Math.round(((total - prev) / prev) * 1000) / 10 : null,
    trend,
    methods,
    categories,
    top: Object.values(top)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5),
    recent: selected.slice(0, 6),
    unknown_stock: p.filter((p) => p.on_hand === null).length,
    low_stock: p.filter(
      (p) => p.available !== null && p.available > 0 && p.available <= (p.minimum_stock ?? 2),
    ).length,
    out_of_stock: p.filter((p) => p.available === 0).length,
    counted: p.filter((p) => p.on_hand !== null).length,
    product_count: p.length,
    stock_units: p.reduce((n, p) => n + (p.on_hand || 0), 0),
    inventory_value_cents: p.reduce(
      (n, p) => n + (p.on_hand || 0) * p.price_cents,
      0,
    ),
    cash: cache?.cash !== undefined ? cache.cash : await cashSession(env, resolvedLoc, cid),
    period_start: trend[0].date,
    period_end: trend.at(-1).date,
  };
}
export async function count(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede contar inventario.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    sku = text(p.sku, 80),
    locationId = mc ? await resolveCompanyLocationId(db, cid, p.location_id) : (text(p.location_id, 80) || "location-main"),
    quantity = quant(p.quantity),
    note = text(p.note, 200);
  if (!note) fail(400, "Ingresa un motivo.");
  const old = mc
    ? await first(
        db,
        "SELECT p.version,p.archived_at,p.company_id,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE sku=? AND p.company_id=?",
        sku,
        cid,
      )
    : await first(
        db,
        "SELECT p.version,p.archived_at,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE sku=?",
        sku,
      );
  if (!old) fail(404, "Producto no encontrado.");
  const level = mc
    ? await first(db, "SELECT l.on_hand,COALESCE(lo.display_name,lo.name) AS name FROM stock_levels l JOIN locations lo ON lo.id=l.location_id WHERE l.sku=? AND l.location_id=? AND lo.active=1 AND lo.company_id=?", sku, locationId, cid)
    : await first(db, "SELECT l.on_hand,lo.name FROM stock_levels l JOIN locations lo ON lo.id=l.location_id WHERE l.sku=? AND l.location_id=? AND lo.active=1", sku, locationId);
  if (!level) fail(404, "No existe stock configurado para esa sede.");
  const other = await first(db, "SELECT COALESCE(SUM(on_hand),0) quantity,COUNT(on_hand) counted FROM stock_levels WHERE sku=? AND location_id<>?", sku, locationId);
  const nextTotal = other.quantity + quantity;
  if (old.archived_at || old.version !== p.version || nextTotal < old.reserved)
    fail(409, "Actualiza la lista y comprueba las reservas antes de contar.");
  await mutate(
    env,
    user,
    "inventory.count",
    "product",
    sku,
    old,
    { quantity, note, location_id: locationId, location: level.name },
    [
      stmt(db, "UPDATE stock_levels SET on_hand=?,updated_at=? WHERE sku=? AND location_id=?", quantity, epoch(), sku, locationId),
      stmt(db, "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?", sku, sku),
      stmt(db, "UPDATE products SET version=version+1 WHERE sku=?", sku),
      stmt(
        db,
        "INSERT INTO inventory_audit VALUES(?,?,?,?,?,?)",
        crypto.randomUUID(),
        sku,
        old.on_hand,
        nextTotal,
        `${level.name}: ${note}`,
        epoch(),
      ),
    ],
    "EXISTS(SELECT 1 FROM products p JOIN items i USING(sku) JOIN locations lo ON lo.id=? AND lo.active=1 WHERE p.sku=? AND p.version=? AND p.archived_at IS NULL AND i.reserved<=(SELECT COALESCE(SUM(on_hand),0) FROM stock_levels WHERE sku=?))",
    [locationId, sku, p.version, sku],
  );
  return { message: `Stock actualizado en ${level.name}` };
}
export async function archive(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede archivar productos.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    sku = text(p.sku, 80),
    old = mc
      ? await first(
          db,
          "SELECT p.*,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE sku=? AND p.company_id=?",
          sku,
          cid,
        )
      : await first(
          db,
          "SELECT p.*,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE sku=?",
          sku,
        );
  if (!old) fail(404, "Producto no encontrado.");
  if (
    typeof p.archived !== "boolean" ||
    old.version !== p.version ||
    (p.archived && old.reserved > 0)
  )
    fail(409, "Revisa la versión del producto y sus reservas activas.");
  await mutate(
    env,
    user,
    p.archived ? "product.archive" : "product.restore",
    "product",
    sku,
    { archived_at: old.archived_at },
    { archived: p.archived },
    [
      stmt(
        db,
        "UPDATE products SET archived_at=?,version=version+1 WHERE sku=?",
        p.archived ? epoch() : null,
        sku,
      ),
    ],
    "EXISTS(SELECT 1 FROM products p JOIN items i USING(sku) WHERE sku=? AND version=? AND (?=0 OR reserved=0))",
    [sku, p.version, p.archived ? 1 : 0],
  );
  return { message: p.archived ? "Producto archivado" : "Producto restaurado" };
}
const webMissing = (product) => [
  !String(product.name || "").trim() && "nombre",
  !String(product.category || "").trim() && "categoría",
  product.price_cents === null || product.price_cents === undefined ? "precio" : null,
  !String(product.image || "").trim() && "fotografía principal",
  product.on_hand === null || product.on_hand === undefined ? "stock sin contar" : null,
].filter(Boolean);
export async function publishProduct(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede cambiar la publicación en la web.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    sku = text(p.sku, 80);
  if (mc && p.published) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "web_catalog", "El Catálogo Web en vivo pertenece al Plan Omnicanal + Catálogo Web (S/ 169.90/mes) o superior.");
  }
  const old = mc
    ? await first(db, "SELECT p.sku,p.catalog_id,p.name,p.category,p.image,p.version,p.archived_at,p.web_published,p.web_risk_ack,i.price_cents,i.on_hand,i.reserved,CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand-i.reserved END available FROM products p JOIN items i USING(sku) WHERE p.sku=? AND p.company_id=?", sku, cid)
    : await first(db, "SELECT p.sku,p.catalog_id,p.name,p.category,p.image,p.version,p.archived_at,p.web_published,p.web_risk_ack,i.price_cents,i.on_hand,i.reserved,CASE WHEN i.on_hand IS NULL THEN NULL ELSE i.on_hand-i.reserved END available FROM products p JOIN items i USING(sku) WHERE p.sku=?", sku);
  if (!old) fail(404, "Producto no encontrado.");
  if (typeof p.published !== "boolean" || old.version !== p.version)
    fail(409, "Actualiza el producto y vuelve a intentarlo.");
  if (p.published && old.archived_at)
    fail(409, "Restaura el producto antes de mostrarlo en la página web.");
  if (p.published && !isWebCardCategory(old.category))
    fail(400, "Esta categoría aún no tiene sección en la página web; el producto se mantendrá solo en tu tienda.");
  if (p.published && old.available === 0)
    fail(409, "No se puede mostrar un producto sin unidades disponibles.");
  const missing = webMissing(old);
  if (p.published && missing.length && p.risk_confirmed !== true)
    fail(400, `Confirma el riesgo: falta ${missing.join(", ")}.`);
  await mutate(
    env, user, p.published ? "product.web.publish" : "product.web.hide", "product", sku,
    { web_published: old.web_published, web_risk_ack: old.web_risk_ack },
    { web_published: p.published, missing, risk_confirmed: Boolean(p.risk_confirmed) },
    [stmt(db, "UPDATE products SET web_published=?,web_risk_ack=?,version=version+1 WHERE sku=?", p.published ? 1 : 0, p.published && missing.length ? 1 : 0, sku)],
    "EXISTS(SELECT 1 FROM products p JOIN items i USING(sku) WHERE p.sku=? AND p.version=? AND (?=0 OR i.on_hand IS NULL OR i.on_hand-i.reserved>0))",
    [sku, p.version, p.published ? 1 : 0],
  );
  return { message: p.published ? "Producto publicado en la web" : "Producto oculto de la web", missing };
}
export async function validateAndPrepareBarcodes(db, sku, barcodes, excludeSku = sku, companyId = null) {
  if (!Array.isArray(barcodes) || !barcodes.length) return [];
  const cid = companyId ? companyOf(companyId) : null;
  const mc = cid ? await hasMultiCompany(db) : false;
  const cleaned = [];
  const seenUniversal = new Set();
  const seenBranch = new Set();
  const seenBranchCodes = new Set();
  const now = epoch();
  const parsed = [];
  const locIds = new Set();
  const lowerCodes = new Set();

  for (const item of barcodes) {
    const rawCode = typeof item === "string" ? item : item?.barcode;
    const code = text(rawCode, 80);
    if (!code) fail(400, "El código de barras no puede estar vacío.");
    const locId = (typeof item === "object" && item?.location_id)
      ? text(item.location_id, 80) || null
      : null;
    const label = (typeof item === "object" && item?.label)
      ? text(item.label, 80)
      : "";
    const lowerCode = code.toLowerCase();
    if (sku && lowerCode === sku.toLowerCase()) {
      fail(400, `El código '${code}' es idéntico al SKU principal del producto.`);
    }
    if (locId) locIds.add(locId);
    lowerCodes.add(lowerCode);
    parsed.push({ item, code, lowerCode, locId, label });
  }

  const locList = [...locIds];
  const codeList = [...lowerCodes];
  const locPh = locList.map(() => "?").join(",");
  const codePh = codeList.map(() => "?").join(",");
  const [activeLocRows, skuConflictRows, barcodeConflictRows] = await Promise.all([
    locList.length
      ? all(
          db,
          mc && cid
            ? `SELECT id FROM locations WHERE id IN (${locPh}) AND active=1 AND company_id=?`
            : `SELECT id FROM locations WHERE id IN (${locPh}) AND active=1`,
          ...(mc && cid ? [...locList, cid] : locList),
        )
      : Promise.resolve([]),
    all(
      db,
      mc
        ? `SELECT sku, name, company_id FROM products WHERE LOWER(TRIM(sku)) IN (${codePh}) AND sku<>?`
        : `SELECT sku, name FROM products WHERE LOWER(TRIM(sku)) IN (${codePh}) AND sku<>?`,
      ...codeList,
      excludeSku,
    ),
    all(
      db,
      mc
        ? `SELECT pb.sku, pb.barcode, pb.location_id, p.company_id FROM product_barcodes pb JOIN products p ON p.sku=pb.sku WHERE LOWER(pb.barcode) IN (${codePh}) AND pb.sku<>?`
        : `SELECT sku, barcode, location_id FROM product_barcodes WHERE LOWER(barcode) IN (${codePh}) AND sku<>?`,
      ...codeList,
      excludeSku,
    ),
  ]);

  const activeLocSet = new Set((activeLocRows || []).map((r) => r.id));
  const skuConflictMap = new Map();
  for (const r of skuConflictRows || []) {
    const k = normalizeCodeKey(r.sku);
    if (k && !skuConflictMap.has(k)) skuConflictMap.set(k, r);
  }
  const universalConflictMap = new Map();
  const branchConflictMap = new Map();
  for (const r of barcodeConflictRows || []) {
    const k = normalizeCodeKey(r.barcode);
    if (!k) continue;
    if (!r.location_id) {
      if (!universalConflictMap.has(k)) universalConflictMap.set(k, r);
    } else {
      const bk = `${k}::${r.location_id}`;
      if (!branchConflictMap.has(bk)) branchConflictMap.set(bk, r);
    }
  }

  for (const { item, code, lowerCode, locId, label } of parsed) {
    if (locId && !activeLocSet.has(locId)) {
      fail(400, `La sede '${locId}' no existe o no está activa.`);
    }
    const otherSkuConflict = skuConflictMap.get(lowerCode);
    if (otherSkuConflict) {
      if (mc && cid && (otherSkuConflict.company_id || DEFAULT_COMPANY_ID) !== cid) {
        fail(409, `El código '${code}' ya está reservado en el catálogo global.`);
      }
      fail(
        409,
        `El código '${code}' ya está registrado como código principal de "${otherSkuConflict.name}" (${otherSkuConflict.sku}).`,
      );
    }
    if (!locId) {
      if (seenUniversal.has(lowerCode)) {
        fail(400, `Código universal duplicado en la lista: '${code}'`);
      }
      if (seenBranchCodes.has(lowerCode)) {
        fail(400, `El código '${code}' no puede ser Universal y específico de sede a la vez.`);
      }
      seenUniversal.add(lowerCode);
      const conflictRow = universalConflictMap.get(lowerCode);
      if (conflictRow) {
        if (mc && cid && (conflictRow.company_id || DEFAULT_COMPANY_ID) !== cid) {
          fail(409, `El código universal '${code}' ya está reservado en el catálogo global.`);
        }
        fail(409, `El código universal '${code}' ya está registrado para el producto '${conflictRow.sku}'.`);
      }
    } else {
      if (seenUniversal.has(lowerCode)) {
        fail(400, `El código '${code}' ya está definido como Universal.`);
      }
      const branchKey = `${lowerCode}::${locId}`;
      if (seenBranch.has(branchKey)) {
        fail(400, `Código duplicado para la misma sede en la lista: '${code}'`);
      }
      seenBranch.add(branchKey);
      seenBranchCodes.add(lowerCode);
      if (branchConflictMap.has(branchKey)) {
        fail(409, `El código '${code}' ya está asignado a otro producto en esta sede.`);
      }
    }
    cleaned.push({
      id: (typeof item === "object" && item?.id) ? text(item.id, 80) : crypto.randomUUID(),
      sku,
      barcode: code,
      location_id: locId,
      label,
      created_at: now,
    });
  }
  return cleaned;
}
export async function saveProductBarcodes(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede gestionar códigos de barras.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    sku = text(p?.sku, 80);
  if (!sku) fail(400, "Código SKU requerido.");

  const product = mc
    ? await first(db, "SELECT sku, name, version FROM products WHERE sku=? AND company_id=?", sku, cid)
    : await first(db, "SELECT sku, name, version FROM products WHERE sku=?", sku);
  if (!product) fail(404, "Producto no encontrado.");

  // Single barcode addition mode
  if (p?.barcode !== undefined && !Array.isArray(p?.barcodes)) {
    const rawBarcode = text(p.barcode, 80);
    if (!rawBarcode) fail(400, "Código de barras inválido.");
    const locId = p.location_id ? text(p.location_id, 40) : null;
    const label = p.label ? text(p.label, 80) : null;

    if (rawBarcode.toLowerCase() === sku.toLowerCase()) {
      fail(400, "El código de barras no puede coincidir con el SKU principal.");
    }
    const otherSkuConflict = await first(
      db,
      mc
        ? "SELECT sku, name, company_id FROM products WHERE LOWER(TRIM(sku))=LOWER(?) AND sku<>? LIMIT 1"
        : "SELECT sku, name FROM products WHERE LOWER(TRIM(sku))=LOWER(?) AND sku<>? LIMIT 1",
      rawBarcode,
      sku,
    );
    if (otherSkuConflict) {
      if (mc && (otherSkuConflict.company_id || DEFAULT_COMPANY_ID) !== cid) {
        fail(409, `El código '${rawBarcode}' ya está reservado en el catálogo global.`);
      }
      fail(
        409,
        `El código '${rawBarcode}' ya pertenece como código principal a "${otherSkuConflict.name}" (${otherSkuConflict.sku}).`,
      );
    }

    if (locId) {
      const loc = mc
        ? await first(db, "SELECT id, active FROM locations WHERE id=? AND company_id=?", locId, cid)
        : await first(db, "SELECT id, active FROM locations WHERE id=?", locId);
      if (!loc || !loc.active) fail(400, "La sede especificada no existe o está inactiva.");
      const conflict = await first(
        db,
        "SELECT sku FROM product_barcodes WHERE barcode=? COLLATE NOCASE AND location_id=?",
        rawBarcode,
        locId
      );
      if (conflict) fail(409, "Código de barras ya asignado en este ámbito.");
    } else {
      const conflict = await first(
        db,
        "SELECT sku FROM product_barcodes WHERE barcode=? COLLATE NOCASE AND location_id IS NULL",
        rawBarcode
      );
      if (conflict) fail(409, "Código de barras ya asignado en este ámbito.");
    }

    const id = crypto.randomUUID();
    const now = epoch();
    const statements = [
      stmt(
        db,
        "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES(?,?,?,?,?,?)",
        id,
        sku,
        rawBarcode,
        locId,
        label,
        now,
      ),
      stmt(db, "UPDATE products SET version=version+1 WHERE sku=?", sku),
    ];

    await mutate(
      env,
      user,
      "product.barcodes.add",
      "product",
      sku,
      { sku },
      { barcode: rawBarcode, location_id: locId, id },
      statements,
      "EXISTS(SELECT 1 FROM products WHERE sku=?)",
      [sku],
    );

    return {
      success: true,
      id,
      sku,
      barcode: rawBarcode,
      location_id: locId,
      label,
      count: 1,
      message: "Código de barra agregado",
    };
  }

  // Bulk replace mode
  const barcodes = await validateAndPrepareBarcodes(db, sku, p?.barcodes || [], sku, cid);
  const statements = [
    stmt(db, "DELETE FROM product_barcodes WHERE sku=?", sku),
    ...barcodes.map((b) =>
      stmt(
        db,
        "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES(?,?,?,?,?,?)",
        b.id,
        b.sku,
        b.barcode,
        b.location_id,
        b.label,
        b.created_at,
      ),
    ),
    stmt(db, "UPDATE products SET version=version+1 WHERE sku=?", sku),
  ];

  await mutate(
    env,
    user,
    "product.barcodes.update",
    "product",
    sku,
    { sku },
    { barcodes: barcodes.map((b) => ({ barcode: b.barcode, location_id: b.location_id })) },
    statements,
    "EXISTS(SELECT 1 FROM products WHERE sku=?)",
    [sku],
  );

  return { message: "Códigos de barra actualizados", count: barcodes.length, sku };
}

export async function deleteProductBarcode(env, user, id, payload) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede eliminar códigos de barras.");
  const db = env.XILIANA_DB;

  let barcodeRow = null;
  if (id) {
    barcodeRow = await first(db, "SELECT id, sku, barcode FROM product_barcodes WHERE id=?", id);
  } else if (payload?.sku && payload?.barcode) {
    barcodeRow = await first(
      db,
      "SELECT id, sku, barcode FROM product_barcodes WHERE sku=? AND barcode=? COLLATE NOCASE",
      payload.sku,
      text(payload.barcode, 80)
    );
  }

  if (!barcodeRow) {
    return { success: true, message: "Código no encontrado o ya eliminado." };
  }
  if (await hasMultiCompany(db)) {
    const ownerCheck = await first(db, "SELECT sku FROM products WHERE sku=? AND company_id=?", barcodeRow.sku, companyOf(user));
    if (!ownerCheck) fail(404, "Producto no encontrado.");
  }

  const statements = [
    stmt(db, "DELETE FROM product_barcodes WHERE id=?", barcodeRow.id),
    stmt(db, "UPDATE products SET version=version+1 WHERE sku=?", barcodeRow.sku),
  ];

  await mutate(
    env,
    user,
    "product.barcodes.delete",
    "product",
    barcodeRow.sku,
    { id: barcodeRow.id, sku: barcodeRow.sku },
    { deleted_barcode: barcodeRow.barcode },
    statements,
    "EXISTS(SELECT 1 FROM products WHERE sku=?)",
    [barcodeRow.sku],
  );

  return { success: true, message: "Código de barra eliminado" };
}

export async function lookupBarcode(env, user, code, locationId) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const target = text(code, 80);
  if (!target) fail(400, "Código requerido.");
  const locId = locationId ? text(locationId, 40) : null;

  let matchSku = null;
  let matchedBranch = null;

  // Priority 1: Match active branch barcode
  if (locId) {
    const row = mc
      ? await first(
          db,
          "SELECT pb.sku FROM product_barcodes pb JOIN products p USING(sku) WHERE pb.barcode = ? COLLATE NOCASE AND pb.location_id = ? AND p.company_id = ?",
          target,
          locId,
          cid,
        )
      : await first(
          db,
          "SELECT sku FROM product_barcodes WHERE barcode = ? COLLATE NOCASE AND location_id = ?",
          target,
          locId,
        );
    if (row) {
      matchSku = row.sku;
      matchedBranch = locId;
    }
  }

  // Priority 2: Match universal barcode
  if (!matchSku) {
    const row = mc
      ? await first(
          db,
          "SELECT pb.sku FROM product_barcodes pb JOIN products p USING(sku) WHERE pb.barcode = ? COLLATE NOCASE AND pb.location_id IS NULL AND p.company_id = ?",
          target,
          cid,
        )
      : await first(
          db,
          "SELECT sku FROM product_barcodes WHERE barcode = ? COLLATE NOCASE AND location_id IS NULL",
          target,
        );
    if (row) {
      matchSku = row.sku;
      matchedBranch = "universal";
    }
  }

  // Priority 3: Fallback match SKU or catalog_id
  if (!matchSku) {
    const row = mc
      ? await first(
          db,
          "SELECT sku FROM products WHERE company_id = ? AND (sku = ? COLLATE NOCASE OR catalog_id = ? COLLATE NOCASE)",
          cid,
          target,
          target,
        )
      : await first(
          db,
          "SELECT sku FROM products WHERE sku = ? COLLATE NOCASE OR catalog_id = ? COLLATE NOCASE",
          target,
          target,
        );
    if (row) {
      matchSku = row.sku;
      matchedBranch = "sku";
    }
  }

  if (!matchSku) {
    fail(404, "Código no encontrado.");
  }

  const product = await first(
    db,
    `SELECT p.sku, p.catalog_id, p.name, p.category, p.cost_cents, p.note, p.image, i.price_cents, i.on_hand
     FROM products p
     JOIN items i USING(sku)
     WHERE p.sku = ?`,
    matchSku
  );

  return {
    found: true,
    sku: matchSku,
    barcode: target,
    matched_branch: matchedBranch,
    product,
  };
}
export async function updateProductDetails(env, user, p) {
  if (!['owner', 'inventory', 'support'].includes(user.role))
    fail(403, "Tu rol no puede editar los datos del producto.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    sku = text(p.sku, 80),
    old = mc
      ? await first(
          db,
          "SELECT p.sku,p.catalog_id,p.company_id,p.name,p.category,p.size,p.color,p.image,p.version,p.cost_cents,p.original_price_cents,p.minimum_stock,p.supplier_id,p.note,p.archived_at,p.web_published,p.web_risk_ack,i.price_cents,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE p.sku=? AND p.company_id=?",
          sku,
          cid,
        )
      : await first(
          db,
          "SELECT p.sku,p.catalog_id,p.name,p.category,p.size,p.color,p.image,p.version,p.cost_cents,p.original_price_cents,p.minimum_stock,p.supplier_id,p.note,p.archived_at,p.web_published,p.web_risk_ack,i.price_cents,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE p.sku=?",
          sku,
        );
  if (!old) fail(404, "Producto no encontrado.");
  if (old.version !== p.version) fail(409, "El producto cambió. Actualiza e inténtalo otra vez.");

  const requestedNewSku = p.new_sku !== undefined ? text(p.new_sku, 80) : old.sku;
  if (!requestedNewSku) fail(400, "El código de la prenda no puede estar vacío.");
  const isRenamingSku = requestedNewSku !== old.sku;
  if (isRenamingSku) {
    const baseLock = await first(
      db,
      "SELECT 1 AS hit FROM order_lines WHERE sku=? UNION ALL SELECT 1 FROM stock_movements WHERE sku=? LIMIT 1",
      old.sku,
      old.sku,
    );
    const trLock = await first(
      db,
      "SELECT 1 AS hit FROM stock_transfers WHERE sku=? LIMIT 1",
      old.sku,
    ).catch(() => null);
    if (baseLock || trLock) {
      fail(409, "No puedes cambiar el código porque esta prenda ya tiene ventas, traslados o movimientos registrados.");
    }
    await assertUniqueProductCode(db, requestedNewSku, old.sku, cid);
  }
  const effectiveSku = requestedNewSku;

  const name = p.name !== undefined ? text(p.name, 180) : old.name;
  if (!name) fail(400, "El nombre del producto no puede estar vacío.");

  const category = canonicalCategory(p.category !== undefined ? p.category : old.category);
  if (!category) fail(400, "La categoría no puede estar vacía.");

  const size = p.size !== undefined ? text(p.size, 30) : (old.size || "");
  const color = p.color !== undefined ? text(p.color, 40) : (old.color || "");

  const price = p.price_cents !== undefined ? amount(p.price_cents) : old.price_cents;

  const cost =
    p.cost_cents !== undefined
      ? (p.cost_cents === null || p.cost_cents === "" ? null : amount(p.cost_cents))
      : old.cost_cents;

  const originalPrice =
    p.original_price_cents !== undefined
      ? (p.original_price_cents === null || p.original_price_cents === ""
          ? null
          : amount(p.original_price_cents))
      : (old.original_price_cents ?? null);

  const minimum =
    p.minimum_stock === undefined
      ? (old.minimum_stock ?? 2)
      : quant(p.minimum_stock);

  const supplierId =
    p.supplier_id !== undefined
      ? (text(p.supplier_id, 80) || null)
      : old.supplier_id;

  if (supplierId && !(await first(db, mc ? "SELECT id FROM suppliers WHERE id=? AND active=1 AND company_id=?" : "SELECT id FROM suppliers WHERE id=? AND active=1", ...(mc ? [supplierId, cid] : [supplierId]))))
    fail(400, "Selecciona un proveedor activo.");

  const note =
    p.note !== undefined
      ? (p.note === null || p.note === "" ? null : text(p.note, 2000))
      : old.note;

  const targetLocationId = p.location_id ? text(p.location_id, 80) : null;
  if (targetLocationId && !(await first(db, mc ? "SELECT id FROM locations WHERE id=? AND active=1 AND company_id=?" : "SELECT id FROM locations WHERE id=? AND active=1", ...(mc ? [targetLocationId, cid] : [targetLocationId]))))
    fail(400, "Selecciona una sede activa.");

  let resultingOnHand = old.on_hand === null || old.on_hand === undefined ? null : Number(old.on_hand);
  if ((Array.isArray(p.branch_stocks) && p.branch_stocks.length > 0) || (targetLocationId && p.quantity !== undefined && p.quantity !== null)) {
    const existingLevels = (await all(db, "SELECT location_id, on_hand FROM stock_levels WHERE sku=?", sku)) || [];
    const levelMap = new Map(existingLevels.map((r) => [r.location_id, r.on_hand]));
    if (Array.isArray(p.branch_stocks) && p.branch_stocks.length > 0) {
      for (const bs of p.branch_stocks) {
        if (!bs.location_id) continue;
        const bQty =
          bs.enabled === false || bs.quantity === null || bs.quantity === undefined || bs.quantity === ""
            ? null
            : quant(bs.quantity);
        levelMap.set(bs.location_id, bQty);
      }
    } else if (targetLocationId && p.quantity !== undefined && p.quantity !== null) {
      levelMap.set(targetLocationId, quant(p.quantity));
    }
    let counted = 0, sum = 0;
    for (const q of levelMap.values()) {
      if (q !== null && q !== undefined) {
        counted++;
        sum += Number(q);
      }
    }
    resultingOnHand = counted === 0 ? null : sum;
  }

  let nextWebPublished = cid === DEFAULT_COMPANY_ID && old.web_published ? 1 : 0;
  if (cid !== DEFAULT_COMPANY_ID) {
    nextWebPublished = 0;
  } else if (!isWebCardCategory(category)) {
    if (p.web_published === true || p.web_published === 1) {
      fail(400, "Esta categoría aún no tiene sección en la página web; el producto se mantendrá solo en tu tienda.");
    }
    nextWebPublished = 0;
  } else if (p.web_published !== undefined) {
    const wantWeb = p.web_published === true || p.web_published === 1;
    if (wantWeb && old.archived_at) fail(409, "Restaura el producto antes de mostrarlo en la página web.");
    nextWebPublished = wantWeb ? 1 : 0;
  }

  const newImages = Array.isArray(p.images)
    ? p.images.filter((img) => img && typeof img.data === "string")
    : [];
  const wantsClearImages = p.clear_images === true;
  const hasPhotoOrder = Array.isArray(p.photo_order) && p.photo_order.length > 0;
  const hasStagedCoverIdx =
    Number.isInteger(p.cover_staged_index) && p.cover_staged_index >= 0;
  const hasExplicitCover = Object.prototype.hasOwnProperty.call(
    p,
    "cover_image",
  );
  const hasPhotoMutation =
    newImages.length > 0 ||
    wantsClearImages ||
    hasPhotoOrder ||
    hasStagedCoverIdx ||
    hasExplicitCover;

  const existingImgs = hasPhotoMutation
    ? (await all(
        db,
        "SELECT * FROM product_images WHERE sku=? ORDER BY position ASC",
        sku,
      )) || []
    : [];
  const existingEntries = existingImgs.map((row) => ({
    source_path: normalizeMediaSourcePath(row.source_path || row.url),
    url: row.url || storageUrlForSourcePath(row.source_path),
    sha: row.sha256 ?? null,
  }));

  if (hasPhotoOrder) {
    const keptExistingKeys = new Set(
      p.photo_order
        .filter((e) => e && e.type === "existing")
        .map((e) => normalizeMediaSourcePath(e.source_path || e.url))
        .filter(Boolean),
    );
    if (keptExistingKeys.size + newImages.length > 3) {
      fail(400, "Puedes añadir hasta 3 fotografías.");
    }
  } else if (!wantsClearImages && existingEntries.length + newImages.length > 3) {
    fail(400, "Puedes añadir hasta 3 fotografías.");
  }

  const uploadedEntries = [];
  if (newImages.length > 0) {
    if (!env.PRODUCT_MEDIA)
      fail(503, "El almacenamiento de fotografías no está disponible.");
    const uploaded = [];
    let bytes = 0;
    try {
      for (let i = 0; i < newImages.length; i++) {
        const image = newImages[i];
        if (image.data.length > 7000000) fail(400, "La fotografía supera 5 MB.");
        let data;
        try {
          data = Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0));
        } catch {
          fail(400, "Fotografía inválida.");
        }
        bytes += data.length;
        if (data.length > 5 * 1024 * 1024 || bytes > 10 * 1024 * 1024)
          fail(400, "Hasta 5 MB por fotografía y 10 MB en total.");
        const mime =
          data[0] === 137 &&
          data[1] === 80 &&
          data[2] === 78 &&
          data[3] === 71
            ? "image/png"
            : data[0] === 255 && data[1] === 216 && data[2] === 255
              ? "image/jpeg"
              : new TextDecoder().decode(data.slice(0, 4)) === "RIFF" &&
                  new TextDecoder().decode(data.slice(8, 12)) === "WEBP"
                ? "image/webp"
                : null;
        if (!mime) fail(400, "Usa fotografías JPG, PNG o WebP.");
        const key =
          crypto.randomUUID() +
          { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" }[
            mime
          ];
        await env.PRODUCT_MEDIA.put(key, data, {
          httpMetadata: { contentType: mime },
        });
        uploaded.push(key);
        const sha = [
          ...new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
        ]
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        const relPath = "uploads/" + key;
        uploadedEntries.push({
          source_path: relPath,
          url: "/" + relPath,
          sha,
        });
      }
    } catch (e) {
      for (const k of uploaded) await env.PRODUCT_MEDIA.delete(k);
      throw e;
    }
  }

  let finalGallery = [];
  const imageStatements = [];
  if (hasPhotoMutation) {
    const normOldCover = normalizeMediaSourcePath(old.image);
    if (hasPhotoOrder) {
      const usedExisting = new Set();
      const usedStaged = new Set();
      const seenPaths = new Set();
      for (const entry of p.photo_order) {
        if (!entry || typeof entry !== "object") continue;
        if (entry.type === "staged") {
          const idx = Number(entry.index);
          if (
            Number.isInteger(idx) &&
            idx >= 0 &&
            idx < uploadedEntries.length &&
            !usedStaged.has(idx)
          ) {
            usedStaged.add(idx);
            const up = uploadedEntries[idx];
            if (!seenPaths.has(up.source_path)) {
              seenPaths.add(up.source_path);
              finalGallery.push(up);
            }
          }
        } else if (entry.type === "existing") {
          const targetPath = normalizeMediaSourcePath(
            entry.source_path || entry.url,
          );
          if (!targetPath || seenPaths.has(targetPath)) continue;
          const matchIdx = existingEntries.findIndex(
            (ex, idx) =>
              !usedExisting.has(idx) &&
              (ex.source_path === targetPath ||
                normalizeMediaSourcePath(ex.url) === targetPath),
          );
          if (matchIdx >= 0) {
            usedExisting.add(matchIdx);
            seenPaths.add(existingEntries[matchIdx].source_path);
            finalGallery.push(existingEntries[matchIdx]);
          } else if (
            normOldCover &&
            targetPath === normOldCover &&
            !wantsClearImages
          ) {
            seenPaths.add(targetPath);
            finalGallery.push({
              source_path: targetPath,
              url: storageUrlForSourcePath(entry.url || targetPath),
              sha: null,
            });
          }
        }
      }
      uploadedEntries.forEach((up, idx) => {
        if (!usedStaged.has(idx) && !seenPaths.has(up.source_path)) {
          seenPaths.add(up.source_path);
          finalGallery.push(up);
        }
      });
    } else if (!wantsClearImages) {
      const seenPaths = new Set();
      for (const ex of existingEntries) {
        if (ex.source_path && !seenPaths.has(ex.source_path)) {
          seenPaths.add(ex.source_path);
          finalGallery.push(ex);
        }
      }
      if (!existingEntries.length && normOldCover && !seenPaths.has(normOldCover)) {
        seenPaths.add(normOldCover);
        finalGallery.push({
          source_path: normOldCover,
          url: storageUrlForSourcePath(old.image),
          sha: null,
        });
      }
      for (const up of uploadedEntries) {
        if (up.source_path && !seenPaths.has(up.source_path)) {
          seenPaths.add(up.source_path);
          finalGallery.push(up);
        }
      }
      if (hasStagedCoverIdx && p.cover_staged_index < uploadedEntries.length) {
        const promoted = uploadedEntries[p.cover_staged_index];
        finalGallery = [
          promoted,
          ...finalGallery.filter((x) => x.source_path !== promoted.source_path),
        ];
      } else if (hasExplicitCover && p.cover_image) {
        const reqCover = normalizeMediaSourcePath(p.cover_image);
        const idx = finalGallery.findIndex(
          (x) =>
            x.source_path === reqCover ||
            normalizeMediaSourcePath(x.url) === reqCover,
        );
        if (idx > 0) {
          const [promoted] = finalGallery.splice(idx, 1);
          finalGallery.unshift(promoted);
        }
      }
    }

    if (finalGallery.length > 0 || wantsClearImages) {
      imageStatements.push(stmt(db, "DELETE FROM product_images WHERE sku=?", effectiveSku));
      for (let pos = 0; pos < Math.min(3, finalGallery.length); pos++) {
        const entry = finalGallery[pos];
        imageStatements.push(
          stmt(
            db,
            "INSERT INTO product_images VALUES(?,?,?,?,NULL,NULL,NULL,?)",
            effectiveSku,
            pos,
            entry.source_path,
            entry.url,
            entry.sha ?? null,
          ),
        );
      }
    }
  }

  let newCoverPath = old.image;
  if (hasPhotoMutation) {
    if (finalGallery.length > 0) {
      newCoverPath = finalGallery[0].source_path;
    } else if (wantsClearImages) {
      newCoverPath = null;
    } else if (hasExplicitCover) {
      newCoverPath = p.cover_image
        ? normalizeMediaSourcePath(p.cover_image) || null
        : null;
    }
  }

  let barcodeStatements = [];
  if (Array.isArray(p.barcodes)) {
    const barcodeList = await validateAndPrepareBarcodes(db, effectiveSku, p.barcodes, old.sku, cid);
    barcodeStatements.push(stmt(db, "DELETE FROM product_barcodes WHERE sku=?", effectiveSku));
    for (const b of barcodeList) {
      barcodeStatements.push(
        stmt(
          db,
          "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES(?,?,?,?,?,?)",
          b.id,
          b.sku,
          b.barcode,
          b.location_id,
          b.label,
          b.created_at,
        ),
      );
    }
  }

  const statements = isRenamingSku
    ? [
        stmt(db, "UPDATE products SET catalog_id=? WHERE sku=?", "__MIG__" + crypto.randomUUID(), old.sku),
        stmt(db, "INSERT INTO items(sku,price_cents,on_hand,reserved) VALUES(?,?,?,?)", effectiveSku, price, old.on_hand, old.reserved),
        mc
          ? stmt(
              db,
              "INSERT INTO products(sku,catalog_id,company_id,name,category,size,color,cost_cents,original_price_cents,minimum_stock,supplier_id,note,image,web_published,web_risk_ack,archived_at,version) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
              effectiveSku,
              old.catalog_id,
              cid,
              name,
              category,
              size,
              color,
              cost,
              originalPrice,
              minimum,
              supplierId,
              note,
              newCoverPath,
              nextWebPublished,
              old.web_risk_ack ? 1 : 0,
              old.archived_at ?? null,
              Number(old.version || 0) + 1,
            )
          : stmt(
              db,
              "INSERT INTO products(sku,catalog_id,name,category,size,color,cost_cents,original_price_cents,minimum_stock,supplier_id,note,image,web_published,web_risk_ack,archived_at,version) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
              effectiveSku,
              old.catalog_id,
              name,
              category,
              size,
              color,
              cost,
              originalPrice,
              minimum,
              supplierId,
              note,
              newCoverPath,
              nextWebPublished,
              old.web_risk_ack ? 1 : 0,
              old.archived_at ?? null,
              Number(old.version || 0) + 1,
            ),
        stmt(db, "UPDATE stock_levels SET sku=? WHERE sku=?", effectiveSku, old.sku),
        stmt(db, "UPDATE product_images SET sku=? WHERE sku=?", effectiveSku, old.sku),
        stmt(db, "UPDATE product_barcodes SET sku=? WHERE sku=?", effectiveSku, old.sku),
        stmt(db, "UPDATE catalog_source SET sku=? WHERE sku=?", effectiveSku, old.sku),
        stmt(db, "UPDATE inventory_audit SET sku=? WHERE sku=?", effectiveSku, old.sku),
        stmt(db, "DELETE FROM products WHERE sku=?", old.sku),
        stmt(db, "DELETE FROM items WHERE sku=?", old.sku),
        stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
        ...imageStatements,
        ...barcodeStatements,
      ]
    : [
        stmt(
          db,
          "UPDATE products SET name=?,category=?,size=?,color=?,cost_cents=?,original_price_cents=?,minimum_stock=?,supplier_id=?,note=?,image=?,web_published=?,version=version+1 WHERE sku=?",
          name,
          category,
          size,
          color,
          cost,
          originalPrice,
          minimum,
          supplierId,
          note,
          newCoverPath,
          nextWebPublished,
          effectiveSku,
        ),
        stmt(db, "UPDATE items SET price_cents=? WHERE sku=?", price, effectiveSku),
        stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
        ...imageStatements,
        ...barcodeStatements,
      ];

  if (Array.isArray(p.branch_stocks) && p.branch_stocks.length > 0) {
    const now = epoch();
    for (const bs of p.branch_stocks) {
      if (!bs.location_id) continue;
      const bQty =
        bs.enabled === false || bs.quantity === null || bs.quantity === undefined || bs.quantity === ""
          ? null
          : quant(bs.quantity);
      statements.push(
        stmt(
          db,
          "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
          effectiveSku,
          bs.location_id,
          bQty,
          now,
        ),
      );
    }
    statements.push(
      stmt(
        db,
        "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
        effectiveSku,
        effectiveSku,
      ),
    );
  } else if (targetLocationId && p.quantity !== undefined && p.quantity !== null) {
    const qty = quant(p.quantity);
    const now = epoch();
    statements.push(
      stmt(
        db,
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
        effectiveSku,
        targetLocationId,
        qty,
        now,
      ),
      stmt(
        db,
        "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
        effectiveSku,
        effectiveSku,
      ),
    );
  }

  await mutate(
    env,
    user,
    "product.details.update",
    "product",
    effectiveSku,
    old,
    { sku: effectiveSku, previous_sku: isRenamingSku ? old.sku : undefined, name, category, price_cents: price, cost_cents: cost, minimum_stock: minimum, supplier_id: supplierId, note, location_id: targetLocationId },
    statements,
    "EXISTS(SELECT 1 FROM products WHERE sku=? AND version=?) AND (? IS NULL OR EXISTS(SELECT 1 FROM suppliers WHERE id=? AND active=1))",
    [old.sku, p.version, supplierId, supplierId],
  );

  return { message: "Producto actualizado correctamente", sku: effectiveSku };
}
export async function saveSupplier(env,user,p) {
  if(!['owner','inventory','support'].includes(user.role)) fail(403,"Tu rol no puede gestionar proveedores.");
  const db=env.XILIANA_DB,mc=await hasMultiCompany(db),cid=companyOf(user),id=text(p.id,80)||crypto.randomUUID(),old=mc?await first(db,"SELECT * FROM suppliers WHERE id=? AND company_id=?",id,cid):await first(db,"SELECT * FROM suppliers WHERE id=?",id),name=text(p.name,140),contact=text(p.contact_name,100),phone=text(p.phone,40),email=text(p.email,180),notes=text(p.notes,500),active=p.active!==false;
  const rating=p.rating!==undefined?parseSupplierRating(p.rating):(old?.rating??null);
  if(!name) fail(400,"Escribe el nombre del proveedor.");
  if(old && old.active && !active && (await first(db,mc?"SELECT id FROM suppliers WHERE id<>? AND active=1 AND company_id=? LIMIT 1":"SELECT id FROM suppliers WHERE id<>? AND active=1 LIMIT 1",...(mc?[id,cid]:[id])))===null && (await first(db,"SELECT sku FROM products WHERE supplier_id=? LIMIT 1",id))) fail(409,"Asigna otro proveedor a los productos antes de desactivar el único proveedor activo.");
  const now=epoch(),storedName=mc?scopedEntityKey(cid,name):name,row={id,name,contact_name:contact,phone,email,notes,rating,active:active?1:0};
  await mutate(env,user,old?"supplier.update":"supplier.create","supplier",id,old,row,[
    old
      ? (mc
          ? stmt(db,"UPDATE suppliers SET name=?,display_name=?,contact_name=?,phone=?,email=?,notes=?,rating=?,active=?,updated_at=? WHERE id=? AND company_id=?",storedName,name,contact,phone,email,notes,row.rating,row.active,now,id,cid)
          : stmt(db,"UPDATE suppliers SET name=?,contact_name=?,phone=?,email=?,notes=?,rating=?,active=?,updated_at=? WHERE id=?",name,contact,phone,email,notes,row.rating,row.active,now,id))
      : (mc
          ? stmt(db,"INSERT INTO suppliers(id,name,display_name,company_id,contact_name,phone,email,notes,rating,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",id,storedName,name,cid,contact,phone,email,notes,row.rating,row.active,now,now)
          : stmt(db,"INSERT INTO suppliers(id,name,contact_name,phone,email,notes,rating,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",id,name,contact,phone,email,notes,row.rating,row.active,now,now))
  ],old?"EXISTS(SELECT 1 FROM suppliers WHERE id=?)":"1",old?[id]:[]);
  return {id,rating:row.rating,message:active?"Proveedor guardado":"Proveedor desactivado"};
}
export async function saveSupplierRating(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede calificar proveedores.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const id = text(p.id, 80);
  if (!id) fail(400, "Proveedor requerido.");
  const old = mc
    ? await first(db, "SELECT * FROM suppliers WHERE id=? AND company_id=?", id, cid)
    : await first(db, "SELECT * FROM suppliers WHERE id=?", id);
  if (!old) fail(404, "Proveedor no encontrado.");
  const rating = parseSupplierRating(p.rating);
  const now = epoch();
  await mutate(
    env,
    user,
    "supplier.rate",
    "supplier",
    id,
    { rating: old.rating ?? null },
    { rating },
    [stmt(db, "UPDATE suppliers SET rating=?,updated_at=? WHERE id=?", rating, now, id)],
    "EXISTS(SELECT 1 FROM suppliers WHERE id=?)",
    [id],
  );
  return {
    id,
    rating,
    message: rating ? `Calificación actualizada (${rating}/3)` : "Calificación quitada",
  };
}
export async function saveLocation(env,user,p) {
  if(user.role!=="owner") fail(403,"Solo el propietario puede gestionar sedes.");
  const db=env.XILIANA_DB;
  await ensurePaymentPushSchema(db);
  const mc=await hasMultiCompany(db),cid=companyOf(user),id=text(p.id,80)||crypto.randomUUID(),old=mc?await first(db,"SELECT * FROM locations WHERE id=? AND company_id=?",id,cid):await first(db,"SELECT * FROM locations WHERE id=?",id),name=text(p.name,120),address=text(p.address,240),active=p.active!==false,isDefault=Boolean(p.is_default);
  const latRaw = p.lat !== undefined && p.lat !== null && p.lat !== "" ? Number(p.lat) : (old?.lat ?? null);
  const lngRaw = p.lng !== undefined && p.lng !== null && p.lng !== "" ? Number(p.lng) : (old?.lng ?? null);
  const lat = Number.isFinite(latRaw) && latRaw >= -90 && latRaw <= 90 ? latRaw : null;
  const lng = Number.isFinite(lngRaw) && lngRaw >= -180 && lngRaw <= 180 ? lngRaw : null;
  const radiusRaw = Number(p.geofence_radius_m ?? old?.geofence_radius_m ?? 150);
  const geofenceRadius = Number.isFinite(radiusRaw) ? Math.max(30, Math.min(5000, Math.round(radiusRaw))) : 150;
  if(!name) fail(400,"Escribe el nombre de la sede.");
  if (mc) {
    const sub = await getCompanySubscription(env, cid);
    const wantsNewOrActivate = (!old && active) || (old && !old.active && active);
    if (wantsNewOrActivate && !sub.limits.can_add_location) {
      fail(403, `Tu ${sub.plan.name} incluye hasta ${sub.limits.max_locations} sede(s) activa(s). Activa Sede Adicional (+ S/ 59.90/mes) o sube al Plan Multi-Sede Pro (S/ 269.90/mes).`);
    }
    const sendsGps = (p.lat !== undefined && p.lat !== null && p.lat !== "") || (p.lng !== undefined && p.lng !== null && p.lng !== "");
    if (sendsGps) {
      assertFeatureUnlocked(sub, "gps_multisede", "La Geocerca GPS por sucursal pertenece al Plan Multi-Sede Pro + GPS (S/ 269.90/mes).");
    }
  }
  if(old?.is_default && !active) fail(409,"La sede principal no se puede desactivar.");
  if(old?.active&&!active&&(await first(db,"SELECT id FROM cash_sessions WHERE location_id=? AND closed_at IS NULL LIMIT 1",id))) fail(409,"Cierra la caja de esta sede antes de desactivarla.");
  if(old && old.active && !active && (await first(db,mc?"SELECT COUNT(*) amount FROM locations WHERE active=1 AND company_id=?":"SELECT COUNT(*) amount FROM locations WHERE active=1",...(mc?[cid]:[]))).amount<=1) fail(409,"Debe quedar al menos una sede activa.");
  const now=epoch(),storedName=mc?scopedEntityKey(cid,name):name,row={id,name,address,lat,lng,geofence_radius_m:geofenceRadius,active:active?1:0,is_default:isDefault?1:0};
  const statements=[];
  if(isDefault) statements.push(mc?stmt(db,"UPDATE locations SET is_default=0 WHERE is_default=1 AND company_id=?",cid):stmt(db,"UPDATE locations SET is_default=0 WHERE is_default=1"));
  if(old) statements.push(mc?stmt(db,"UPDATE locations SET name=?,display_name=?,address=?,lat=?,lng=?,geofence_radius_m=?,active=?,is_default=?,updated_at=? WHERE id=? AND company_id=?",storedName,name,address,lat,lng,geofenceRadius,row.active,row.is_default,now,id,cid):stmt(db,"UPDATE locations SET name=?,address=?,lat=?,lng=?,geofence_radius_m=?,active=?,is_default=?,updated_at=? WHERE id=?",name,address,lat,lng,geofenceRadius,row.active,row.is_default,now,id));
  else {
    statements.push(mc?stmt(db,"INSERT INTO locations(id,name,display_name,company_id,address,lat,lng,geofence_radius_m,active,is_default,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",id,storedName,name,cid,address,lat,lng,geofenceRadius,row.active,row.is_default,now,now):stmt(db,"INSERT INTO locations(id,name,address,lat,lng,geofence_radius_m,active,is_default,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",id,name,address,lat,lng,geofenceRadius,row.active,row.is_default,now,now));
    statements.push(mc?stmt(db,"INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT sku,?,NULL,? FROM products WHERE company_id=?",id,now,cid):stmt(db,"INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT sku,?,NULL,? FROM items",id,now));
  }
  await mutate(env,user,old?"location.update":"location.create","location",id,old,row,statements,old?"EXISTS(SELECT 1 FROM locations WHERE id=?)":"1",old?[id]:[]);
  return {message:active?"Sede guardada":"Sede desactivada"};
}
export async function removeProductPhoto(env,user,p) {
  if(!['owner','inventory','support'].includes(user.role)) fail(403,"Tu rol no puede eliminar fotos.");
  const db=env.XILIANA_DB,mc=await hasMultiCompany(db),cid=companyOf(user),sku=text(p.sku,80),position=quant(p.position),product=mc?await first(db,"SELECT sku,name,image,version FROM products WHERE sku=? AND company_id=?",sku,cid):await first(db,"SELECT sku,name,image,version FROM products WHERE sku=?",sku),photo=await first(db,"SELECT source_path,url FROM product_images WHERE sku=? AND position=?",sku,position);
  if(!product||!photo) fail(404,"La foto ya no está disponible.");
  if(product.version!==p.version) fail(409,"El producto cambió. Actualiza la galería e inténtalo otra vez.");
  const isCoverPhoto =
    normalizeMediaSourcePath(product.image) ===
    normalizeMediaSourcePath(photo.source_path);
  const replacement = isCoverPhoto
    ? await first(
        db,
        "SELECT source_path FROM product_images WHERE sku=? AND position<>? ORDER BY position LIMIT 1",
        sku,
        position,
      )
    : null;
  const otherRefs=photo.source_path.startsWith("uploads/")?await first(db,"SELECT (SELECT COUNT(*) FROM product_images WHERE source_path=? AND NOT(sku=? AND position=?))+(SELECT COUNT(*) FROM product_drafts WHERE images_json LIKE ?) amount",photo.source_path,sku,position,`%${photo.source_path}%`):{amount:1};
  await mutate(env,user,"product.photo.remove","product",sku,{source_path:photo.source_path,position},{removed:true,replacement:replacement?.source_path||null},[
    stmt(db,"DELETE FROM product_images WHERE sku=? AND position=?",sku,position),
    stmt(db,"UPDATE product_images SET position=position-1 WHERE sku=? AND position>?",sku,position),
    stmt(db,"UPDATE products SET image=?,version=version+1 WHERE sku=?",isCoverPhoto?(replacement?.source_path||null):product.image,sku)
  ],"EXISTS(SELECT 1 FROM products WHERE sku=? AND version=?) AND EXISTS(SELECT 1 FROM product_images WHERE sku=? AND position=?)",[sku,p.version,sku,position]);
  let removedFromStorage=false,storageWarning=false;
  if(photo.source_path.startsWith("uploads/")&&!otherRefs.amount&&env.PRODUCT_MEDIA){
    const r2Key = photo.source_path.slice(8);
    try{await env.PRODUCT_MEDIA.delete(r2Key);removedFromStorage=true;}
    catch{
      storageWarning=true;
      await enqueueBackgroundJob(db, "r2.delete", { key: r2Key }, 30);
    }
  }
  return {message:storageWarning?"Foto retirada de la galería; falta limpiar el archivo en almacenamiento.":removedFromStorage?"Foto eliminada":"Foto retirada de la galería del administrador. El archivo original del catálogo público se conserva."};
}
export async function photoDrafts(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  const rows = (await hasMultiCompany(db))
    ? await all(db, "SELECT id,images_json,created_at FROM product_drafts WHERE company_id=? ORDER BY created_at DESC,id", companyOf(companyId))
    : await all(db, "SELECT id,images_json,created_at FROM product_drafts ORDER BY created_at DESC,id");
  return rows.map(d => ({id:d.id,created_at:d.created_at,images:JSON.parse(d.images_json).map(i=>({url:i.url}))}));
}
async function createNumericSkuGenerator(db) {
  const existing = await all(
    db,
    "SELECT sku AS code FROM items UNION SELECT barcode AS code FROM product_barcodes",
  ).catch(() => []);
  const taken = new Set(
    (existing || []).map((r) => String(r.code || "").trim().toUpperCase()),
  );
  const numericMax = (existing || []).reduce((max, r) => {
    const v = String(r.code || "").trim();
    return /^\d+$/.test(v) ? Math.max(max, Number(v)) : max;
  }, 9999);
  let seq = Math.max(10000, numericMax + 1);
  return (usedSkus) => {
    while (taken.has(String(seq)) || usedSkus?.has(String(seq))) seq++;
    const sku = String(seq);
    taken.add(sku);
    seq++;
    return sku;
  };
}
async function generateUniqueNumericSku(db) {
  const existing = await all(
    db,
    "SELECT sku AS code FROM items UNION SELECT barcode AS code FROM product_barcodes",
  ).catch(() => []);
  const taken = new Set(
    (existing || []).map((r) => String(r.code || "").trim().toUpperCase()),
  );
  for (let i = 0; i < 40; i++) {
    const rnd = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const candidate = String(Math.floor(1000 + rnd * 9000));
    if (!taken.has(candidate)) return candidate;
  }
  const numericMax = (existing || []).reduce((max, r) => {
    const v = String(r.code || "").trim();
    return /^\d+$/.test(v) ? Math.max(max, Number(v)) : max;
  }, 9999);
  let seq = Math.max(10000, numericMax + 1);
  while (taken.has(String(seq))) seq++;
  return String(seq);
}
export async function completePhotoDraft(env, user, p) {
  if (!["owner", "inventory", "support"].includes(user.role)) fail(403, "Tu rol no puede completar productos.");
  const db = env.XILIANA_DB, mc = await hasMultiCompany(db), cid = companyOf(user);
  const draft = mc
    ? await first(db, "SELECT * FROM product_drafts WHERE id=? AND company_id=?", text(p.draft_id, 80), cid)
    : await first(db, "SELECT * FROM product_drafts WHERE id=?", text(p.draft_id, 80));
  if (!draft) fail(409,"Esta ficha ya se completó o no existe.");
  return createProduct(env,user,{...p,draft:false,images:[]},draft);
}
export async function createProduct(env, user, p, existingDraft = null) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede crear productos.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    name = text(p.name),
    category = canonicalCategory(p.category),
    sku =
      p.draft === true
        ? text(p.sku, 80) || "FX-" + crypto.randomUUID().slice(0, 8).toUpperCase()
        : text(p.sku, 80) || (await generateUniqueNumericSku(db)),
    price = p.draft === true ? null : amount(p.price_cents),
    cost = p.draft === true || p.cost_cents === null || p.cost_cents === undefined || p.cost_cents === "" ? null : amount(p.cost_cents),
    originalPrice = p.draft === true || p.original_price_cents === null || p.original_price_cents === undefined || p.original_price_cents === "" ? null : amount(p.original_price_cents),
    minimumStock = p.draft === true || p.minimum_stock === undefined ? 2 : quant(p.minimum_stock),
    supplierId = p.draft === true ? null : text(p.supplier_id, 80) || null,
    note = p.draft === true || p.note === null || p.note === undefined || p.note === "" ? null : text(p.note, 2000),
    targetLocationId = p.draft === true ? null : text(p.location_id, 80) || null,
    quantity =
      p.quantity === null || p.quantity === undefined
        ? null
        : quant(p.quantity),
    images = p.images || [];
  if ((p.draft !== true && (!name || !category)) || !Array.isArray(images) || images.length > 3)
    fail(400, "Revisa el nombre, categoría y fotografías.");
  if (p.draft !== true) {
    await assertUniqueProductCode(db, sku, "", cid);
  }
  if (p.draft === true && !images.length) fail(400,"Selecciona al menos una fotografía para guardar datos pendientes.");
  if (images.length && !env.PRODUCT_MEDIA)
    fail(503, "El almacenamiento de fotografías no está disponible.");
  if(supplierId && !(await first(db,mc?"SELECT id FROM suppliers WHERE id=? AND active=1 AND company_id=?":"SELECT id FROM suppliers WHERE id=? AND active=1",...(mc?[supplierId,cid]:[supplierId])))) fail(400,"Selecciona un proveedor activo.");
  if (targetLocationId && !(await first(db, mc?"SELECT id FROM locations WHERE id=? AND active=1 AND company_id=?":"SELECT id FROM locations WHERE id=? AND active=1", ...(mc?[targetLocationId,cid]:[targetLocationId]))))
    fail(400, "Selecciona una sede activa.");

  const targetLocation = targetLocationId
    ? await first(db, mc?"SELECT id FROM locations WHERE id=? AND active=1 AND company_id=?":"SELECT id FROM locations WHERE id=? AND active=1", ...(mc?[targetLocationId,cid]:[targetLocationId]))
    : await first(db, mc?"SELECT id FROM locations WHERE is_default=1 AND company_id=?":"SELECT id FROM locations WHERE is_default=1", ...(mc?[cid]:[]));
  const initialLocationId = targetLocation?.id || "location-main";

  const uploaded = [],
    stored = existingDraft ? JSON.parse(existingDraft.images_json) : [];
  let bytes = 0;
  try {
    for (const image of images) {
      if (typeof image.data !== "string" || image.data.length > 7000000)
        fail(400, "La fotografía supera 5 MB.");
      let data;
      try {
        data = Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0));
      } catch {
        fail(400, "Fotografía inválida.");
      }
      bytes += data.length;
      if (data.length > 5 * 1024 * 1024 || bytes > 10 * 1024 * 1024)
        fail(400, "Hasta 5 MB por fotografía y 10 MB en total.");
      const mime =
        data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71
          ? "image/png"
          : data[0] === 255 && data[1] === 216 && data[2] === 255
            ? "image/jpeg"
            : new TextDecoder().decode(data.slice(0, 4)) === "RIFF" &&
                new TextDecoder().decode(data.slice(8, 12)) === "WEBP"
              ? "image/webp"
              : null;
      if (!mime) fail(400, "Usa fotografías JPG, PNG o WebP.");
      const key =
        crypto.randomUUID() +
        { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" }[
          mime
        ];
      await env.PRODUCT_MEDIA.put(key, data, {
        httpMetadata: { contentType: mime },
      });
      uploaded.push(key);
      const sha = [
        ...new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
      ]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      stored.push({ path: "uploads/" + key, url: "/uploads/" + key, sha });
    }
    if (p.draft === true) {
      const id=crypto.randomUUID();
      await mutate(env,user,"product.draft.create","product_draft",id,null,{status:"Datos pendientes",images:stored.length},[
        mc
          ? stmt(db,"INSERT INTO product_drafts(id,images_json,created_by,company_id) VALUES(?,?,?,?)",id,JSON.stringify(stored),user.id,cid)
          : stmt(db,"INSERT INTO product_drafts(id,images_json,created_by) VALUES(?,?,?)",id,JSON.stringify(stored),user.id)
      ]);
      return {message:"Fotografías guardadas · Datos pendientes",id};
    }
    let barcodeStatements = [];
    if (Array.isArray(p.barcodes)) {
      const barcodeList = await validateAndPrepareBarcodes(db, sku, p.barcodes, sku, cid);
      for (const b of barcodeList) {
        barcodeStatements.push(
          stmt(
            db,
            "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES(?,?,?,?,?,?)",
            b.id,
            b.sku,
            b.barcode,
            b.location_id,
            b.label,
            b.created_at,
          ),
        );
      }
    }
    let catalogId = text(p.catalog_id, 80);
    if (!catalogId) {
      if (category !== "Accesorios" && cid === DEFAULT_COMPANY_ID) {
        const rows = await all(db, "SELECT catalog_id FROM products WHERE catalog_id GLOB 'XL-[0-9]*'");
        const nums = (rows || []).map((r) => {
          const parts = String(r.catalog_id || "").split("-");
          return parts.length > 1 && /^\d+$/.test(parts[1]) ? parseInt(parts[1], 10) : 0;
        });
        let nextNum = nums.length ? Math.max(...nums) + 1 : 233;
        if (nextNum === 173) nextNum = 174;
        catalogId = `XL-${String(nextNum).padStart(3, "0")}`;
      } else {
        catalogId = "CUSTOM-" + crypto.randomUUID();
      }
    }
    if (p.draft !== true && (p.web_published === true || p.web_published === 1) && cid === DEFAULT_COMPANY_ID) {
      if (!isWebCardCategory(category)) {
        fail(400, "Esta categoría aún no tiene sección en la página web; el producto se guardará solo en tu tienda.");
      }
    }
    const nextWebPublished =
      p.draft !== true &&
      cid === DEFAULT_COMPANY_ID &&
      (p.web_published === true || p.web_published === 1) &&
      isWebCardCategory(category)
        ? 1
        : 0;
    const statements = [
      stmt(
        db,
        "INSERT INTO items(sku,price_cents,on_hand) VALUES(?,?,?)",
        sku,
        price,
        quantity,
      ),
      mc
        ? stmt(
            db,
            "INSERT INTO products(sku,catalog_id,name,category,image,size,color,cost_cents,original_price_cents,minimum_stock,supplier_id,note,web_published,company_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            sku,
            catalogId,
            name,
            category,
            stored[0]?.path || null,
            text(p.size, 30),
            text(p.color, 40),
            cost,
            originalPrice,
            minimumStock,
            supplierId,
            note,
            nextWebPublished,
            cid,
          )
        : stmt(
            db,
            "INSERT INTO products(sku,catalog_id,name,category,image,size,color,cost_cents,original_price_cents,minimum_stock,supplier_id,note,web_published) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            sku,
            catalogId,
            name,
            category,
            stored[0]?.path || null,
            text(p.size, 30),
            text(p.color, 40),
            cost,
            originalPrice,
            minimumStock,
            supplierId,
            note,
            nextWebPublished,
          ),
      stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
      ...barcodeStatements,
    ];
    if (Array.isArray(p.branch_stocks) && p.branch_stocks.length > 0) {
      const now = epoch();
      statements.push(
        mc
          ? stmt(
              db,
              "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,NULL,? FROM locations WHERE company_id=?",
              sku,
              now,
              cid,
            )
          : stmt(
              db,
              "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,NULL,? FROM locations",
              sku,
              now,
            )
      );
      for (const bs of p.branch_stocks) {
        if (!bs.location_id) continue;
        const bQty = bs.enabled === false || bs.quantity === null || bs.quantity === undefined || bs.quantity === "" ? null : quant(bs.quantity);
        statements.push(
          stmt(
            db,
            "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand,updated_at=excluded.updated_at",
            sku,
            bs.location_id,
            bQty,
            now,
          )
        );
      }
      statements.push(
        stmt(
          db,
          "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?",
          sku,
          sku,
        )
      );
    } else {
      statements.push(
        mc
          ? stmt(
              db,
              "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations WHERE company_id=?",
              sku,
              initialLocationId,
              quantity,
              epoch(),
              cid,
            )
          : stmt(
              db,
              "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations",
              sku,
              initialLocationId,
              quantity,
              epoch(),
            )
      );
    }
    for (const [i, img] of stored.entries())
      statements.push(
        stmt(
          db,
          "INSERT INTO product_images VALUES(?,?,?,?,NULL,NULL,NULL,?)",
          sku,
          i,
          img.path,
          img.url,
          img.sha,
        ),
      );
    if (existingDraft) statements.push(stmt(db,"DELETE FROM product_drafts WHERE id=?",existingDraft.id));
    await mutate(
      env,
      user,
      existingDraft ? "product.draft.complete" : "product.create",
      "product",
      sku,
      null,
      { name, category, price_cents: price, cost_cents: cost, minimum_stock: minimumStock, supplier_id: supplierId, location_id: initialLocationId, note, quantity, images: stored.length },
      statements,
      existingDraft ? "EXISTS(SELECT 1 FROM product_drafts WHERE id=?)" : "1",
      existingDraft ? [existingDraft.id] : [],
    );
  } catch (error) {
    await Promise.all(uploaded.map((key) => env.PRODUCT_MEDIA.delete(key)));
    throw error;
  }
  return { message: `Producto creado · Cód. ${sku}`, sku };
}
export async function sale(env, user, p, internalOpts = {}) {
  if (!["owner", "cashier", "support"].includes(user.role))
    fail(403, "Tu rol no puede registrar ventas.");
  const consumeReserved = Boolean(internalOpts?.consumeReserved);
  const skipCashSessionLink = Boolean(internalOpts?.skipCashSessionLink);
  const allowCreditSettlement = Boolean(internalOpts?.allowCreditSettlement);
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db),
    cid = companyOf(user),
    id = text(p.request_id, 80),
    locationId = mc ? await resolveCompanyLocationId(db, cid, p.location_id) : (text(p.location_id,80)||"location-main"),
    method = p.method,
    isMixed = method === "mixed",
    docType = ["01", "03", "NV"].includes(p.doc_type) ? p.doc_type : "03",
    customerDocNumberRaw = text(p.customer_doc_number, 20),
    customerAddress = text(p.customer_address, 240),
    customer = text(p.customer, 150) || "Cliente general",
    reference = method === "cash" ? null : isMixed ? (text(p.payment_reference, 100) || null) : text(p.payment_reference, 100);
  const verifiedPaymentId = text(p.verified_payment_id, 80);
  if (
    !/^[A-Za-z0-9_-]{8,80}$/.test(id) ||
    !Array.isArray(p.items) ||
    !p.items.length ||
    p.items.length > 100 ||
    !["cash", "transfer", "terminal", "mixed"].includes(method) ||
    (!isMixed && method !== "cash" && !reference && !verifiedPaymentId) ||
    (isMixed && (!Array.isArray(p.split_payments) || p.split_payments.length < 2 || p.split_payments.length > 5))
  )
    fail(400, "Revisa el carrito y la referencia del pago recibido.");
  const grouped = {};
  for (const l of p.items) {
    const q = quant(l.quantity);
    if (!q) fail(400, "Cantidad inválida.");
    grouped[text(l.sku, 80)] = (grouped[text(l.sku, 80)] || 0) + q;
  }
  const pairs = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
  const fingerprint = await hash(
    JSON.stringify({
      pairs,
      locationId,
      method,
      customer,
      reference,
      received: p.received_cents ?? null,
    }),
  );
  const prior = await first(
    db,
    "SELECT fingerprint,state FROM orders WHERE id=?",
    id,
  );
  if (prior) {
    if (prior.fingerprint !== fingerprint || prior.state !== "paid")
      fail(409, "La referencia de venta corresponde a otra operación.");
    return await saleById(env, id);
  }
  const skuList = pairs.map(([sku]) => sku);
  const skuPh = skuList.map(() => "?").join(",");
  const [location, currentCash, productRows, taxConfig] = await Promise.all([
    mc
      ? first(db, "SELECT id,COALESCE(display_name,name) AS name,is_default FROM locations WHERE id=? AND active=1 AND company_id=?", locationId, cid)
      : first(db, "SELECT id,name,is_default FROM locations WHERE id=? AND active=1", locationId),
    cashSession(env, locationId, cid),
    mc
      ? all(
          db,
          `SELECT p.sku,p.name,p.archived_at,i.price_cents,i.reserved,l.on_hand location_on_hand,COALESCE(l.reserved,0) location_reserved,COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku=p.sku),0) sum_loc_reserved FROM products p JOIN items i USING(sku) JOIN stock_levels l ON l.sku=p.sku AND l.location_id=? WHERE p.company_id=? AND p.sku IN (${skuPh})`,
          locationId,
          cid,
          ...skuList,
        )
      : all(
          db,
          `SELECT p.sku,p.name,p.archived_at,i.price_cents,i.reserved,l.on_hand location_on_hand,COALESCE(l.reserved,0) location_reserved,COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku=p.sku),0) sum_loc_reserved FROM products p JOIN items i USING(sku) JOIN stock_levels l ON l.sku=p.sku AND l.location_id=? WHERE p.sku IN (${skuPh})`,
          locationId,
          ...skuList,
        ),
    getTaxConfig(env, cid),
  ]);
  const serie =
    docType === "01"
      ? (taxConfig?.factura_serie || "F001")
      : docType === "03"
        ? (taxConfig?.boleta_serie || "B001")
        : "NV01";
  if (mc && docType !== "NV") {
    const sub = await getCompanySubscription(env, cid);
    if (sub.limits.max_sunat_cpe_month !== null && sub.limits.used_sunat_cpe_month >= sub.limits.max_sunat_cpe_month) {
      fail(403, "Alcanzaste los 300 comprobantes SUNAT mensuales del Plan Emprendedor (S/ 69.90/mes). Usa Nota de Venta o sube al Plan Negocio (S/ 119.90/mes).");
    }
  }
  const taxScoped = mc && (await hasCompanyTaxSeries(db));
  const serieRow = taxScoped
    ? await first(db, "SELECT current_number FROM tax_series WHERE company_id=? AND serie=?", cid, serie)
    : await first(db, "SELECT current_number FROM tax_series WHERE serie=?", serie);
  if (!location) fail(400, "Selecciona una sede activa para la venta.");
  const splitList = isMixed
    ? p.split_payments.map((sp) => {
        const m = String(sp?.method || "");
        if (!["cash", "transfer", "terminal"].includes(m)) fail(400, "Medio de pago inválido en pago dividido.");
        const amt = amount(sp.amount_cents);
        if (amt <= 0) fail(400, "Cada tramo del pago dividido debe ser mayor a S/ 0.00.");
        return { method: m, amount_cents: amt, reference: cleanRef(sp.reference) };
      })
    : null;
  function cleanRef(v) {
    return text(v, 100) || "";
  }
  const hasCashPart = method === "cash" || (isMixed && splitList.some((s) => s.method === "cash"));
  if (hasCashPart && !currentCash && !allowCreditSettlement)
    fail(400, "El propietario debe abrir caja para registrar cobros en efectivo.");
  const productMap = new Map((productRows || []).map((r) => [r.sku, r]));
  const lines = [];
  let total = 0;
  for (const [sku, q] of pairs) {
    const product = productMap.get(sku);
    const legacyRem = location.is_default
      ? Math.max(0, Number(product?.reserved || 0) - Number(product?.sum_loc_reserved || 0))
      : 0;
    const effReserved = Number(product?.location_reserved || 0) + legacyRem;
    const hasEnough = consumeReserved
      ? product && !product.archived_at && product.location_on_hand !== null && product.location_on_hand >= q && effReserved >= q
      : product && !product.archived_at && product.location_on_hand !== null && (product.location_on_hand - effReserved) >= q;
    if (!hasEnough)
      fail(409, `Producto archivado, sin contar o sin stock disponible en ${location.name}.`);
    lines.push({ sku, name: product.name, q, price: product.price_cents });
    total += q * product.price_cents;
  }
  if (total <= 0) fail(400, "El importe de venta debe ser mayor a cero.");
  if (isMixed) {
    const splitSum = splitList.reduce((acc, s) => acc + s.amount_cents, 0);
    if (splitSum !== total) {
      fail(400, `La suma de los pagos divididos (S/ ${(splitSum / 100).toFixed(2)}) debe coincidir exactamente con el total (S/ ${(total / 100).toFixed(2)}).`);
    }
  }
  const received = method === "cash" ? amount(p.received_cents) : total;
  if (received < total) fail(400, "El efectivo recibido no cubre la venta.");

  // Validación tributaria SUNAT según tipo de comprobante (01 Factura, 03 Boleta, NV Nota de venta)
  let customerDocType = "0";
  let customerDocNumber = "00000000";
  if (docType === "01") {
    const rucCheck = validateRuc(customerDocNumberRaw);
    if (!rucCheck.valid) fail(400, "Para emitir Factura Electrónica ingresa un RUC válido: " + rucCheck.reason);
    if (!customer || customer === "Cliente general") fail(400, "Para emitir Factura Electrónica ingresa la Razón Social del cliente.");
    customerDocType = "6";
    customerDocNumber = rucCheck.ruc;
  } else if (docType === "03") {
    if (customerDocNumberRaw) {
      if (customerDocNumberRaw.length === 11) {
        const rucCheck = validateRuc(customerDocNumberRaw);
        if (!rucCheck.valid) fail(400, rucCheck.reason);
        customerDocType = "6";
        customerDocNumber = rucCheck.ruc;
      } else {
        const dniCheck = validateDni(customerDocNumberRaw);
        if (!dniCheck.valid) fail(400, dniCheck.reason);
        customerDocType = "1";
        customerDocNumber = dniCheck.dni;
      }
    } else if (total >= 70000 && p.doc_type === "03") {
      fail(400, "Por normativa SUNAT, las Boletas de Venta desde S/ 700.00 requieren identificar el DNI del cliente.");
    }
  }

  const correlativo = (serieRow?.current_number || 0) + 1;
  const numberFormatted = `${serie}-${String(correlativo).padStart(8, "0")}`;
  const taxMode = taxConfig.tax_mode === "exonerated" ? "exonerated" : "igv18";
  const subtotalCents = taxMode === "exonerated" ? total : Math.round(total / 1.18);
  const igvCents = total - subtotalCents;
  const time = epoch();

  const taxDocDraft = {
    id: crypto.randomUUID(),
    order_id: id,
    doc_type: docType,
    serie,
    correlativo,
    number_formatted: numberFormatted,
    environment: taxConfig.environment || "test",
    issuer_ruc: taxConfig.ruc || "20000000001",
    customer_doc_type: customerDocType,
    customer_doc_number: customerDocNumber,
    customer_name: customer,
    customer_address: customerAddress,
    currency: "PEN",
    tax_mode: taxMode,
    subtotal_cents: subtotalCents,
    igv_cents: igvCents,
    total_cents: total,
    issued_at: time,
  };

  let verifiedPayment = null;
  let effectiveReference = reference;
  if (verifiedPaymentId) {
    await ensurePaymentPushSchema(db);
    verifiedPayment = await first(
      db,
      "SELECT id, company_id, location_id, location_name, app_id, app_label, amount_cents, sender_name, security_code, is_test, status, received_at FROM verified_push_payments WHERE id=? AND company_id=?",
      verifiedPaymentId,
      cid,
    );
    if (!verifiedPayment) {
      fail(404, "El pago verificado no existe o pertenece a otra empresa.");
    }
    if (Number(verifiedPayment.is_test || 0) === 1) {
      fail(400, "Las alertas de prueba del APK no pueden vincularse a una venta real.");
    }
    if (verifiedPayment.status !== "unclaimed") {
      fail(409, "Este pago digital ya fue reclamado o descartado en otra operación.");
    }
    if ((time - Number(verifiedPayment.received_at || 0)) > 43200) {
      fail(409, "Este pago verificado superó las 12 horas de vigencia y ya no puede vincularse.");
    }
    let expectedDigitalCents = 0;
    if (method === "transfer") {
      expectedDigitalCents = total;
    } else if (isMixed && Array.isArray(splitList)) {
      expectedDigitalCents = splitList
        .filter((sp) => sp.method === "transfer")
        .reduce((acc, sp) => acc + sp.amount_cents, 0);
      if (expectedDigitalCents <= 0) {
        fail(400, "En pago dividido, incluye al menos un tramo de Yape/Plin/Transferencia para vincular el pago verificado.");
      }
    } else {
      fail(400, "Para vincular un pago verificado, elige Yape/Plin o Pago Dividido con tramo digital.");
    }
    if (Number(verifiedPayment.amount_cents || 0) !== expectedDigitalCents) {
      fail(
        400,
        `El pago verificado (${verifiedPayment.app_label || "Yape"} S/ ${(Number(verifiedPayment.amount_cents || 0) / 100).toFixed(2)}) no coincide con el monto digital cobrado (S/ ${(expectedDigitalCents / 100).toFixed(2)}).`,
      );
    }
    const vpTag = `[VP:${verifiedPayment.id.slice(0, 8)}]`;
    if (method === "transfer") {
      const baseRef = effectiveReference ? effectiveReference.slice(0, 84).trim() : "";
      effectiveReference = baseRef && !baseRef.includes(vpTag)
        ? `${baseRef} ${vpTag}`
        : baseRef || `${verifiedPayment.app_label || "Yape"} ${verifiedPayment.sender_name || ""} ${vpTag}`.replace(/\s+/g, " ").trim();
    } else if (isMixed && Array.isArray(splitList)) {
      const transferItem = splitList.find((sp) => sp.method === "transfer");
      if (transferItem && !(transferItem.reference || "").includes(vpTag)) {
        const baseSplitRef = transferItem.reference ? transferItem.reference.slice(0, 84).trim() : "";
        transferItem.reference = baseSplitRef
          ? `${baseSplitRef} ${vpTag}`
          : `${verifiedPayment.app_label || "Yape"} ${verifiedPayment.sender_name || ""} ${vpTag}`.replace(/\s+/g, " ").trim();
      }
    }
  }

  const sunatResult = await transmitToSunat(env, taxDocDraft, lines, taxConfig);

  const paymentKey = method + ":manual:" + (effectiveReference || id),
    statements = [
      stmt(
        db,
        "INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)",
        id,
        "store",
        "paid",
        total,
        "PEN",
        fingerprint,
        time,
        time,
      ),
    ];
  for (const l of lines)
    statements.push(
      stmt(
        db,
        "INSERT INTO order_lines VALUES(?,?,?,?)",
        id,
        l.sku,
        l.q,
        l.price,
      ),
      consumeReserved
        ? stmt(db, "UPDATE stock_levels SET on_hand=on_hand-?,reserved=MAX(0,COALESCE(reserved,0)-?),updated_at=? WHERE sku=? AND location_id=?", l.q, l.q, time, l.sku, locationId)
        : stmt(db, "UPDATE stock_levels SET on_hand=on_hand-?,updated_at=? WHERE sku=? AND location_id=?", l.q, time, l.sku, locationId),
      consumeReserved
        ? stmt(db, "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?),reserved=MAX(0,reserved-?) WHERE sku=?", l.sku, l.q, l.sku)
        : stmt(db, "UPDATE items SET on_hand=(SELECT CASE WHEN COUNT(on_hand)=0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku=?) WHERE sku=?", l.sku, l.sku),
      stmt(db,"UPDATE products SET version=version+1 WHERE sku=?",l.sku),
      stmt(
        db,
        "INSERT INTO stock_movements(effect_key,order_id,sku,delta,location_id) VALUES(?,?,?,?,?)",
        id + ":" + l.sku,
        id,
        l.sku,
        -l.q,
        locationId,
      ),
    );
  const hasSplitCol = await db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('sale_meta') WHERE name='split_payments_json'")
    .first()
    .then((r) => Boolean(r?.ok))
    .catch(() => false);
  const splitJsonStr = isMixed ? JSON.stringify(splitList) : null;
  if (isMixed && !hasSplitCol) {
    await db.prepare("ALTER TABLE sale_meta ADD COLUMN split_payments_json TEXT").run().catch(() => {});
  }

  const paymentStatements = isMixed
    ? splitList.flatMap((sp, idx) => {
        const pk = `${sp.method}:split:${idx}:${id}`;
        return [
          stmt(
            db,
            "INSERT INTO payments(payment_key,provider,provider_ref,environment,order_id,amount_cents,disposition,created_at) VALUES(?,?,?,'live',?,?,'allocated',?)",
            pk,
            sp.method,
            sp.reference ? `${sp.reference}-${idx}` : `${id}-${idx}`,
            id,
            sp.amount_cents,
            time,
          ),
          stmt(db, "INSERT INTO financial_entries VALUES(?,?,'receipt',?,?)", `${id}:receipt:${idx}`, pk, sp.amount_cents, time),
        ];
      })
    : [
        stmt(
          db,
          "INSERT INTO payments(payment_key,provider,provider_ref,environment,order_id,amount_cents,disposition,created_at) VALUES(?,?,?,'live',?,?,'allocated',?)",
          paymentKey,
          method,
          effectiveReference || id,
          id,
          total,
          time,
        ),
        stmt(
          db,
          "INSERT INTO financial_entries VALUES(?,?,'receipt',?,?)",
          id + ":receipt",
          paymentKey,
          total,
          time,
        ),
      ];

  const metaSessionId = skipCashSessionLink ? null : (currentCash?.id || null);
  statements.push(
    ...paymentStatements,
    mc
      ? (isMixed
          ? stmt(
              db,
              "INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents,payment_reference,location_id,company_id,split_payments_json) VALUES(?,?,?,?,?,?,?,?,?,?)",
              id,
              customer,
              method,
              metaSessionId,
              received,
              received - total,
              effectiveReference,
              locationId,
              cid,
              splitJsonStr,
            )
          : stmt(
              db,
              "INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents,payment_reference,location_id,company_id) VALUES(?,?,?,?,?,?,?,?,?)",
              id,
              customer,
              method,
              metaSessionId,
              received,
              received - total,
              effectiveReference,
              locationId,
              cid,
            ))
      : (isMixed
          ? stmt(
              db,
              "INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents,payment_reference,location_id,split_payments_json) VALUES(?,?,?,?,?,?,?,?,?)",
              id,
              customer,
              method,
              metaSessionId,
              received,
              received - total,
              effectiveReference,
              locationId,
              splitJsonStr,
            )
          : stmt(
              db,
              "INSERT INTO sale_meta(order_id,customer,method,session_id,received_cents,change_cents,payment_reference,location_id) VALUES(?,?,?,?,?,?,?,?)",
              id,
              customer,
              method,
              metaSessionId,
              received,
              received - total,
              effectiveReference,
              locationId,
            )),
    taxScoped
      ? stmt(
          db,
          "INSERT INTO tax_series(company_id, serie, doc_type, current_number) VALUES(?,?,?,?) ON CONFLICT(company_id, serie) DO UPDATE SET current_number=MAX(tax_series.current_number, excluded.current_number)",
          cid,
          serie,
          docType,
          correlativo,
        )
      : stmt(
          db,
          "INSERT INTO tax_series(serie, doc_type, current_number) VALUES(?,?,?) ON CONFLICT(serie) DO UPDATE SET current_number=MAX(tax_series.current_number, excluded.current_number)",
          serie,
          docType,
          correlativo,
        ),
    taxScoped
      ? stmt(
          db,
          "INSERT INTO tax_documents(id,company_id,order_id,doc_type,serie,correlativo,number_formatted,environment,issuer_ruc,customer_doc_type,customer_doc_number,customer_name,customer_address,currency,tax_mode,subtotal_cents,igv_cents,total_cents,sunat_status,sunat_code,sunat_description,digest_value,xml_signed,cdr_xml,issued_at,sent_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          taxDocDraft.id,
          cid,
          id,
          docType,
          serie,
          correlativo,
          numberFormatted,
          taxDocDraft.environment,
          taxDocDraft.issuer_ruc,
          customerDocType,
          customerDocNumber,
          customer,
          customerAddress,
          "PEN",
          taxMode,
          subtotalCents,
          igvCents,
          total,
          sunatResult.sunat_status,
          sunatResult.sunat_code,
          sunatResult.sunat_description,
          sunatResult.digest_value,
          sunatResult.xml_signed,
          sunatResult.cdr_xml,
          time,
          sunatResult.sent_at,
        )
      : stmt(
          db,
          "INSERT INTO tax_documents(id,order_id,doc_type,serie,correlativo,number_formatted,environment,issuer_ruc,customer_doc_type,customer_doc_number,customer_name,customer_address,currency,tax_mode,subtotal_cents,igv_cents,total_cents,sunat_status,sunat_code,sunat_description,digest_value,xml_signed,cdr_xml,issued_at,sent_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          taxDocDraft.id,
          id,
          docType,
          serie,
          correlativo,
          numberFormatted,
          taxDocDraft.environment,
          taxDocDraft.issuer_ruc,
          customerDocType,
          customerDocNumber,
          customer,
          customerAddress,
          "PEN",
          taxMode,
          subtotalCents,
          igvCents,
          total,
          sunatResult.sunat_status,
          sunatResult.sunat_code,
          sunatResult.sunat_description,
          sunatResult.digest_value,
          sunatResult.xml_signed,
          sunatResult.cdr_xml,
          time,
          sunatResult.sent_at,
        ),
  );

  // Auto-registrar o actualizar cliente si proporcionó DNI, RUC o WhatsApp válido
  const customerPhone = text(p.customer_phone, 30);
  if ((customerDocNumber !== "00000000" || customerPhone) && customer && customer !== "Cliente general") {
    const existingCustomer = mc
      ? await first(
          db,
          "SELECT id, phone FROM customers WHERE company_id=? AND ((?<>'00000000' AND doc_number=?) OR LOWER(name)=LOWER(?)) LIMIT 1",
          cid,
          customerDocNumber,
          customerDocNumber,
          customer,
        )
      : await first(
          db,
          "SELECT id, phone FROM customers WHERE ((?<>'00000000' AND doc_number=?) OR LOWER(name)=LOWER(?)) LIMIT 1",
          customerDocNumber,
          customerDocNumber,
          customer,
        );
    if (!existingCustomer) {
      statements.push(
        mc
          ? stmt(
              db,
              "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at,company_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
              crypto.randomUUID(),
              customer,
              customerPhone,
              "",
              customerDocType === "6" ? "RUC" : customerDocNumber !== "00000000" ? "DNI" : "",
              customerDocNumber !== "00000000" ? customerDocNumber : "",
              customerAddress,
              "POS",
              time,
              cid,
            )
          : stmt(
              db,
              "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at) VALUES(?,?,?,?,?,?,?,?,?)",
              crypto.randomUUID(),
              customer,
              customerPhone,
              "",
              customerDocType === "6" ? "RUC" : customerDocNumber !== "00000000" ? "DNI" : "",
              customerDocNumber !== "00000000" ? customerDocNumber : "",
              customerAddress,
              "POS",
              time,
            ),
      );
    } else if (customerPhone && !existingCustomer.phone) {
      statements.push(stmt(db, "UPDATE customers SET phone=? WHERE id=?", customerPhone, existingCustomer.id));
    }
  }

  const effResSqlSale = "(COALESCE(l.reserved,0)+CASE WHEN lo.is_default=1 THEN MAX(0,i.reserved-COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku=l.sku),0)) ELSE 0 END)";
  const checks = lines.map(
    () =>
      consumeReserved
        ? `(EXISTS(SELECT 1 FROM stock_levels l JOIN locations lo ON lo.id=l.location_id JOIN items i USING(sku) JOIN products p USING(sku) WHERE l.sku=? AND l.location_id=? AND l.on_hand IS NOT NULL AND l.on_hand>=? AND ${effResSqlSale}>=? AND i.price_cents=? AND p.archived_at IS NULL))`
        : `(EXISTS(SELECT 1 FROM stock_levels l JOIN locations lo ON lo.id=l.location_id JOIN items i USING(sku) JOIN products p USING(sku) WHERE l.sku=? AND l.location_id=? AND l.on_hand IS NOT NULL AND l.on_hand-${effResSqlSale}>=? AND i.price_cents=? AND p.archived_at IS NULL))`,
  );
  const params = consumeReserved
    ? lines.flatMap((l) => [l.sku, locationId, l.q, l.q, l.price])
    : lines.flatMap((l) => [l.sku, locationId, l.q, l.price]);
  if (hasCashPart && !allowCreditSettlement) {
    checks.push(
      "EXISTS(SELECT 1 FROM cash_sessions WHERE id=? AND closed_at IS NULL)",
    );
    params.push(currentCash.id);
  }
  if (verifiedPayment) {
    statements.push(
      stmt(
        db,
        "UPDATE verified_push_payments SET status='claimed', claimed_by=?, claimed_location_id=?, claimed_location_name=?, claimed_order_id=?, claimed_at=? WHERE id=? AND company_id=? AND status='unclaimed'",
        user.email || user.name || user.id,
        locationId,
        location.name || "",
        id,
        time,
        verifiedPayment.id,
        cid,
      ),
    );
    checks.push(
      "EXISTS(SELECT 1 FROM verified_push_payments WHERE id=? AND company_id=? AND status='unclaimed' AND is_test=0)",
    );
    params.push(verifiedPayment.id, cid);
  }
  await mutate(
    env,
    user,
    "sale.create",
    "order",
    id,
    null,
    {
      method,
      total_cents: total,
      doc_type: docType,
      number_formatted: numberFormatted,
      sunat_status: sunatResult.sunat_status,
      lines: lines.map((l) => ({ sku: l.sku, quantity: l.q })),
    },
    statements,
    checks.join(" AND "),
    params,
  );
  if (sunatResult.sunat_status === "pending" && taxDocDraft.environment === "live") {
    await enqueueBackgroundJob(db, "sunat.retry", { order_id: id }, 60);
  }
  return await saleById(env, id);
}
export async function retryInvoice(env, user, p) {
  if (!["owner", "cashier", "support"].includes(user.role))
    fail(403, "Tu rol no puede emitir comprobantes.");
  const db = env.XILIANA_DB;
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const orderId = text(p.order_id, 80);
  const [doc, lines, taxConfig] = await Promise.all([
    first(
      db,
      mc
        ? "SELECT t.id,t.order_id,t.doc_type,t.serie,t.correlativo,t.number_formatted,t.environment,t.issuer_ruc,t.customer_doc_type,t.customer_doc_number,t.customer_name,t.customer_address,t.currency,t.tax_mode,t.subtotal_cents,t.igv_cents,t.total_cents,t.sunat_status,t.issued_at FROM tax_documents t LEFT JOIN sale_meta m ON m.order_id=t.order_id WHERE t.order_id=? AND COALESCE(m.company_id,?)=?"
        : "SELECT id,order_id,doc_type,serie,correlativo,number_formatted,environment,issuer_ruc,customer_doc_type,customer_doc_number,customer_name,customer_address,currency,tax_mode,subtotal_cents,igv_cents,total_cents,sunat_status,issued_at FROM tax_documents WHERE order_id=?",
      ...(mc ? [orderId, DEFAULT_COMPANY_ID, cid] : [orderId]),
    ),
    all(db, "SELECT l.sku,l.quantity,l.unit_price_cents,p.name FROM order_lines l JOIN products p USING(sku) WHERE l.order_id=?", orderId),
    getTaxConfig(env, cid),
  ]);
  if (!doc) fail(404, "No se encontró el comprobante asociado a esta venta.");
  if (doc.doc_type === "NV") fail(400, "Las notas de venta internas no se envían a SUNAT.");
  if (doc.sunat_status === "accepted") {
    fail(409, "Este comprobante ya fue aceptado por SUNAT y no puede reenviarse.");
  }
  const res = await transmitToSunat(env, doc, lines, taxConfig);
  await mutate(
    env,
    user,
    "invoice.sunat.send",
    "tax_document",
    doc.number_formatted,
    { sunat_status: doc.sunat_status },
    { sunat_status: res.sunat_status, sunat_code: res.sunat_code },
    [
      stmt(
        db,
        "UPDATE tax_documents SET sunat_status=?,sunat_code=?,sunat_description=?,digest_value=?,xml_signed=?,cdr_xml=?,sent_at=? WHERE order_id=?",
        res.sunat_status,
        res.sunat_code,
        res.sunat_description,
        res.digest_value,
        res.xml_signed,
        res.cdr_xml,
        res.sent_at,
        orderId,
      ),
    ],
    "EXISTS(SELECT 1 FROM tax_documents WHERE order_id=? AND sunat_status<>'accepted')",
    [orderId],
  );
  const saleRow = await saleById(env, orderId);
  return {
    ...saleRow,
    message: res.sunat_description || "Comprobante procesado por SUNAT",
    sale: saleRow,
  };
}
export async function getInvoiceXml(env, orderId, kind = "xml", companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const doc = await first(
    db,
    mc
      ? "SELECT t.number_formatted,t.issuer_ruc,t.doc_type,t.xml_signed,t.cdr_xml FROM tax_documents t LEFT JOIN sale_meta m ON m.order_id=t.order_id WHERE t.order_id=? AND COALESCE(m.company_id,?)=?"
      : "SELECT number_formatted,issuer_ruc,doc_type,xml_signed,cdr_xml FROM tax_documents WHERE order_id=?",
    ...(mc ? [text(orderId, 80), DEFAULT_COMPANY_ID, cid] : [text(orderId, 80)]),
  );
  if (!doc) fail(404, "Comprobante electrónico no encontrado.");
  const content = kind === "cdr" ? doc.cdr_xml : doc.xml_signed;
  if (!content) fail(404, kind === "cdr" ? "El CDR de SUNAT aún no está disponible." : "El XML firmado no está disponible.");
  const prefix = kind === "cdr" ? "R-" : "";
  const fileName = `${prefix}${doc.issuer_ruc}-${doc.doc_type}-${doc.number_formatted}.xml`;
  return { fileName, content };
}
export async function cashAction(env, user, p) {
  if (!["owner", "support"].includes(user.role))
    fail(403, "Tu rol no puede administrar caja.");
  const db = env.XILIANA_DB,
    mc = await hasMultiCompany(db),
    cid = companyOf(user),
    locationId = mc ? await resolveCompanyLocationId(db, cid, p.location_id) : (text(p.location_id,80)||"location-main"),
    current = await cashSession(env, locationId, cid),
    n = amount(p.amount_cents),
    time = epoch();
  let statements,
    check = "1",
    params = [],
    target = current?.id || crypto.randomUUID();
  if (p.action === "open") {
    if (current) fail(409, "La caja ya está abierta.");
    statements = [
      mc
        ? stmt(
            db,
            "INSERT INTO cash_sessions(id,opened_at,opening_cents,location_id,company_id) VALUES(?,?,?,?,?)",
            target,
            time,
            n,
            locationId,
            cid,
          )
        : stmt(
            db,
            "INSERT INTO cash_sessions(id,opened_at,opening_cents,location_id) VALUES(?,?,?,?)",
            target,
            time,
            n,
            locationId,
          ),
    ];
    check = mc
      ? "EXISTS(SELECT 1 FROM locations WHERE id=? AND active=1 AND company_id=?) AND NOT EXISTS(SELECT 1 FROM cash_sessions WHERE closed_at IS NULL AND location_id=?)"
      : "EXISTS(SELECT 1 FROM locations WHERE id=? AND active=1) AND NOT EXISTS(SELECT 1 FROM cash_sessions WHERE closed_at IS NULL AND location_id=?)";
    params = mc ? [locationId, cid, locationId] : [locationId, locationId];
  } else {
    if (!current) fail(400, "No hay una caja abierta.");
    check =
      "EXISTS(SELECT 1 FROM cash_sessions WHERE id=? AND closed_at IS NULL)";
    params = [current.id];
    if (p.action === "close") {
      statements = [
        stmt(
          db,
          "UPDATE cash_sessions SET closed_at=?,counted_cents=?,expected_cents=opening_cents+(SELECT COALESCE(SUM(f.amount_cents),0) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=cash_sessions.id AND p.provider='cash')+(SELECT COALESCE(SUM(amount_cents),0) FROM cash_movements WHERE session_id=cash_sessions.id) WHERE id=?",
          time,
          n,
          current.id,
        ),
      ];
    } else if (p.action === "movement") {
      const note = text(p.note, 200);
      if (!n || !note || !["in", "out"].includes(p.direction))
        fail(400, "Revisa el importe y motivo.");
      if (p.direction === "out") {
        check +=
          " AND (SELECT opening_cents+(SELECT COALESCE(SUM(f.amount_cents),0) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=c.id AND p.provider='cash')+(SELECT COALESCE(SUM(amount_cents),0) FROM cash_movements WHERE session_id=c.id) FROM cash_sessions c WHERE id=?)>=?";
        params.push(current.id, n);
      }
      statements = [
        stmt(
          db,
          "INSERT INTO cash_movements VALUES(?,?,?,?,?)",
          crypto.randomUUID(),
          current.id,
          p.direction === "in" ? n : -n,
          note,
          time,
        ),
      ];
    } else fail(400, "Acción inválida.");
  }
  await mutate(
    env,
    user,
    "cash." + p.action,
    "cash_session",
    target,
    current,
    {
      amount_cents: n,
      direction: p.direction || null,
      note: text(p.note, 200),
    },
    statements,
    check,
    params,
  );
  const out = {
    message: {
      open: "Caja abierta",
      close: "Cierre registrado",
      movement: "Movimiento registrado",
    }[p.action],
  };
  if (p.action === "close") {
    const closed = await first(db, "SELECT * FROM cash_sessions WHERE id=?", target);
    out.session = closed;
    out.expected_cents = closed?.expected_cents ?? 0;
    out.counted_cents = closed?.counted_cents ?? 0;
    out.difference_cents = (closed?.counted_cents ?? 0) - (closed?.expected_cents ?? 0);
  }
  return out;
}

export async function blindCloseCashByCashier(env, user, p) {
  if (!["cashier", "owner", "support"].includes(user.role))
    fail(403, "Tu rol no puede registrar cierre ciego de caja.");
  const db = env.XILIANA_DB;
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const locationId = mc
    ? await resolveCompanyLocationId(db, cid, p?.location_id)
    : (text(p?.location_id, 80) || "location-main");
  const current = await cashSession(env, locationId, cid);
  if (!current) fail(409, "No hay una sesión de caja abierta en esta sede.");
  const counted = Number(p?.counted_cents);
  if (!Number.isInteger(counted) || counted < 0 || counted > 100000000) {
    fail(400, "Ingresa el efectivo físico contado en soles (mayor o igual a 0).");
  }
  const time = epoch();
  const note = text(p?.note, 200);
  await mutate(
    env,
    user,
    "cash.blind_close",
    "cash_session",
    current.id,
    { id: current.id, location_id: locationId },
    { counted_cents: counted, note },
    [
      stmt(
        db,
        "UPDATE cash_sessions SET closed_at=?,counted_cents=?,expected_cents=opening_cents+(SELECT COALESCE(SUM(f.amount_cents),0) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=cash_sessions.id AND p.provider='cash')+(SELECT COALESCE(SUM(amount_cents),0) FROM cash_movements WHERE session_id=cash_sessions.id) WHERE id=?",
        time,
        counted,
        current.id,
      ),
    ],
    "EXISTS(SELECT 1 FROM cash_sessions WHERE id=? AND closed_at IS NULL)",
    [current.id],
  );
  return {
    ok: true,
    closed_at: time,
    location_id: locationId,
    message: "Cierre ciego registrado. El propietario revisará el arqueo Z.",
  };
}

export async function cashSessionReport(env, sessionId, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const s = await first(
    db,
    mc
      ? "SELECT c.*, l.name as location_name FROM cash_sessions c LEFT JOIN locations l ON l.id=c.location_id WHERE c.id=? AND COALESCE(l.company_id,?)=?"
      : "SELECT c.*, l.name as location_name FROM cash_sessions c LEFT JOIN locations l ON l.id=c.location_id WHERE c.id=?",
    ...(mc ? [sessionId, DEFAULT_COMPANY_ID, cid] : [sessionId]),
  );
  if (!s) fail(404, "Sesión de caja no encontrada.");
  const payments = await all(
    db,
    `SELECT p.provider, COUNT(DISTINCT o.id) as orders_count, COALESCE(SUM(f.amount_cents),0) as amount_cents
     FROM financial_entries f
     JOIN payments p USING(payment_key)
     JOIN sale_meta m ON m.order_id=p.order_id
     JOIN orders o ON o.id=m.order_id
     WHERE m.session_id=? AND o.state IN ('paid','paid_stock_conflict')
     GROUP BY p.provider`,
    s.id,
  );
  const documents = await all(
    db,
    `SELECT t.doc_type, COUNT(*) as count, COALESCE(SUM(t.total_cents),0) as total_cents
     FROM tax_documents t
     JOIN sale_meta m ON m.order_id=t.order_id
     WHERE m.session_id=?
     GROUP BY t.doc_type`,
    s.id,
  );
  const movements = await all(
    db,
    "SELECT * FROM cash_movements WHERE session_id=? ORDER BY created_at ASC",
    s.id,
  );
  await ensurePaymentPushSchema(db).catch(() => {});
  const auditEnd = s.closed_at || epoch();
  const vpRows = await all(
    db,
    `SELECT status, amount_cents
     FROM verified_push_payments
     WHERE company_id=? AND is_test=0 AND received_at>=? AND received_at<=?
       AND (location_id IS NULL OR location_id=? OR claimed_location_id=?)`,
    cid,
    Number(s.opened_at || 0),
    auditEnd,
    s.location_id,
    s.location_id,
  ).catch(() => []);
  const activeVp = (vpRows || []).filter((r) => r.status !== "dismissed");
  const verifiedCents = activeVp.reduce((acc, r) => acc + Number(r.amount_cents || 0), 0);
  const verifiedCount = activeVp.length;
  const unclaimedCount = activeVp.filter((r) => r.status === "unclaimed").length;
  const declaredTransferCents = payments.find((p) => p.provider === "transfer")?.amount_cents || 0;
  const discrepancyCents = declaredTransferCents - verifiedCents;

  const cashSales = payments.find((p) => p.provider === "cash")?.amount_cents || 0;
  const netMovements = movements.reduce((acc, m) => acc + m.amount_cents, 0);
  const totalSalesCents = payments.reduce((acc, p) => acc + p.amount_cents, 0);
  const totalOrdersCount = payments.reduce((acc, p) => acc + p.orders_count, 0);
  const expectedCents = s.expected_cents ?? (s.opening_cents + cashSales + netMovements);
  const countedCents = s.counted_cents;
  const differenceCents = countedCents !== null && countedCents !== undefined ? countedCents - expectedCents : null;

  return {
    session: s,
    payments,
    documents,
    movements,
    total_sales_cents: totalSalesCents,
    total_orders_count: totalOrdersCount,
    cash_sales_cents: cashSales,
    net_movements_cents: netMovements,
    expected_cents: expectedCents,
    counted_cents: countedCents,
    difference_cents: differenceCents,
    yape_audit: {
      verified_cents: verifiedCents,
      verified_count: verifiedCount,
      unclaimed_count: unclaimedCount,
      declared_transfer_cents: declaredTransferCents,
      discrepancy_cents: discrepancyCents,
    },
  };
}
export async function saveUser(env, user, p) {
  if (user.role !== "owner")
    fail(403, "Solo el propietario puede gestionar usuarios.");
  const db = env.XILIANA_DB,
    email = text(p.email, 180).toLowerCase(),
    name = text(p.name, 100),
    role = p.role,
    active = p.active === undefined ? true : p.active;
  if (
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@gmail\.com$/.test(email) ||
    !name ||
    !roleNames[role] ||
    typeof active !== "boolean"
  )
    fail(400, "Ingresa un Gmail, nombre y rol válidos.");
  const id = p.id ? text(p.id, 80) : crypto.randomUUID(),
    old = await first(
      db,
      "SELECT id,email,name,role,active,version FROM users WHERE id=?",
      id,
    ),
    time = epoch();
  if (p.id && !old) fail(404, "Usuario no encontrado.");
  const targetIsPlatformOwner = email === PLATFORM_OWNER_EMAIL || (old && isSuperAdminUser(old));
  if (targetIsPlatformOwner && !isSuperAdminUser(user)) {
    fail(403, "La cuenta de Soporte Oficial FLEXQR es irrevocable y no puede ser modificada por terceros.");
  }
  if (targetIsPlatformOwner && !active) {
    fail(400, "La cuenta de Soporte Oficial FLEXQR no puede desactivarse.");
  }
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  let isSharedMultiCompanyUser = false;
  if (old && mc) {
    const memberships = await all(
      db,
      "SELECT company_id FROM company_memberships WHERE user_id=?",
      old.id,
    ).catch(() => []);
    const inTargetCompany = memberships.some((m) => m.company_id === cid);
    const inOtherCompany = memberships.some((m) => m.company_id !== cid);
    const legacyDefaultOwner =
      cid === DEFAULT_COMPANY_ID &&
      memberships.length === 0 &&
      (!old.default_company_id || old.default_company_id === DEFAULT_COMPANY_ID);
    const belongsToTarget = inTargetCompany || legacyDefaultOwner;
    isSharedMultiCompanyUser = inTargetCompany && inOtherCompany;
    if (!isSuperAdminUser(user) && !belongsToTarget) {
      fail(403, "No puedes modificar un usuario externo a tu empresa.");
    }
    if (isSharedMultiCompanyUser && !isSuperAdminUser(user)) {
      if (email !== old.email) {
        fail(403, "No puedes cambiar el correo de un usuario compartido entre empresas.");
      }
    }
  }
  if (mc && active && !targetIsPlatformOwner && (!old || !old.active)) {
    const sub = await getCompanySubscription(env, cid);
    if (!sub.limits.can_add_user) {
      fail(403, `Tu ${sub.plan.name} permite hasta ${sub.limits.max_users} usuarios activos. Sube al Plan Negocio (S/ 119.90/mes) para usuarios ilimitados.`);
    }
  }
  if (old && old.version !== p.version)
    fail(409, "Este usuario cambió. Actualiza antes de guardar.");
  if (id === user.id && (email !== user.email || !active || role !== "owner"))
    fail(400, "No puedes desactivar o cambiar el acceso de tu propia cuenta.");
  const statements = old
    ? isSharedMultiCompanyUser && !isSuperAdminUser(user)
      ? [
          stmt(
            db,
            "UPDATE users SET name=?,version=version+1,updated_at=? WHERE id=?",
            name,
            time,
            id,
          ),
          stmt(db, "DELETE FROM auth_sessions WHERE user_id=?", id),
        ]
      : [
          stmt(
            db,
            "UPDATE users SET email=?,name=?,role=?,active=?,google_sub=CASE WHEN email=? THEN google_sub ELSE NULL END,version=version+1,updated_at=? WHERE id=?",
            email,
            name,
            role === "support" ? "cashier" : role,
            active ? 1 : 0,
            email,
            time,
            id,
          ),
          stmt(db, "DELETE FROM auth_sessions WHERE user_id=?", id),
        ]
    : [
        mc
          ? stmt(
              db,
              "INSERT INTO users(id,email,name,role,active,default_company_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",
              id,
              email,
              name,
              role === "support" ? "cashier" : role,
              active ? 1 : 0,
              cid,
              time,
              time,
            )
          : stmt(
              db,
              "INSERT INTO users(id,email,name,role,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
              id,
              email,
              name,
              role === "support" ? "cashier" : role,
              active ? 1 : 0,
              time,
              time,
            ),
      ];
  if (!isSharedMultiCompanyUser || isSuperAdminUser(user)) {
    statements.push(stmt(db, "DELETE FROM user_role_overrides WHERE user_id=?", id));
    if (role === "support") statements.push(stmt(db, "INSERT INTO user_role_overrides(user_id,role) VALUES(?,'support')", id));
  }
  if (mc) {
    statements.push(
      stmt(
        db,
        "INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,company_id) DO UPDATE SET role=excluded.role,active=excluded.active,updated_at=excluded.updated_at",
        id,
        cid,
        role,
        active ? 1 : 0,
        time,
        time,
      ),
    );
  }
  await mutate(
    env,
    user,
    old ? "user.update" : "user.create",
    "user",
    id,
    old,
    { email, name, role, active },
    statements,
    old ? "EXISTS(SELECT 1 FROM users WHERE id=? AND version=?)" : "1",
    old ? [id, p.version] : [],
  );
  return {
    message: old
      ? "Usuario actualizado. Sus sesiones anteriores se cerraron."
      : "Gmail registrado. Ya puede iniciar sesión.",
  };
}

export async function transferStock(env, user, payload) {
  if (!["owner", "inventory", "support"].includes(user.role))
    fail(403, "Tu rol no puede realizar traslados entre sedes.");

  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const sku = text(payload.sku, 80);
  const fromLocationId = text(payload.from_location_id, 80);
  const toLocationId = text(payload.to_location_id, 80);
  const quantity = quant(payload.quantity);
  const note = text(payload.note, 240);

  if (!sku || !fromLocationId || !toLocationId)
    fail(400, "Parámetros de traslado incompletos.");
  if (fromLocationId === toLocationId)
    fail(400, "La sede de origen y destino deben ser distintas.");
  if (quantity <= 0)
    fail(400, "La cantidad a trasladar debe ser mayor a 0.");

  const [product, originLoc, destLoc, originLevel, destLevel, sumLocResRow] = await Promise.all([
    mc
      ? first(
          db,
          "SELECT p.sku, p.name, p.version, p.archived_at, i.reserved, i.on_hand FROM products p JOIN items i USING(sku) WHERE p.sku=? AND p.company_id=?",
          sku,
          cid,
        )
      : first(
          db,
          "SELECT p.sku, p.name, p.version, p.archived_at, i.reserved, i.on_hand FROM products p JOIN items i USING(sku) WHERE p.sku=?",
          sku,
        ),
    mc
      ? first(
          db,
          "SELECT id, COALESCE(display_name,name) AS name, active, is_default FROM locations WHERE id=? AND company_id=?",
          fromLocationId,
          cid,
        )
      : first(
          db,
          "SELECT id, name, active, is_default FROM locations WHERE id=?",
          fromLocationId,
        ),
    mc
      ? first(
          db,
          "SELECT id, COALESCE(display_name,name) AS name, active, is_default FROM locations WHERE id=? AND company_id=?",
          toLocationId,
          cid,
        )
      : first(
          db,
          "SELECT id, name, active, is_default FROM locations WHERE id=?",
          toLocationId,
        ),
    first(
      db,
      "SELECT on_hand, COALESCE(reserved, 0) AS reserved FROM stock_levels WHERE sku=? AND location_id=?",
      sku,
      fromLocationId,
    ),
    first(
      db,
      "SELECT on_hand, COALESCE(reserved, 0) AS reserved FROM stock_levels WHERE sku=? AND location_id=?",
      sku,
      toLocationId,
    ),
    first(
      db,
      "SELECT COALESCE(SUM(reserved), 0) AS total_loc_reserved FROM stock_levels WHERE sku=?",
      sku,
    ),
  ]);

  if (!product || product.archived_at)
    fail(404, "Producto no disponible o archivado.");
  if (!originLoc || !destLoc)
    fail(404, "Una de las sedes no existe.");
  if (!originLoc.active || !destLoc.active)
    fail(409, "Una de las sedes no está activa.");
  if (!originLevel || originLevel.on_hand === null)
    fail(
      409,
      `La sede de origen (${originLoc.name}) no tiene stock contado para este producto.`,
    );

  const legacyRemOrigin = originLoc.is_default === 1
    ? Math.max(0, Number(product.reserved || 0) - Number(sumLocResRow?.total_loc_reserved || 0))
    : 0;
  const originReserved = Number(originLevel.reserved || 0) + legacyRemOrigin;
  const originAvailable = originLevel.on_hand - originReserved;
  if (originAvailable < quantity) {
    fail(
      409,
      `Stock insuficiente en ${originLoc.name}. Disponible: ${originAvailable}, solicitado: ${quantity}.`,
    );
  }
  if (originLevel.on_hand < quantity) {
    fail(409, `Stock en mano insuficiente en ${originLoc.name}.`);
  }

  const now = epoch();
  const transferId = crypto.randomUUID();
  const datePrefix = new Date(now * 1000)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");
  const randSuffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  const transferCode = `TR-${datePrefix}-${randSuffix}`;

  const originOnHandAfter = originLevel.on_hand - quantity;
  const destOnHandAfter = (destLevel?.on_hand ?? 0) + quantity;

  const statements = [
    stmt(
      db,
      "UPDATE stock_levels SET on_hand = on_hand - ?, updated_at = ? WHERE sku = ? AND location_id = ?",
      quantity,
      now,
      sku,
      fromLocationId,
    ),
    stmt(
      db,
      "INSERT INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, ?, ?) ON CONFLICT(sku, location_id) DO UPDATE SET on_hand = COALESCE(stock_levels.on_hand, 0) + excluded.on_hand, updated_at = excluded.updated_at",
      sku,
      toLocationId,
      quantity,
      now,
    ),
    stmt(
      db,
      "UPDATE items SET on_hand = (SELECT CASE WHEN COUNT(on_hand) = 0 THEN NULL ELSE SUM(on_hand) END FROM stock_levels WHERE sku = ?) WHERE sku = ?",
      sku,
      sku,
    ),
    stmt(db, "UPDATE products SET version = version + 1 WHERE sku = ?", sku),
    stmt(
      db,
      "INSERT INTO stock_transfers(id, transfer_code, sku, from_location_id, to_location_id, quantity, note, created_by, created_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)",
      transferId,
      transferCode,
      sku,
      fromLocationId,
      toLocationId,
      quantity,
      note || null,
      user.email,
      now,
    ),
    stmt(
      db,
      "INSERT INTO inventory_audit(id, sku, old_quantity, new_quantity, note, created_at) VALUES(?, ?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      sku,
      originLevel.on_hand,
      originOnHandAfter,
      `Traslado de ${originLoc.name} a ${destLoc.name}: ${quantity} unid. (${transferCode})${note ? " · " + note : ""}`,
      now,
    ),
  ];

  const check = `EXISTS(
    SELECT 1 FROM stock_levels sl
    JOIN locations lo ON lo.id = sl.location_id AND lo.active = 1
    JOIN items i ON i.sku = sl.sku
    JOIN products p ON p.sku = sl.sku
    WHERE sl.sku = ?
      AND sl.location_id = ?
      AND sl.on_hand >= ?
      AND sl.on_hand - (COALESCE(sl.reserved, 0) + CASE WHEN lo.is_default = 1 THEN MAX(0, i.reserved - COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = sl.sku), 0)) ELSE 0 END) >= ?
      AND p.archived_at IS NULL
  )`;
  const checkParams = [sku, fromLocationId, quantity, quantity];

  await mutate(
    env,
    user,
    "inventory.transfer",
    "inventory",
    transferId,
    {
      origin_stock: originLevel.on_hand,
      dest_stock: destLevel?.on_hand ?? null,
    },
    {
      origin_stock: originOnHandAfter,
      dest_stock: destOnHandAfter,
      quantity,
      from_location_id: fromLocationId,
      to_location_id: toLocationId,
      transfer_code: transferCode,
    },
    statements,
    check,
    checkParams,
  );

  const legacyRemDest = destLoc.is_default === 1
    ? Math.max(0, Number(product.reserved || 0) - Number(sumLocResRow?.total_loc_reserved || 0))
    : 0;
  const destReserved = Number(destLevel?.reserved || 0) + legacyRemDest;

  return {
    ok: true,
    transfer: {
      id: transferId,
      transfer_code: transferCode,
      sku,
      from_location_id: fromLocationId,
      to_location_id: toLocationId,
      quantity,
      note: note || "",
      created_by: user.email,
      created_at: now,
    },
    from_on_hand: originOnHandAfter,
    to_on_hand: destOnHandAfter,
    origin_stock: {
      on_hand: originOnHandAfter,
      reserved: originReserved,
    },
    destination_stock: {
      on_hand: destOnHandAfter,
      reserved: destReserved,
    },
  };
}

export async function productDistribution(env, sku, companyId = null) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cleanSku = text(sku, 80);
  if (!cleanSku) fail(400, "Código SKU requerido.");

  const product = mc
    ? await first(
        db,
        "SELECT p.sku, p.name, p.company_id, p.archived_at, i.on_hand, i.reserved FROM products p JOIN items i USING(sku) WHERE p.sku=?",
        cleanSku,
      )
    : await first(
        db,
        "SELECT p.sku, p.name, p.archived_at, i.on_hand, i.reserved FROM products p JOIN items i USING(sku) WHERE p.sku=?",
        cleanSku,
      );
  if (!product) fail(404, "Producto no encontrado.");
  if (mc && companyId && product.company_id && product.company_id !== companyOf(companyId)) {
    fail(404, "Producto no encontrado.");
  }

  const rows = mc
    ? (await all(
        db,
        `SELECT 
          lo.id AS location_id,
          COALESCE(lo.display_name, lo.name) AS location_name,
          sl.on_hand,
          COALESCE(sl.reserved, 0) + CASE WHEN lo.is_default = 1 THEN MAX(0, i.reserved - COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = i.sku), 0)) ELSE 0 END AS reserved,
          lo.is_default,
          lo.active AS is_active
        FROM locations lo
        CROSS JOIN items i ON i.sku = ?
        LEFT JOIN stock_levels sl ON sl.location_id = lo.id AND sl.sku = ?
        WHERE lo.active = 1 AND lo.company_id = ?
        ORDER BY lo.is_default DESC, COALESCE(lo.display_name, lo.name) ASC`,
        cleanSku,
        cleanSku,
        product.company_id || DEFAULT_COMPANY_ID,
      )) || []
    : (await all(
        db,
        `SELECT 
          lo.id AS location_id,
          lo.name AS location_name,
          sl.on_hand,
          COALESCE(sl.reserved, 0) + CASE WHEN lo.is_default = 1 THEN MAX(0, i.reserved - COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = i.sku), 0)) ELSE 0 END AS reserved,
          lo.is_default,
          lo.active AS is_active
        FROM locations lo
        CROSS JOIN items i ON i.sku = ?
        LEFT JOIN stock_levels sl ON sl.location_id = lo.id AND sl.sku = ?
        WHERE lo.active = 1
        ORDER BY lo.is_default DESC, lo.name ASC`,
        cleanSku,
        cleanSku,
      )) || [];

  const distribution = rows.map((r) => {
    const onHand =
      r.on_hand === null || r.on_hand === undefined ? null : Number(r.on_hand);
    const reserved = Number(r.reserved || 0);
    const available = onHand === null ? null : Math.max(0, onHand - reserved);
    return {
      location_id: r.location_id,
      location_name: r.location_name,
      on_hand: onHand,
      reserved,
      available,
      is_default: r.is_default,
      is_active: r.is_active,
    };
  });

  return {
    ok: true,
    sku: product.sku,
    total_on_hand: product.on_hand,
    distribution,
    locations: distribution.map((d) => ({
      id: d.location_id,
      name: d.location_name,
      ...d,
      on_hand: d.on_hand,
      available: d.available,
    })),
  };
}

function buildBranchAvailability(activeLocations, skuLevels, status, available, reserved) {
  if (status !== "available" || available === null || available <= 0) {
    return activeLocations.map((loc) => ({
      id: loc.id,
      name: loc.name,
      address: loc.address,
      is_default: loc.is_default,
      in_stock: false,
    }));
  }
  const hasAnyNumeric = activeLocations.some((loc) => {
    const entry = skuLevels ? skuLevels.get(loc.id) : undefined;
    return entry && entry.on_hand !== null && entry.on_hand !== undefined;
  });
  let sumLocReserved = 0;
  if (skuLevels) {
    for (const entry of skuLevels.values()) {
      sumLocReserved += Number(entry?.reserved || 0);
    }
  }
  const legacyDefaultRes = Math.max(0, Number(reserved || 0) - sumLocReserved);
  return activeLocations.map((loc) => {
    let inStock = false;
    if (!hasAnyNumeric) {
      inStock = loc.is_default && available > 0;
    } else {
      const entry = skuLevels ? skuLevels.get(loc.id) : undefined;
      if (entry && entry.on_hand !== null && entry.on_hand !== undefined) {
        const branchReserved = Number(entry.reserved || 0) + (loc.is_default ? legacyDefaultRes : 0);
        const branchAvail = Number(entry.on_hand) - branchReserved;
        inStock = branchAvail > 0;
      }
    }
    return {
      id: loc.id,
      name: loc.name,
      address: loc.address,
      is_default: loc.is_default,
      in_stock: Boolean(inStock),
    };
  });
}

function splitCatalogSpecTokens(raw) {
  const seen = new Set();
  const out = [];
  for (const part of String(raw || "").split(/[,;/|·]+/)) {
    const clean = part.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function normalizeCatalogModelKey(name, canonicalCat) {
  const cleanName = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  const cleanCat = String(canonicalCat || "").trim().toLowerCase();
  return cleanName ? `${cleanCat}::${cleanName}` : "";
}

export async function publicCatalogFeed(env) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const [rows, imgRows, locRows, levelRows] = await Promise.all([
    mc
      ? all(
          db,
          "SELECT p.sku,p.catalog_id,p.name,p.category,p.note,p.image,p.size,p.color,p.archived_at,p.web_published,p.web_risk_ack,p.original_price_cents,i.price_cents,i.on_hand,i.reserved FROM products p JOIN items i USING(sku) WHERE p.company_id='company-xiliana'",
        )
      : all(
          db,
          "SELECT p.sku,p.catalog_id,p.name,p.category,p.note,p.image,p.size,p.color,p.archived_at,p.web_published,p.web_risk_ack,p.original_price_cents,i.price_cents,i.on_hand,i.reserved FROM products p JOIN items i USING(sku)",
        ),
    mc
      ? all(
          db,
          "SELECT pi.sku,pi.url,pi.source_path,pi.position FROM product_images pi JOIN products p USING(sku) WHERE p.web_published=1 AND p.archived_at IS NULL AND p.company_id='company-xiliana'",
        ).catch(() => [])
      : all(
          db,
          "SELECT pi.sku,pi.url,pi.source_path,pi.position FROM product_images pi JOIN products p USING(sku) WHERE p.web_published=1 AND p.archived_at IS NULL",
        ).catch(() => []),
    mc
      ? all(
          db,
          "SELECT id,COALESCE(display_name,name) AS name,address,is_default FROM locations WHERE active=1 AND company_id='company-xiliana' ORDER BY is_default DESC,name",
        ).catch(() => [])
      : all(
          db,
          "SELECT id,name,address,is_default FROM locations WHERE active=1 ORDER BY is_default DESC,name",
        ).catch(() => []),
    mc
      ? all(
          db,
          "SELECT sl.sku,sl.location_id,sl.on_hand,COALESCE(sl.reserved,0) AS reserved FROM stock_levels sl JOIN products p USING(sku) WHERE p.web_published=1 AND p.archived_at IS NULL AND p.company_id='company-xiliana'",
        ).catch(() => [])
      : all(
          db,
          "SELECT sl.sku,sl.location_id,sl.on_hand,COALESCE(sl.reserved,0) AS reserved FROM stock_levels sl JOIN products p USING(sku) WHERE p.web_published=1 AND p.archived_at IS NULL",
        ).catch(() => []),
  ]);
  (rows || []).sort((a, b) => String(a.catalog_id || "").localeCompare(String(b.catalog_id || "")));
  const activeLocations = (locRows || [])
    .map((loc) => ({
      id: String(loc.id || "").trim(),
      name: String(loc.name || "").trim(),
      address: String(loc.address || "").trim(),
      is_default: Number(loc.is_default) === 1,
    }))
    .filter((loc) => loc.id && loc.name);
  const levelsBySku = new Map();
  for (const lv of levelRows || []) {
    const skuKey = String(lv.sku || "");
    const locKey = String(lv.location_id || "").trim();
    if (!skuKey || !locKey) continue;
    let map = levelsBySku.get(skuKey);
    if (!map) {
      map = new Map();
      levelsBySku.set(skuKey, map);
    }
    map.set(locKey, {
      on_hand: lv.on_hand === null || lv.on_hand === undefined ? null : Number(lv.on_hand),
      reserved: Number(lv.reserved || 0),
    });
  }
  const rawImgsBySku = new Map();
  for (const img of imgRows || []) {
    const mapped = publicMediaPath(img.source_path || img.url);
    if (!mapped) continue;
    let list = rawImgsBySku.get(img.sku);
    if (!list) {
      list = [];
      rawImgsBySku.set(img.sku, list);
    }
    list.push({ mapped, position: Number(img.position || 0) });
  }
  const imgsBySku = new Map();
  for (const [skuKey, entries] of rawImgsBySku.entries()) {
    entries.sort((a, b) => a.position - b.position);
    imgsBySku.set(skuKey, entries.map((e) => e.mapped));
  }
  const statuses = [];
  const liveItems = [];
  const groupBuckets = new Map();
  const categoryCounts = Object.fromEntries(
    Array.from(WEB_CARD_CATEGORIES, (cat) => [cat, 0]),
  );
  for (const r of rows || []) {
    const cid = String(r.catalog_id || "").trim();
    if (!cid) continue;
    const canonicalCat = canonicalCategory(r.category);
    const inWebCat = WEB_CARD_CATEGORIES.has(canonicalCat);
    const onHand = r.on_hand === null || r.on_hand === undefined ? null : Number(r.on_hand);
    const available = onHand === null ? null : onHand - Number(r.reserved || 0);
    const missing =
      !String(r.name || "").trim() ||
      !canonicalCat ||
      !String(r.image || "").trim() ||
      onHand === null ||
      r.price_cents === null ||
      r.price_cents === undefined;
    let status;
    if (r.archived_at !== null && r.archived_at !== undefined) status = "archived";
    else if (onHand !== null && available <= 0) status = "sold_out";
    else if (!inWebCat || !r.web_published || (!r.web_risk_ack && missing)) status = "unpublished";
    else if (onHand === null) status = "unknown";
    else status = "available";
    const availableLocations = buildBranchAvailability(
      activeLocations,
      levelsBySku.get(r.sku),
      status,
      available,
      r.reserved,
    );
    const displayCode = String(r.sku || "").trim();
    const exposeDisplayCode = status === "available" || (inWebCat && Boolean(r.web_published));
    statuses.push({
      catalog_id: cid,
      ...(exposeDisplayCode && displayCode ? { display_code: displayCode } : {}),
      status,
      available_locations: availableLocations,
    });
    const groupKey = normalizeCatalogModelKey(r.name, canonicalCat);
    const primaryImg = publicMediaPath(r.image);
    const skuImgs = imgsBySku.get(r.sku) || [];
    const allImgs = [];
    const pushImg = (u) => {
      if (u && !allImgs.includes(u)) allImgs.push(u);
    };
    pushImg(primaryImg);
    for (const u of skuImgs) pushImg(u);

    if ((status === "available" || (status === "sold_out" && inWebCat && Boolean(r.web_published))) && groupKey) {
      let bucket = groupBuckets.get(groupKey);
      if (!bucket) {
        bucket = [];
        groupBuckets.set(groupKey, bucket);
      }
      bucket.push({
        catalog_id: cid,
        display_code: displayCode,
        size: String(r.size || "").trim(),
        color: String(r.color || "").trim(),
        price_cents: Number(r.price_cents || 0),
        ...(Number(r.original_price_cents) > 0
          ? { original_price_cents: Number(r.original_price_cents) }
          : {}),
        status,
        image: primaryImg || allImgs[0] || "",
        images: allImgs,
        available_locations: availableLocations,
      });
    }

    if (status === "available") {
      categoryCounts[canonicalCat] = (categoryCounts[canonicalCat] || 0) + 1;
      liveItems.push({
        catalog_id: cid,
        display_code: displayCode,
        name: r.name,
        category: canonicalCat,
        price_cents: Number(r.price_cents || 0),
        ...(Number(r.original_price_cents) > 0
          ? { original_price_cents: Number(r.original_price_cents) }
          : {}),
        size: r.size || "",
        color: r.color || "",
        note: r.note || "",
        image: primaryImg || allImgs[0] || "",
        images: allImgs,
        available_locations: availableLocations,
        _groupKey: groupKey,
      });
    }
  }
  for (const item of liveItems) {
    const bucket = (item._groupKey && groupBuckets.get(item._groupKey)) || [];
    delete item._groupKey;
    const colors = [];
    const seenColors = new Set();
    const pushColor = (c) => {
      const k = c.toLowerCase();
      if (c && !seenColors.has(k)) {
        seenColors.add(k);
        colors.push(c);
      }
    };
    const sizes = [];
    const seenSizes = new Set();
    const pushSize = (s) => {
      const k = s.toLowerCase();
      if (s && !seenSizes.has(k)) {
        seenSizes.add(k);
        sizes.push(s);
      }
    };
    for (const c of splitCatalogSpecTokens(item.color)) pushColor(c);
    for (const s of splitCatalogSpecTokens(item.size)) pushSize(s);
    for (const v of bucket) {
      for (const c of splitCatalogSpecTokens(v.color)) pushColor(c);
      for (const s of splitCatalogSpecTokens(v.size)) pushSize(s);
    }
    item.colors = colors;
    item.sizes = sizes;
    if (bucket.length > 1 || colors.length > 1 || sizes.length > 1) {
      item.variants = bucket.length
        ? bucket.map((v) => ({
            catalog_id: v.catalog_id,
            display_code: v.display_code,
            size: v.size,
            color: v.color,
            price_cents: v.price_cents,
            ...(v.original_price_cents ? { original_price_cents: v.original_price_cents } : {}),
            status: v.status,
            image: v.image,
            images: v.images,
            available_locations: v.available_locations,
          }))
        : [
            {
              catalog_id: item.catalog_id,
              display_code: item.display_code,
              size: item.size,
              color: item.color,
              price_cents: item.price_cents,
              ...(item.original_price_cents ? { original_price_cents: item.original_price_cents } : {}),
              status: "available",
              image: item.image,
              images: item.images,
              available_locations: item.available_locations,
            },
          ];
    }
  }
  return {
    products: statuses,
    live_items: liveItems,
    locations: activeLocations,
    category_counts: categoryCounts,
    total_web_models: liveItems.length,
  };
}

export async function publicMediaAllowed(env, rawKey) {
  const clean = String(rawKey || "").replace(/^\/?uploads\//, "");
  if (!/^[a-f0-9-]+\.(png|jpg|webp)$/.test(clean)) return false;
  const sourcePath = "uploads/" + clean;
  const urlPath = "/uploads/" + clean;
  const mc = await hasMultiCompany(env.XILIANA_DB);
  const cmpClause = mc ? " AND p.company_id='company-xiliana'" : "";
  const catFilter = "('Vestidos largos de gala','Vestidos largos','Vestidos cortos con brillo','Vestidos cortos','Bandage','Accesorios','Brallete','Faldas','Enterizos','Liquidación','Gala','Largos','Cortos con brillo','Cortos','Brallette','Brallett','Falda','Enterizo')";
  const row = await first(
    env.XILIANA_DB,
    `SELECT 1 AS allowed FROM (
       SELECT p.sku FROM products p JOIN items i USING(sku)
       WHERE p.image IN(?,?) AND p.archived_at IS NULL AND p.web_published=1 AND p.category IN ${catFilter}${cmpClause} AND (i.on_hand IS NOT NULL AND i.on_hand-i.reserved>0)
       UNION ALL
       SELECT pi.sku FROM product_images pi JOIN products p USING(sku) JOIN items i USING(sku)
       WHERE pi.source_path=? AND p.archived_at IS NULL AND p.web_published=1 AND p.category IN ${catFilter}${cmpClause} AND (i.on_hand IS NOT NULL AND i.on_hand-i.reserved>0)
       UNION ALL
       SELECT pi.sku FROM product_images pi JOIN products p USING(sku) JOIN items i USING(sku)
       WHERE pi.url=? AND p.archived_at IS NULL AND p.web_published=1 AND p.category IN ${catFilter}${cmpClause} AND (i.on_hand IS NOT NULL AND i.on_hand-i.reserved>0)
     ) LIMIT 1`,
    sourcePath,
    urlPath,
    sourcePath,
    urlPath,
  );
  return Boolean(row);
}

export async function enqueueBackgroundJob(db, kind, payload = {}, delaySeconds = 0) {
  const now = epoch();
  try {
    await db
      .prepare(
        "INSERT INTO background_jobs(id,kind,payload_json,status,attempts,run_after,created_at) VALUES(?,?,?,'pending',0,?,?)",
      )
      .bind(
        crypto.randomUUID(),
        text(kind, 60),
        JSON.stringify(payload || {}),
        now + Math.max(0, Number(delaySeconds || 0)),
        now,
      )
      .run();
  } catch {
    // Tabla opcional si una base de pruebas antigua no cargó migración 0016.
  }
}

export async function processBackgroundJobs(env, limit = 10) {
  const db = env.XILIANA_DB;
  const now = epoch();
  let jobs = [];
  try {
    jobs =
      (await all(
        db,
        "SELECT id,kind,payload_json,attempts FROM background_jobs WHERE status='pending' AND run_after<=? ORDER BY run_after ASC LIMIT ?",
        now,
        Math.min(50, Math.max(1, Number(limit || 10))),
      )) || [];
  } catch {
    return { processed: 0, succeeded: 0, failed: 0 };
  }
  let succeeded = 0;
  let failed = 0;
  for (const job of jobs) {
    const attempts = Number(job.attempts || 0) + 1;
    try {
      const payload = JSON.parse(job.payload_json || "{}");
      if (job.kind === "r2.delete" && payload.key && env.PRODUCT_MEDIA) {
        await env.PRODUCT_MEDIA.delete(String(payload.key));
      } else if (job.kind === "sunat.retry" && payload.order_id) {
        const orderId = text(payload.order_id, 80);
        const mcJob = await hasMultiCompany(db);
        const orderMeta = mcJob
          ? await first(db, "SELECT company_id FROM sale_meta WHERE order_id=?", orderId)
          : null;
        const orderCompanyId = orderMeta?.company_id || DEFAULT_COMPANY_ID;
        const [doc, lines, taxConfig] = await Promise.all([
          first(
            db,
            "SELECT id,order_id,doc_type,serie,correlativo,number_formatted,environment,issuer_ruc,customer_doc_type,customer_doc_number,customer_name,customer_address,currency,tax_mode,subtotal_cents,igv_cents,total_cents,sunat_status,issued_at FROM tax_documents WHERE order_id=?",
            orderId,
          ),
          all(
            db,
            "SELECT l.sku,l.quantity,l.unit_price_cents,p.name FROM order_lines l JOIN products p USING(sku) WHERE l.order_id=?",
            orderId,
          ),
          getTaxConfig(env, orderCompanyId),
        ]);
        if (doc && doc.sunat_status === "pending" && doc.doc_type !== "NV") {
          const res = await transmitToSunat(env, doc, lines || [], taxConfig);
          await db
            .prepare(
              "UPDATE tax_documents SET sunat_status=?,sunat_code=?,sunat_description=?,digest_value=?,xml_signed=?,cdr_xml=?,sent_at=? WHERE order_id=?",
            )
            .bind(
              res.sunat_status,
              res.sunat_code,
              res.sunat_description,
              res.digest_value,
              res.xml_signed,
              res.cdr_xml,
              res.sent_at,
              orderId,
            )
            .run();
          if (res.sunat_status === "pending") {
            throw new Error(res.sunat_description || "SUNAT aún pendiente");
          }
        }
      }
      await db
        .prepare("UPDATE background_jobs SET status='done',attempts=?,completed_at=?,last_error=NULL WHERE id=?")
        .bind(attempts, epoch(), job.id)
        .run();
      succeeded++;
    } catch (err) {
      const nextStatus = attempts >= 5 ? "failed" : "pending";
      const backoff = Math.min(3600, 60 * Math.pow(2, attempts - 1));
      await db
        .prepare("UPDATE background_jobs SET status=?,attempts=?,run_after=?,last_error=? WHERE id=?")
        .bind(nextStatus, attempts, epoch() + backoff, text(err?.message || "job_error", 300), job.id)
        .run()
        .catch(() => {});
      failed++;
    }
  }
  return { processed: jobs.length, succeeded, failed };
}

const ALLOWED_INDUSTRIES = new Set(["boutique", "restaurant", "clinic", "retail", "pharmacy", "services", "general"]);

function slugifyCompany(raw) {
  const base = String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "empresa";
}

function companyUsersQuerySpecs(cid, mc) {
  if (!mc) {
    return [
      {
        sql: "SELECT u.id,u.email,u.name,COALESCE(uro.role,u.role) role,u.active,u.version,u.created_at,u.updated_at FROM users u LEFT JOIN user_role_overrides uro ON uro.user_id=u.id ORDER BY u.active DESC,u.name",
        params: [],
      },
    ];
  }
  if (cid === DEFAULT_COMPANY_ID) {
    return [
      {
        sql: "SELECT u.id,u.email,u.name,COALESCE(cm.role,uro.role,u.role) role,CASE WHEN u.active=1 AND COALESCE(cm.active,1)=1 THEN 1 ELSE 0 END active,u.version,u.created_at,u.updated_at FROM users u LEFT JOIN user_role_overrides uro ON uro.user_id=u.id LEFT JOIN company_memberships cm ON cm.user_id=u.id AND cm.company_id=? WHERE cm.user_id IS NOT NULL OR (NOT EXISTS (SELECT 1 FROM company_memberships cm2 WHERE cm2.user_id=u.id) AND (u.default_company_id IS NULL OR u.default_company_id=?)) ORDER BY active DESC,u.name",
        params: [cid, cid],
      },
    ];
  }
  return [
    {
      sql: "SELECT u.id,u.email,u.name,cm.role AS role,cm.active AS cm_active,CASE WHEN u.active=1 AND cm.active=1 THEN 1 ELSE 0 END active,u.version,u.created_at,u.updated_at FROM company_memberships cm JOIN users u ON u.id=cm.user_id WHERE cm.company_id=? ORDER BY active DESC,u.name",
      params: [cid],
    },
    {
      sql: "SELECT u.id,u.email,u.name,u.active,u.version,u.created_at,u.updated_at FROM users u WHERE LOWER(u.email)=? LIMIT 1",
      params: [PLATFORM_OWNER_EMAIL],
      single: true,
    },
  ];
}

function formatCompanyUsersRows(rows, platformAdmin, mc, cid) {
  if (!mc) {
    return (rows || []).map((r) => ({ ...r, irrevocable: isSuperAdminUser(r) }));
  }
  if (cid === DEFAULT_COMPANY_ID) {
    return (rows || []).map((r) => ({
      ...r,
      role: isSuperAdminUser(r) ? resolveSuperAdminCompanyRole(cid, { role: r.role, active: r.active }) : r.role,
      active: isSuperAdminUser(r) ? 1 : r.active,
      irrevocable: isSuperAdminUser(r),
    }));
  }
  const list = (rows || []).map((r) => {
    const sa = isSuperAdminUser(r);
    return {
      ...r,
      role: sa ? resolveSuperAdminCompanyRole(cid, { role: r.role, active: r.cm_active }) : r.role,
      active: sa ? 1 : r.active,
      irrevocable: sa,
    };
  });
  if (platformAdmin && !list.some((r) => String(r.email || "").toLowerCase() === PLATFORM_OWNER_EMAIL || r.id === platformAdmin.id)) {
    list.push({
      ...platformAdmin,
      role: resolveSuperAdminCompanyRole(cid, null),
      active: 1,
      irrevocable: true,
    });
  }
  return list;
}

export async function companyUsers(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const specs = companyUsersQuerySpecs(cid, mc);
  const results = await batchSelect(db, specs);
  return formatCompanyUsersRows(results[0], results[1] || null, mc, cid);
}

function defaultUserCompaniesFallback(user) {
  return [
    {
      id: DEFAULT_COMPANY_ID,
      slug: "xiliana-boutique",
      name: "Xiliana Boutique",
      tagline: "Moda que te hace lucir",
      industry: "boutique",
      role: isSuperAdminUser(user) ? resolveSuperAdminCompanyRole(DEFAULT_COMPANY_ID, { role: user?.role || "owner", active: 1 }) : (user?.role || "owner"),
      product_count: 0,
      location_count: 1,
    },
  ];
}

function userCompaniesQuerySpec(user) {
  if (isSuperAdminUser(user)) {
    return {
      sql: "SELECT c.id,c.slug,c.name,c.tagline,c.industry,c.ruc,c.address,c.phone,c.contact_email,c.onboarding_completed,c.active,c.created_at,cm.role AS cm_role,cm.active AS cm_active,(SELECT COUNT(*) FROM products p WHERE p.company_id=c.id AND p.archived_at IS NULL) AS product_count,(SELECT COUNT(*) FROM locations l WHERE l.company_id=c.id AND l.active=1) AS location_count FROM companies c LEFT JOIN company_memberships cm ON cm.company_id=c.id AND cm.user_id=? WHERE c.active=1 ORDER BY CASE WHEN c.id='company-xiliana' THEN 0 ELSE 1 END, c.name ASC",
      params: [user.id],
    };
  }
  return {
    sql: "SELECT c.id,c.slug,c.name,c.tagline,c.industry,c.ruc,c.address,c.phone,c.contact_email,c.onboarding_completed,c.active,c.created_at,cm.role AS role,(SELECT COUNT(*) FROM products p WHERE p.company_id=c.id AND p.archived_at IS NULL) AS product_count,(SELECT COUNT(*) FROM locations l WHERE l.company_id=c.id AND l.active=1) AS location_count FROM company_memberships cm JOIN companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.active=1 AND c.active=1 ORDER BY CASE WHEN c.id='company-xiliana' THEN 0 ELSE 1 END, c.name ASC",
    params: [user.id],
  };
}

function formatUserCompaniesRows(rows, user) {
  const mapped = isSuperAdminUser(user)
    ? (rows || []).map((r) => ({
        ...r,
        role: resolveSuperAdminCompanyRole(r.id, r.cm_role ? { role: r.cm_role, active: r.cm_active } : null),
      }))
    : (rows || []);
  return mapped.length ? mapped : defaultUserCompaniesFallback(user);
}

export async function listUserCompanies(env, user) {
  const db = env.XILIANA_DB;
  if (!(await hasMultiCompany(db))) return defaultUserCompaniesFallback(user);
  const spec = userCompaniesQuerySpec(user);
  const rows = await all(db, spec.sql, ...spec.params);
  return formatUserCompaniesRows(rows, user);
}

export async function createCompany(env, user, p) {
  if (user.role !== "owner" && !isSuperAdminUser(user)) {
    fail(403, "Solo el propietario puede registrar nuevas empresas.");
  }
  const db = env.XILIANA_DB;
  if (!(await hasMultiCompany(db))) fail(503, "Módulo multi-empresas pendiente de migración.");
  await ensureSubscriptionSchema(db);
  if (!isSuperAdminUser(user)) {
    const [ownedRow, extraRow] = await Promise.all([
      first(db, "SELECT COUNT(*) AS n FROM company_memberships cm JOIN companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.role='owner' AND cm.active=1 AND c.active=1", user.id),
      first(db, "SELECT COALESCE(SUM(cs.addon_extra_companies),0) AS extra FROM company_subscriptions cs JOIN company_memberships cm ON cm.company_id=cs.company_id WHERE cm.user_id=? AND cm.role='owner' AND cm.active=1", user.id),
    ]);
    const maxAllowed = 1 + Number(extraRow?.extra || 0);
    if (Number(ownedRow?.n || 0) >= maxAllowed) {
      fail(403, "Tu suscripción actual incluye 1 empresa / RUC. Para crear otra empresa contrata el complemento Empresa Adicional (+ S/ 79.90/mes).");
    }
  }
  const name = text(p.name, 120);
  if (!name) fail(400, "Escribe el nombre comercial de la empresa.");
  const tagline = text(p.tagline, 140) || "Tu negocio, en orden";
  const rawInd = text(p.industry, 40).toLowerCase() || "general";
  const industry = ALLOWED_INDUSTRIES.has(rawInd) ? rawInd : "general";
  const ruc = text(p.ruc, 11);
  if (ruc) {
    const check = validateRuc(ruc);
    if (!check.valid) fail(400, check.reason);
  }
  const address = text(p.address, 240) || "Sede Principal · Lima, Perú";
  const phone = text(p.phone, 40);
  const contactEmail = text(p.contact_email, 180).toLowerCase();
  const ownerEmail = text(p.owner_email, 180).toLowerCase();
  if (ownerEmail && !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@gmail\.com$/.test(ownerEmail)) {
    fail(400, "El correo del propietario debe ser una cuenta @gmail.com válida.");
  }

  const baseSlug = slugifyCompany(p.slug || name);
  const randSuffix = crypto.randomUUID().slice(0, 6);
  const existingSlug = await first(db, "SELECT id FROM companies WHERE slug=?", baseSlug);
  const slug = existingSlug ? `${baseSlug}-${randSuffix}` : baseSlug;
  const companyId = `company-${slug}`;
  const mainLocId = `loc-${randSuffix}-main`;
  const locDisplayName = "Tienda principal";
  const locStoredName = scopedEntityKey(companyId, locDisplayName);
  const now = epoch();

  const statements = [
    stmt(
      db,
      "INSERT INTO companies(id,slug,name,tagline,industry,ruc,address,phone,contact_email,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,1,?,?)",
      companyId,
      slug,
      name,
      tagline,
      industry,
      ruc || null,
      address,
      phone || null,
      contactEmail || ownerEmail || user.email,
      now,
      now,
    ),
    stmt(
      db,
      "INSERT INTO locations(id,name,display_name,company_id,address,active,is_default,created_at,updated_at) VALUES(?,?,?,?,?,1,1,?,?)",
      mainLocId,
      locStoredName,
      locDisplayName,
      companyId,
      address,
      now,
      now,
    ),
    stmt(
      db,
      "INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES(?,?,'owner',1,?,?) ON CONFLICT(user_id,company_id) DO UPDATE SET role='owner',active=1,updated_at=excluded.updated_at",
      user.id,
      companyId,
      now,
      now,
    ),
  ];

  if (ownerEmail && ownerEmail !== String(user.email || "").toLowerCase()) {
    const existingOwner = await first(db, "SELECT id FROM users WHERE email=?", ownerEmail);
    const ownerUserId = existingOwner ? existingOwner.id : crypto.randomUUID();
    if (!existingOwner) {
      statements.push(
        stmt(
          db,
          "INSERT INTO users(id,email,name,role,active,default_company_id,created_at,updated_at) VALUES(?,?,?,'owner',1,?,?,?)",
          ownerUserId,
          ownerEmail,
          text(p.owner_name, 100) || `Propietario · ${name}`,
          companyId,
          now,
          now,
        ),
      );
    }
    statements.push(
      stmt(
        db,
        "INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES(?,?,'owner',1,?,?) ON CONFLICT(user_id,company_id) DO UPDATE SET role='owner',active=1,updated_at=excluded.updated_at",
        ownerUserId,
        companyId,
        now,
        now,
      ),
    );
  }

  if (p.switch_now !== false && user.id_hash) {
    statements.push(
      stmt(
        db,
        "INSERT INTO session_companies(session_id_hash,company_id,updated_at) VALUES(?,?,?) ON CONFLICT(session_id_hash) DO UPDATE SET company_id=excluded.company_id,updated_at=excluded.updated_at",
        user.id_hash,
        companyId,
        now,
      ),
    );
  }

  const initPlanId = isSuperAdminUser(user) && PLAN_CATALOG[p.plan_id] ? p.plan_id : "emprendedor";
  const initPlanStatus = isSuperAdminUser(user) && ["trial", "active"].includes(p.plan_status) ? p.plan_status : "trial";
  const initTrialEnd = initPlanStatus === "trial" ? now + 3 * 86400 : null;
  statements.push(
    stmt(
      db,
      `INSERT OR IGNORE INTO company_subscriptions(
        company_id, plan_id, plan_status, billing_cycle, monthly_price_cents,
        trial_started_at, trial_ends_at, notes, updated_by, updated_at
      ) VALUES(?,?,?,'monthly',?,?,?,?,?,?)`,
      companyId,
      initPlanId,
      initPlanStatus,
      PLAN_CATALOG[initPlanId].monthly_cents,
      initPlanStatus === "trial" ? now : null,
      initTrialEnd,
      initPlanStatus === "trial" ? "Prueba gratuita de 3 días" : "Activado al crear empresa",
      user.email,
      now,
    ),
  );

  await mutate(
    env,
    user,
    "company.create",
    "company",
    companyId,
    null,
    { id: companyId, slug, name, industry, owner_email: ownerEmail || user.email },
    statements,
  );

  return {
    ok: true,
    company: { id: companyId, slug, name, tagline, industry, ruc, address, phone },
    switched: p.switch_now !== false,
    message: `Empresa «${name}» creada y lista para trabajar`,
  };
}

export async function updateCompany(env, user, p) {
  if (user.role !== "owner" && !isSuperAdminUser(user)) {
    fail(403, "Solo el propietario puede editar los datos de la empresa.");
  }
  const db = env.XILIANA_DB;
  if (!(await hasMultiCompany(db))) fail(503, "Módulo multi-empresas pendiente de migración.");
  const targetId = text(p.id, 80) || companyOf(user);
  const old = await first(db, "SELECT * FROM companies WHERE id=? AND active=1", targetId);
  if (!old) fail(404, "Empresa no encontrada.");
  if (!isSuperAdminUser(user)) {
    const mem = await first(
      db,
      "SELECT role FROM company_memberships WHERE user_id=? AND company_id=? AND active=1",
      user.id,
      targetId,
    );
    if (!mem || mem.role !== "owner") fail(403, "No tienes permisos de propietario en esta empresa.");
  }
  const name = text(p.name, 120) || old.name;
  const tagline = p.tagline !== undefined ? (text(p.tagline, 140) || "Tu negocio, en orden") : old.tagline;
  const rawInd = p.industry !== undefined ? text(p.industry, 40).toLowerCase() : old.industry;
  const industry = ALLOWED_INDUSTRIES.has(rawInd) ? rawInd : old.industry;
  const ruc = p.ruc !== undefined ? text(p.ruc, 11) : (old.ruc || "");
  if (ruc) {
    const check = validateRuc(ruc);
    if (!check.valid) fail(400, check.reason);
  }
  const address = p.address !== undefined ? text(p.address, 240) : (old.address || "");
  const phone = p.phone !== undefined ? text(p.phone, 40) : (old.phone || "");
  const contactEmail = p.contact_email !== undefined ? text(p.contact_email, 180).toLowerCase() : (old.contact_email || "");
  const now = epoch();

  await mutate(
    env,
    user,
    "company.update",
    "company",
    targetId,
    { name: old.name, tagline: old.tagline, industry: old.industry, ruc: old.ruc },
    { name, tagline, industry, ruc },
    [
      stmt(
        db,
        "UPDATE companies SET name=?,tagline=?,industry=?,ruc=?,address=?,phone=?,contact_email=?,updated_at=? WHERE id=?",
        name,
        tagline,
        industry,
        ruc || null,
        address || null,
        phone || null,
        contactEmail || null,
        now,
        targetId,
      ),
    ],
  );
  return {
    ok: true,
    company: { id: targetId, slug: old.slug, name, tagline, industry, ruc, address, phone, contact_email: contactEmail },
    message: `Datos de «${name}» actualizados`,
  };
}

export async function switchActiveCompany(env, user, p) {
  const db = env.XILIANA_DB;
  if (!(await hasMultiCompany(db))) fail(503, "Módulo multi-empresas pendiente de migración.");
  const targetId = text(p.company_id, 80);
  if (!targetId) fail(400, "Selecciona una empresa válida.");
  const company = await first(
    db,
    "SELECT id,slug,name,tagline,industry,ruc,address,phone,contact_email,onboarding_completed FROM companies WHERE id=? AND active=1",
    targetId,
  );
  if (!company) fail(404, "La empresa seleccionada no existe o está inactiva.");
  let nextRole = "owner";
  if (isSuperAdminUser(user)) {
    const mem = await first(
      db,
      "SELECT role, active FROM company_memberships WHERE user_id=? AND company_id=?",
      user.id,
      targetId,
    );
    nextRole = resolveSuperAdminCompanyRole(targetId, mem);
  } else {
    const mem = await first(
      db,
      "SELECT role FROM company_memberships WHERE user_id=? AND company_id=? AND active=1",
      user.id,
      targetId,
    );
    if (!mem) fail(403, "Tu cuenta no tiene acceso a esa empresa.");
    nextRole = mem.role;
  }
  const now = epoch();
  await db.batch([
    stmt(
      db,
      "INSERT INTO session_companies(session_id_hash,company_id,updated_at) VALUES(?,?,?) ON CONFLICT(session_id_hash) DO UPDATE SET company_id=excluded.company_id,updated_at=excluded.updated_at",
      user.id_hash,
      targetId,
      now,
    ),
  ]);
  return {
    ok: true,
    company,
    role: nextRole,
    message: `Espacio cambiado a «${company.name}»`,
  };
}

function onboardingQuerySpecs(cid, mc) {
  const settingsKey = `onboarding:${cid}`;
  return {
    company: mc
      ? {
          sql: "SELECT id,name,tagline,industry,ruc,address,phone,onboarding_completed FROM companies WHERE id=?",
          params: [cid],
          single: true,
          optional: true,
        }
      : null,
    settings: {
      sql: "SELECT value_json FROM business_settings WHERE key=?",
      params: [settingsKey],
      single: true,
      optional: true,
    },
  };
}

function formatOnboardingState(cid, companyRow, settingsRow) {
  let saved = {};
  if (settingsRow?.value_json) {
    try {
      saved = JSON.parse(settingsRow.value_json) || {};
    } catch {}
  }
  const completed =
    saved.completed === true ||
    (companyRow ? Number(companyRow.onboarding_completed ?? 1) === 1 : true);
  return {
    company_id: cid,
    completed,
    current_step: Number.isInteger(saved.current_step) ? saved.current_step : 1,
    default_min_stock: Number.isInteger(saved.default_min_stock) ? saved.default_min_stock : 2,
    notifications_enabled: saved.notifications_enabled !== false,
    sede_mode: saved.sede_mode || "single",
    doc_mode: saved.doc_mode || "nv_only",
    completed_steps: Array.isArray(saved.completed_steps) ? saved.completed_steps : [],
  };
}

export async function getOnboardingState(env, user) {
  const db = env.XILIANA_DB;
  const cid = companyOf(user);
  const mc = await hasMultiCompany(db);
  const specs = onboardingQuerySpecs(cid, mc);
  const batch = [];
  if (specs.company) batch.push(specs.company);
  batch.push(specs.settings);
  const res = await batchSelect(db, batch);
  const companyRow = specs.company ? res[0] : null;
  const settingsRow = specs.company ? res[1] : res[0];
  return formatOnboardingState(cid, companyRow, settingsRow);
}

export async function saveOnboardingStep(env, user, p = {}) {
  if (user.role !== "owner" && !isSuperAdminUser(user)) {
    fail(403, "Solo el propietario puede configurar los datos iniciales del negocio.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const step = text(p.step, 40).toLowerCase();
  const now = epoch();
  const currentOnboarding = await getOnboardingState(env, user);
  const settingsKey = `onboarding:${cid}`;
  const completedSteps = new Set(currentOnboarding.completed_steps || []);

  const persistOnboardingMeta = async (patch = {}) => {
    const nextMeta = {
      ...currentOnboarding,
      ...patch,
      completed_steps: [...completedSteps],
      updated_at: now,
    };
    await db
      .prepare(
        "INSERT INTO business_settings(key, value_json) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json",
      )
      .bind(settingsKey, JSON.stringify(nextMeta))
      .run();
    return nextMeta;
  };

  if (step === "business") {
    const name = text(p.name, 120);
    if (!name) fail(400, "ALERTA: Te falta ingresar el nombre de tu negocio.");
    const rawInd = text(p.industry, 40).toLowerCase() || "general";
    const industry = ALLOWED_INDUSTRIES.has(rawInd) ? rawInd : "general";
    const tagline = text(p.tagline, 140) || "Tu negocio, en orden";
    const phone = text(p.phone, 40);
    const address = text(p.address, 240);
    if (mc) {
      await mutate(
        env,
        user,
        "onboarding.business",
        "company",
        cid,
        null,
        { name, industry, phone },
        [
          stmt(
            db,
            "UPDATE companies SET name=?,tagline=?,industry=?,phone=?,address=COALESCE(NULLIF(?,''),address),updated_at=? WHERE id=?",
            name,
            tagline,
            industry,
            phone || null,
            address,
            now,
            cid,
          ),
        ],
      );
    }
    completedSteps.add("business");
    const onboarding = await persistOnboardingMeta({ current_step: 2 });
    return {
      ok: true,
      step: "business",
      onboarding,
      message: `Paso 1 completado: «${name}» guardado.`,
    };
  }

  if (step === "locations") {
    const sedeMode = p.sede_mode === "multi" ? "multi" : "single";
    const rawSedes = Array.isArray(p.locations) ? p.locations.slice(0, 12) : [];
    if (!rawSedes.length) {
      fail(400, "ALERTA: Te falta registrar al menos una sede para tu negocio.");
    }
    const cleanSedes = rawSedes.map((s, idx) => {
      const sName = text(s?.name, 120);
      if (!sName) {
        fail(400, `ALERTA: Te falta ingresar el nombre de la sede #${idx + 1}.`);
      }
      return {
        id: text(s?.id, 80) || "",
        name: sName,
        address: text(s?.address, 240),
      };
    });
    const seenLower = new Set();
    for (const s of cleanSedes) {
      const k = s.name.toLowerCase();
      if (seenLower.has(k)) {
        fail(400, `ALERTA: Tienes dos sedes con el mismo nombre («${s.name}»). Ponles nombres distintos.`);
      }
      seenLower.add(k);
    }
    const minStockRaw = Number(p.default_min_stock ?? 2);
    if (!Number.isFinite(minStockRaw) || minStockRaw < 0 || minStockRaw > 9999) {
      fail(400, "ALERTA: El stock mínimo debe ser un número válido (0 o mayor).");
    }
    const defaultMinStock = Math.round(minStockRaw);
    const notificationsEnabled = p.notifications_enabled !== false;

    const existingLocs = await locations(env, cid);
    const defaultExisting = existingLocs.find((l) => l.is_default) || existingLocs[0] || null;
    const statements = [];

    cleanSedes.forEach((sede, idx) => {
      const isDefault = idx === 0 ? 1 : 0;
      const matched =
        (sede.id && existingLocs.find((l) => l.id === sede.id)) ||
        (idx === 0 && defaultExisting ? defaultExisting : null) ||
        existingLocs.find((l) => l.name.toLowerCase() === sede.name.toLowerCase());
      const locId = matched ? matched.id : `loc-${crypto.randomUUID().slice(0, 10)}`;
      const storedName = mc ? scopedEntityKey(cid, sede.name) : sede.name;
      if (matched) {
        statements.push(
          mc
            ? stmt(
                db,
                "UPDATE locations SET name=?,display_name=?,address=?,active=1,is_default=?,updated_at=? WHERE id=? AND company_id=?",
                storedName,
                sede.name,
                sede.address,
                isDefault,
                now,
                locId,
                cid,
              )
            : stmt(
                db,
                "UPDATE locations SET name=?,address=?,active=1,is_default=?,updated_at=? WHERE id=?",
                sede.name,
                sede.address,
                isDefault,
                now,
                locId,
              ),
        );
      } else {
        statements.push(
          mc
            ? stmt(
                db,
                "INSERT INTO locations(id,name,display_name,company_id,address,active,is_default,created_at,updated_at) VALUES(?,?,?,?,?,1,?,?,?)",
                locId,
                storedName,
                sede.name,
                cid,
                sede.address,
                isDefault,
                now,
                now,
              )
            : stmt(
                db,
                "INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES(?,?,?,1,?,?,?)",
                locId,
                sede.name,
                sede.address,
                isDefault,
                now,
                now,
              ),
          mc
            ? stmt(
                db,
                "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT sku,?,NULL,? FROM products WHERE company_id=?",
                locId,
                now,
                cid,
              )
            : stmt(
                db,
                "INSERT OR IGNORE INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT sku,?,NULL,? FROM items",
                locId,
                now,
              ),
        );
      }
    });

    if (statements.length) {
      await mutate(
        env,
        user,
        "onboarding.locations",
        "location",
        cid,
        null,
        { count: cleanSedes.length, default_min_stock: defaultMinStock },
        statements,
      );
    }
    completedSteps.add("locations");
    const onboarding = await persistOnboardingMeta({
      current_step: 3,
      sede_mode: sedeMode,
      default_min_stock: defaultMinStock,
      notifications_enabled: notificationsEnabled,
    });
    return {
      ok: true,
      step: "locations",
      onboarding,
      message: `Paso 2 completado: ${cleanSedes.length} ${cleanSedes.length === 1 ? "sede lista" : "sedes listas"} y stock mínimo en ${defaultMinStock}.`,
    };
  }

  if (step === "inventory") {
    const rawItems = Array.isArray(p.items) ? p.items.slice(0, 200) : [];
    const skipEmpty = p.skip === true;
    const activeItems = rawItems.filter(
      (it) =>
        it &&
        (String(it.name || "").trim() ||
          String(it.price_soles ?? it.price_cents ?? "").trim() ||
          String(it.quantity ?? "").trim()),
    );
    if (!skipEmpty && !activeItems.length) {
      fail(
        400,
        "ALERTA: Agrega al menos un producto al inventario o pulsa «Cargar productos de ejemplo» / «Saltar por ahora».",
      );
    }

    const locs = await locations(env, cid);
    const defaultLoc =
      locs.find((l) => l.is_default && l.active) || locs.find((l) => l.active);
    const locId = defaultLoc?.id || "location-main";
    const fallbackMinStock = currentOnboarding.default_min_stock ?? 2;

    let createdCount = 0;
    const statements = [];
    const usedSkus = new Set();
    let nextNumericSku = null;

    for (let i = 0; i < activeItems.length; i++) {
      const it = activeItems[i];
      const rowNum = i + 1;
      const name = text(it.name, 180);
      if (!name) {
        fail(400, `ALERTA en producto #${rowNum}: Te falta ingresar el nombre del producto.`);
      }
      const category = canonicalCategory(it.category || "General") || "General";
      let priceCents = null;
      if (it.price_cents !== undefined && it.price_cents !== null && it.price_cents !== "") {
        priceCents = Math.round(Number(it.price_cents));
      } else if (it.price_soles !== undefined && it.price_soles !== null && String(it.price_soles).trim() !== "") {
        const parsed = Number(String(it.price_soles).replace(",", "."));
        if (Number.isFinite(parsed) && parsed >= 0) priceCents = Math.round(parsed * 100);
      }
      if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
        fail(400, `ALERTA en «${name}» (fila #${rowNum}): Te falta ingresar un precio de venta mayor a S/ 0.00.`);
      }
      const rawQty = it.quantity === "" || it.quantity === undefined || it.quantity === null ? null : Number(it.quantity);
      if (rawQty === null || !Number.isFinite(rawQty) || rawQty < 0) {
        fail(400, `ALERTA en «${name}» (fila #${rowNum}): Te falta ingresar el stock inicial (0 o más unidades).`);
      }
      const qty = Math.round(rawQty);
      const minStockVal =
        it.minimum_stock === "" || it.minimum_stock === undefined || it.minimum_stock === null
          ? fallbackMinStock
          : Math.max(0, Math.round(Number(it.minimum_stock) || 0));

      let sku = text(it.sku, 80);
      if (!sku) {
        if (!nextNumericSku) nextNumericSku = await createNumericSkuGenerator(db);
        sku = nextNumericSku(usedSkus);
      } else {
        const conflict = await findCodeConflict(db, sku, "", cid);
        if (conflict || usedSkus.has(sku.toUpperCase())) {
          sku = `${sku.slice(0, 60)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
        }
      }
      usedSkus.add(sku.toUpperCase());
      const catalogId = "CUSTOM-" + crypto.randomUUID();

      statements.push(
        stmt(db, "INSERT INTO items(sku,price_cents,on_hand) VALUES(?,?,?)", sku, priceCents, qty),
        mc
          ? stmt(
              db,
              "INSERT INTO products(sku,catalog_id,name,category,minimum_stock,web_published,company_id) VALUES(?,?,?,?,?,0,?)",
              sku,
              catalogId,
              name,
              category,
              minStockVal,
              cid,
            )
          : stmt(
              db,
              "INSERT INTO products(sku,catalog_id,name,category,minimum_stock,web_published) VALUES(?,?,?,?,?,0)",
              sku,
              catalogId,
              name,
              category,
              minStockVal,
            ),
        stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
        mc
          ? stmt(
              db,
              "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations WHERE company_id=?",
              sku,
              locId,
              qty,
              now,
              cid,
            )
          : stmt(
              db,
              "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations",
              sku,
              locId,
              qty,
              now,
            ),
      );
      createdCount++;
    }

    if (statements.length) {
      await mutate(
        env,
        user,
        "onboarding.inventory_bulk",
        "product",
        cid,
        null,
        { created: createdCount },
        statements,
      );
    }
    completedSteps.add("inventory");
    const onboarding = await persistOnboardingMeta({ current_step: 4 });
    return {
      ok: true,
      step: "inventory",
      created: createdCount,
      onboarding,
      message: createdCount
        ? `Paso 3 completado: ${createdCount} ${createdCount === 1 ? "producto cargado" : "productos cargados"} en tu inventario.`
        : "Paso 3 guardado: podrás añadir tus productos cuando gustes.",
    };
  }

  if (step === "customers") {
    const rawCustomers = Array.isArray(p.customers) ? p.customers.slice(0, 500) : [];
    const activeCustomers = rawCustomers.filter(
      (c) => c && (String(c.name || "").trim() || String(c.phone || "").trim()),
    );
    const existingRows = mc
      ? await all(db, "SELECT LOWER(name) AS lname, phone, doc_number FROM customers WHERE company_id=?", cid)
      : await all(db, "SELECT LOWER(name) AS lname, phone, doc_number FROM customers");
    const seenPhones = new Set(
      (existingRows || [])
        .map((r) => String(r.phone || "").replace(/\D+/g, ""))
        .filter((d) => d.length >= 6),
    );
    const seenNames = new Set((existingRows || []).map((r) => String(r.lname || "").trim()).filter(Boolean));

    const statements = [];
    let imported = 0;
    for (let i = 0; i < activeCustomers.length; i++) {
      const c = activeCustomers[i];
      const name = text(c.name, 140) || text(c.phone, 40);
      if (!name) continue;
      const phone = text(c.phone, 30);
      const email = text(c.email, 180).toLowerCase();
      const digits = phone.replace(/\D+/g, "");
      const docNumber = text(c.doc_number, 20);
      let docType = ["DNI", "RUC"].includes(String(c.doc_type || "").toUpperCase())
        ? String(c.doc_type).toUpperCase()
        : "";
      if (docNumber) {
        if (docNumber.length === 8 && validateDni(docNumber).valid) docType = "DNI";
        else if (docNumber.length === 11 && validateRuc(docNumber).valid) docType = "RUC";
        else {
          fail(
            400,
            `ALERTA en cliente «${name}»: El DNI (8 dígitos) o RUC (11 dígitos) ingresado no es válido.`,
          );
        }
      }
      if (digits.length >= 6 && seenPhones.has(digits)) continue;
      if (!digits && seenNames.has(name.toLowerCase())) continue;
      if (digits.length >= 6) seenPhones.add(digits);
      seenNames.add(name.toLowerCase());

      const custId = crypto.randomUUID();
      const source = text(c.source, 60) || "Contactos / Onboarding";
      const fiscalAddr = text(c.fiscal_address || c.address, 240);
      statements.push(
        mc
          ? stmt(
              db,
              "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at,company_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
              custId,
              name,
              phone,
              email,
              docType,
              docNumber,
              fiscalAddr,
              source,
              docNumber ? now : null,
              cid,
            )
          : stmt(
              db,
              "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at) VALUES(?,?,?,?,?,?,?,?,?)",
              custId,
              name,
              phone,
              email,
              docType,
              docNumber,
              fiscalAddr,
              source,
              docNumber ? now : null,
            ),
      );
      imported++;
    }

    if (statements.length) {
      await mutate(
        env,
        user,
        "onboarding.customers_import",
        "customer",
        cid,
        null,
        { imported },
        statements,
      );
    }
    completedSteps.add("customers");
    const onboarding = await persistOnboardingMeta({ current_step: 5 });
    return {
      ok: true,
      step: "customers",
      imported,
      onboarding,
      message: imported
        ? `Paso 4 completado: ${imported} ${imported === 1 ? "contacto guardado" : "contactos guardados"} en tu cartera de clientes.`
        : "Paso 4 guardado: podrás agregar o importar clientes en cualquier momento.",
    };
  }

  if (step === "sunat") {
    const docMode = p.doc_mode === "sunat" ? "sunat" : "nv_only";
    const rucRaw = text(p.ruc, 11);
    if (docMode === "sunat") {
      if (!rucRaw) {
        fail(
          400,
          "ALERTA: Te falta ingresar los 11 dígitos de tu RUC para activar Boletas y Facturas SUNAT (o elige «Solo Notas de Venta»).",
        );
      }
      const check = validateRuc(rucRaw);
      if (!check.valid) {
        fail(400, `ALERTA en RUC: ${check.reason}`);
      }
      if (!text(p.legal_name, 150)) {
        fail(400, "ALERTA: Te falta ingresar la Razón Social o Nombre Legal de tu RUC.");
      }
    }
    const taxResult = await saveTaxConfig(env, user, {
      doc_mode: docMode,
      ruc: docMode === "sunat" ? rucRaw : (rucRaw || "20000000001"),
      legal_name: text(p.legal_name, 150),
      trade_name: text(p.trade_name, 120),
      address: text(p.address, 240),
      tax_mode: p.tax_mode === "exonerated" ? "exonerated" : "igv18",
      environment: p.environment === "live" ? "live" : "test",
      pse_url: text(p.pse_url, 300),
      continuity_mode: p.continuity_mode,
      boleta_serie: p.boleta_serie,
      factura_serie: p.factura_serie,
      boleta_last_number: p.boleta_last_number,
      factura_last_number: p.factura_last_number,
    });
    if (mc && docMode === "sunat" && rucRaw) {
      await db
        .prepare("UPDATE companies SET ruc=?,address=COALESCE(NULLIF(?,''),address),updated_at=? WHERE id=?")
        .bind(rucRaw, text(p.address, 240), now, cid)
        .run();
    }
    completedSteps.add("sunat");
    const onboarding = await persistOnboardingMeta({ current_step: 6, doc_mode: docMode });
    return {
      ok: true,
      step: "sunat",
      taxConfig: taxResult.config,
      onboarding,
      message:
        docMode === "sunat"
          ? `Paso 5 completado: Facturación SUNAT (${rucRaw}) lista.`
          : "Paso 5 completado: Notas de Venta rápidas activadas.",
    };
  }

  if (step === "complete") {
    if (mc) {
      await db
        .prepare("UPDATE companies SET onboarding_completed=1,updated_at=? WHERE id=?")
        .bind(now, cid)
        .run();
    }
    completedSteps.add("complete");
    const onboarding = await persistOnboardingMeta({ completed: true, current_step: 6 });
    return {
      ok: true,
      step: "complete",
      onboarding,
      message: "¡Felicidades! Tu negocio quedó 100% configurado y listo para vender.",
    };
  }

  fail(400, "Paso de configuración desconocido.");
}

export async function bootstrap(env, user, opts = {}) {
  const db = env.XILIANA_DB;
  await Promise.all([ensureRetailSchema(db), ensurePaymentPushSchema(db)]);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const period = ["today", "week", "30days", "month"].includes(opts.period)
    ? opts.period
    : "month";
  const isOwner = user.role === "owner";
  const isOperator = isOwner || user.role === "support";
  const isCashier = user.role === "cashier";
  const saleColsMc = SALE_SELECT_COLS.replace("l.name location_name", "COALESCE(l.display_name,l.name) location_name");
  const companyFilter = mc ? " AND COALESCE(m.company_id,'company-xiliana')=?" : "";

  const specs1 = [];
  const idx1 = {};
  const pushSpec = (specs, spec) => specs.push(spec) - 1;

  idx1.locs = pushSpec(specs1, locationsQuerySpec(cid, mc));
  if (mc) {
    idx1.companies = pushSpec(specs1, userCompaniesQuerySpec(user));
  }
  idx1.prodStart = specs1.length;
  for (const sp of productsQuerySpecs(cid, mc)) specs1.push(sp);

  if (isOperator || isCashier) {
    idx1.salesRows = pushSpec(specs1, {
      sql: `SELECT ${mc ? saleColsMc : SALE_SELECT_COLS} FROM orders o LEFT JOIN sale_meta m ON o.id=m.order_id LEFT JOIN locations l ON l.id=m.location_id LEFT JOIN tax_documents t ON t.order_id=o.id WHERE o.state IN('paid','paid_stock_conflict') AND o.paid_at>=? AND (? IS NULL OR m.location_id=?)${companyFilter} ORDER BY o.paid_at DESC,o.id DESC LIMIT ? OFFSET ?`,
      params: [0, null, null, ...(mc ? [cid] : []), 200, 0],
    });
    idx1.creditNotes = pushSpec(specs1, creditNoteListQuerySpec(cid));
    idx1.layaways = pushSpec(specs1, layawayListQuerySpec(cid, mc));
  }

  if (isOwner) {
    const userSpecs = companyUsersQuerySpecs(cid, mc);
    idx1.usrsStart = specs1.length;
    idx1.usrsCount = userSpecs.length;
    for (const sp of userSpecs) specs1.push(sp);

    const onbSpecs = onboardingQuerySpecs(cid, mc);
    if (onbSpecs.company) idx1.onbCompany = pushSpec(specs1, onbSpecs.company);
    idx1.onbSettings = pushSpec(specs1, onbSpecs.settings);
  }

  if (isOperator) {
    idx1.custs = pushSpec(specs1, {
      sql: mc
        ? "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers WHERE company_id=? ORDER BY name LIMIT 500"
        : "SELECT id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at FROM customers ORDER BY name LIMIT 500",
      params: mc ? [cid] : [],
    });
    idx1.aud = pushSpec(specs1, {
      sql: mc
        ? "SELECT a.id,a.actor_id,a.actor_email,a.action,a.target_type,a.target_id,a.before_json,a.after_json,a.created_at FROM audit_log a LEFT JOIN audit_companies ac ON ac.audit_id=a.id WHERE COALESCE(ac.company_id,'company-xiliana')=? ORDER BY a.created_at DESC,a.rowid DESC LIMIT 250"
        : "SELECT id,actor_id,actor_email,action,target_type,target_id,before_json,after_json,created_at FROM audit_log ORDER BY created_at DESC,rowid DESC LIMIT 250",
      params: mc ? [cid] : [],
    });
    idx1.imgCountRow = pushSpec(specs1, {
      sql: mc
        ? "SELECT COUNT(*) amount FROM product_images pi JOIN products p USING(sku) WHERE p.company_id=?"
        : "SELECT COUNT(*) amount FROM product_images",
      params: mc ? [cid] : [],
      single: true,
    });
  }

  if (!isCashier) {
    idx1.supps = pushSpec(specs1, {
      sql: mc
        ? "SELECT s.id,COALESCE(s.display_name,s.name) AS name,s.contact_name,s.phone,s.email,s.notes,s.active,s.rating,(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id AND p.company_id=?) product_count FROM suppliers s WHERE s.company_id=? ORDER BY s.active DESC,COALESCE(s.rating,0) DESC,COALESCE(s.display_name,s.name)"
        : "SELECT s.id,s.name,s.contact_name,s.phone,s.email,s.notes,s.active,s.rating,(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id) product_count FROM suppliers s ORDER BY s.active DESC,COALESCE(s.rating,0) DESC,s.name",
      params: mc ? [cid, cid] : [],
    });
    idx1.drfts = pushSpec(specs1, {
      sql: mc
        ? "SELECT id,images_json,created_at FROM product_drafts WHERE company_id=? ORDER BY created_at DESC,id"
        : "SELECT id,images_json,created_at FROM product_drafts ORDER BY created_at DESC,id",
      params: mc ? [cid] : [],
    });
    idx1.purchases = pushSpec(specs1, purchaseListQuerySpec(cid));
  }

  const [b1Rows, taxCfg, subscription] = await Promise.all([
    batchSelect(db, specs1),
    isOperator || isCashier ? getTaxConfig(env, cid) : Promise.resolve(null),
    getCompanySubscription(env, cid),
  ]);

  const locs = b1Rows[idx1.locs] || [];
  const accessibleCompanies = mc
    ? formatUserCompaniesRows(b1Rows[idx1.companies], user)
    : defaultUserCompaniesFallback(user);

  let activeLocationId = text(opts.locationId, 80);
  if (!locs.some((l) => l.id === activeLocationId && l.active)) {
    activeLocationId =
      locs.find((l) => l.is_default && l.active)?.id ||
      locs.find((l) => l.active)?.id ||
      "location-main";
  }
  const activeLocObj = locs.find((l) => l.id === activeLocationId && l.active) || null;

  const salesRows = idx1.salesRows !== undefined ? b1Rows[idx1.salesRows] || [] : [];
  const purchaseRows = idx1.purchases !== undefined ? b1Rows[idx1.purchases] || [] : [];
  const layawayRows = idx1.layaways !== undefined ? b1Rows[idx1.layaways] || [] : [];
  const { start: dashStart, end: dashEnd } = dashboardWindow(period);

  const specs2 = [];
  const idx2 = {};
  if (activeLocObj) {
    idx2.levels = pushSpec(specs2, inventoryLevelsQuerySpec(activeLocationId, activeLocObj.is_default, cid, mc));
  }
  if (isOperator || isCashier) {
    idx2.cashCur = pushSpec(specs2, {
      sql: mc
        ? `SELECT c.id,c.opened_at,c.opening_cents,c.closed_at,c.counted_cents,c.expected_cents,c.location_id,
                  COALESCE((SELECT SUM(f.amount_cents) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=c.id AND p.provider='cash'),0) AS sales_cents,
                  COALESCE((SELECT SUM(cm.amount_cents) FROM cash_movements cm WHERE cm.session_id=c.id),0) AS movements_cents
           FROM cash_sessions c
           WHERE c.closed_at IS NULL AND c.location_id=? AND c.company_id=?`
        : `SELECT c.id,c.opened_at,c.opening_cents,c.closed_at,c.counted_cents,c.expected_cents,c.location_id,
                  COALESCE((SELECT SUM(f.amount_cents) FROM financial_entries f JOIN payments p USING(payment_key) JOIN sale_meta m ON m.order_id=p.order_id WHERE m.session_id=c.id AND p.provider='cash'),0) AS sales_cents,
                  COALESCE((SELECT SUM(cm.amount_cents) FROM cash_movements cm WHERE cm.session_id=c.id),0) AS movements_cents
           FROM cash_sessions c
           WHERE c.closed_at IS NULL AND c.location_id=?`,
      params: mc ? [activeLocationId, cid] : [activeLocationId],
      single: true,
    });
  }
  if (isOperator) {
    idx2.cashHist = pushSpec(specs2, {
      sql: "SELECT id,opened_at,opening_cents,closed_at,counted_cents,expected_cents,location_id FROM cash_sessions WHERE location_id=? ORDER BY opened_at DESC LIMIT 100",
      params: [activeLocationId],
    });
    idx2.cashMoves = pushSpec(specs2, {
      sql: "SELECT m.id,m.session_id,m.amount_cents,m.note,m.created_at FROM cash_movements m JOIN cash_sessions c ON c.id=m.session_id WHERE c.location_id=? ORDER BY m.created_at DESC LIMIT 100",
      params: [activeLocationId],
    });
    idx2.dashReceipts = pushSpec(specs2, {
      sql: "SELECT COALESCE(SUM(f.amount_cents),0) amount FROM financial_entries f JOIN payments py USING(payment_key) JOIN sale_meta m ON m.order_id=py.order_id WHERE f.created_at>=? AND f.created_at<? AND m.location_id=?",
      params: [dashStart, dashEnd, activeLocationId],
      single: true,
    });
  }
  if (salesRows.length) {
    const orderIds = salesRows.map((r) => r.id);
    const ph = orderIds.map(() => "?").join(",");
    idx2.saleLines = pushSpec(specs2, {
      sql: `SELECT l.order_id,l.sku,l.quantity,l.unit_price_cents,p.name,p.image,p.category FROM order_lines l JOIN products p USING(sku) WHERE l.order_id IN (${ph})`,
      params: orderIds,
    });
  }
  const purchaseLineSpec = purchaseLinesQuerySpec(purchaseRows);
  if (purchaseLineSpec) idx2.purchaseLines = pushSpec(specs2, purchaseLineSpec);
  const layawayDetailSpecs = layawayDetailQuerySpecs(layawayRows);
  if (layawayDetailSpecs) {
    idx2.layawayLines = pushSpec(specs2, layawayDetailSpecs.lines);
    idx2.layawayPayments = pushSpec(specs2, layawayDetailSpecs.payments);
  }

  const b2Rows = specs2.length ? await batchSelect(db, specs2) : [];

  const productList = formatProductsRows(
    b1Rows[idx1.prodStart],
    b1Rows[idx1.prodStart + 1],
    b1Rows[idx1.prodStart + 2],
    b1Rows[idx1.prodStart + 3],
  );
  const levelList = idx2.levels !== undefined ? b2Rows[idx2.levels] || [] : [];
  const saleLines = idx2.saleLines !== undefined ? b2Rows[idx2.saleLines] || [] : [];
  const salesList = salesRows.length
    ? await formatSalesRows(salesRows, saleLines, env.CREDENTIAL_ENCRYPTION_KEY || "")
    : [];
  const usrs = isOwner
    ? formatCompanyUsersRows(
        b1Rows[idx1.usrsStart],
        idx1.usrsCount > 1 ? b1Rows[idx1.usrsStart + 1] : null,
        mc,
        cid,
      )
    : [];

  const cashCur = idx2.cashCur !== undefined ? formatCashSessionRow(b2Rows[idx2.cashCur]) : null;
  const cashHist = idx2.cashHist !== undefined ? b2Rows[idx2.cashHist] || [] : [];
  const cashMoves = idx2.cashMoves !== undefined ? b2Rows[idx2.cashMoves] || [] : [];
  const custs = idx1.custs !== undefined ? b1Rows[idx1.custs] || [] : [];
  const supps = idx1.supps !== undefined ? b1Rows[idx1.supps] || [] : [];
  const aud = idx1.aud !== undefined ? b1Rows[idx1.aud] || [] : [];
  const drfts = idx1.drfts !== undefined
    ? (b1Rows[idx1.drfts] || []).map((d) => ({
        id: d.id,
        created_at: d.created_at,
        images: JSON.parse(d.images_json).map((i) => ({ url: i.url })),
      }))
    : [];
  const imgCountRow = idx1.imgCountRow !== undefined ? b1Rows[idx1.imgCountRow] : { amount: 0 };
  const onboardingState = isOwner
    ? formatOnboardingState(
        cid,
        idx1.onbCompany !== undefined ? b1Rows[idx1.onbCompany] : null,
        b1Rows[idx1.onbSettings] || null,
      )
    : { completed: true };

  const cashBox = isOperator
    ? { current: cashCur, history: cashHist, movements: cashMoves }
    : isCashier
      ? { current: cashCur ? { id: "open" } : null }
      : {};

  const dash = isOperator
    ? await dashboard(
        env,
        period,
        activeLocationId,
        {
          sales: salesList,
          levels: levelList,
          products: productList,
          cash: cashCur,
          resolvedLocationId: activeLocationId,
          receiptsAmount: Number(b2Rows[idx2.dashReceipts]?.amount || 0),
        },
        cid,
      )
    : {};

  const activeCompany =
    accessibleCompanies.find((c) => c.id === cid) ||
    user.company || {
      id: DEFAULT_COMPANY_ID,
      slug: "xiliana-boutique",
      name: "Xiliana Boutique",
      tagline: "Moda que te hace lucir",
      industry: "boutique",
    };

  const integrations = isOperator
    ? {
        database: "Sistema en la nube",
        mode: "real",
        catalog_count: productList.length,
        culqi: opts.culqiStatus || {
          connected: Boolean(opts.culqiReady),
          reason: opts.culqiReady
            ? "Llaves configuradas."
            : "Pagos web pendientes de configurar.",
        },
        sunat: buildSunatStatus(
          {
            ...(taxCfg || {}),
            ruc: activeCompany?.ruc || taxCfg?.ruc || "20000000001",
          },
          opts.credentialFields || opts.credentials?.fields || [],
        ),
        reniec: { live_token_configured: Boolean(opts.reniecLive) },
        ruc: { live_token_configured: Boolean(opts.rucLive) },
        cloudflare: {
          database_name: activeCompany?.slug || "xiliana-boutique",
          catalog_products: productList.length,
          image_references: Number(imgCountRow?.amount || 0),
          manager_connected: true,
          web_connected: cid === DEFAULT_COMPANY_ID,
        },
        google: { connected: true },
        media: Boolean(env.PRODUCT_MEDIA),
      }
    : {};

  const recentPurchases = !isCashier
    ? formatPurchasesRows(purchaseRows, idx2.purchaseLines !== undefined ? b2Rows[idx2.purchaseLines] : [])
    : [];
  const recentCreditNotes = isOperator || isCashier
    ? formatCreditNotesRows(b1Rows[idx1.creditNotes] || [])
    : [];
  const layawaysData = isOperator || isCashier
    ? await formatLayawaysData(
        env,
        layawayRows,
        idx2.layawayLines !== undefined ? b2Rows[idx2.layawayLines] : [],
        idx2.layawayPayments !== undefined ? b2Rows[idx2.layawayPayments] : [],
      )
    : { accounts: [], summary: {} };

  return {
    company: activeCompany,
    companies: accessibleCompanies,
    subscription,
    planCatalog: { plans: PLAN_CATALOG, addons: ADDON_CATALOG },
    onboarding: onboardingState,
    locations: locs,
    activeLocationId,
    products: productList,
    locationLevels: levelList,
    sales: salesList,
    creditNotes: recentCreditNotes,
    layaways: layawaysData?.accounts || [],
    layawaySummary: layawaysData?.summary || {},
    purchases: recentPurchases,
    customers: custs,
    dashboard: dash,
    cash: cashBox,
    integrations,
    users: usrs,
    audit: aud,
    drafts: drfts,
    credentials: opts.credentials || { available: false, fields: [] },
    suppliers: supps,
    taxConfig: taxCfg,
  };
}

export async function importProductsBulk(env, user, p = {}) {
  if (!["owner", "support", "inventory"].includes(user.role)) {
    fail(403, "No tienes permiso para importar productos.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const rawItems = Array.isArray(p.items) ? p.items.slice(0, 500) : [];
  if (!rawItems.length) {
    fail(400, "No se encontraron filas válidas de productos para importar.");
  }
  const onDuplicate = p.on_duplicate === "skip" ? "skip" : "update";
  const sourceSystem = text(p.source_system, 60) || "Excel / CSV";
  const now = epoch();

  const locs = await locations(env, cid);
  const requestedLoc = text(p.location_id, 80);
  const targetLoc =
    locs.find((l) => l.id === requestedLoc && l.active) ||
    locs.find((l) => l.is_default && l.active) ||
    locs.find((l) => l.active);
  const locId = targetLoc?.id || "location-main";

  const existingProdRows = mc
    ? await all(db, "SELECT sku, LOWER(name) AS lname FROM products WHERE company_id=?", cid)
    : await all(db, "SELECT sku, LOWER(name) AS lname FROM products");
  const existingBySku = new Map(
    (existingProdRows || []).map((r) => [String(r.sku || "").trim().toUpperCase(), String(r.sku)]),
  );
  const existingSuppRows = mc
    ? await all(db, "SELECT id, name, display_name FROM suppliers WHERE company_id=?", cid)
    : await all(db, "SELECT id, name FROM suppliers");
  const supplierMap = new Map();
  for (const s of existingSuppRows || []) {
    const label = String(s.display_name || s.name || "").trim().toLowerCase();
    if (label) supplierMap.set(label, s.id);
  }

  const statements = [];
  const warnings = [];
  const usedSkus = new Set(existingBySku.keys());
  let created = 0;
  let updated = 0;
  let skipped = 0;

  const parseMoneyCents = (centsVal, solesVal) => {
    if (centsVal !== undefined && centsVal !== null && centsVal !== "") {
      const n = Math.round(Number(centsVal));
      if (Number.isSafeInteger(n) && n >= 0) return n;
    }
    if (solesVal !== undefined && solesVal !== null && String(solesVal).trim() !== "") {
      const cleaned = String(solesVal)
        .replace(/S\/|PEN|\$|\s+/gi, "")
        .replace(/,(?=\d{1,2}$)/, ".")
        .replace(/,(?=\d{3}\b)/g, "");
      const n = Number(cleaned);
      if (Number.isFinite(n) && n >= 0) return Math.round(n * 100);
    }
    return null;
  };

  let nextNumericSku = null;
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i] || {};
    const rowNum = i + 1;
    const name = text(it.name, 180);
    if (!name) {
      skipped++;
      if (warnings.length < 15) warnings.push(`Fila #${rowNum}: omitida (sin nombre de producto).`);
      continue;
    }
    const priceCents = parseMoneyCents(it.price_cents, it.price_soles);
    if (priceCents === null || priceCents <= 0) {
      skipped++;
      if (warnings.length < 15) warnings.push(`Fila #${rowNum} («${name}»): omitida por precio inválido.`);
      continue;
    }
    const costCents = parseMoneyCents(it.cost_cents, it.cost_soles);
    const rawQty =
      it.quantity === "" || it.quantity === undefined || it.quantity === null
        ? null
        : Number(String(it.quantity).replace(",", "."));
    const qty = rawQty !== null && Number.isFinite(rawQty) && rawQty >= 0 ? Math.round(rawQty) : null;
    const rawMin =
      it.minimum_stock === "" || it.minimum_stock === undefined || it.minimum_stock === null
        ? 2
        : Number(String(it.minimum_stock).replace(",", "."));
    const minStock = Number.isFinite(rawMin) && rawMin >= 0 ? Math.round(rawMin) : 2;
    const category = canonicalCategory(it.category || "General") || "General";
    const size = text(it.size, 60) || null;
    const color = text(it.color, 60) || null;
    const description = text(it.description, 1000) || null;
    const supplierName = text(it.supplier_name, 120);

    let supplierId = null;
    if (supplierName) {
      const skey = supplierName.toLowerCase();
      if (supplierMap.has(skey)) {
        supplierId = supplierMap.get(skey);
      } else {
        supplierId = `sup-${crypto.randomUUID().slice(0, 10)}`;
        supplierMap.set(skey, supplierId);
        const storedSuppName = mc ? scopedEntityKey(cid, supplierName) : supplierName;
        statements.push(
          mc
            ? stmt(
                db,
                "INSERT OR IGNORE INTO suppliers(id,name,display_name,company_id,active,created_at,updated_at) VALUES(?,?,?,?,1,?,?)",
                supplierId,
                storedSuppName,
                supplierName,
                cid,
                now,
                now,
              )
            : stmt(
                db,
                "INSERT OR IGNORE INTO suppliers(id,name,active,created_at,updated_at) VALUES(?,?,1,?,?)",
                supplierId,
                supplierName,
                now,
                now,
              ),
        );
      }
    }

    const rawSku = text(it.sku, 80);
    const upperRaw = rawSku.toUpperCase();
    const matchedSku = rawSku ? existingBySku.get(upperRaw) : null;

    if (matchedSku) {
      if (onDuplicate === "skip") {
        skipped++;
        continue;
      }
      statements.push(
        stmt(
          db,
          "UPDATE items SET price_cents=?, on_hand=CASE WHEN ? IS NOT NULL THEN ? ELSE on_hand END WHERE sku=?",
          priceCents,
          qty,
          qty,
          matchedSku,
        ),
        stmt(
          db,
          "UPDATE products SET name=?, category=?, cost_cents=COALESCE(?,cost_cents), size=COALESCE(?,size), color=COALESCE(?,color), supplier_id=COALESCE(?,supplier_id), note=COALESCE(?,note), minimum_stock=? WHERE sku=?",
          name,
          category,
          costCents,
          size,
          color,
          supplierId,
          description,
          minStock,
          matchedSku,
        ),
        stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
        stmt(
          db,
          "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=COALESCE(excluded.on_hand, stock_levels.on_hand), updated_at=excluded.updated_at",
          matchedSku,
          locId,
          qty,
          now,
        ),
      );
      updated++;
      continue;
    }

    let sku = rawSku;
    if (!sku) {
      if (!nextNumericSku) nextNumericSku = await createNumericSkuGenerator(db);
      sku = nextNumericSku(usedSkus);
    } else if (usedSkus.has(sku.toUpperCase())) {
      sku = `${sku.slice(0, 60)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    } else {
      const globalConflict = await findCodeConflict(db, sku, "", cid);
      if (globalConflict) {
        sku = `${sku.slice(0, 60)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      }
    }
    usedSkus.add(sku.toUpperCase());
    existingBySku.set(sku.toUpperCase(), sku);

    const catalogId = "CUSTOM-" + crypto.randomUUID();
    statements.push(
      stmt(db, "INSERT INTO items(sku,price_cents,on_hand) VALUES(?,?,?)", sku, priceCents, qty),
      mc
        ? stmt(
            db,
            "INSERT INTO products(sku,catalog_id,name,category,cost_cents,size,color,supplier_id,note,minimum_stock,web_published,company_id) VALUES(?,?,?,?,?,?,?,?,?,?,0,?)",
            sku,
            catalogId,
            name,
            category,
            costCents,
            size,
            color,
            supplierId,
            description,
            minStock,
            cid,
          )
        : stmt(
            db,
            "INSERT INTO products(sku,catalog_id,name,category,cost_cents,size,color,supplier_id,note,minimum_stock,web_published) VALUES(?,?,?,?,?,?,?,?,?,?,0)",
            sku,
            catalogId,
            name,
            category,
            costCents,
            size,
            color,
            supplierId,
            description,
            minStock,
          ),
      stmt(db, "INSERT OR IGNORE INTO categories(name) VALUES(?)", category),
      mc
        ? stmt(
            db,
            "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations WHERE company_id=?",
            sku,
            locId,
            qty,
            now,
            cid,
          )
        : stmt(
            db,
            "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) SELECT ?,id,CASE WHEN id=? THEN ? ELSE NULL END,? FROM locations",
            sku,
            locId,
            qty,
            now,
          ),
    );
    created++;
  }

  if (statements.length) {
    await mutate(
      env,
      user,
      "import.products_bulk",
      "product",
      cid,
      null,
      { source_system: sourceSystem, created, updated, skipped, location_id: locId },
      statements,
    );
  }

  return {
    ok: true,
    created,
    updated,
    skipped,
    warnings,
    message: `Importación completada (${sourceSystem}): ${created} nuevos, ${updated} actualizados${skipped ? `, ${skipped} omitidos` : ""}.`,
  };
}

export async function importCustomersBulk(env, user, p = {}) {
  if (!["owner", "support"].includes(user.role)) {
    fail(403, "No tienes permiso para importar clientes.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const rawCustomers = Array.isArray(p.customers) ? p.customers.slice(0, 500) : [];
  if (!rawCustomers.length) {
    fail(400, "No se encontraron clientes válidos para importar.");
  }
  const onDuplicate = p.on_duplicate === "update" ? "update" : "skip";
  const sourceSystem = text(p.source_system, 60) || "Excel / CSV";
  const now = epoch();

  const existingRows = mc
    ? await all(db, "SELECT id, LOWER(name) AS lname, phone, doc_number FROM customers WHERE company_id=?", cid)
    : await all(db, "SELECT id, LOWER(name) AS lname, phone, doc_number FROM customers");
  const byDoc = new Map();
  const byPhone = new Map();
  const byName = new Map();
  for (const r of existingRows || []) {
    const doc = String(r.doc_number || "").trim();
    const digits = String(r.phone || "").replace(/\D+/g, "");
    const lname = String(r.lname || "").trim();
    if (doc) byDoc.set(doc, r.id);
    if (digits.length >= 6) byPhone.set(digits, r.id);
    if (lname) byName.set(lname, r.id);
  }

  const statements = [];
  const warnings = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (let i = 0; i < rawCustomers.length; i++) {
    const c = rawCustomers[i] || {};
    const rowNum = i + 1;
    const name = text(c.name, 140) || text(c.phone, 40);
    if (!name) {
      skipped++;
      continue;
    }
    const phone = text(c.phone, 30);
    const digits = phone.replace(/\D+/g, "");
    const email = text(c.email, 180).toLowerCase();
    const address = text(c.fiscal_address || c.address, 240);
    let docNumber = text(c.doc_number, 20).replace(/\D+/g, "");
    let docType = "";
    if (docNumber) {
      if (docNumber.length === 8 && validateDni(docNumber).valid) {
        docType = "DNI";
      } else if (docNumber.length === 11 && validateRuc(docNumber).valid) {
        docType = "RUC";
      } else {
        if (warnings.length < 15) {
          warnings.push(`Fila #${rowNum} («${name}»): DNI/RUC «${docNumber}» no válido, se importó sin documento.`);
        }
        docNumber = "";
        docType = "";
      }
    }

    const matchId =
      (docNumber && byDoc.get(docNumber)) ||
      (digits.length >= 6 && byPhone.get(digits)) ||
      (!digits && !docNumber && byName.get(name.toLowerCase())) ||
      null;

    if (matchId) {
      if (onDuplicate === "update") {
        statements.push(
          stmt(
            db,
            "UPDATE customers SET name=?, phone=COALESCE(NULLIF(?,''),phone), email=COALESCE(NULLIF(?,''),email), doc_type=COALESCE(NULLIF(?,''),doc_type), doc_number=COALESCE(NULLIF(?,''),doc_number), fiscal_address=COALESCE(NULLIF(?,''),fiscal_address) WHERE id=?",
            name,
            phone,
            email,
            docType,
            docNumber,
            address,
            matchId,
          ),
        );
        updated++;
      } else {
        skipped++;
      }
      continue;
    }

    const custId = crypto.randomUUID();
    if (docNumber) byDoc.set(docNumber, custId);
    if (digits.length >= 6) byPhone.set(digits, custId);
    byName.set(name.toLowerCase(), custId);

    statements.push(
      mc
        ? stmt(
            db,
            "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at,company_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
            custId,
            name,
            phone,
            email,
            docType,
            docNumber,
            address,
            `Importado (${sourceSystem})`,
            docNumber ? now : null,
            cid,
          )
        : stmt(
            db,
            "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at) VALUES(?,?,?,?,?,?,?,?,?)",
            custId,
            name,
            phone,
            email,
            docType,
            docNumber,
            address,
            `Importado (${sourceSystem})`,
            docNumber ? now : null,
          ),
    );
    created++;
  }

  if (statements.length) {
    await mutate(
      env,
      user,
      "import.customers_bulk",
      "customer",
      cid,
      null,
      { source_system: sourceSystem, created, updated, skipped },
      statements,
    );
  }

  return {
    ok: true,
    created,
    updated,
    skipped,
    warnings,
    message: `Clientes importados (${sourceSystem}): ${created} nuevos${updated ? `, ${updated} actualizados` : ""}${skipped ? `, ${skipped} omitidos` : ""}.`,
  };
}
