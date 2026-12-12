import { first, mutate } from "./db.mjs";
import { epoch, fail, DEFAULT_COMPANY_ID, isSuperAdminUser } from "./auth.mjs";
import { decryptProviderSecrets } from "./sunat.mjs";

const culqiConfigKey = (companyId = DEFAULT_COMPANY_ID) => {
  const cid = String(companyId || DEFAULT_COMPANY_ID).trim() || DEFAULT_COMPANY_ID;
  return cid === DEFAULT_COMPANY_ID ? "culqi_config" : `culqi_config:${cid}`;
};

export const CULQI_METHODS = ["none", "culqilink", "pos_culqifull", "checkout_api"];
export const CULQI_API_BASE = "https://api.culqi.com/v2";

function isPrivateOrUnsafeHost(hostname) {
  const h = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || !h.includes(".")) return true;
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".localhost")) {
    return true;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  if (h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")) return true;
  return false;
}

export function validateHttpsPaymentUrl(raw) {
  const str = String(raw || "").trim();
  if (!str) return { valid: false, reason: "Ingresa el enlace de cobro (CulqiLink)." };
  if (str.length > 400) return { valid: false, reason: "El enlace es demasiado largo." };
  let parsed;
  try {
    parsed = new URL(str);
  } catch {
    return { valid: false, reason: "El enlace no tiene un formato de dirección web válido (debe empezar con https://)." };
  }
  if (parsed.protocol !== "https:") {
    return { valid: false, reason: "Por seguridad, el enlace de pago debe empezar con https://" };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: "El enlace no debe incluir usuario ni contraseña en la dirección." };
  }
  if (isPrivateOrUnsafeHost(parsed.hostname)) {
    return { valid: false, reason: "Usa un enlace público válido (por ejemplo culqilink.com o culqi.com)." };
  }
  const isCulqiDomain = /(^|\.)(culqi\.com|culqilink\.com)$/i.test(parsed.hostname);
  return { valid: true, url: parsed.toString(), hostname: parsed.hostname, isCulqiDomain };
}

export function validateCulqiKeysFormat({ publicKey = "", secretKey = "", environment = "test" }) {
  const envMode = environment === "live" ? "live" : "test";
  const pk = String(publicKey || "").trim();
  const sk = String(secretKey || "").trim();

  if (pk) {
    const expectedPkPrefix = `pk_${envMode}_`;
    if (!pk.startsWith(expectedPkPrefix) || pk.length < 16 || /\s/.test(pk)) {
      return {
        valid: false,
        field: "public_key",
        reason: `En ${envMode === "live" ? "Tienda real" : "Modo pruebas"}, la Llave Pública debe empezar con «${expectedPkPrefix}» y no tener espacios.`,
      };
    }
  }
  if (sk) {
    const expectedSkPrefix = `sk_${envMode}_`;
    if (!sk.startsWith(expectedSkPrefix) || sk.length < 16 || /\s/.test(sk)) {
      return {
        valid: false,
        field: "secret_key",
        reason: `En ${envMode === "live" ? "Tienda real" : "Modo pruebas"}, la Llave Privada debe empezar con «${expectedSkPrefix}» y no tener espacios.`,
      };
    }
  }
  return { valid: true, publicKey: pk, secretKey: sk };
}

export async function getCulqiConfig(env, companyId = DEFAULT_COMPANY_ID) {
  const defaults = {
    method: "none",
    environment: "test",
    payment_link: "",
    terminal_label: "POS CulqiFull en tienda",
    webhook_enabled: false,
    updated_at: null,
  };
  const cfgKey = culqiConfigKey(companyId);
  const row = await first(env.XILIANA_DB, "SELECT value_json FROM business_settings WHERE key=?", cfgKey);
  if (!row?.value_json) return defaults;
  try {
    const parsed = JSON.parse(row.value_json);
    const method = CULQI_METHODS.includes(parsed.method) ? parsed.method : "none";
    const environment = parsed.environment === "live" ? "live" : "test";
    return {
      ...defaults,
      ...parsed,
      method,
      environment,
      payment_link: String(parsed.payment_link || "").trim(),
      terminal_label: String(parsed.terminal_label || defaults.terminal_label).trim().slice(0, 80),
      webhook_enabled: Boolean(parsed.webhook_enabled),
    };
  } catch {
    return defaults;
  }
}

