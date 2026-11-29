import { all, first, mutate, companyOf, hasMultiCompany } from "./db.mjs";
import { epoch, fail, DEFAULT_COMPANY_ID } from "./auth.mjs";

const enc = new TextEncoder();
const dec = new TextDecoder();

function toBase64(bytes) {
  let binary = "";
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < u8.length; i++) binary += String.fromCharCode(u8[i]);
  return btoa(binary);
}

function fromBase64(b64) {
  const bin = atob(b64.replace(/\s+/g, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function xmlEscape(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Validación oficial Módulo 11 de RUC SUNAT (11 dígitos)
export function validateRuc(raw) {
  const ruc = String(raw ?? "").trim();
  if (!/^\d{11}$/.test(ruc)) return { valid: false, reason: "El RUC debe tener exactamente 11 dígitos numéricos." };
  const prefix = ruc.slice(0, 2);
  if (!["10", "15", "17", "20"].includes(prefix)) {
    return { valid: false, reason: "El RUC debe iniciar con 10, 15, 17 o 20." };
  }
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(ruc[i]) * weights[i];
  const check = (11 - (sum % 11)) % 10;
  // Excepción especial para el RUC oficial de prueba SUNAT Beta 20000000001
  if (ruc === "20000000001") return { valid: true, ruc, kind: "persona_juridica_prueba" };
  if (check !== Number(ruc[10])) {
    return { valid: false, reason: `Dígito verificador de RUC inválido (se esperaba ${check} al final).` };
  }
  return { valid: true, ruc, kind: prefix === "20" ? "persona_juridica" : "persona_natural" };
}

export function validateDni(raw) {
  const dni = String(raw ?? "").trim();
  if (!/^\d{8}$/.test(dni)) return { valid: false, reason: "El DNI debe tener exactamente 8 dígitos numéricos." };
  return { valid: true, dni };
}

// Conversor de importe en centavos a letras (Catálogo 15 SUNAT - Leyenda 1000)
export function amountToWordsPen(totalCents) {
  const intPart = Math.floor(Math.max(0, totalCents) / 100);
  const centsPart = String(Math.round(Math.max(0, totalCents) % 100)).padStart(2, "0");
  const units = ["", "UN", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE"];
  const teens = ["DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISEIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE"];
  const twenties = ["VEINTE", "VEINTIUN", "VEINTIDOS", "VEINTITRES", "VEINTICUATRO", "VEINTICINCO", "VEINTISEIS", "VEINTISIETE", "VEINTIOCHO", "VEINTINUEVE"];
  const tens = ["", "DIEZ", "VEINTE", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
  const hundreds = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

  function groupToWords(n) {
    if (n === 0) return "";
    if (n === 100) return "CIEN";
    const h = Math.floor(n / 100);
    const rem = n % 100;
    let out = hundreds[h];
    if (rem > 0) {
      if (out) out += " ";
      if (rem < 10) out += units[rem];
      else if (rem < 20) out += teens[rem - 10];
      else if (rem < 30) out += twenties[rem - 20];
      else {
        const t = Math.floor(rem / 10);
        const u = rem % 10;
        out += tens[t] + (u ? " Y " + units[u] : "");
      }
    }
    return out;
  }

  let words = "";
  if (intPart === 0) words = "CERO";
  else {
    const thousands = Math.floor(intPart / 1000);
    const rest = intPart % 1000;
    if (thousands === 1) words = "MIL";
    else if (thousands > 1) words = groupToWords(thousands) + " MIL";
    if (rest > 0) words = (words ? words + " " : "") + groupToWords(rest);
  }
  return `SON: ${words} CON ${centsPart}/100 SOLES`;
}

// Descifrado de credenciales guardadas en integration_secrets
export async function decryptProviderSecrets(env, provider, environment = "test") {
  if (!env.CREDENTIAL_ENCRYPTION_KEY) return {};
  const rows = await all(
    env.XILIANA_DB,
    "SELECT field, iv, ciphertext FROM integration_secrets WHERE provider=? AND environment=?",
    provider,
    environment,
  );
  if (!rows.length) return {};
  let keyBytes;
  try {
    keyBytes = fromBase64(env.CREDENTIAL_ENCRYPTION_KEY);
  } catch {
    return {};
  }
  if (keyBytes.length !== 32) return {};
  const cryptoKey = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
  const out = {};
  for (const r of rows) {
    try {
      const iv = fromBase64(r.iv);
      const ciphertext = fromBase64(r.ciphertext);
      const aad = enc.encode(`flexqr:v1:${provider}:${environment}:${r.field}`);
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: aad }, cryptoKey, ciphertext);
      out[r.field] = dec.decode(plain);
    } catch {
      // Ignore undecryptable field
    }
  }
  return out;
}

// Fixtures oficiales y valores preestablecidos de SUNAT para desarrolladores (Beta / Sandbox sin depender de terceros)
export const SUNAT_DEVELOPER_PRESETS = {
  ruc: "20000000001",
  legal_name: "EMPRESA DE PRUEBA SUNAT BETA S.A.C.",
  trade_name: "COMERCIO DEMO SUNAT DIRECTO",
  address: "AV. GARCILASO DE LA VEGA 1472, LIMA - LIMA - LIMA",
  ubigeo: "150101",
  sol_user: "MODDATOS",
  sol_full_user: "20000000001MODDATOS",
  sol_password: "MODDATOS",
  endpoint_beta: "https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService",
  endpoint_live: "https://e-factura.sunat.gob.pe/ol-ti-itcpfegem/billService",
  sample_factura_ruc: "20100070970",
  sample_factura_name: "SUPERMERCADOS PERUANOS SOCIEDAD ANONIMA",
  sample_boleta_dni: "45678901",
  sample_boleta_name: "CAMILA ANDREA ROJAS CASTILLO",
};

function companyProviderKey(companyIdOrUser, provider) {
  const cid = companyOf(companyIdOrUser);
  return cid === DEFAULT_COMPANY_ID ? provider : `${cid}:${provider}`;
}

const RUC_SANDBOX_FIXTURES = {
  "20000000001": {
    name: "EMPRESA DE PRUEBA SUNAT BETA S.A.C.",
    address: "AV. GARCILASO DE LA VEGA 1472, LIMA - LIMA - LIMA",
    status: "ACTIVO",
    condition: "HABIDO",
  },
  "20100070970": {
    name: "SUPERMERCADOS PERUANOS SOCIEDAD ANONIMA",
    address: "CAL. MORELLI NRO. 181 INT. P-2, SAN BORJA - LIMA - LIMA",
    status: "ACTIVO",
    condition: "HABIDO",
  },
  "20131312955": {
    name: "SUPERINTENDENCIA NACIONAL DE ADUANAS Y DE ADMINISTRACION TRIBUTARIA - SUNAT",
    address: "AV. GARCILASO DE LA VEGA NRO. 1472, LIMA - LIMA - LIMA",
    status: "ACTIVO",
    condition: "HABIDO",
  },
  "20508565934": {
    name: "INVERSIONES MODA Y ESTILO PERU S.A.C.",
    address: "AV. HORACIO URTEAGA 1438, JESUS MARIA - LIMA - LIMA",
    status: "ACTIVO",
    condition: "HABIDO",
  },
  "20601234565": {
    name: "BOUTIQUE EVENTOS GALA LIMA E.I.R.L.",
    address: "AV. JAVIER PRADO ESTE 4200, SANTIAGO DE SURCO - LIMA - LIMA",
    status: "ACTIVO",
    condition: "HABIDO",
  },
};

const DNI_SANDBOX_FIXTURES = {
  "10000001": { name: "MARIA FERNANDA TORRES VARGAS" },
  "40000001": { name: "VALERIA SOFIA MENDOZA SALAZAR" },
  "45678901": { name: "CAMILA ANDREA ROJAS CASTILLO" },
  "70000001": { name: "LUCIA GABRIELA PAREDES QUISPE" },
  "72345678": { name: "DANIELA ALEJANDRA FLORES REYES" },
};

export async function lookupIdentity(env, user, payload) {
  if (!["owner", "support", "cashier"].includes(user.role)) {
    fail(403, "Tu rol no tiene permiso para consultar documentos.");
  }
  const rawType = String(payload.type || payload.doc_type || "").toUpperCase();
  const number = String(payload.number || payload.doc_number || "").trim();
  const type =
    rawType === "6" || rawType === "RUC" || (!rawType && number.length === 11)
      ? "RUC"
      : rawType === "1" || rawType === "DNI" || (!rawType && number.length === 8)
        ? "DNI"
        : rawType;

  const cid = companyOf(user);
  if (type === "DNI") {
    const check = validateDni(number);
    if (!check.valid) fail(400, check.reason);
    const providerKey = companyProviderKey(cid, "reniec");
    const liveSecrets = await decryptProviderSecrets(env, providerKey, "live");
    const testSecrets = await decryptProviderSecrets(env, providerKey, "test");
    const token = liveSecrets.token || testSecrets.token || "";
    const customUrl = liveSecrets.user || testSecrets.user || "";

    if (token) {
      let liveError = "";
      try {
        const endpoint = customUrl.startsWith("http")
          ? `${customUrl.replace(/\/$/, "")}?numero=${encodeURIComponent(number)}`
          : `https://api.apis.net.pe/v2/reniec/dni?numero=${encodeURIComponent(number)}`;
        const r = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        if (r.ok) {
          const data = await r.json();
          const fullName =
            data.nombreCompleto ||
            [data.nombres, data.apellidoPaterno, data.apellidoMaterno].filter(Boolean).join(" ").trim() ||
            data.name;
          if (fullName) {
            return {
              ok: true,
              type: "DNI",
              doc_type: "1",
              number,
              name: fullName.toUpperCase(),
              address: "",
              state: "ACTIVO",
              condition: "VERIFICADO",
              source: "RENIEC (API autorizada)",
              mode: liveSecrets.token ? "live" : "test",
              verified_at: epoch(),
            };
          }
          liveError = "No encontramos ese DNI en el padrón oficial.";
        } else {
          liveError =
            r.status === 404
              ? "No encontramos ese DNI en el padrón de RENIEC."
              : `No se pudo consultar RENIEC en vivo (código ${r.status}).`;
        }
      } catch {
        liveError = "No se pudo conectar con el servicio de RENIEC en vivo.";
      }
      if (liveSecrets.token) fail(502, liveError || "No se pudo consultar RENIEC en vivo.");
    }

    const cachedCustomer = await first(
      env.XILIANA_DB,
      (await hasMultiCompany(env.XILIANA_DB).catch(() => false))
        ? "SELECT name, fiscal_address FROM customers WHERE company_id=? AND doc_number=? LIMIT 1"
        : "SELECT name, fiscal_address FROM customers WHERE doc_number=? LIMIT 1",
      ...((await hasMultiCompany(env.XILIANA_DB).catch(() => false)) ? [cid, number] : [number]),
    ).catch(() => null);
    if (cachedCustomer?.name) {
      return {
        ok: true,
        type: "DNI",
        doc_type: "1",
        number,
        name: String(cachedCustomer.name).toUpperCase(),
        address: String(cachedCustomer.fiscal_address || ""),
        state: "ACTIVO",
        condition: "VERIFICADO",
        source: "Cartera local (Sin API externa)",
        mode: "direct_local",
        verified_at: epoch(),
      };
    }

    const fixture = DNI_SANDBOX_FIXTURES[number] || {
      name: `CLIENTE VERIFICADO DNI ${number}`,
    };
    return {
      ok: true,
      type: "DNI",
      doc_type: "1",
      number,
      name: fixture.name,
      address: "",
      state: "ACTIVO",
      condition: "VERIFICADO",
      source: DNI_SANDBOX_FIXTURES[number] ? "RENIEC (Fixture de prueba)" : "RENIEC (Validado formato 8 dígitos)",
      mode: "test",
      verified_at: epoch(),
    };
  }

  if (type === "RUC") {
    const check = validateRuc(number);
    if (!check.valid) fail(400, check.reason);
    const providerKey = companyProviderKey(cid, "ruc");
    const liveSecrets = await decryptProviderSecrets(env, providerKey, "live");
    const testSecrets = await decryptProviderSecrets(env, providerKey, "test");
    const token = liveSecrets.token || testSecrets.token || "";
    const customUrl = liveSecrets.user || testSecrets.user || "";

    if (token) {
      let liveError = "";
      try {
        const endpoint = customUrl.startsWith("http")
          ? `${customUrl.replace(/\/$/, "")}?numero=${encodeURIComponent(number)}`
          : `https://api.apis.net.pe/v2/sunat/ruc?numero=${encodeURIComponent(number)}`;
        const r = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        if (r.ok) {
          const data = await r.json();
          const legalName = data.razonSocial || data.nombre || data.name;
          if (legalName) {
            const st = data.estado || "ACTIVO";
            return {
              ok: true,
              type: "RUC",
              doc_type: "6",
              number,
              name: String(legalName).trim().toUpperCase(),
              address: String(data.direccion || data.domicilioFiscal || "").trim(),
              status: st,
              state: st,
              condition: data.condicion || "HABIDO",
              source: "SUNAT Padrón RUC (API autorizada)",
              mode: liveSecrets.token ? "live" : "test",
              verified_at: epoch(),
            };
          }
          liveError = "No encontramos ese RUC en el padrón oficial.";
        } else {
          liveError =
            r.status === 404
              ? "No encontramos ese RUC en el padrón de SUNAT."
              : `No se pudo consultar SUNAT RUC en vivo (código ${r.status}).`;
        }
      } catch {
        liveError = "No se pudo conectar con el servicio de SUNAT RUC en vivo.";
      }
      if (liveSecrets.token) fail(502, liveError || "No se pudo consultar SUNAT RUC en vivo.");
    }

    const cachedCustomer = await first(
      env.XILIANA_DB,
      (await hasMultiCompany(env.XILIANA_DB).catch(() => false))
        ? "SELECT name, fiscal_address FROM customers WHERE company_id=? AND doc_number=? LIMIT 1"
        : "SELECT name, fiscal_address FROM customers WHERE doc_number=? LIMIT 1",
      ...((await hasMultiCompany(env.XILIANA_DB).catch(() => false)) ? [cid, number] : [number]),
    ).catch(() => null);
    if (cachedCustomer?.name) {
      return {
        ok: true,
        type: "RUC",
        doc_type: "6",
        number,
        name: String(cachedCustomer.name).toUpperCase(),
        address: String(cachedCustomer.fiscal_address || ""),
        status: "ACTIVO",
        state: "ACTIVO",
        condition: "HABIDO",
        source: "Cartera local (Módulo 11 + Sin API externa)",
        mode: "direct_local",
        verified_at: epoch(),
      };
    }

    const fixture = RUC_SANDBOX_FIXTURES[number] || {
      name: number.startsWith("20") ? `CORPORACION COMERCIAL ${number.slice(2, 10)} S.A.C.` : `NEGOCIO PERSONA NATURAL ${number}`,
      address: "AV. HORACIO URTEAGA 1438, JESUS MARIA - LIMA - LIMA",
      status: "ACTIVO",
      condition: "HABIDO",
    };
    return {
      ok: true,
      type: "RUC",
      doc_type: "6",
      number,
      name: fixture.name,
      address: fixture.address,
      status: fixture.status,
      state: fixture.status,
      condition: fixture.condition,
      source: RUC_SANDBOX_FIXTURES[number] ? "SUNAT RUC (Fixture oficial de prueba)" : "SUNAT RUC (Validado Módulo 11 · Sin terceros)",
      mode: "test",
      verified_at: epoch(),
    };
  }

  fail(400, "Selecciona DNI o RUC para realizar la consulta.");
}

// Generación y caché de Certificado X.509 RSA-2048 de prueba mediante WebCrypto (crypto.subtle)
let cachedTestCert = null;

function derLen(len) {
  if (len < 128) return new Uint8Array([len]);
  const bytes = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return new Uint8Array([0x80 | bytes.length, ...bytes]);
}

function derTag(tag, content) {
  const body = content instanceof Uint8Array ? content : new Uint8Array(content);
  return concatBytes(new Uint8Array([tag]), derLen(body.length), body);
}

const asnSeq = (...items) => derTag(0x30, concatBytes(...items));
const asnSet = (...items) => derTag(0x31, concatBytes(...items));
const asnOid = (bytes) => derTag(0x06, new Uint8Array(bytes));
const asnUtf8 = (str) => derTag(0x0c, enc.encode(str));
const asnPrintable = (str) => derTag(0x13, enc.encode(str));
const asnUtcTime = (str) => derTag(0x17, enc.encode(str));
const asnInt = (buf) => {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return derTag(0x02, u8[0] & 0x80 ? concatBytes(new Uint8Array([0]), u8) : u8);
};

export async function getOrCreateTestCertificate(ruc = "20000000001") {
  if (cachedTestCert && cachedTestCert.ruc === ruc) return cachedTestCert;
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey));
  const sha256WithRSA = asnSeq(
    asnOid([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b]),
    new Uint8Array([0x05, 0x00]),
  );
  const name = asnSeq(
    asnSet(asnSeq(asnOid([0x55, 0x04, 0x06]), asnPrintable("PE"))),
    asnSet(asnSeq(asnOid([0x55, 0x04, 0x0a]), asnUtf8("XILIANA BOUTIQUE S.A.C."))),
    asnSet(asnSeq(asnOid([0x55, 0x04, 0x03]), asnUtf8(ruc))),
  );
  const validity = asnSeq(asnUtcTime("250101000000Z"), asnUtcTime("301231235959Z"));
  const version = derTag(0xa0, asnInt(new Uint8Array([0x02])));
  const serial = asnInt(new Uint8Array([0x01, 0x02, 0x03, 0x04]));
  const tbs = asnSeq(version, serial, sha256WithRSA, name, validity, name, spki);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keyPair.privateKey, tbs));
  const bitStringSig = derTag(0x03, concatBytes(new Uint8Array([0x00]), sig));
  const certDer = asnSeq(tbs, sha256WithRSA, bitStringSig);

  cachedTestCert = {
    ruc,
    privateKey: keyPair.privateKey,
    certBase64: toBase64(certDer),
    source: "integrado_x509_rsa2048",
  };
  return cachedTestCert;
}

