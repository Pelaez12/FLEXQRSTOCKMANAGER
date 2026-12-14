export const SESSION_COOKIE = "__Host-flexqr_session";
export const CHALLENGE_COOKIE = "__Host-flexqr_challenge";
export const DEFAULT_COMPANY_ID = "company-xiliana";
export const PLATFORM_OWNER_EMAIL = "fabrizziopelaez91@gmail.com";
import { ensureSubscriptionSchema } from "./plans.mjs";
export const roleRoutes = {
  owner: [
    "dashboard",
    "pos",
    "sales",
    "inventory",
    "companies",
    "appointments",
    "whatsapp_ai",
    "onboarding",
    "cash",
    "customers",
    "reports",
    "settings",
    "users",
    "audit",
  ],
  support: ["dashboard", "pos", "sales", "inventory", "appointments", "whatsapp_ai", "cash", "customers", "reports", "settings", "audit"],
  cashier: ["pos", "sales"],
  inventory: ["inventory"],
};
export const roleNames = {
  owner: "Propietario",
  support: "Soporte",
  cashier: "Cajero",
  inventory: "Inventario",
};
export const epoch = () => Math.floor(Date.now() / 1000);
export const random = () =>
  [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
export async function hash(value) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export async function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  const key = await crypto.subtle.generateKey(
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"],
    ),
    encoder = new TextEncoder(),
    signature = await crypto.subtle.sign("HMAC", key, encoder.encode(a));
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(b));
}
export function cookie(request, name) {
  const value = (request.headers.get("Cookie") || "")
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + "="));
  return value ? value.slice(name.length + 1) : "";
}
export function setCookie(name, value, age) {
  return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
}
export function fail(status, message) {
  const e = new Error(message);
  e.status = status;
  throw e;
}
export function sameOrigin(request, env) {
  if (request.headers.get("Origin") !== env.APP_ORIGIN)
    fail(403, "La solicitud no corresponde a esta sesión.");
}
export function can(role, method, path) {
  if (path === "/api/subscription" && method === "GET") return Boolean(roleNames[role]);
  if (path === "/api/companies" && method === "GET") return Boolean(roleNames[role]);
  if (path === "/api/companies/switch" && method === "POST") return Boolean(roleNames[role]);
  if ((path === "/api/companies" || path === "/api/companies/update") && method === "POST") return role === "owner";
  if (path === "/api/onboarding" && method === "GET") return role === "owner";
  if (path === "/api/onboarding/save" && method === "POST") return role === "owner";
  if (role === "owner") return true;
  if (path === "/api/tax-config" && method === "GET") return ["owner", "support", "cashier"].includes(role);
  if (path === "/api/tax-config" && method === "POST") return role === "owner";
  if (role === "support") return !["/api/users", "/api/integration-credentials", "/api/companies", "/api/companies/update", "/api/onboarding", "/api/onboarding/save", "/api/payment-alerts/config", "/api/payment-alerts/test"].includes(path);
  if (["/api/appointments"].includes(path) && method === "GET") return ["owner", "support"].includes(role);
  if (path === "/api/appointments/status" && method === "POST") return ["owner", "support"].includes(role);
  if (path === "/api/pos/blind-close" && method === "POST") return ["owner", "support", "cashier"].includes(role);
  if (["/api/session", "/api/bootstrap"].includes(path)) return method === "GET";
  if (path === "/api/product-drafts") return ["owner", "inventory"].includes(role) && ["GET", "POST"].includes(method);
  if (path === "/api/product-drafts/complete") return ["owner", "inventory"].includes(role) && method === "POST";
  if (["/api/locations","/api/inventory/levels"].includes(path) && method === "GET") return ["owner","support","cashier","inventory"].includes(role);
  if (["/api/suppliers","/api/purchases","/api/inventory/adjustments","/api/kardex","/api/inventory/distribution","/api/inventory/duplicates","/api/products/check-duplicate"].includes(path) && method === "GET") return ["owner","support","inventory"].includes(role);
  if (
    ["/api/products", "/api/products/images", "/api/products/barcode", "/api/products/lookup"].includes(path) &&
    method === "GET"
  )
    return ["cashier", "inventory"].includes(role);
  if (role === "cashier")
    return (
      (path === "/api/sales" && ["GET", "POST"].includes(method)) ||
      (path === "/api/credit-notes" && method === "GET") ||
      (path === "/api/credit-notes/xml" && method === "GET") ||
      (path === "/api/sales/credit-note" && method === "POST") ||
      (path === "/api/layaways" && ["GET", "POST"].includes(method)) ||
      (["/api/layaways/pay", "/api/layaways/cancel"].includes(path) && method === "POST") ||
      (path === "/api/payment-alerts" && method === "GET") ||
      (path === "/api/payment-alerts/claim" && method === "POST") ||
      (path === "/api/pos/blind-close" && method === "POST") ||
      (path === "/api/pos-context" && method === "GET") ||
      (path === "/api/lookup/identity" && method === "POST") ||
      (path === "/api/invoices/retry" && method === "POST") ||
      (path === "/api/invoices/xml" && method === "GET")
    );
  if (role === "inventory")
    return (
      (method === "POST" &&
        [
          "/api/products",
          "/api/products/archive",
          "/api/products/publication",
          "/api/products/details",
          "/api/products/images/delete",
          "/api/inventory/count",
          "/api/inventory/burst-count",
          "/api/inventory/adjustments",
          "/api/purchases",
          "/api/suppliers",
          "/api/products/barcodes",
          "/api/products/barcodes/delete",
          "/api/inventory/transfer",
          "/api/import/products",
        ].includes(path)) ||
      (method === "DELETE" && path.startsWith("/api/products/barcodes/"))
    );
  return false;
}
export const isSuperAdminUser = (u) =>
  Boolean(
    u &&
      (u.id === "owner-initial" ||
        String(u.email || "").toLowerCase() === PLATFORM_OWNER_EMAIL),
  );