export async function buildCulqiStatus(env, credFields = [], cfgOverride = null, companyId = DEFAULT_COMPANY_ID) {
  const cfg = cfgOverride || (await getCulqiConfig(env, companyId));
  const fields = Array.isArray(credFields) ? credFields : [];

  const hasTestPk = fields.some((r) => r.provider === "culqi" && r.environment === "test" && r.field === "public_key");
  const hasTestSk = fields.some((r) => r.provider === "culqi" && r.environment === "test" && r.field === "secret_key");
  const hasLivePk = fields.some((r) => r.provider === "culqi" && r.environment === "live" && r.field === "public_key");
  const hasLiveSk = fields.some((r) => r.provider === "culqi" && r.environment === "live" && r.field === "secret_key");

  const hasTestKeys = hasTestPk && hasTestSk;
  const hasLiveKeys = hasLivePk && hasLiveSk;
  const hasAnyKeys = hasTestKeys || hasLiveKeys;
  const hasActiveKeys = cfg.environment === "live" ? hasLiveKeys : hasTestKeys || hasAnyKeys;

  const linkCheck = cfg.payment_link ? validateHttpsPaymentUrl(cfg.payment_link) : { valid: false };
  const hasValidLink = linkCheck.valid;

  let method = cfg.method;
  if (method === "none" && hasAnyKeys) {
    method = "checkout_api";
  }

  let connected = false;
  let webCheckoutReady = false;
  let methodLabel = "WhatsApp (sin pasarela)";
  let statusBadge = "Pendiente";
  let reason = "Elige cómo prefieres cobrar: Link de pago sin código, POS físico en tienda o llaves Checkout API.";

  if (method === "culqilink") {
    methodLabel = "Link de pago (CulqiLink)";
    if (hasValidLink) {
      connected = true;
      webCheckoutReady = true;
      statusBadge = "Link activo";
      reason = "Link de pago Culqi configurado (tarjetas, Yape, Plin y PagoEfectivo sin código).";
    } else {
      statusBadge = "Falta tu enlace";
      reason = "Pega tu enlace HTTPS de CulqiLink para empezar a cobrar con tarjeta y Yape sin llaves técnicas.";
    }
  } else if (method === "pos_culqifull") {
    methodLabel = cfg.terminal_label || "POS CulqiFull en tienda";
    connected = true;
    webCheckoutReady = false;
    statusBadge = "POS en tienda";
    reason = "Cobros presenciales activos con POS físico en tienda; en la web tus clientas coordinan por WhatsApp.";
  } else if (method === "checkout_api") {
    methodLabel = `Pasarela web · ${cfg.environment === "live" ? "Tienda real" : "Pruebas"}`;
    if (hasActiveKeys) {
      connected = true;
      webCheckoutReady = true;
      statusBadge = cfg.environment === "live" ? "En vivo listo" : "Llaves de prueba listas";
      reason = "Llaves configuradas.";
    } else {
      statusBadge = "Faltan llaves";
      reason = "Falta guardar la llave pública (pk_) y secreta (sk_) de Culqi para completar la conexión API.";
    }
  }

  return {
    method,
    method_label: methodLabel,
    status_badge: statusBadge,
    environment: cfg.environment,
    payment_link: cfg.payment_link,
    terminal_label: cfg.terminal_label,
    webhook_enabled: cfg.webhook_enabled,
    has_test_keys: hasTestKeys,
    has_live_keys: hasLiveKeys,
    has_active_keys: hasActiveKeys,
    connected,
    web_checkout_ready: webCheckoutReady,
    reason,
    supported_methods: [
      { id: "culqilink", title: "Link de pago (CulqiLink)", summary: "Sin programación · Tarjeta, Yape y Plin por enlace" },
      { id: "pos_culqifull", title: "POS físico en tienda (CulqiFull)", summary: "Maquinita presencial en boutique + WhatsApp en web" },
      { id: "checkout_api", title: "Pasarela web (Checkout + API)", summary: "Botón de pago dentro de la web con llaves pk_ / sk_" },
    ],
  };
}