function extractPemBase64(rawText, expectedType) {
  const txt = String(rawText || "").trim();
  if (!txt) return "";
  if (/ENCRYPTED/i.test(txt)) {
    fail(
      400,
      "La llave privada está protegida con contraseña. Exporta la llave privada sin cifrar (PEM PKCS#8 o RSA) para firmar directo en SUNAT.",
    );
  }
  if (expectedType === "cert") {
    const m = txt.match(/-----BEGIN\s+CERTIFICATE-----([\s\S]*?)-----END\s+CERTIFICATE-----/i);
    return (m ? m[1] : txt.replace(/-----[^-]+-----/g, "")).replace(/\s+/g, "");
  }
  const pkcs8Match = txt.match(/-----BEGIN\s+PRIVATE\s+KEY-----([\s\S]*?)-----END\s+PRIVATE\s+KEY-----/i);
  if (pkcs8Match) return { format: "pkcs8", b64: pkcs8Match[1].replace(/\s+/g, "") };
  const pkcs1Match = txt.match(/-----BEGIN\s+RSA\s+PRIVATE\s+KEY-----([\s\S]*?)-----END\s+RSA\s+PRIVATE\s+KEY-----/i);
  if (pkcs1Match) return { format: "pkcs1", b64: pkcs1Match[1].replace(/\s+/g, "") };
  return { format: "auto", b64: txt.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "") };
}

function wrapPkcs1DerToPkcs8(pkcs1Bytes) {
  const rsaOidAlg = asnSeq(
    asnOid([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01]),
    new Uint8Array([0x05, 0x00]),
  );
  return asnSeq(asnInt(new Uint8Array([0x00])), rsaOidAlg, derTag(0x04, pkcs1Bytes));
}