export function resolveSuperAdminCompanyRole(companyId, membership = null) {
  if (membership && Number(membership.active) === 1 && membership.role === "owner") {
    return "owner";
  }
  if (companyId === DEFAULT_COMPANY_ID && (!membership || membership.role === "owner")) {
    return "owner";
  }
  return "support";
}

const _auditCompaniesCache = new WeakMap();
async function hasAuditCompaniesTable(db) {
  if (!db || typeof db !== "object") return false;
  const cacheKey = db._rawDb || db;
  if (_auditCompaniesCache.has(cacheKey)) return _auditCompaniesCache.get(cacheKey);
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='audit_companies'")
      .first();
    const ok = Boolean(row?.ok);
    _auditCompaniesCache.set(cacheKey, ok);
    return ok;
  } catch {
    return false;
  }
}

export async function session(request, env) {
  const token = cookie(request, SESSION_COOKIE);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const idHash = await hash(token);
  const now = epoch();
  try {
    const base = await env.XILIANA_DB.prepare(
      "SELECT u.id,u.email,u.name,COALESCE(uro.role,u.role) AS base_role,u.default_company_id,u.version,s.csrf,s.id_hash,s.expires_at,sc.company_id AS session_company_id,c.id AS c_id,c.slug AS c_slug,c.name AS c_name,c.tagline AS c_tagline,c.industry AS c_industry,c.ruc AS c_ruc,c.address AS c_address,c.phone AS c_phone,c.contact_email AS c_contact_email,c.onboarding_completed AS c_onboarding_completed,cm.role AS cm_role,cm.active AS cm_active FROM auth_sessions s JOIN users u ON u.id=s.user_id LEFT JOIN user_role_overrides uro ON uro.user_id=u.id LEFT JOIN session_companies sc ON sc.session_id_hash=s.id_hash LEFT JOIN companies c ON c.id=COALESCE(NULLIF(sc.company_id,''),NULLIF(u.default_company_id,''),?) AND c.active=1 LEFT JOIN company_memberships cm ON cm.user_id=u.id AND cm.company_id=COALESCE(NULLIF(sc.company_id,''),NULLIF(u.default_company_id,''),?) WHERE s.id_hash=? AND s.expires_at>? AND u.active=1",
    )
      .bind(DEFAULT_COMPANY_ID, DEFAULT_COMPANY_ID, idHash, now)
      .first();
    if (!base) return null;
    const superAdmin = isSuperAdminUser(base);
    let targetCompanyId = base.session_company_id || base.default_company_id || DEFAULT_COMPANY_ID;
    let company = base.c_id
      ? {
          id: base.c_id,
          slug: base.c_slug,
          name: base.c_name,
          tagline: base.c_tagline,
          industry: base.c_industry,
          ruc: base.c_ruc,
          address: base.c_address,
          phone: base.c_phone,
          contact_email: base.c_contact_email,
          onboarding_completed: base.c_onboarding_completed,
        }
      : null;
    let membership = base.cm_role
      ? { role: base.cm_role, active: base.cm_active }
      : null;
    if (!company) {
      company = await env.XILIANA_DB.prepare(
        "SELECT id,slug,name,tagline,industry,ruc,address,phone,contact_email,onboarding_completed FROM companies WHERE id=? AND active=1",
      )
        .bind(DEFAULT_COMPANY_ID)
        .first();
      targetCompanyId = company?.id || DEFAULT_COMPANY_ID;
      membership = await env.XILIANA_DB.prepare(
        "SELECT role,active FROM company_memberships WHERE user_id=? AND company_id=?",
      )
        .bind(base.id, targetCompanyId)
        .first();
    }
    let effectiveRole = null;
    if (superAdmin) {
      effectiveRole = resolveSuperAdminCompanyRole(targetCompanyId, membership);
    } else if (membership) {
      if (!membership.active) {
        const fallbackMem = await env.XILIANA_DB.prepare(
          "SELECT cm.company_id,cm.role,c.id,c.slug,c.name,c.tagline,c.industry,c.ruc,c.address,c.phone,c.contact_email FROM company_memberships cm JOIN companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.active=1 AND c.active=1 ORDER BY cm.created_at ASC LIMIT 1",
        )
          .bind(base.id)
          .first();
        if (!fallbackMem) return null;
        targetCompanyId = fallbackMem.company_id;
        effectiveRole = fallbackMem.role;
        company = {
          id: fallbackMem.id,
          slug: fallbackMem.slug,
          name: fallbackMem.name,
          tagline: fallbackMem.tagline,
          industry: fallbackMem.industry,
          ruc: fallbackMem.ruc,
          address: fallbackMem.address,
          phone: fallbackMem.phone,
          contact_email: fallbackMem.contact_email,
        };
      } else {
        effectiveRole = membership.role;
      }
    } else {
      const memCountRow = await env.XILIANA_DB.prepare(
        "SELECT COUNT(*) AS n FROM company_memberships WHERE user_id=?",
      )
        .bind(base.id)
        .first();
      if (Number(memCountRow?.n || 0) > 0) {
        if (base.session_company_id) return null;
        const fallbackMem = await env.XILIANA_DB.prepare(
          "SELECT cm.company_id,cm.role,c.id,c.slug,c.name,c.tagline,c.industry,c.ruc,c.address,c.phone,c.contact_email,c.onboarding_completed FROM company_memberships cm JOIN companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.active=1 AND c.active=1 ORDER BY cm.created_at ASC LIMIT 1",
        )
          .bind(base.id)
          .first();
        if (!fallbackMem) return null;
        targetCompanyId = fallbackMem.company_id;
        effectiveRole = fallbackMem.role;
        company = {
          id: fallbackMem.id,
          slug: fallbackMem.slug,
          name: fallbackMem.name,
          tagline: fallbackMem.tagline,
          industry: fallbackMem.industry,
          ruc: fallbackMem.ruc,
          address: fallbackMem.address,
          phone: fallbackMem.phone,
          contact_email: fallbackMem.contact_email,
          onboarding_completed: fallbackMem.onboarding_completed,
        };
      } else if (targetCompanyId === (base.default_company_id || DEFAULT_COMPANY_ID)) {
        effectiveRole = base.base_role;
      } else {
        return null;
      }
    }
    return {
      id: base.id,
      email: base.email,
      name: base.name,
      role: effectiveRole,
      version: base.version,
      csrf: base.csrf,
      id_hash: base.id_hash,
      expires_at: base.expires_at,
      companyId: targetCompanyId,
      company: company || {
        id: DEFAULT_COMPANY_ID,
        slug: "xiliana-boutique",
        name: "Xiliana Boutique",
        tagline: "Moda que te hace lucir",
        industry: "boutique",
      },
      isSuperAdmin: superAdmin,
    };
  } catch (err) {
    if (!/no such table:\s*(companies|company_memberships|session_companies)/i.test(String(err?.message || err))) {
      return null;
    }
    const legacy = await env.XILIANA_DB.prepare(
      "SELECT u.id,u.email,u.name,COALESCE(uro.role,u.role) AS role,u.version,s.csrf,s.id_hash,s.expires_at FROM auth_sessions s JOIN users u ON u.id=s.user_id LEFT JOIN user_role_overrides uro ON uro.user_id=u.id WHERE s.id_hash=? AND s.expires_at>? AND u.active=1",
    )
      .bind(idHash, now)
      .first();
    if (!legacy) return null;
    return {
      ...legacy,
      companyId: DEFAULT_COMPANY_ID,
      company: {
        id: DEFAULT_COMPANY_ID,
        slug: "xiliana-boutique",
        name: "Xiliana Boutique",
        tagline: "Moda que te hace lucir",
        industry: "boutique",
      },
      isSuperAdmin: isSuperAdminUser(legacy),
    };
  }
}
export function requireAccess(user, method, path) {
  if (!user) fail(401, "Inicia sesión para continuar.");
  if (!can(user.role, method, path))
    fail(403, "Tu rol no tiene acceso a esta función.");
}
function decode(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) fail(401, "Credencial inválida.");
  return Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
}
export async function verifyGoogleToken(
  token,
  clientId,
  nonce,
  fetcher = fetch,
  now = epoch(),
) {
  if (typeof token !== "string" || token.length > 16000)
    fail(401, "Credencial inválida.");
  const parts = token.split(".");
  if (parts.length !== 3) fail(401, "Credencial inválida.");
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(decode(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(decode(parts[1])));
  } catch {
    fail(401, "Credencial inválida.");
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string")
    fail(401, "Firma de identidad inválida.");
  if (
    !["https://accounts.google.com", "accounts.google.com"].includes(
      claims.iss,
    ) ||
    claims.aud !== clientId ||
    (claims.azp && claims.azp !== clientId) ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now + 60 ||
    claims.nonce !== nonce ||
    !claims.sub ||
    typeof claims.sub !== "string" ||
    claims.email_verified !== true ||
    typeof claims.email !== "string" ||
    !claims.email.toLowerCase().endsWith("@gmail.com")
  )
    fail(401, "No se pudo validar la cuenta Gmail.");
  const response = await fetcher("https://www.googleapis.com/oauth2/v3/certs", {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!response.ok)
    fail(503, "Google no pudo validar la identidad. Reintenta.");
  const jwks = await response.json(),
    jwk = jwks.keys?.find(
      (k) =>
        k.kid === header.kid &&
        k.kty === "RSA" &&
        (!k.alg || k.alg === "RS256"),
    );
  if (!jwk)
    fail(
      401,
      "La firma de Google no está vigente. Reintenta el inicio de sesión.",
    );
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      decode(parts[2]),
      new TextEncoder().encode(parts[0] + "." + parts[1]),
    ))
  )
    fail(401, "Firma de Google inválida.");
  return {
    sub: claims.sub,
    email: claims.email.toLowerCase(),
    name: String(claims.name || claims.email).slice(0, 100),
  };
}
export async function challenge(request, env) {
  const now = epoch(),
    ip = request.headers.get("CF-Connecting-IP") || "unknown",
    bucket = await hash(ip + ":" + Math.floor(now / 600));
  await env.XILIANA_DB.prepare(
    "INSERT INTO auth_rate_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1",
  )
    .bind(bucket, now + 600)
    .run();
  const rate = await env.XILIANA_DB.prepare(
    "SELECT count FROM auth_rate_limits WHERE bucket=?",
  )
    .bind(bucket)
    .first();
  if (rate.count > 30) fail(429, "Demasiados intentos. Espera unos minutos.");
  const token = random(),
    nonce = random(),
    csrf = random();
  await env.XILIANA_DB.batch([
    env.XILIANA_DB.prepare(
      "DELETE FROM auth_challenges WHERE expires_at<?",
    ).bind(now),
    env.XILIANA_DB.prepare(
      "DELETE FROM auth_rate_limits WHERE expires_at<?",
    ).bind(now),
    env.XILIANA_DB.prepare("INSERT INTO auth_challenges VALUES(?,?,?,?)").bind(
      await hash(token),
      nonce,
      csrf,
      now + 600,
    ),
  ]);
  return {
    data: { clientId: env.GOOGLE_CLIENT_ID, nonce, csrf },
    cookie: setCookie(CHALLENGE_COOKIE, token, 600),
  };
}
export async function googleLogin(request, env, body) {
  sameOrigin(request, env);
  const key = await hash(cookie(request, CHALLENGE_COOKIE));
  const pending = await env.XILIANA_DB.prepare(
    "SELECT * FROM auth_challenges WHERE id_hash=? AND expires_at>?",
  )
    .bind(key, epoch())
    .first();
  if (
    !pending ||
    !(await safeEqual(request.headers.get("X-CSRF-Token"), pending.csrf))
  )
    fail(403, "La solicitud de acceso venció. Recarga e inténtalo otra vez.");
  const identity = await verifyGoogleToken(
    body.credential,
    env.GOOGLE_CLIENT_ID,
    pending.nonce,
  );
  const wantsOnboarding = body?.onboarding === true;
  const anyUser = await env.XILIANA_DB.prepare(
    "SELECT * FROM users WHERE email=?",
  )
    .bind(identity.email)
    .first();

  if (!anyUser && wantsOnboarding) {
    const mcRow = await env.XILIANA_DB.prepare(
      "SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='companies'",
    )
      .first()
      .catch(() => null);
    if (!mcRow?.ok) {
      fail(503, "El registro de nuevos negocios está activándose. Intenta en unos segundos.");
    }
    const now = epoch(),
      ip = request.headers.get("CF-Connecting-IP") || "unknown",
      regBucket = await hash("reg:" + ip + ":" + Math.floor(now / 3600));
    await env.XILIANA_DB.prepare(
      "INSERT INTO auth_rate_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1",
    )
      .bind(regBucket, now + 3600)
      .run();
    const regRate = await env.XILIANA_DB.prepare(
      "SELECT count FROM auth_rate_limits WHERE bucket=?",
    )
      .bind(regBucket)
      .first();
    if ((regRate?.count || 0) > 10) {
      fail(429, "Demasiados registros desde esta conexión. Intenta más tarde.");
    }

    const token = random(),
      csrf = random(),
      sessionHash = await hash(token),
      guard = crypto.randomUUID(),
      newUserId = crypto.randomUUID(),
      newCompanyId = "cmp-" + crypto.randomUUID().slice(0, 12),
      slug = "negocio-" + crypto.randomUUID().slice(0, 8),
      firstName = String(identity.name || "Mi").trim().split(/\s+/)[0].slice(0, 30) || "Mi",
      initialBizName = `Negocio de ${firstName}`,
      defaultLocId = "loc-" + crypto.randomUUID().slice(0, 12),
      defaultSupId = "sup-" + crypto.randomUUID().slice(0, 12),
      auditId = crypto.randomUUID();

    await ensureSubscriptionSchema(env.XILIANA_DB);
    await env.XILIANA_DB.batch([
      env.XILIANA_DB.prepare(
        "INSERT INTO mutation_guards SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM auth_challenges WHERE id_hash=? AND expires_at>?) AND NOT EXISTS(SELECT 1 FROM users WHERE email=?) THEN 1 ELSE 0 END",
      ).bind(guard, key, now, identity.email),
      env.XILIANA_DB.prepare(
        "INSERT INTO companies(id,slug,name,tagline,industry,contact_email,onboarding_completed,active,created_at,updated_at) VALUES(?,?,?,'Tu negocio, en orden','general',?,0,1,?,?)",
      ).bind(newCompanyId, slug, initialBizName, identity.email, now, now),
      env.XILIANA_DB.prepare(
        "INSERT OR IGNORE INTO company_subscriptions(company_id,plan_id,plan_status,billing_cycle,monthly_price_cents,trial_started_at,trial_ends_at,notes,updated_by,updated_at) VALUES(?,'emprendedor','trial','monthly',6990,?,?,'Prueba gratuita de 3 días','signup',?)",
      ).bind(newCompanyId, now, now + 259200, now),
      env.XILIANA_DB.prepare(
        "INSERT INTO users(id,email,name,role,google_sub,active,default_company_id,created_at,updated_at) VALUES(?,?,?,'owner',?,1,?,?,?)",
      ).bind(newUserId, identity.email, identity.name, identity.sub, newCompanyId, now, now),
      env.XILIANA_DB.prepare(
        "INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES(?,?,'owner',1,?,?)",
      ).bind(newUserId, newCompanyId, now, now),
      env.XILIANA_DB.prepare(
        "INSERT INTO locations(id,name,display_name,company_id,address,active,is_default,created_at,updated_at) VALUES(?,?,?,?,'',1,1,?,?)",
      ).bind(defaultLocId, `${newCompanyId}::Tienda principal`, "Tienda principal", newCompanyId, now, now),
      env.XILIANA_DB.prepare(
        "INSERT INTO suppliers(id,name,display_name,company_id,contact_name,phone,email,notes,active,created_at,updated_at) VALUES(?,?,?,?,'','','','',1,?,?)",
      ).bind(defaultSupId, `${newCompanyId}::Proveedor general`, "Proveedor general", newCompanyId, now, now),
      env.XILIANA_DB.prepare("DELETE FROM auth_challenges WHERE id_hash=?").bind(key),
      env.XILIANA_DB.prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)").bind(
        sessionHash,
        newUserId,
        csrf,
        now,
        now + 43200,
      ),
      env.XILIANA_DB.prepare(
        "INSERT INTO session_companies(session_id_hash,company_id,updated_at) VALUES(?,?,?)",
      ).bind(sessionHash, newCompanyId, now),
      env.XILIANA_DB.prepare(
        "INSERT INTO audit_log VALUES(?,?,?,?,?,?,?,?,?)",
      ).bind(
        auditId,
        newUserId,
        identity.email,
        "auth.onboarding_signup",
        "company",
        newCompanyId,
        null,
        JSON.stringify({ company_name: initialBizName }),
        now,
      ),
      env.XILIANA_DB.prepare(
        "INSERT INTO audit_companies(audit_id,company_id) VALUES(?,?)",
      ).bind(auditId, newCompanyId),
      env.XILIANA_DB.prepare("DELETE FROM mutation_guards WHERE id=?").bind(guard),
    ]);

    return {
      cookie: setCookie(SESSION_COOKIE, token, 43200),
      data: { ok: true, onboarding: true, redirect: "/panel?bienvenida=1&mostrar_citas=1" },
      newTrialLead: {
        email: identity.email,
        name: identity.name,
        company_name: initialBizName,
        company_id: newCompanyId,
      },
    };
  }

  const user = anyUser && anyUser.active === 1 ? anyUser : null;
  if (!user || (user.google_sub && user.google_sub !== identity.sub))
    fail(
      403,
      anyUser && anyUser.active !== 1
        ? "Tu cuenta fue desactivada. Contacta al propietario o soporte."
        : "Tu Gmail no está registrado en un equipo existente. Si deseas crear o probar FLEXQR para tu propio negocio, pulsa «¿Es tu primera vez o deseas probar para tu negocio?».",
    );
  const token = random(),
    csrf = random(),
    sessionHash = await hash(token),
    now = epoch(),
    guard = crypto.randomUUID();
  const [mcRow, hasAuditCompanies] = await Promise.all([
    env.XILIANA_DB.prepare(
      "SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='session_companies'",
    )
      .first()
      .catch(() => null),
    hasAuditCompaniesTable(env.XILIANA_DB),
  ]);
  let resolvedCompanyId = user.default_company_id || DEFAULT_COMPANY_ID;
  if (mcRow?.ok && !isSuperAdminUser(user)) {
    const memCountRow = await env.XILIANA_DB.prepare(
      "SELECT COUNT(*) AS n FROM company_memberships WHERE user_id=?",
    )
      .bind(user.id)
      .first()
      .catch(() => null);
    if (Number(memCountRow?.n || 0) > 0) {
      const activeMem = await env.XILIANA_DB.prepare(
        "SELECT cm.company_id FROM company_memberships cm JOIN companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.active=1 AND c.active=1 ORDER BY CASE WHEN cm.company_id=? THEN 0 ELSE 1 END, cm.created_at ASC LIMIT 1",
      )
        .bind(user.id, resolvedCompanyId)
        .first()
        .catch(() => null);
      if (!activeMem?.company_id) {
        fail(403, "Tu cuenta no tiene una empresa activa asignada.");
      }
      resolvedCompanyId = activeMem.company_id;
    }
  }
  const loginBatch = [
    env.XILIANA_DB.prepare(
      "INSERT INTO mutation_guards SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM auth_challenges WHERE id_hash=? AND expires_at>?) AND EXISTS(SELECT 1 FROM users WHERE id=? AND active=1 AND version=?) THEN 1 ELSE 0 END",
    ).bind(guard, key, now, user.id, user.version),
    env.XILIANA_DB.prepare(
      "UPDATE users SET google_sub=?,name=CASE WHEN name='Propietario' THEN ? ELSE name END,updated_at=? WHERE id=?",
    ).bind(identity.sub, identity.name, now, user.id),
    env.XILIANA_DB.prepare("DELETE FROM auth_challenges WHERE id_hash=?").bind(
      key,
    ),
    env.XILIANA_DB.prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)").bind(
      sessionHash,
      user.id,
      csrf,
      now,
      now + 43200,
    ),
  ];
  if (mcRow?.ok) {
    loginBatch.push(
      env.XILIANA_DB.prepare(
        "INSERT INTO session_companies(session_id_hash,company_id,updated_at) VALUES(?,?,?) ON CONFLICT(session_id_hash) DO UPDATE SET company_id=excluded.company_id,updated_at=excluded.updated_at",
      ).bind(sessionHash, resolvedCompanyId, now),
    );
  }
  const loginAuditId = crypto.randomUUID();
  loginBatch.push(
    env.XILIANA_DB.prepare(
      "INSERT INTO audit_log VALUES(?,?,?,?,?,?,?,?,?)",
    ).bind(
      loginAuditId,
      user.id,
      user.email,
      "auth.login",
      "user",
      user.id,
      null,
      null,
      now,
    ),
  );
  if (hasAuditCompanies) {
    loginBatch.push(
      env.XILIANA_DB.prepare(
        "INSERT OR IGNORE INTO audit_companies(audit_id,company_id) VALUES(?,?)",
      ).bind(loginAuditId, resolvedCompanyId),
    );
  }
  loginBatch.push(
    env.XILIANA_DB.prepare("DELETE FROM mutation_guards WHERE id=?").bind(
      guard,
    ),
  );
  await env.XILIANA_DB.batch(loginBatch);
  await ensureSubscriptionSchema(env.XILIANA_DB);
  let showCitasPrompt = false;
  if (!isSuperAdminUser(user)) {
    const userCid = resolvedCompanyId;
    const subRow = await env.XILIANA_DB.prepare(
      "SELECT plan_status FROM company_subscriptions WHERE company_id=? LIMIT 1",
    )
      .bind(userCid)
      .first()
      .catch(() => null);
    if (subRow && subRow.plan_status !== "active") {
      showCitasPrompt = true;
    } else if (!subRow && userCid !== DEFAULT_COMPANY_ID) {
      showCitasPrompt = true;
    }
  }
  return {
    cookie: setCookie(SESSION_COOKIE, token, 43200),
    data: {
      ok: true,
      onboarding: wantsOnboarding,
      redirect: wantsOnboarding
        ? (showCitasPrompt ? "/panel?bienvenida=1&mostrar_citas=1" : "/panel?bienvenida=1")
        : (showCitasPrompt ? "/panel?mostrar_citas=1" : "/panel"),
    },
  };
}
export async function logout(request, env, user) {
  sameOrigin(request, env);
  if (
    !user ||
    !(await safeEqual(request.headers.get("X-CSRF-Token"), user.csrf))
  )
    fail(403, "Sesión inválida.");
  const logoutAuditId = crypto.randomUUID();
  const hasAuditCompanies = await hasAuditCompaniesTable(env.XILIANA_DB);
  const logoutBatch = [
    env.XILIANA_DB.prepare("DELETE FROM auth_sessions WHERE id_hash=?").bind(
      user.id_hash,
    ),
    env.XILIANA_DB.prepare(
      "INSERT INTO audit_log VALUES(?,?,?,?,?,?,?,?,?)",
    ).bind(
      logoutAuditId,
      user.id,
      user.email,
      "auth.logout",
      "user",
      user.id,
      null,
      null,
      epoch(),
    ),
  ];
  if (hasAuditCompanies) {
    logoutBatch.push(
      env.XILIANA_DB.prepare(
        "INSERT OR IGNORE INTO audit_companies(audit_id,company_id) VALUES(?,?)",
      ).bind(logoutAuditId, user.companyId || DEFAULT_COMPANY_ID),
    );
  }
  await env.XILIANA_DB.batch(logoutBatch);
  return setCookie(SESSION_COOKIE, "", 0);
}