export async function saveCulqiConfig(env, user, payload = {}) {
  if (!["owner", "support"].includes(user.role)) {
    fail(403, "Solo el propietario o soporte pueden configurar la forma de cobro.");
  }
  const cid = user?.companyId || DEFAULT_COMPANY_ID;
  const cfgKey = culqiConfigKey(cid);
  const current = await getCulqiConfig(env, cid);
  const method = CULQI_METHODS.includes(payload.method) ? payload.method : current.method;
  if (method === "checkout_api" && user.role !== "owner" && !isSuperAdminUser(user)) {
    fail(403, "Solo el propietario puede configurar llaves y pasarela Checkout API.");
  }
  const environment = payload.environment === "live" ? "live" : "test";
  const terminalLabel = String(payload.terminal_label ?? current.terminal_label ?? "POS CulqiFull en tienda")
    .trim()
    .slice(0, 80) || "POS CulqiFull en tienda";

  let paymentLink = String(payload.payment_link ?? current.payment_link ?? "").trim();
  if (method === "culqilink") {
    const urlCheck = validateHttpsPaymentUrl(paymentLink);
    if (!urlCheck.valid) fail(400, urlCheck.reason);
    paymentLink = urlCheck.url;
  } else if (paymentLink) {
    const urlCheck = validateHttpsPaymentUrl(paymentLink);
    if (!urlCheck.valid) fail(400, urlCheck.reason);
    paymentLink = urlCheck.url;
  }

  const next = {
    method,
    environment,
    payment_link: paymentLink,
    terminal_label: terminalLabel,
    webhook_enabled: Boolean(payload.webhook_enabled ?? current.webhook_enabled),
    updated_at: epoch(),
  };

  await mutate(
    env,
    user,
    "integration.culqi.config",
    "settings",
    cfgKey,
    current,
    next,
    [
      env.XILIANA_DB.prepare(
        "INSERT INTO business_settings(key, value_json) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json",
      ).bind(cfgKey, JSON.stringify(next)),
    ],
  );

  return {
    message:
      method === "culqilink"
        ? "Link de pago Culqi guardado correctamente."
        : method === "pos_culqifull"
          ? "Modo POS físico CulqiFull guardado."
          : method === "checkout_api"
            ? "Modo Pasarela web Culqi guardado."
            : "Cobros web configurados por WhatsApp.",
    config: next,
  };
}