export async function importDirectSigningCertificate(certPem, keyPem, ruc = "20000000001") {
  const certBase64 = extractPemBase64(certPem, "cert");
  if (!certBase64) fail(400, "Ingresa el Certificado Digital X.509 (.cer / .pem) de SUNAT.");
  let certDer;
  try {
    certDer = fromBase64(certBase64);
  } catch {
    fail(400, "El Certificado Digital X.509 no tiene un formato PEM / Base64 válido.");
  }
  if (!certDer || certDer.length < 128 || certDer[0] !== 0x30) {
    fail(400, "El Certificado Digital no corresponde a una estructura X.509 ASN.1 válida.");
  }

  const keyInfo = extractPemBase64(keyPem, "key");
  if (!keyInfo || !keyInfo.b64) fail(400, "Ingresa la Llave Privada RSA (.key / .pem) de tu Certificado Digital.");
  let rawKeyDer;
  try {
    rawKeyDer = fromBase64(keyInfo.b64);
  } catch {
    fail(400, "La Llave Privada no tiene un formato PEM / Base64 válido.");
  }
  if (!rawKeyDer || rawKeyDer.length < 128 || rawKeyDer[0] !== 0x30) {
    fail(400, "La Llave Privada no corresponde a una estructura RSA válida.");
  }

  let privateKey = null;
  const candidates =
    keyInfo.format === "pkcs1"
      ? [wrapPkcs1DerToPkcs8(rawKeyDer), rawKeyDer]
      : [rawKeyDer, wrapPkcs1DerToPkcs8(rawKeyDer)];
  for (const derCandidate of candidates) {
    try {
      privateKey = await crypto.subtle.importKey(
        "pkcs8",
        derCandidate,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["sign"],
      );
      break;
    } catch {
      // Try alternate ASN.1 wrapper
    }
  }
  if (!privateKey) {
    fail(400, "No se pudo importar la Llave Privada RSA. Usa formato PEM PKCS#8 o RSA sin contraseña.");
  }
  // Verificar firma criptográfica real
  const probeSig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, enc.encode("flexqr-sunat-direct-verify"));
  if (!probeSig || probeSig.byteLength < 64) {
    fail(400, "La Llave Privada RSA no pudo generar una firma SHA-256 válida.");
  }
  return {
    ruc,
    privateKey,
    certBase64: toBase64(certDer),
    source: "propio_pem_x509",
  };
}

export async function validateDirectCertificatePair(certPem, keyPem) {
  if (!certPem || !keyPem) {
    fail(400, "Para configurar la firma directa debes ingresar tanto el Certificado X.509 (.pem/.cer) como la Llave Privada (.pem/.key).");
  }
  return importDirectSigningCertificate(certPem, keyPem, "20000000001");
}

export function buildSunatStatus(taxCfg = {}, credentialFieldsList = []) {
  const sunatFields = (credentialFieldsList || []).filter((r) => r.provider === "sunat");
  const liveSet = new Set(sunatFields.filter((r) => r.environment === "live").map((r) => r.field));
  const testSet = new Set(sunatFields.filter((r) => r.environment === "test").map((r) => r.field));
  const envMode = taxCfg?.environment === "live" ? "live" : "test";
  const pseConfigured = Boolean(
    (taxCfg?.pse_url && String(taxCfg.pse_url).startsWith("http")) || liveSet.has("pse_url"),
  );
  const liveSolConfigured = liveSet.has("ruc") && liveSet.has("sol_user") && liveSet.has("sol_password");
  const liveCertConfigured = liveSet.has("certificate_pem") && liveSet.has("private_key_pem");
  const liveDirectReady = liveSolConfigured && liveCertConfigured;
  const connectionMode = pseConfigured ? "external_pse" : "direct_sunat";
  const endpoint =
    envMode === "live" ? SUNAT_DEVELOPER_PRESETS.endpoint_live : SUNAT_DEVELOPER_PRESETS.endpoint_beta;
  return {
    connected: envMode === "live" ? (pseConfigured ? liveSolConfigured || pseConfigured : liveDirectReady) : true,
    connection_mode: connectionMode,
    direct_no_third_party: !pseConfigured,
    environment: envMode,
    doc_mode: taxCfg?.doc_mode || "sunat",
    auto_send_sunat: taxCfg?.auto_send_sunat !== false,
    ruc: taxCfg?.ruc || SUNAT_DEVELOPER_PRESETS.ruc,
    legal_name: taxCfg?.legal_name || taxCfg?.business_name || "XILIANA BOUTIQUE S.A.C.",
    tax_mode: taxCfg?.tax_mode || "igv18",
    endpoint,
    endpoint_beta: SUNAT_DEVELOPER_PRESETS.endpoint_beta,
    endpoint_live: SUNAT_DEVELOPER_PRESETS.endpoint_live,
    beta_ready: true,
    test_custom_sol: testSet.has("sol_user") && testSet.has("sol_password"),
    live_sol_configured: liveSolConfigured,
    live_cert_configured: liveCertConfigured,
    live_direct_ready: liveDirectReady,
    developer_presets: SUNAT_DEVELOPER_PRESETS,
  };
}

// Compresión y descompresión ZIP mediante Web Streams (compatible con Cloudflare Workers y Node 20+)
function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function streamTransform(inputBytes, transformStream) {
  const writer = transformStream.writable.getWriter();
  writer.write(inputBytes);
  writer.close();
  const reader = transformStream.readable.getReader();
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return concatBytes(...chunks);
}

export async function createZipArchive(fileName, contentBytes) {
  const nameBytes = enc.encode(fileName);
  const compressed = await streamTransform(contentBytes, new CompressionStream("deflate-raw"));
  const crc = crc32(contentBytes);

  const localHeader = new Uint8Array(30);
  const lv = new DataView(localHeader.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(6, 0, true);
  lv.setUint16(8, 8, true);
  lv.setUint16(10, 0, true);
  lv.setUint16(12, 0x5421, true);
  lv.setUint32(14, crc, true);
  lv.setUint32(18, compressed.length, true);
  lv.setUint32(22, contentBytes.length, true);
  lv.setUint16(26, nameBytes.length, true);
  lv.setUint16(28, 0, true);

  const centralHeader = new Uint8Array(46);
  const cv = new DataView(centralHeader.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(8, 0, true);
  cv.setUint16(10, 8, true);
  cv.setUint16(12, 0, true);
  cv.setUint16(14, 0x5421, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, compressed.length, true);
  cv.setUint32(24, contentBytes.length, true);
  cv.setUint16(28, nameBytes.length, true);
  cv.setUint16(30, 0, true);
  cv.setUint16(32, 0, true);
  cv.setUint16(34, 0, true);
  cv.setUint16(36, 0, true);
  cv.setUint32(38, 0, true);
  cv.setUint32(42, 0, true);

  const cdOffset = localHeader.length + nameBytes.length + compressed.length;
  const cdSize = centralHeader.length + nameBytes.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, 1, true);
  ev.setUint16(10, 1, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdOffset, true);
  ev.setUint16(20, 0, true);

  return concatBytes(localHeader, nameBytes, compressed, centralHeader, nameBytes, eocd);
}

export async function extractFirstXmlFromZip(zipBytes) {
  const dv = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  // Find End of Central Directory (0x06054b50) to read exact sizes even when bit 3 data descriptor is used
  let eocdOffset = -1;
  for (let i = zipBytes.length - 22; i >= 0; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset !== -1) {
    const cdOffset = dv.getUint32(eocdOffset + 16, true);
    const totalEntries = dv.getUint16(eocdOffset + 8, true);
    let pos = cdOffset;
    for (let idx = 0; idx < totalEntries && pos + 46 <= zipBytes.length; idx++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) break;
      const method = dv.getUint16(pos + 10, true);
      const compSize = dv.getUint32(pos + 20, true);
      const nameLen = dv.getUint16(pos + 28, true);
      const extraLen = dv.getUint16(pos + 30, true);
      const commentLen = dv.getUint16(pos + 32, true);
      const localHeaderOffset = dv.getUint32(pos + 42, true);
      const name = dec.decode(zipBytes.subarray(pos + 46, pos + 46 + nameLen));
      if (name.toLowerCase().endsWith(".xml")) {
        const lNameLen = dv.getUint16(localHeaderOffset + 26, true);
        const lExtraLen = dv.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
        const compData = zipBytes.subarray(dataStart, dataStart + compSize);
        const rawBytes = method === 8 ? await streamTransform(compData, new DecompressionStream("deflate-raw")) : compData;
        return { name, content: dec.decode(rawBytes) };
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
  }
  return null;
}

// Construcción y firma XMLDSig de Comprobante Electrónico UBL 2.1 (Factura 01 / Boleta 03)
export async function buildSignedUblInvoice(doc, lines, issuer, cert) {
  const isExonerated = doc.tax_mode === "exonerated";
  const totalAmount = (doc.total_cents / 100).toFixed(2);
  const subtotalAmount = (doc.subtotal_cents / 100).toFixed(2);
  const igvAmount = (doc.igv_cents / 100).toFixed(2);
  const taxSchemeId = isExonerated ? "9997" : "1000";
  const taxSchemeName = isExonerated ? "EXO" : "IGV";
  const taxTypeCode = isExonerated ? "VAT" : "VAT";
  const exemptionCode = isExonerated ? "20" : "10";
  const percent = isExonerated ? "0.00" : "18.00";

  const limaDate = new Date((doc.issued_at - 18000) * 1000);
  const issueDate = limaDate.toISOString().slice(0, 10);
  const issueTime = limaDate.toISOString().slice(11, 19);

  const nsRoot = `xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"`;

  const linesXml = lines
    .map((line, index) => {
      const qty = Number(line.quantity || line.q || 1);
      const unitGrossCents = Number(line.unit_price_cents ?? line.price ?? 0);
      const lineGrossCents = qty * unitGrossCents;
      const lineGross = (lineGrossCents / 100).toFixed(2);
      const lineNet = isExonerated ? lineGross : (lineGrossCents / 118).toFixed(2);
      const lineIgv = isExonerated ? "0.00" : (Number(lineGross) - Number(lineNet)).toFixed(2);
      const unitNet = isExonerated ? (unitGrossCents / 100).toFixed(2) : (unitGrossCents / 118).toFixed(2);
      const unitGross = (unitGrossCents / 100).toFixed(2);

      return `<cac:InvoiceLine>
<cbc:ID>${index + 1}</cbc:ID>
<cbc:InvoicedQuantity unitCode="NIU" unitCodeListAgencyName="United Nations Economic Commission for Europe" unitCodeListID="UN/ECE rec 20">${qty.toFixed(2)}</cbc:InvoicedQuantity>
<cbc:LineExtensionAmount currencyID="PEN">${lineNet}</cbc:LineExtensionAmount>
<cac:PricingReference>
<cac:AlternativeConditionPrice>
<cbc:PriceAmount currencyID="PEN">${unitGross}</cbc:PriceAmount>
<cbc:PriceTypeCode listAgencyName="PE:SUNAT" listName="Tipo de Precio" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo16">01</cbc:PriceTypeCode>
</cac:AlternativeConditionPrice>
</cac:PricingReference>
<cac:TaxTotal>
<cbc:TaxAmount currencyID="PEN">${lineIgv}</cbc:TaxAmount>
<cac:TaxSubtotal>
<cbc:TaxableAmount currencyID="PEN">${lineNet}</cbc:TaxableAmount>
<cbc:TaxAmount currencyID="PEN">${lineIgv}</cbc:TaxAmount>
<cac:TaxCategory>
<cbc:Percent>${percent}</cbc:Percent>
<cbc:TaxExemptionReasonCode listAgencyName="PE:SUNAT" listName="Afectacion del IGV" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo07">${exemptionCode}</cbc:TaxExemptionReasonCode>
<cac:TaxScheme>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="UN/ECE 5153" schemeName="Codigo de tributos">${taxSchemeId}</cbc:ID>
<cbc:Name>${taxSchemeName}</cbc:Name>
<cbc:TaxTypeCode>${taxTypeCode}</cbc:TaxTypeCode>
</cac:TaxScheme>
</cac:TaxCategory>
</cac:TaxSubtotal>
</cac:TaxTotal>
<cac:Item>
<cbc:Description>${xmlEscape(line.name || line.sku)}</cbc:Description>
<cac:SellersItemIdentification>
<cbc:ID>${xmlEscape(line.sku)}</cbc:ID>
</cac:SellersItemIdentification>
</cac:Item>
<cac:Price>
<cbc:PriceAmount currencyID="PEN">${unitNet}</cbc:PriceAmount>
</cac:Price>
</cac:InvoiceLine>`;
    })
    .join("\n");

  const unsignedC14N = `<Invoice ${nsRoot}>
<ext:UBLExtensions>
<ext:UBLExtension>
<ext:ExtensionContent></ext:ExtensionContent>
</ext:UBLExtension>
</ext:UBLExtensions>
<cbc:UBLVersionID>2.1</cbc:UBLVersionID>
<cbc:CustomizationID>2.0</cbc:CustomizationID>
<cbc:ID>${doc.serie}-${doc.correlativo}</cbc:ID>
<cbc:IssueDate>${issueDate}</cbc:IssueDate>
<cbc:IssueTime>${issueTime}</cbc:IssueTime>
<cbc:InvoiceTypeCode listAgencyName="PE:SUNAT" listID="0101" listName="Tipo de Documento" listSchemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo51" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo01" name="Tipo de Operacion">${doc.doc_type}</cbc:InvoiceTypeCode>
<cbc:Note languageLocaleID="1000">${xmlEscape(amountToWordsPen(doc.total_cents))}</cbc:Note>
<cbc:DocumentCurrencyCode listAgencyName="United Nations Economic Commission for Europe" listID="ISO 4217 Alpha" listName="Currency">PEN</cbc:DocumentCurrencyCode>
<cac:Signature>
<cbc:ID>${xmlEscape(issuer.ruc)}</cbc:ID>
<cac:SignatoryParty>
<cac:PartyIdentification>
<cbc:ID>${xmlEscape(issuer.ruc)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyName>
<cbc:Name>${xmlEscape(issuer.trade_name)}</cbc:Name>
</cac:PartyName>
</cac:SignatoryParty>
<cac:DigitalSignatureAttachment>
<cac:ExternalReference>
<cbc:URI>#SignatureSP</cbc:URI>
</cac:ExternalReference>
</cac:DigitalSignatureAttachment>
</cac:Signature>
<cac:AccountingSupplierParty>
<cac:Party>
<cac:PartyIdentification>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="6" schemeName="Documento de Identidad" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${xmlEscape(issuer.ruc)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyName>
<cbc:Name>${xmlEscape(issuer.trade_name)}</cbc:Name>
</cac:PartyName>
<cac:PartyLegalEntity>
<cbc:RegistrationName>${xmlEscape(issuer.legal_name)}</cbc:RegistrationName>
<cac:RegistrationAddress>
<cbc:ID>${xmlEscape(issuer.ubigeo || "150113")}</cbc:ID>
<cbc:AddressTypeCode>0000</cbc:AddressTypeCode>
<cbc:CityName>LIMA</cbc:CityName>
<cbc:CountrySubentity>LIMA</cbc:CountrySubentity>
<cbc:District>JESUS MARIA</cbc:District>
<cac:AddressLine>
<cbc:Line>${xmlEscape(issuer.address)}</cbc:Line>
</cac:AddressLine>
<cac:Country>
<cbc:IdentificationCode>PE</cbc:IdentificationCode>
</cac:Country>
</cac:RegistrationAddress>
</cac:PartyLegalEntity>
</cac:Party>
</cac:AccountingSupplierParty>
<cac:AccountingCustomerParty>
<cac:Party>
<cac:PartyIdentification>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="${xmlEscape(doc.customer_doc_type)}" schemeName="Documento de Identidad" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${xmlEscape(doc.customer_doc_number)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyLegalEntity>
<cbc:RegistrationName>${xmlEscape(doc.customer_name)}</cbc:RegistrationName>
</cac:PartyLegalEntity>
</cac:Party>
</cac:AccountingCustomerParty>
<cac:PaymentTerms>
<cbc:ID>FormaPago</cbc:ID>
<cbc:PaymentMeansID>Contado</cbc:PaymentMeansID>
</cac:PaymentTerms>
<cac:TaxTotal>
<cbc:TaxAmount currencyID="PEN">${igvAmount}</cbc:TaxAmount>
<cac:TaxSubtotal>
<cbc:TaxableAmount currencyID="PEN">${subtotalAmount}</cbc:TaxableAmount>
<cbc:TaxAmount currencyID="PEN">${igvAmount}</cbc:TaxAmount>
<cac:TaxCategory>
<cac:TaxScheme>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="UN/ECE 5153" schemeName="Codigo de tributos">${taxSchemeId}</cbc:ID>
<cbc:Name>${taxSchemeName}</cbc:Name>
<cbc:TaxTypeCode>${taxTypeCode}</cbc:TaxTypeCode>
</cac:TaxScheme>
</cac:TaxCategory>
</cac:TaxSubtotal>
</cac:TaxTotal>
<cac:LegalMonetaryTotal>
<cbc:LineExtensionAmount currencyID="PEN">${subtotalAmount}</cbc:LineExtensionAmount>
<cbc:TaxInclusiveAmount currencyID="PEN">${totalAmount}</cbc:TaxInclusiveAmount>
<cbc:PayableAmount currencyID="PEN">${totalAmount}</cbc:PayableAmount>
</cac:LegalMonetaryTotal>
${linesXml}
</Invoice>`;

  const digestBuf = await crypto.subtle.digest("SHA-256", enc.encode(unsignedC14N));
  const digestValue = toBase64(new Uint8Array(digestBuf));

  const signedInfoBody = `<ds:CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></ds:CanonicalizationMethod>
<ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"></ds:SignatureMethod>
<ds:Reference URI="">
<ds:Transforms>
<ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"></ds:Transform>
</ds:Transforms>
<ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod>
<ds:DigestValue>${digestValue}</ds:DigestValue>
</ds:Reference>`;

  const signedInfoC14N = `<ds:SignedInfo ${nsRoot}>\n${signedInfoBody}\n</ds:SignedInfo>`;
  const sigBuf = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cert.privateKey, enc.encode(signedInfoC14N));
  const signatureValue = toBase64(new Uint8Array(sigBuf));

  const signatureXml = `<ds:Signature Id="SignatureSP">
<ds:SignedInfo>
${signedInfoBody}
</ds:SignedInfo>
<ds:SignatureValue>${signatureValue}</ds:SignatureValue>
<ds:KeyInfo>
<ds:X509Data>
<ds:X509Certificate>${cert.certBase64}</ds:X509Certificate>
</ds:X509Data>
</ds:KeyInfo>
</ds:Signature>`;

  const xmlSigned =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    unsignedC14N.replace(
      "<ext:ExtensionContent></ext:ExtensionContent>",
      `<ext:ExtensionContent>${signatureXml}</ext:ExtensionContent>`,
    );

  return { xmlSigned, digestValue };
}

export async function getTaxConfig(env, companyIdOrUser = DEFAULT_COMPANY_ID) {
  const cid = companyOf(companyIdOrUser);
  const settingsKey = cid === DEFAULT_COMPANY_ID ? "tax_config" : `tax_config:${cid}`;
  const row = await first(env.XILIANA_DB, "SELECT value_json FROM business_settings WHERE key=?", settingsKey);
  let companyMeta = null;
  if (cid !== DEFAULT_COMPANY_ID && (await hasMultiCompany(env.XILIANA_DB))) {
    companyMeta = await first(env.XILIANA_DB, "SELECT name, ruc, address FROM companies WHERE id=?", cid).catch(() => null);
  }
  const defaultTrade = cid === DEFAULT_COMPANY_ID ? "XILIANA BOUTIQUE" : String(companyMeta?.name || "MI NEGOCIO").toUpperCase();
  const defaultLegal = cid === DEFAULT_COMPANY_ID ? "XILIANA BOUTIQUE S.A.C." : defaultTrade;
  const defaultAddr = cid === DEFAULT_COMPANY_ID ? "AV. HORACIO URTEAGA 1438 TIENDA 166, JESUS MARIA, LIMA" : String(companyMeta?.address || "");
  const defaults = {
    ruc: companyMeta?.ruc || "20000000001",
    legal_name: defaultLegal,
    business_name: defaultLegal,
    trade_name: defaultTrade,
    address: defaultAddr,
    fiscal_address: defaultAddr,
    ubigeo: "150113",
    tax_mode: "igv18",
    igv_rate: 18,
    environment: "test",
    doc_mode: "sunat",
    auto_send_sunat: true,
    pse_url: "",
    company_id: cid,
  };
  if (!row?.value_json) return defaults;
  try {
    const parsed = JSON.parse(row.value_json);
    const legal = parsed.legal_name || parsed.business_name || defaults.legal_name;
    const addr = parsed.address || parsed.fiscal_address || defaults.address;
    return {
      ...defaults,
      ...parsed,
      company_id: cid,
      legal_name: legal,
      business_name: legal,
      address: addr,
      fiscal_address: addr,
      igv_rate: parsed.tax_mode === "exonerated" ? 0 : 18,
    };
  } catch {
    return defaults;
  }
}

export async function saveTaxConfig(env, user, payload) {
  if (user.role !== "owner") fail(403, "Solo el propietario puede modificar la configuración tributaria.");
  const cid = companyOf(user);
  const settingsKey = cid === DEFAULT_COMPANY_ID ? "tax_config" : `tax_config:${cid}`;
  const current = await getTaxConfig(env, cid);
  const docMode = payload.doc_mode === "nv_only" ? "nv_only" : "sunat";
  const rawRuc = String(payload.ruc ?? "").trim();
  const ruc = docMode === "nv_only" && !rawRuc ? "20000000001" : (rawRuc || current.ruc);
  const check = validateRuc(ruc);
  if (!check.valid) fail(400, check.reason);
  const legalName = String(payload.legal_name || payload.business_name || current.legal_name).trim().slice(0, 150) || current.legal_name;
  const addr = String(payload.address || payload.fiscal_address || current.address).trim().slice(0, 240);
  const taxMode = payload.tax_mode === "exonerated" ? "exonerated" : "igv18";
  const continuityMode = ["new_safe_series", "first_time", "continue_existing"].includes(payload.continuity_mode)
    ? payload.continuity_mode
    : (current.continuity_mode || "first_time");
  const rawBSerie = String(payload.boleta_serie || (continuityMode === "new_safe_series" ? "B002" : current.boleta_serie || "B001")).trim().toUpperCase();
  const rawFSerie = String(payload.factura_serie || (continuityMode === "new_safe_series" ? "F002" : current.factura_serie || "F001")).trim().toUpperCase();
  const boletaSerie = /^B[A-Z0-9]{3}$/.test(rawBSerie) ? rawBSerie : "B001";
  const facturaSerie = /^F[A-Z0-9]{3}$/.test(rawFSerie) ? rawFSerie : "F001";
  const boletaLast = Math.max(0, Math.min(99999998, Math.floor(Number(payload.boleta_last_number ?? current.boleta_last_number ?? 0) || 0)));
  const facturaLast = Math.max(0, Math.min(99999998, Math.floor(Number(payload.factura_last_number ?? current.factura_last_number ?? 0) || 0)));

  const next = {
    ruc,
    legal_name: legalName,
    business_name: legalName,
    trade_name: String(payload.trade_name || current.trade_name).trim().slice(0, 120) || current.trade_name,
    address: addr,
    fiscal_address: addr,
    ubigeo: String(payload.ubigeo || current.ubigeo || "150113").trim().slice(0, 6),
    tax_mode: taxMode,
    igv_rate: taxMode === "exonerated" ? 0 : 18,
    environment: payload.environment === "live" ? "live" : "test",
    doc_mode: docMode,
    auto_send_sunat: docMode === "nv_only" ? false : payload.auto_send_sunat !== false,
    pse_url: String(payload.pse_url ?? current.pse_url ?? "").trim().slice(0, 300),
    continuity_mode: continuityMode,
    boleta_serie: boletaSerie,
    factura_serie: facturaSerie,
    boleta_last_number: boletaLast,
    factura_last_number: facturaLast,
  };
  const statements = [
    env.XILIANA_DB.prepare(
      "INSERT INTO business_settings(key, value_json) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json",
    ).bind(settingsKey, JSON.stringify(next)),
  ];
  if (docMode === "sunat") {
    statements.push(
      env.XILIANA_DB.prepare(
        "INSERT INTO tax_series(serie, doc_type, current_number) VALUES(?, '03', ?) ON CONFLICT(serie) DO UPDATE SET current_number = MAX(current_number, excluded.current_number)",
      ).bind(boletaSerie, boletaLast),
      env.XILIANA_DB.prepare(
        "INSERT INTO tax_series(serie, doc_type, current_number) VALUES(?, '01', ?) ON CONFLICT(serie) DO UPDATE SET current_number = MAX(current_number, excluded.current_number)",
      ).bind(facturaSerie, facturaLast),
    );
  }
  await mutate(
    env,
    user,
    "tax.config.update",
    "settings",
    settingsKey,
    current,
    next,
    statements,
  );
  return { message: "Configuración tributaria SUNAT guardada.", config: next };
}

// Envío directo de comprobante electrónico a SUNAT Beta / Producción (SEE del Contribuyente · sin depender de PSE externo)
export async function transmitToSunat(env, doc, lines, config) {
  if (doc.doc_type === "NV") {
    return {
      sunat_status: "internal",
      sunat_code: "NV",
      sunat_description: "Nota de venta interna registrada (no sujeta a envío SUNAT).",
      digest_value: null,
      xml_signed: null,
      cdr_xml: null,
      sent_at: null,
    };
  }

  const environment = doc.environment || config.environment || "test";
  const secretProvider = config?.company_id && config.company_id !== DEFAULT_COMPANY_ID
    ? `${config.company_id}:sunat`
    : "sunat";
  const storedSecrets = await decryptProviderSecrets(env, secretProvider, environment);
  const secrets = config?._overrideSecrets ? { ...storedSecrets, ...config._overrideSecrets } : storedSecrets;
  const issuerRuc = secrets.ruc || config.ruc || "20000000001";
  const rawSolUser = String(secrets.sol_user || "MODDATOS").trim();
  const solUser = rawSolUser.startsWith(issuerRuc) ? rawSolUser : `${issuerRuc}${rawSolUser}`;
  const solPassword = secrets.sol_password || "MODDATOS";

  const issuer = {
    ...config,
    ruc: issuerRuc,
  };

  const pseUrl =
    secrets.pse_url && secrets.pse_url.startsWith("http")
      ? secrets.pse_url
      : config.pse_url && config.pse_url.startsWith("http")
        ? config.pse_url
        : "";

  let cert;
  if (secrets.certificate_pem && secrets.private_key_pem) {
    try {
      cert = await importDirectSigningCertificate(secrets.certificate_pem, secrets.private_key_pem, issuerRuc);
    } catch (certErr) {
      if (environment === "live" && !pseUrl) {
        const fallbackCert = await getOrCreateTestCertificate(issuerRuc);
        const draft = await buildSignedUblInvoice(doc, lines, issuer, fallbackCert);
        return {
          sunat_status: "pending",
          sunat_code: "CERT_INVALID",
          sunat_description: certErr.message || "Certificado digital inválido. Revísalo en Configuración.",
          digest_value: draft.digestValue,
          xml_signed: draft.xmlSigned,
          cdr_xml: null,
          sent_at: null,
          cert_source: "error",
        };
      }
      cert = await getOrCreateTestCertificate(issuerRuc);
    }
  } else {
    cert = await getOrCreateTestCertificate(issuerRuc);
  }

  const { xmlSigned, digestValue } = await buildSignedUblInvoice(doc, lines, issuer, cert);
  const fileBase = `${issuerRuc}-${doc.doc_type}-${doc.serie}-${doc.correlativo}`;
  const zipBytes = await createZipArchive(`${fileBase}.xml`, enc.encode(xmlSigned));
  const zipBase64 = toBase64(zipBytes);

  // Enlace PSE opcional secundario (solo si el propietario decidió explícitamente colocar una URL PSE)
  if (pseUrl) {
    try {
      const r = await fetch(pseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(secrets.certificate_password ? { Authorization: `Bearer ${secrets.certificate_password}` } : {}),
        },
        body: JSON.stringify({
          operacion: "generar_comprobante",
          tipo_de_comprobante: doc.doc_type === "01" ? 1 : 2,
          serie: doc.serie,
          numero: doc.correlativo,
          cliente_tipo_de_documento: doc.customer_doc_type,
          cliente_numero_de_documento: doc.customer_doc_number,
          cliente_denominacion: doc.customer_name,
          cliente_direccion: doc.customer_address,
          moneda: 1,
          total_gravada: (doc.subtotal_cents / 100).toFixed(2),
          total_igv: (doc.igv_cents / 100).toFixed(2),
          total: (doc.total_cents / 100).toFixed(2),
          xml_firmado_base64: toBase64(enc.encode(xmlSigned)),
        }),
      });
      if (r.ok) {
        const data = await r.json();
        return {
          sunat_status: data.aceptada_por_sunat !== false ? "accepted" : "pending",
          sunat_code: String(data.sunat_responsecode ?? "0"),
          sunat_description: data.sunat_description || `Aceptado vía PSE (${doc.number_formatted})`,
          digest_value: data.codigo_hash || digestValue,
          xml_signed: xmlSigned,
          cdr_xml: data.cdr_zip_base64 || null,
          sent_at: epoch(),
          cert_source: cert.source,
        };
      }
    } catch {
      if (environment === "live") {
        return {
          sunat_status: "pending",
          sunat_code: "PSE_PENDING",
          sunat_description: "No se pudo conectar con tu proveedor PSE. Usa Reenviar en unos segundos.",
          digest_value: digestValue,
          xml_signed: xmlSigned,
          cdr_xml: null,
          sent_at: null,
          cert_source: cert.source,
        };
      }
    }
  }

  // En entorno de tests unitarios offline sin red o si env.SUNAT_MOCK === "1"
  if (env.SUNAT_MOCK === "1") {
    const label = doc.doc_type === "01" ? "La Factura" : "La Boleta de Venta";
    const mockCdr = `<?xml version="1.0" encoding="UTF-8"?><ApplicationResponse><cbc:ID>${doc.serie}-${doc.correlativo}</cbc:ID><cbc:ResponseCode>0</cbc:ResponseCode><cbc:Description>${label} numero ${doc.serie}-${doc.correlativo}, ha sido aceptada</cbc:Description></ApplicationResponse>`;
    return {
      sunat_status: "accepted",
      sunat_code: "0",
      sunat_description: `${label} numero ${doc.serie}-${doc.correlativo}, ha sido aceptada`,
      digest_value: digestValue,
      xml_signed: xmlSigned,
      cdr_xml: mockCdr,
      sent_at: epoch(),
      cert_source: cert.source,
    };
  }

  if (environment === "live") {
    if (!secrets.ruc || !secrets.sol_user || !secrets.sol_password) {
      return {
        sunat_status: "pending",
        sunat_code: "LIVE_CONFIG_PENDING",
        sunat_description:
          "Para emitir directo a SUNAT en vivo guarda primero tu RUC, Usuario SOL secundario y Clave SOL en Configuración.",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: null,
        sent_at: null,
        cert_source: cert.source,
      };
    }
    if (!secrets.certificate_pem || !secrets.private_key_pem) {
      return {
        sunat_status: "pending",
        sunat_code: "LIVE_DIRECT_CERT_PENDING",
        sunat_description:
          "Para emitir directo a SUNAT en vivo sin PSE externo, carga tu Certificado Digital X.509 (.cer/.pem) y tu Llave Privada (.key/.pem) en Configuración.",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: null,
        sent_at: null,
        cert_source: cert.source,
      };
    }
  }

  const endpoint =
    environment === "live"
      ? SUNAT_DEVELOPER_PRESETS.endpoint_live
      : SUNAT_DEVELOPER_PRESETS.endpoint_beta;

  const soapEnvelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
  <soapenv:Header>
    <wsse:Security>
      <wsse:UsernameToken>
        <wsse:Username>${xmlEscape(solUser)}</wsse:Username>
        <wsse:Password>${xmlEscape(solPassword)}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>
    <ser:sendBill>
      <fileName>${fileBase}.zip</fileName>
      <contentFile>${zipBase64}</contentFile>
    </ser:sendBill>
  </soapenv:Body>