export async function testCulqiConnection(env, user, payload = {}, fetchImpl = fetch) {
  if (!["owner", "support"].includes(user.role)) {
    fail(403, "Solo el propietario o soporte pueden probar la conexión con Culqi.");
  }

  const cid = user?.companyId || DEFAULT_COMPANY_ID;
  const cfg = await getCulqiConfig(env, cid);
  const target = ["api", "culqilink", "pos_culqifull"].includes(payload.target)
    ? payload.target
    : cfg.method === "culqilink"
      ? "culqilink"
      : cfg.method === "pos_culqifull"
        ? "pos_culqifull"
        : "api";

  if (target === "pos_culqifull") {
    return {
      ok: true,
      mode: "pos_culqifull",
      reached_culqi: false,
      terminal_label: cfg.terminal_label,
      summary:
        "Tu modo POS físico CulqiFull no requiere conexión por API web: al cobrar en tienda elige «Tarjeta / POS externo» en Punto de Venta y cobra con tarjeta o QR Yape/Plin en tu terminal.",
    };
  }

  if (target === "culqilink") {
    const urlCheck = validateHttpsPaymentUrl(payload.payment_link ?? cfg.payment_link);
    if (!urlCheck.valid) {
      return {
        ok: false,
        mode: "culqilink",
        reached_culqi: false,
        summary: urlCheck.reason,
      };
    }
    if (env.CULQI_MOCK === "1" && fetchImpl === fetch) {
      return {
        ok: true,
        mode: "culqilink",
        reached_culqi: true,
        http_status: 200,
        link: urlCheck.url,
        is_culqi_domain: urlCheck.isCulqiDomain,
        summary: "Link de pago válido y listo para compartir con tus clientas por WhatsApp o web.",
      };
    }
    try {
      const res = await fetchImpl(urlCheck.url, {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": "FLEXQR-Stock-Manager/1.0" },
        signal: AbortSignal.timeout(8000),
      });
      const reachable = res.status >= 200 && res.status < 400;
      return {
        ok: reachable,
        mode: "culqilink",
        reached_culqi: true,
        http_status: res.status,
        link: urlCheck.url,
        is_culqi_domain: urlCheck.isCulqiDomain,
        summary: reachable
          ? `Enlace verificado en vivo (HTTP ${res.status}). Tus clientas pueden abrirlo para pagar con tarjeta, Yape, Plin o PagoEfectivo.`
          : `El enlace respondió HTTP ${res.status}. Verifica que siga activo en tu CulqiPanel o CulqiApp.`,
      };
    } catch (err) {
      return {
        ok: false,
        mode: "culqilink",
        reached_culqi: false,
        link: urlCheck.url,
        summary: `No se pudo abrir el enlace de pago (${err.message || "error de red"}). Verifica la dirección HTTPS.`,
      };
    }
  }

  // Modo API (Checkout v4 + REST v2)
  const envMode = payload.environment === "live" ? "live" : payload.environment === "test" ? "test" : cfg.environment;
  const ephemeralPk = String(payload.test_public_key || "").trim();
  const ephemeralSk = String(payload.test_secret_key || "").trim();

  let pk = ephemeralPk;
  let sk = ephemeralSk;
  let source = ephemeralSk || ephemeralPk ? "input" : "none";

  if (!sk) {
    const savedSecrets = await decryptProviderSecrets(env, "culqi", envMode);
    if (savedSecrets.secret_key) {
      sk = String(savedSecrets.secret_key).trim();
      if (!pk && savedSecrets.public_key) pk = String(savedSecrets.public_key).trim();
      source = "saved";
    }
  }

  if (pk || sk) {
    const fmt = validateCulqiKeysFormat({ publicKey: pk, secretKey: sk, environment: envMode });
    if (!fmt.valid) {
      return {
        ok: false,
        mode: "api",
        environment: envMode,
        reached_culqi: false,
        requires_merchant_keys: !sk,
        summary: fmt.reason,
      };
    }
  }

  const endpoint = `${CULQI_API_BASE}/charges?limit=1`;

  if (env.CULQI_MOCK === "1" && fetchImpl === fetch) {
    if (!sk) {
      return {
        ok: false,
        mode: "api",
        environment: envMode,
        reached_culqi: true,
        requires_merchant_keys: true,
        http_status: 401,
        culqi_type: "authentication_error",
        endpoint,
        summary:
          "El servidor real de Culqi respondió (HTTP 401), confirmando conexión activa. A diferencia de SUNAT Beta, Culqi no tiene llaves globales genéricas: genera tus llaves gratuitas (pk_test_ y sk_test_) en integ-panel.culqi.com o usa Link de pago Culqi / POS físico.",
      };
    }
    const validMock = sk.startsWith(`sk_${envMode}_`) && !sk.includes("invalid");
    return validMock
      ? {
          ok: true,
          mode: "api",
          environment: envMode,
          reached_culqi: true,
          http_status: 200,
          source,
          key_prefix: `${sk.slice(0, 8)}…`,
          endpoint,
          summary: `Conexión verificada con Culqi (${envMode === "live" ? "Tienda real" : "Modo Pruebas"}). No se realizó ningún cobro.`,
        }
      : {
          ok: false,
          mode: "api",
          environment: envMode,
          reached_culqi: true,
          http_status: 401,
          culqi_type: "authentication_error",
          endpoint,
          summary: "Culqi rechazó la llave privada ingresada. Verifica en Culqi Panel > Desarrollo > API Keys.",
        };
  }

  const headers = { Accept: "application/json", "User-Agent": "FLEXQR-Stock-Manager/1.0" };
  if (sk) headers.Authorization = `Bearer ${sk}`;

  try {
    const res = await fetchImpl(endpoint, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(8000),
    });
    const rawBody = await res.text();
    let json = null;
    try {
      json = JSON.parse(rawBody);
    } catch {
      json = null;
    }

    if (res.ok && sk) {
      return {
        ok: true,
        mode: "api",
        environment: envMode,
        reached_culqi: true,
        http_status: res.status,
        source,
        key_prefix: `${sk.slice(0, 8)}…`,
        endpoint,
        charges_sampled: Array.isArray(json?.data) ? json.data.length : 0,
        summary: `Conexión verificada en vivo con Culqi (${envMode === "live" ? "Tienda real" : "Modo Pruebas"}). Lectura autorizada sin realizar cobros.`,
      };
    }

    const culqiType = json?.type || (res.status === 401 ? "authentication_error" : "api_error");
    const merchantMsg = json?.merchant_message || "";

    if (!sk && res.status === 401) {
      return {
        ok: false,
        mode: "api",
        environment: envMode,
        reached_culqi: true,
        requires_merchant_keys: true,
        http_status: 401,
        culqi_type: culqiType,
        culqi_message: merchantMsg,
        endpoint,
        summary:
          "El servidor real de Culqi respondió (HTTP 401), confirmando conexión activa. A diferencia de SUNAT Beta, Culqi no tiene llaves públicas genéricas: crea tu cuenta gratuita de pruebas en integ-panel.culqi.com para obtener pk_test_ y sk_test_, o usa Link de pago Culqi sin llaves.",
      };
    }

    return {
      ok: false,
      mode: "api",
      environment: envMode,
      reached_culqi: true,
      http_status: res.status,
      culqi_type: culqiType,
      culqi_message: merchantMsg,
      endpoint,
      summary:
        res.status === 401
          ? `El servidor de Culqi respondió (HTTP 401), pero rechazó la llave privada. Verifica en ${envMode === "live" ? "CulqiPanel" : "integ-panel.culqi.com"} > Desarrollo > API Keys.`
          : `Culqi respondió HTTP ${res.status}${merchantMsg ? `: ${merchantMsg}` : "."}`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "api",
      environment: envMode,
      reached_culqi: false,
      endpoint,
      summary: `No se pudo contactar a api.culqi.com (${err.message || "tiempo de espera agotado"}).`,
    };
  }
}