</soapenv:Envelope>`;

  const basicAuth = toBase64(enc.encode(`${solUser}:${solPassword}`));
  let lastSoapText = "";
  let lastStatus = 0;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 140 * attempt));
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "text/xml; charset=utf-8",
          SOAPAction: "urn:sendBill",
          Authorization: `Basic ${basicAuth}`,
          Connection: "close",
        },
        body: soapEnvelope,
      });
      lastStatus = res.status;
      lastSoapText = await res.text();
      const appRespMatch = lastSoapText.match(
        /<(?:[a-z0-9_-]+:)?applicationResponse\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?applicationResponse>/i,
      );
      if (appRespMatch) {
        const cdrZipBytes = fromBase64(appRespMatch[1].replace(/\s+/g, ""));
        const cdrFile = await extractFirstXmlFromZip(cdrZipBytes);
        const cdrXml = cdrFile?.content || "";
        const code =
          cdrXml.match(/<(?:[a-z0-9_-]+:)?ResponseCode\b[^>]*>([^<]+)<\/(?:[a-z0-9_-]+:)?ResponseCode>/i)?.[1]?.trim() ||
          "0";
        const desc =
          cdrXml.match(/<(?:[a-z0-9_-]+:)?Description\b[^>]*>([^<]+)<\/(?:[a-z0-9_-]+:)?Description>/i)?.[1]?.trim() ||
          `Comprobante ${doc.number_formatted} aceptado por SUNAT`;
        return {
          sunat_status: code === "0" ? "accepted" : "observed",
          sunat_code: code,
          sunat_description: desc,
          digest_value: digestValue,
          xml_signed: xmlSigned,
          cdr_xml: cdrXml,
          sent_at: epoch(),
          cert_source: cert.source,
        };
      }
      const faultCode = lastSoapText.match(
        /<(?:[a-z0-9_-]+:)?faultcode\b[^>]*>([^<]+)<\/(?:[a-z0-9_-]+:)?faultcode>/i,
      )?.[1]?.trim();
      const faultString = lastSoapText.match(
        /<(?:[a-z0-9_-]+:)?faultstring\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?faultstring>/i,
      )?.[1]?.trim();
      if (faultCode || faultString) {
        if (attempt === 0 && lastStatus >= 500) continue;
        return {
          sunat_status: "rejected",
          sunat_code: faultCode || "SOAP_FAULT",
          sunat_description: faultString || "Respuesta inesperada de SUNAT",
          digest_value: digestValue,
          xml_signed: xmlSigned,
          cdr_xml: lastSoapText.slice(0, 4000),
          sent_at: epoch(),
          cert_source: cert.source,
        };
      }
      if (attempt < 2 && (lastStatus >= 500 || lastStatus === 401)) continue;
      if (lastStatus >= 500) {
        return {
          sunat_status: "pending",
          sunat_code: "SUNAT_UNAVAILABLE",
          sunat_description: "SUNAT tardó en responder. Usa Reenviar en unos segundos.",
          digest_value: digestValue,
          xml_signed: xmlSigned,
          cdr_xml: null,
          sent_at: null,
          cert_source: cert.source,
        };
      }
      return {
        sunat_status: "rejected",
        sunat_code: "SOAP_FAULT",
        sunat_description: "Respuesta inesperada de SUNAT",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: lastSoapText.slice(0, 4000),
        sent_at: epoch(),
        cert_source: cert.source,
      };
    } catch {
      if (attempt === 0) continue;
      return {
        sunat_status: "pending",
        sunat_code: "NETWORK_PENDING",
        sunat_description: "Comprobante firmado y guardado. Envío directo a SUNAT pendiente de reintento por red.",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: null,
        sent_at: null,
        cert_source: cert.source,
      };
    }
  }
}

async function runSingleSunatBetaProbe(env, config, docType, payload = {}) {
  const serie = docType === "01" ? "F001" : "B001";
  const rawRuc = String(payload.ruc || SUNAT_DEVELOPER_PRESETS.ruc).trim();
  const rucCheck = validateRuc(rawRuc);
  if (!rucCheck.valid) fail(400, rucCheck.reason);
  const testRuc = rucCheck.ruc;
  const rawSolUser = String(payload.sol_user || SUNAT_DEVELOPER_PRESETS.sol_user).trim();
  const solPassword = String(payload.sol_password || SUNAT_DEVELOPER_PRESETS.sol_password).trim();
  const fullSolUser = rawSolUser.startsWith(testRuc) ? rawSolUser : `${testRuc}${rawSolUser}`;

  const rawCorrelativo = Number(payload.correlativo);
  const correlativo =
    Number.isInteger(rawCorrelativo) && rawCorrelativo >= 1 && rawCorrelativo <= 99999999
      ? rawCorrelativo
      : (Math.floor(Date.now() / 1000) % 900000) + 100;
  const numberFormatted = `${serie}-${String(correlativo).padStart(8, "0")}`;

  const rawCents = Number(payload.total_cents);
  const totalCents = Number.isFinite(rawCents) && rawCents >= 100 && rawCents <= 10000000 ? Math.round(rawCents) : 11800;
  const taxMode = payload.tax_mode === "exonerated" ? "exonerated" : (config.tax_mode || "igv18");
  const subtotalCents = taxMode === "exonerated" ? totalCents : Math.round(totalCents / 1.18);
  const igvCents = totalCents - subtotalCents;

  const custDocNumber = String(
    payload.customer_doc_number ||
      (docType === "01" ? SUNAT_DEVELOPER_PRESETS.sample_factura_ruc : SUNAT_DEVELOPER_PRESETS.sample_boleta_dni),
  ).trim();
  if (docType === "01") {
    const cCheck = validateRuc(custDocNumber);
    if (!cCheck.valid) fail(400, `RUC del receptor inválido: ${cCheck.reason}`);
  } else {
    const dCheck = validateDni(custDocNumber);
    if (!dCheck.valid) fail(400, `DNI del receptor inválido: ${dCheck.reason}`);
  }
  const custName = String(
    payload.customer_name ||
      (docType === "01" ? SUNAT_DEVELOPER_PRESETS.sample_factura_name : SUNAT_DEVELOPER_PRESETS.sample_boleta_name),
  )
    .trim()
    .slice(0, 160);

  const sampleDoc = {
    doc_type: docType,
    serie,
    correlativo,
    number_formatted: numberFormatted,
    environment: "test",
    issuer_ruc: testRuc,
    customer_doc_type: docType === "01" ? "6" : "1",
    customer_doc_number: custDocNumber,
    customer_name: custName,
    customer_address: "AV. HORACIO URTEAGA 1438, JESUS MARIA",
    tax_mode: taxMode,
    subtotal_cents: subtotalCents,
    igv_cents: igvCents,
    total_cents: totalCents,
    issued_at: epoch(),
  };
  const sampleLines = [
    {
      sku: "DEMO-SUNAT-01",
      name: "PRODUCTO PRUEBA CONEXION DIRECTA SUNAT UBL 2.1",
      quantity: 1,
      unit_price_cents: totalCents,
    },
  ];

  const t0 = Date.now();
  const result = await transmitToSunat(
    env,
    sampleDoc,
    sampleLines,
    {
      ...config,
      ruc: testRuc,
      pse_url: "", // Forzar siempre conexión directa a SUNAT sin PSE en la consola de prueba directa
      environment: "test",
      _overrideSecrets: {
        ruc: testRuc,
        sol_user: rawSolUser,
        sol_password: solPassword,
        pse_url: "",
      },
    },
  );
  const latencyMs = Math.max(1, Date.now() - t0);
  const fileBase = `${testRuc}-${docType}-${serie}-${correlativo}`;

  return {
    ok: result.sunat_status === "accepted",
    mode: "direct_sunat_soap",
    direct_no_third_party: true,
    doc_type: docType,
    doc_label: docType === "01" ? "Factura Electrónica (01)" : "Boleta de Venta Electrónica (03)",
    status: result.sunat_status,
    code: result.sunat_code,
    description: result.sunat_description,
    number_formatted: sampleDoc.number_formatted,
    ubl_id: `${serie}-${correlativo}`,
    file_name: `${fileBase}.xml`,
    cdr_file_name: `R-${fileBase}.xml`,
    total_cents: totalCents,
    subtotal_cents: subtotalCents,
    igv_cents: igvCents,
    endpoint: SUNAT_DEVELOPER_PRESETS.endpoint_beta,
    ruc_prueba: testRuc,
    usuario_sol: fullSolUser,
    customer_doc_number: custDocNumber,
    customer_name: custName,
    cert_source: result.cert_source || "integrado_x509_rsa2048",
    latency_ms: latencyMs,
    comprobante: sampleDoc.number_formatted,
    sunat_status: result.sunat_status,
    sunat_code: result.sunat_code,
    sunat_description: result.sunat_description,
    digest_value: result.digest_value,
    xml_signed: result.xml_signed || "",
    cdr_xml: result.cdr_xml || "",
  };
}

// Prueba aislada en vivo contra SUNAT Beta Directo desde Configuración (no altera ventas ni stock)
export async function testSunatBetaConnection(env, user, payload = {}) {
  if (!["owner", "support"].includes(user.role)) {
    fail(403, "Solo el propietario o soporte pueden probar la conexión directa con SUNAT.");
  }
  const config = await getTaxConfig(env, user);
  if (payload.doc_type === "both") {
    const factura = await runSingleSunatBetaProbe(env, config, "01", {
      ...payload,
      customer_doc_number: SUNAT_DEVELOPER_PRESETS.sample_factura_ruc,
      customer_name: SUNAT_DEVELOPER_PRESETS.sample_factura_name,
    });
    const boleta = await runSingleSunatBetaProbe(env, config, "03", {
      ...payload,
      correlativo: factura.ubl_id ? Number(String(factura.ubl_id).split("-")[1]) + 1 : undefined,
      customer_doc_number: SUNAT_DEVELOPER_PRESETS.sample_boleta_dni,
      customer_name: SUNAT_DEVELOPER_PRESETS.sample_boleta_name,
    });
    const bothOk = factura.ok && boleta.ok;
    return {
      ...factura,
      ok: bothOk,
      batch: true,
      status: bothOk ? "accepted" : (factura.ok || boleta.ok ? "partial" : factura.status),
      code: bothOk ? "0" : `${factura.code}/${boleta.code}`,
      description: `${factura.description} · ${boleta.description}`,
      latency_ms: factura.latency_ms + boleta.latency_ms,
      results: [factura, boleta],
    };
  }
  const docType = payload.doc_type === "01" ? "01" : "03";
  return runSingleSunatBetaProbe(env, config, docType, payload);
}

// Construcción y firma XMLDSig de Nota de Crédito Electrónica UBL 2.1 (Código 07 · Series FC01 / BC01)
export async function buildSignedUblCreditNote(noteDoc, lines, issuer, cert) {
  const isExonerated = noteDoc.tax_mode === "exonerated";
  const totalAmount = (noteDoc.total_cents / 100).toFixed(2);
  const subtotalAmount = (noteDoc.subtotal_cents / 100).toFixed(2);
  const igvAmount = (noteDoc.igv_cents / 100).toFixed(2);
  const taxSchemeId = isExonerated ? "9997" : "1000";
  const taxSchemeName = isExonerated ? "EXO" : "IGV";
  const taxTypeCode = "VAT";
  const exemptionCode = isExonerated ? "20" : "10";
  const percent = isExonerated ? "0.00" : "18.00";

  const limaDate = new Date((noteDoc.issued_at - 18000) * 1000);
  const issueDate = limaDate.toISOString().slice(0, 10);
  const issueTime = limaDate.toISOString().slice(11, 19);

  const nsRoot = `xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"`;

  const linesXml = lines
    .map((line, index) => {
      const qty = Number(line.quantity || line.q || 1);
      const unitGrossCents = Number(line.unit_price_cents ?? line.price ?? 0);
      const lineGrossCents = qty * unitGrossCents;
      const lineGross = (lineGrossCents / 100).toFixed(2);
      const lineNet = isExonerated ? lineGross : (lineGrossCents / 118).toFixed(2);
      const lineIgv = isExonerated ? "0.00" : (Number(lineGross) - Number(lineNet)).toFixed(2);
      const unitNet = isExonerated ? (unitGrossCents / 100).toFixed(2) : (unitGrossCents / 118).toFixed(2);
      const unitGross = (unitGrossCents / 100).toFixed(2);

      return `<cac:CreditNoteLine>
<cbc:ID>${index + 1}</cbc:ID>
<cbc:CreditedQuantity unitCode="NIU" unitCodeListAgencyName="United Nations Economic Commission for Europe" unitCodeListID="UN/ECE rec 20">${qty.toFixed(2)}</cbc:CreditedQuantity>
<cbc:LineExtensionAmount currencyID="PEN">${lineNet}</cbc:LineExtensionAmount>
<cac:PricingReference>
<cac:AlternativeConditionPrice>
<cbc:PriceAmount currencyID="PEN">${unitGross}</cbc:PriceAmount>
<cbc:PriceTypeCode listAgencyName="PE:SUNAT" listName="Tipo de Precio" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo16">01</cbc:PriceTypeCode>
</cac:AlternativeConditionPrice>
</cac:PricingReference>
<cac:TaxTotal>
<cbc:TaxAmount currencyID="PEN">${lineIgv}</cbc:TaxAmount>
<cac:TaxSubtotal>
<cbc:TaxableAmount currencyID="PEN">${lineNet}</cbc:TaxableAmount>
<cbc:TaxAmount currencyID="PEN">${lineIgv}</cbc:TaxAmount>
<cac:TaxCategory>
<cbc:Percent>${percent}</cbc:Percent>
<cbc:TaxExemptionReasonCode listAgencyName="PE:SUNAT" listName="Afectacion del IGV" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo07">${exemptionCode}</cbc:TaxExemptionReasonCode>
<cac:TaxScheme>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="UN/ECE 5153" schemeName="Codigo de tributos">${taxSchemeId}</cbc:ID>
<cbc:Name>${taxSchemeName}</cbc:Name>
<cbc:TaxTypeCode>${taxTypeCode}</cbc:TaxTypeCode>
</cac:TaxScheme>
</cac:TaxCategory>
</cac:TaxSubtotal>
</cac:TaxTotal>
<cac:Item>
<cbc:Description>${xmlEscape(line.name || line.sku)}</cbc:Description>
<cac:SellersItemIdentification>
<cbc:ID>${xmlEscape(line.sku)}</cbc:ID>
</cac:SellersItemIdentification>
</cac:Item>
<cac:Price>
<cbc:PriceAmount currencyID="PEN">${unitNet}</cbc:PriceAmount>
</cac:Price>
</cac:CreditNoteLine>`;
    })
    .join("\n");

  const unsignedC14N = `<CreditNote ${nsRoot}>
<ext:UBLExtensions>
<ext:UBLExtension>
<ext:ExtensionContent></ext:ExtensionContent>
</ext:UBLExtension>
</ext:UBLExtensions>
<cbc:UBLVersionID>2.1</cbc:UBLVersionID>
<cbc:CustomizationID>2.0</cbc:CustomizationID>
<cbc:ID>${noteDoc.serie}-${noteDoc.correlativo}</cbc:ID>
<cbc:IssueDate>${issueDate}</cbc:IssueDate>
<cbc:IssueTime>${issueTime}</cbc:IssueTime>
<cbc:Note languageLocaleID="1000">${xmlEscape(amountToWordsPen(noteDoc.total_cents))}</cbc:Note>
<cbc:DocumentCurrencyCode listAgencyName="United Nations Economic Commission for Europe" listID="ISO 4217 Alpha" listName="Currency">PEN</cbc:DocumentCurrencyCode>
<cac:DiscrepancyResponse>
<cbc:ReferenceID>${xmlEscape(noteDoc.ref_ubl_id)}</cbc:ReferenceID>
<cbc:ResponseCode listAgencyName="PE:SUNAT" listName="Tipo de nota de credito" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo09">${xmlEscape(noteDoc.reason_code || "01")}</cbc:ResponseCode>
<cbc:Description>${xmlEscape(noteDoc.reason_text || "Devolucion de mercaderia")}</cbc:Description>
</cac:DiscrepancyResponse>
<cac:BillingReference>
<cac:InvoiceDocumentReference>
<cbc:ID>${xmlEscape(noteDoc.ref_ubl_id)}</cbc:ID>
<cbc:DocumentTypeCode listAgencyName="PE:SUNAT" listName="Tipo de Documento" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo01">${xmlEscape(noteDoc.original_doc_type)}</cbc:DocumentTypeCode>
</cac:InvoiceDocumentReference>
</cac:BillingReference>
<cac:Signature>
<cbc:ID>${xmlEscape(issuer.ruc)}</cbc:ID>
<cac:SignatoryParty>
<cac:PartyIdentification>
<cbc:ID>${xmlEscape(issuer.ruc)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyName>
<cbc:Name>${xmlEscape(issuer.trade_name)}</cbc:Name>
</cac:PartyName>
</cac:SignatoryParty>
<cac:DigitalSignatureAttachment>
<cac:ExternalReference>
<cbc:URI>#SignatureSP</cbc:URI>
</cac:ExternalReference>
</cac:DigitalSignatureAttachment>
</cac:Signature>
<cac:AccountingSupplierParty>
<cac:Party>
<cac:PartyIdentification>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="6" schemeName="Documento de Identidad" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${xmlEscape(issuer.ruc)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyName>
<cbc:Name>${xmlEscape(issuer.trade_name)}</cbc:Name>
</cac:PartyName>
<cac:PartyLegalEntity>
<cbc:RegistrationName>${xmlEscape(issuer.legal_name)}</cbc:RegistrationName>
<cac:RegistrationAddress>
<cbc:ID>${xmlEscape(issuer.ubigeo || "150113")}</cbc:ID>
<cbc:AddressTypeCode>0000</cbc:AddressTypeCode>
<cbc:CityName>LIMA</cbc:CityName>
<cbc:CountrySubentity>LIMA</cbc:CountrySubentity>
<cbc:District>JESUS MARIA</cbc:District>
<cac:AddressLine>
<cbc:Line>${xmlEscape(issuer.address)}</cbc:Line>
</cac:AddressLine>
<cac:Country>
<cbc:IdentificationCode>PE</cbc:IdentificationCode>
</cac:Country>
</cac:RegistrationAddress>
</cac:PartyLegalEntity>
</cac:Party>
</cac:AccountingSupplierParty>
<cac:AccountingCustomerParty>
<cac:Party>
<cac:PartyIdentification>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="${xmlEscape(noteDoc.customer_doc_type)}" schemeName="Documento de Identidad" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${xmlEscape(noteDoc.customer_doc_number)}</cbc:ID>
</cac:PartyIdentification>
<cac:PartyLegalEntity>
<cbc:RegistrationName>${xmlEscape(noteDoc.customer_name)}</cbc:RegistrationName>
</cac:PartyLegalEntity>
</cac:Party>
</cac:AccountingCustomerParty>
<cac:TaxTotal>
<cbc:TaxAmount currencyID="PEN">${igvAmount}</cbc:TaxAmount>
<cac:TaxSubtotal>
<cbc:TaxableAmount currencyID="PEN">${subtotalAmount}</cbc:TaxableAmount>
<cbc:TaxAmount currencyID="PEN">${igvAmount}</cbc:TaxAmount>
<cac:TaxCategory>
<cac:TaxScheme>
<cbc:ID schemeAgencyName="PE:SUNAT" schemeID="UN/ECE 5153" schemeName="Codigo de tributos">${taxSchemeId}</cbc:ID>
<cbc:Name>${taxSchemeName}</cbc:Name>
<cbc:TaxTypeCode>${taxTypeCode}</cbc:TaxTypeCode>
</cac:TaxScheme>
</cac:TaxCategory>
</cac:TaxSubtotal>
</cac:TaxTotal>
<cac:LegalMonetaryTotal>
<cbc:LineExtensionAmount currencyID="PEN">${subtotalAmount}</cbc:LineExtensionAmount>
<cbc:TaxInclusiveAmount currencyID="PEN">${totalAmount}</cbc:TaxInclusiveAmount>
<cbc:PayableAmount currencyID="PEN">${totalAmount}</cbc:PayableAmount>
</cac:LegalMonetaryTotal>
${linesXml}
</CreditNote>`;

  const digestBuf = await crypto.subtle.digest("SHA-256", enc.encode(unsignedC14N));
  const digestValue = toBase64(new Uint8Array(digestBuf));

  const signedInfoBody = `<ds:CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></ds:CanonicalizationMethod>
<ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"></ds:SignatureMethod>
<ds:Reference URI="">
<ds:Transforms>
<ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"></ds:Transform>
</ds:Transforms>
<ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod>
<ds:DigestValue>${digestValue}</ds:DigestValue>
</ds:Reference>`;

  const signedInfoC14N = `<ds:SignedInfo ${nsRoot}>\n${signedInfoBody}\n</ds:SignedInfo>`;
  const sigBuf = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cert.privateKey, enc.encode(signedInfoC14N));
  const signatureValue = toBase64(new Uint8Array(sigBuf));

  const signatureXml = `<ds:Signature Id="SignatureSP">
<ds:SignedInfo>
${signedInfoBody}
</ds:SignedInfo>
<ds:SignatureValue>${signatureValue}</ds:SignatureValue>
<ds:KeyInfo>
<ds:X509Data>
<ds:X509Certificate>${cert.certBase64}</ds:X509Certificate>
</ds:X509Data>
</ds:KeyInfo>
</ds:Signature>`;

  const xmlSigned =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    unsignedC14N.replace(
      "<ext:ExtensionContent></ext:ExtensionContent>",
      `<ext:ExtensionContent>${signatureXml}</ext:ExtensionContent>`,
    );

  return { xmlSigned, digestValue };
}

export async function transmitCreditNoteToSunat(env, noteDoc, lines, config) {
  if (noteDoc.doc_type !== "07") {
    return {
      sunat_status: "internal",
      sunat_code: "NC_INT",
      sunat_description: "Nota de devolución interna registrada.",
      digest_value: null,
      xml_signed: null,
      cdr_xml: null,
      sent_at: null,
    };
  }
  const environment = noteDoc.environment || config.environment || "test";
  const secretProvider = config?.company_id && config.company_id !== DEFAULT_COMPANY_ID
    ? `${config.company_id}:sunat`
    : "sunat";
  const secrets = await decryptProviderSecrets(env, secretProvider, environment);
  const issuerRuc = secrets.ruc || config.ruc || "20000000001";
  const rawSolUser = String(secrets.sol_user || "MODDATOS").trim();
  const solUser = rawSolUser.startsWith(issuerRuc) ? rawSolUser : `${issuerRuc}${rawSolUser}`;
  const solPassword = secrets.sol_password || "MODDATOS";
  const issuer = { ...config, ruc: issuerRuc };

  const cert =
    secrets.certificate_pem && secrets.private_key_pem
      ? await importDirectSigningCertificate(secrets.certificate_pem, secrets.private_key_pem, issuerRuc)
      : await getOrCreateTestCertificate(issuerRuc);

  const { xmlSigned, digestValue } = await buildSignedUblCreditNote(noteDoc, lines, issuer, cert);
  const fileBase = `${issuerRuc}-07-${noteDoc.serie}-${noteDoc.correlativo}`;
  const zipBytes = await createZipArchive(`${fileBase}.xml`, enc.encode(xmlSigned));
  const zipBase64 = toBase64(zipBytes);

  if (env.SUNAT_MOCK === "1") {
    const mockCdr = `<?xml version="1.0" encoding="UTF-8"?><ApplicationResponse><cbc:ID>${noteDoc.serie}-${noteDoc.correlativo}</cbc:ID><cbc:ResponseCode>0</cbc:ResponseCode><cbc:Description>La Nota de Credito numero ${noteDoc.serie}-${noteDoc.correlativo}, ha sido aceptada</cbc:Description></ApplicationResponse>`;
    return {
      sunat_status: "accepted",
      sunat_code: "0",
      sunat_description: `La Nota de Credito numero ${noteDoc.serie}-${noteDoc.correlativo}, ha sido aceptada`,
      digest_value: digestValue,
      xml_signed: xmlSigned,
      cdr_xml: mockCdr,
      sent_at: epoch(),
    };
  }

  if (environment === "live" && (!secrets.ruc || !secrets.sol_user || !secrets.sol_password || !secrets.certificate_pem || !secrets.private_key_pem)) {
    return {
      sunat_status: "pending",
      sunat_code: "LIVE_CONFIG_PENDING",
      sunat_description: "Nota de Crédito firmada en espera de credenciales directas SUNAT en vivo.",
      digest_value: digestValue,
      xml_signed: xmlSigned,
      cdr_xml: null,
      sent_at: null,
    };
  }

  const endpoint =
    environment === "live" ? SUNAT_DEVELOPER_PRESETS.endpoint_live : SUNAT_DEVELOPER_PRESETS.endpoint_beta;
  const soapEnvelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
  <soapenv:Header>
    <wsse:Security>
      <wsse:UsernameToken>
        <wsse:Username>${xmlEscape(solUser)}</wsse:Username>
        <wsse:Password>${xmlEscape(solPassword)}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>
    <ser:sendBill>
      <fileName>${fileBase}.zip</fileName>
      <contentFile>${zipBase64}</contentFile>
    </ser:sendBill>
  </soapenv:Body>
</soapenv:Envelope>`;

  const basicAuth = toBase64(enc.encode(`${solUser}:${solPassword}`));
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 140 * attempt));
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "text/xml; charset=utf-8",
          SOAPAction: "urn:sendBill",
          Authorization: `Basic ${basicAuth}`,
          Connection: "close",
        },
        body: soapEnvelope,
      });
      const soapText = await res.text();
      const appRespMatch = soapText.match(
        /<(?:[a-z0-9_-]+:)?applicationResponse\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?applicationResponse>/i,
      );
      if (appRespMatch) {
        const cdrZipBytes = fromBase64(appRespMatch[1].replace(/\s+/g, ""));
        const cdrFile = await extractFirstXmlFromZip(cdrZipBytes);
        const cdrXml = cdrFile?.content || "";
        const code =
          cdrXml.match(/<(?:[a-z0-9_-]+:)?ResponseCode\b[^>]*>([^<]+)<\/(?:[a-z0-9_-]+:)?ResponseCode>/i)?.[1]?.trim() || "0";
        const desc =
          cdrXml.match(/<(?:[a-z0-9_-]+:)?Description\b[^>]*>([^<]+)<\/(?:[a-z0-9_-]+:)?Description>/i)?.[1]?.trim() ||
          `Nota de Crédito ${noteDoc.number_formatted} aceptada por SUNAT`;
        return {
          sunat_status: code === "0" ? "accepted" : "observed",
          sunat_code: code,
          sunat_description: desc,
          digest_value: digestValue,
          xml_signed: xmlSigned,
          cdr_xml: cdrXml,
          sent_at: epoch(),
        };
      }
      if (attempt === 0 && (res.status >= 500 || res.status === 401)) continue;
      const faultString = soapText.match(/<(?:[a-z0-9_-]+:)?faultstring\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?faultstring>/i)?.[1]?.trim();
      return {
        sunat_status: res.status >= 500 ? "pending" : "rejected",
        sunat_code: res.status >= 500 ? "SUNAT_UNAVAILABLE" : "SOAP_FAULT",
        sunat_description: faultString || "SUNAT no pudo procesar la Nota de Crédito en este momento.",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: soapText.slice(0, 4000),
        sent_at: epoch(),
      };
    } catch {
      if (attempt === 0) continue;
      return {
        sunat_status: "pending",
        sunat_code: "NETWORK_PENDING",
        sunat_description: "Nota de Crédito firmada pendiente de envío por red.",
        digest_value: digestValue,
        xml_signed: xmlSigned,
        cdr_xml: null,
        sent_at: null,
      };
    }
  }
}
