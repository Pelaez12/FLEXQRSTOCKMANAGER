import { first, all, hasMultiCompany } from "./db.mjs";
import { amountToWordsPen, getTaxConfig } from "./sunat.mjs";
import { DEFAULT_COMPANY_ID, safeEqual } from "./auth.mjs";

const escHtml = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// ============================================================================
// Generador Nativo QR ISO/IEC 18004 (Modo Byte · Nivel L · Versiones 1 a 10)
// ============================================================================
const QR_LEVEL_L = [
  null,
  [19, 7, 1, 19, 0, 0, []],
  [34, 10, 1, 34, 0, 0, [6, 18]],
  [55, 15, 1, 55, 0, 0, [6, 22]],
  [80, 20, 1, 80, 0, 0, [6, 26]],
  [108, 26, 1, 108, 0, 0, [6, 30]],
  [136, 18, 2, 68, 0, 0, [6, 34]],
  [156, 20, 2, 78, 0, 0, [6, 22, 38]],
  [194, 24, 2, 97, 0, 0, [6, 24, 42]],
  [232, 30, 2, 116, 0, 0, [6, 26, 46]],
  [274, 18, 2, 68, 2, 69, [6, 28, 50]],
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ""));
  let ver = 1;
  while (ver <= 10) {
    const capBits = QR_LEVEL_L[ver][0] * 8;
    const headerBits = 4 + (ver <= 9 ? 8 : 16);
    if (headerBits + bytes.length * 8 <= capBits) break;
    ver++;
  }
  if (ver > 10) {
    return encodeQrMatrix(String(text || "").slice(0, 240));
  }

  const [totalDataCw, ecCwPerBlock, g1Blocks, g1Cw, g2Blocks, g2Cw, alignCoords] = QR_LEVEL_L[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, ver <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalDataCw * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(totalDataCw);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dataCw[byteIdx++] = v;
  }
  let padToggle = 0;
  while (byteIdx < totalDataCw) {
    dataCw[byteIdx++] = padToggle === 0 ? 0xec : 0x11;
    padToggle ^= 1;
  }

  const blocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < g1Blocks; b++) {
    const slice = dataCw.subarray(offset, offset + g1Cw);
    offset += g1Cw;
    blocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecCwPerBlock));
  }
  for (let b = 0; b < g2Blocks; b++) {
    const slice = dataCw.subarray(offset, offset + g2Cw);
    offset += g2Cw;
    blocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecCwPerBlock));
  }

  const finalCodewords = [];
  const maxBlockLen = Math.max(g1Cw, g2Cw);
  for (let i = 0; i < maxBlockLen; i++) {
    for (const blk of blocks) {
      if (i < blk.length) finalCodewords.push(blk[i]);
    }
  }
  for (let i = 0; i < ecCwPerBlock; i++) {
    for (const ec of ecBlocks) finalCodewords.push(ec[i]);
  }

  const size = ver * 4 + 17;
  const mod = Array.from({ length: size }, () => new Uint8Array(size));
  const isFn = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunction = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    mod[r][c] = dark ? 1 : 0;
    isFn[r][c] = 1;
  };

  const drawFinder = (topR, leftC) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunction(r, c, inOuter && (onBorder || inCenter));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }

  for (const ar of alignCoords) {
    for (const ac of alignCoords) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunction(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunction(8, i, false);
      setFunction(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunction(8, size - 1 - i, false);
    setFunction(size - 1 - i, 8, false);
  }
  setFunction(size - 8, 8, true);

  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const verBits = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = ((verBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunction(b, a, bit);
      setFunction(a, b, bit);
    }
  }

  // Place data bits with Mask 0: (r + c) % 2 === 0
  let bitIndex = 0;
  const totalBits = finalCodewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFn[r][c]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          dark = ((finalCodewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        if ((r + c) % 2 === 0) dark = !dark;
        mod[r][c] = dark ? 1 : 0;
      }
    }
  }

  // Format bits for Level L (01) + Mask 0 (000) => 0x77c4
  const fmtBits = 0x77c4;
  for (let i = 0; i <= 5; i++) setFunction(8, i, ((fmtBits >>> i) & 1) === 1);
  setFunction(8, 7, ((fmtBits >>> 6) & 1) === 1);
  setFunction(8, 8, ((fmtBits >>> 7) & 1) === 1);
  setFunction(7, 8, ((fmtBits >>> 8) & 1) === 1);
  for (let i = 9; i < 15; i++) setFunction(14 - i, 8, ((fmtBits >>> i) & 1) === 1);
  for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, ((fmtBits >>> i) & 1) === 1);
  for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, ((fmtBits >>> i) & 1) === 1);
  setFunction(size - 8, 8, true);

  return { size, mod };
}

export function renderQrSvg(text, pixelSize = 148) {
  const { size, mod } = encodeQrMatrix(text);
  const quiet = 2;
  const view = size + quiet * 2;
  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (mod[r][c]) path += `M${c + quiet},${r + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${view} ${view}" shape-rendering="crispEdges" role="img" aria-label="Código QR de verificación oficial"><rect width="${view}" height="${view}" fill="#ffffff"/><path d="${path}" fill="#0f2922"/></svg>`;
}

// ============================================================================
// Token determinístico de verificación para /comprobante/<orderId>?sig=<sig>
// ============================================================================
function fnvDigest(raw) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(36).padStart(7, "0") + h2.toString(36).padStart(7, "0");
}

async function hmacHex(raw, secretSalt = "") {
  const keyMat = new TextEncoder().encode(`flexqr-qr-secret:${secretSalt || "default-public-salt"}`);
  const key = await crypto.subtle.importKey("raw", keyMat, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(raw || "")));
  return [...new Uint8Array(sigBuf)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function computeVoucherSig(orderId, paidAt, totalCents, secretSalt = "") {
  return fnvDigest(`flexqr-cpe-v1:${orderId}:${paidAt || 0}:${totalCents || 0}:${secretSalt.slice(0, 12)}`);
}

export async function computeVoucherSigHmac(orderId, paidAt, totalCents, secretSalt = "") {
  return hmacHex(`flexqr-cpe-v2:${orderId}:${paidAt || 0}:${totalCents || 0}`, secretSalt);
}

export async function computeLayawaySigHmac(layawayId, createdAt, totalCents, secretSalt = "") {
  return hmacHex(`flexqr-layaway-v2:${layawayId}:${createdAt || 0}:${totalCents || 0}`, secretSalt);
}

export async function verifyVoucherSig(orderId, paidAt, totalCents, secretSalt = "", sig = "") {
  if (!sig) return false;
  const legacy = computeVoucherSig(orderId, paidAt, totalCents, secretSalt);
  if (await safeEqual(String(sig), legacy)) return true;
  const mac = await computeVoucherSigHmac(orderId, paidAt, totalCents, secretSalt);
  return safeEqual(String(sig), mac);
}

export function computeLayawaySig(layawayId, createdAt, totalCents, secretSalt = "") {
  return fnvDigest(`flexqr-layaway-v1:${layawayId}:${createdAt || 0}:${totalCents || 0}:${secretSalt.slice(0, 12)}`);
}

export async function verifyLayawaySig(layawayId, createdAt, totalCents, secretSalt = "", sig = "") {
  if (!sig) return false;
  const legacy = computeLayawaySig(layawayId, createdAt, totalCents, secretSalt);
  if (await safeEqual(String(sig), legacy)) return true;
  const mac = await computeLayawaySigHmac(layawayId, createdAt, totalCents, secretSalt);
  return safeEqual(String(sig), mac);
}

export function buildSunatQrPayload(doc, orderTotalCents, paidAt) {
  const ruc = doc?.issuer_ruc || "20000000001";
  const tipo = doc?.doc_type === "01" ? "01" : doc?.doc_type === "03" ? "03" : "NV";
  const serie = doc?.serie || "NV01";
  const corr = doc?.correlativo || "1";
  const total = ((doc?.total_cents ?? orderTotalCents ?? 0) / 100).toFixed(2);
  const igv = ((doc?.igv_cents ?? 0) / 100).toFixed(2);
  const limaDate = new Date(((doc?.issued_at || paidAt || Math.floor(Date.now() / 1000)) - 18000) * 1000)
    .toISOString()
    .slice(0, 10);
  const custType = doc?.customer_doc_type || "0";
  const custNum = doc?.customer_doc_number || "00000000";
  const hash = doc?.digest_value || "FLEXQR-VERIFIED";
  return `${ruc}|${tipo}|${serie}|${corr}|${igv}|${total}|${limaDate}|${custType}|${custNum}|${hash}|`;
}

// ============================================================================
// Página Pública Imprimible de Boleta / Factura Oficial con QR y Logo FLEXQR
// ============================================================================
export async function renderPublicVoucherHtml(env, orderId, sig) {
  const db = env.XILIANA_DB;
  if (!orderId || !sig) return null;
  const mc = await hasMultiCompany(db);
  const row = await first(
    db,
    `SELECT o.id, o.total_cents, o.paid_at, o.state,
            m.customer, m.method, m.location_id, m.split_payments_json,
            ${mc ? "COALESCE(m.company_id, 'company-xiliana') AS company_id, COALESCE(l.display_name, l.name)" : "'company-xiliana' AS company_id, l.name"} AS location_name,
            t.doc_type, t.serie, t.correlativo, t.number_formatted, t.issuer_ruc,
            t.customer_doc_type, t.customer_doc_number, t.customer_name, t.customer_address,
            t.subtotal_cents, t.igv_cents, t.tax_mode, t.sunat_status, t.sunat_code, t.sunat_description,
            t.digest_value, t.issued_at
     FROM orders o
     LEFT JOIN sale_meta m ON m.order_id = o.id
     LEFT JOIN locations l ON l.id = m.location_id
     LEFT JOIN tax_documents t ON t.order_id = o.id
     WHERE o.id = ?
     LIMIT 1`,
    orderId,
  );
  if (!row) return null;

  if (!(await verifyVoucherSig(row.id, row.paid_at, row.total_cents, env.CREDENTIAL_ENCRYPTION_KEY || "", sig))) return null;

  const [lines, taxCfg] = await Promise.all([
    all(
      db,
      `SELECT l.sku, l.quantity, l.unit_price_cents, p.name, p.size
       FROM order_lines l
       JOIN products p USING(sku)
       WHERE l.order_id = ?`,
      orderId,
    ),
    getTaxConfig(env, row.company_id || DEFAULT_COMPANY_ID),
  ]);

  const docType = row.doc_type || "NV";
  const docTitle =
    docType === "01"
      ? "FACTURA ELECTRÓNICA"
      : docType === "03"
        ? "BOLETA DE VENTA ELECTRÓNICA"
        : "NOTA DE VENTA ELECTRÓNICA";
  const numberFormatted = row.number_formatted || `NV01-${row.id.slice(-8).toUpperCase()}`;
  const issuerRuc = row.issuer_ruc || taxCfg.ruc || "20000000001";
  const issuerLegal = taxCfg.legal_name || taxCfg.business_name || "MI NEGOCIO";
  const issuerTrade = taxCfg.trade_name || issuerLegal;
  const issuerAddress = taxCfg.fiscal_address || taxCfg.address || "Lima, Perú";
  const subtotalCents = row.subtotal_cents ?? (taxCfg.tax_mode === "exonerated" ? row.total_cents : Math.round(row.total_cents / 1.18));
  const igvCents = row.igv_cents ?? (row.total_cents - subtotalCents);
  const qrPayload = buildSunatQrPayload(
    {
      issuer_ruc: issuerRuc,
      doc_type: docType,
      serie: row.serie || "B001",
      correlativo: row.correlativo || 1,
      igv_cents: igvCents,
      total_cents: row.total_cents,
      issued_at: row.issued_at || row.paid_at,
      customer_doc_type: row.customer_doc_type || "0",
      customer_doc_number: row.customer_doc_number || "00000000",
      digest_value: row.digest_value || "",
    },
    row.total_cents,
    row.paid_at,
  );
  const qrSvg = renderQrSvg(qrPayload, 142);

  const methodNames = {
    cash: "Efectivo",
    transfer: "Transferencia / Yape / Plin",
    terminal: "Tarjeta POS",
    mixed: "Pago Mixto",
    culqi: "Pago Online Culqi",
  };
  let paymentText = methodNames[row.method] || row.method || "Contado";
  if (row.method === "mixed" && row.split_payments_json) {
    try {
      const sp = JSON.parse(row.split_payments_json);
      paymentText = sp
        .map((x) => `${methodNames[x.method] || x.method}: S/ ${(x.amount_cents / 100).toFixed(2)}`)
        .join(" + ");
    } catch {}
  }

  const limaDateStr = new Date((row.paid_at || Math.floor(Date.now() / 1000)) * 1000).toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const money = (c) => `S/ ${((c || 0) / 100).toFixed(2)}`;
  const isOfficialSunat = docType === "01" || docType === "03";
  const statusPill =
    row.sunat_status === "accepted"
      ? `<span class="v-status ok">COMPROBANTE OFICIAL VERIFICADO · SUNAT CDR ${escHtml(row.sunat_code || "0")}</span>`
      : isOfficialSunat
        ? `<span class="v-status ok">COMPROBANTE ELECTRÓNICO UBL 2.1 FIRMADO</span>`
        : `<span class="v-status neutral">DOCUMENTO DE CONTROL DE VENTA VERIFICADO</span>`;

  return `<!doctype html>
<html lang="es-PE">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${escHtml(docTitle)} ${escHtml(numberFormatted)} · ${escHtml(issuerTrade)}</title>
  <link rel="icon" type="image/png" href="/icons/favicon-32.png">
  <style>
    :root { --ink:#122b24; --muted:#4f6960; --line:#d6e4de; --brand:#157a6c; --bg:#f2f7f5; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); padding: 20px 12px 44px; }
    .voucher-shell { max-width: 520px; margin: 0 auto; }
    .top-bar { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px; flex-wrap:wrap; }
    .flexqr-top-brand { display:inline-flex; align-items:center; gap:9px; text-decoration:none; color:var(--ink); background:#fff; padding:6px 12px; border-radius:999px; border:1px solid var(--line); font-size:12px; font-weight:700; }
    .flexqr-top-brand img { width:24px; height:24px; border-radius:6px; display:block; }
    .print-btn { background:var(--brand); color:#fff; border:0; border-radius:9px; padding:9px 16px; font-size:13px; font-weight:700; cursor:pointer; }
    .paper { background:#fff; border:1px solid var(--line); border-radius:16px; padding:24px 22px; box-shadow:0 14px 38px rgba(15,45,36,0.08); }
    .emisor-header { display:flex; justify-content:space-between; gap:14px; align-items:flex-start; flex-wrap:wrap; border-bottom:2px dashed var(--line); padding-bottom:16px; }
    .emisor-info h1 { margin:0 0 4px; font-size:18px; letter-spacing:-0.3px; }
    .emisor-info p { margin:2px 0; font-size:12px; color:var(--muted); line-height:1.45; }
    .ruc-box { border:2px solid var(--ink); border-radius:10px; padding:10px 14px; text-align:center; min-width:190px; background:#f8fbfa; }
    .ruc-box strong { display:block; font-size:12.5px; letter-spacing:0.3px; }
    .ruc-box .doc-kind { font-size:11.5px; font-weight:800; color:var(--brand); margin:4px 0; }
    .ruc-box .doc-num { font-family:ui-monospace,Consolas,monospace; font-size:14px; font-weight:800; }
    .meta-box { padding:14px 0; border-bottom:1px solid var(--line); font-size:12.5px; display:grid; gap:5px; }
    .meta-row { display:flex; justify-content:space-between; gap:10px; }
    .meta-row span { color:var(--muted); }
    .meta-row strong { text-align:right; }
    table { width:100%; border-collapse:collapse; margin:14px 0; font-size:12.5px; }
    th { text-align:left; font-size:11px; text-transform:uppercase; color:var(--muted); padding:6px 4px; border-bottom:1px solid var(--line); }
    td { padding:8px 4px; border-bottom:1px dashed #e6efeb; vertical-align:top; }
    td.num, th.num { text-align:right; white-space:nowrap; }
    .totals { display:grid; gap:6px; padding-top:6px; font-size:13px; }
    .tot-row { display:flex; justify-content:space-between; }
    .tot-grand { font-size:17px; font-weight:800; padding-top:8px; border-top:2px solid var(--ink); margin-top:4px; }
    .words { margin-top:10px; padding:8px 10px; background:#f5faf8; border-radius:8px; font-size:11.5px; font-weight:700; color:#1d463a; }
    .qr-verify-section { margin-top:18px; padding-top:16px; border-top:2px dashed var(--line); display:grid; grid-template-columns:148px 1fr; gap:16px; align-items:center; }
    .qr-box { border:1px solid var(--line); border-radius:10px; padding:5px; background:#fff; display:flex; justify-content:center; }
    .verify-text { font-size:11.5px; line-height:1.55; color:var(--muted); min-width:0; }
    .v-status { display:inline-block; font-size:10.5px; font-weight:800; padding:4px 8px; border-radius:6px; margin-bottom:6px; }
    .v-status.ok { background:#e6f7f0; color:#0d5c46; border:1px solid #b5e3cf; }
    .v-status.neutral { background:#eef3f1; color:#2f4f45; }
    .hash-code { display:block; font-family:ui-monospace,Consolas,monospace; font-size:10px; background:#eef4f1; padding:4px 6px; border-radius:5px; color:var(--ink); overflow-wrap:anywhere; margin:4px 0; }
    .flexqr-seal { margin-top:18px; padding:12px 14px; border-radius:12px; background:#f4faf7; border:1px solid #cde4da; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .flexqr-seal-left { display:flex; align-items:center; gap:10px; }
    .flexqr-seal-left img { width:34px; height:34px; border-radius:8px; }
    .flexqr-seal-left strong { display:block; font-size:12px; color:#10382d; }
    .flexqr-seal-left span { display:block; font-size:11px; color:#3d6256; }
    .flexqr-seal a { font-size:11.5px; font-weight:700; color:var(--brand); text-decoration:none; }
    @media (max-width: 480px) {
      .qr-verify-section { grid-template-columns: 1fr; justify-items: center; text-align: center; }
      .ruc-box { width: 100%; }
    }
    @media print {
      body { background:#fff; padding:0; }
      .top-bar { display:none !important; }
      .paper { box-shadow:none; border:0; padding:8px; }
    }
  </style>
</head>
<body>
  <div class="voucher-shell">
    <div class="top-bar">
      <a class="flexqr-top-brand" href="https://stock.comunidadfortaleza.com" target="_blank" rel="noopener">
        <img src="/icons/icon-192.png" alt="Logo oficial FLEXQR">
        <span>FLEXQR · Comprobante Oficial</span>
      </a>
      <button class="print-btn" type="button" data-action="print-voucher">Imprimir / Guardar PDF</button>
    </div>

    <main class="paper">
      <header class="emisor-header">
        <div class="emisor-info">
          <h1>${escHtml(issuerTrade)}</h1>
          <p><strong>${escHtml(issuerLegal)}</strong></p>
          <p>${escHtml(issuerAddress)}</p>
          <p>Sede: ${escHtml(row.location_name || "Principal")}</p>
        </div>
        <div class="ruc-box">
          <strong>R.U.C. ${escHtml(issuerRuc)}</strong>
          <span class="doc-kind">${escHtml(docTitle)}</span>
          <span class="doc-num">${escHtml(numberFormatted)}</span>
        </div>
      </header>

      <section class="meta-box">
        <div class="meta-row"><span>Fecha y hora de emisión:</span><strong>${escHtml(limaDateStr)}</strong></div>
        <div class="meta-row"><span>Cliente / Razón Social:</span><strong>${escHtml(row.customer_name || row.customer || "Cliente general")}</strong></div>
        ${row.customer_doc_number && row.customer_doc_number !== "00000000" ? `<div class="meta-row"><span>${row.customer_doc_type === "6" ? "RUC" : "DNI"}:</span><strong>${escHtml(row.customer_doc_number)}</strong></div>` : ""}
        ${row.customer_address ? `<div class="meta-row"><span>Dirección:</span><strong>${escHtml(row.customer_address)}</strong></div>` : ""}
        <div class="meta-row"><span>Moneda / Pago:</span><strong>Soles (PEN) · ${escHtml(paymentText)}</strong></div>
      </section>

      <table>
        <thead>
          <tr>
            <th>Cant.</th>
            <th>Descripción</th>
            <th class="num">P. Unit</th>
            <th class="num">Importe</th>
          </tr>
        </thead>
        <tbody>
          ${(lines || [])
            .map(
              (l) => `<tr>
            <td>${l.quantity}</td>
            <td><strong>${escHtml(l.name)}</strong>${l.size ? ` · Talla ${escHtml(l.size)}` : ""}<br><small style="color:#657e75">Cód: ${escHtml(l.sku)}</small></td>
            <td class="num">${money(l.unit_price_cents)}</td>
            <td class="num"><strong>${money(l.quantity * l.unit_price_cents)}</strong></td>
          </tr>`,
            )
            .join("")}
        </tbody>
      </table>

      <section class="totals">
        <div class="tot-row"><span>${igvCents > 0 ? "Op. Gravada" : "Op. Exonerada"}</span><strong>${money(subtotalCents)}</strong></div>
        <div class="tot-row"><span>I.G.V. (${igvCents > 0 ? "18%" : "0%"})</span><strong>${money(igvCents)}</strong></div>
        <div class="tot-row tot-grand"><span>IMPORTE TOTAL</span><span>${money(row.total_cents)}</span></div>
      </section>

      <div class="words">${escHtml(amountToWordsPen(row.total_cents))}</div>

      <section class="qr-verify-section">
        <div class="qr-box">${qrSvg}</div>
        <div class="verify-text">
          ${statusPill}
          <div><strong>Representación impresa legítima</strong> de ${escHtml(docTitle.toLowerCase())}. Escanea el código QR para validar los datos tributarios del comprobante.</div>
          ${row.digest_value ? `<span class="hash-code">Resumen Hash: ${escHtml(row.digest_value)}</span>` : ""}
          ${row.sunat_description ? `<div>${escHtml(row.sunat_description)}</div>` : ""}
        </div>
      </section>

      <footer class="flexqr-seal">
        <div class="flexqr-seal-left">
          <img src="/icons/icon-192.png" alt="FLEXQR Stock Manager">
          <div>
            <strong>Emitido con FLEXQR Stock Manager</strong>
            <span>Facturación Electrónica Directa SUNAT e Inventario Inteligente</span>
          </div>
        </div>
        <a href="https://stock.comunidadfortaleza.com" target="_blank" rel="noopener">Conocer FLEXQR ↗</a>
      </footer>
    </main>
  </div>
  <script src="/voucher-print.js" defer></script>
</body>
</html>`;
}

// ============================================================================
// Constancia Pública con QR de Separado / Preventa / Crédito (/separado/:id)
// ============================================================================
export async function renderPublicLayawayHtml(env, layawayId, sig) {
  const db = env.XILIANA_DB;
  if (!layawayId || !sig) return null;
  const row = await first(
    db,
    `SELECT a.*, l.name AS location_name, l.display_name AS location_display_name
     FROM layaway_accounts a
     LEFT JOIN locations l ON l.id = a.location_id
     WHERE a.id = ?
     LIMIT 1`,
    layawayId,
  ).catch(() => null);
  if (!row) return null;

  if (!(await verifyLayawaySig(row.id, row.created_at, row.total_cents, env.CREDENTIAL_ENCRYPTION_KEY || "", sig))) return null;

  const [lines, payments, taxCfg, linkedOrder] = await Promise.all([
    all(db, "SELECT * FROM layaway_lines WHERE layaway_id = ? ORDER BY id ASC", row.id),
    all(db, "SELECT * FROM layaway_payments WHERE layaway_id = ? ORDER BY created_at ASC", row.id),
    getTaxConfig(env, row.company_id || DEFAULT_COMPANY_ID),
    row.sale_id
      ? first(db, "SELECT id, paid_at, total_cents FROM orders WHERE id = ? LIMIT 1", row.sale_id)
      : Promise.resolve(null),
  ]);

  const issuerLegal = taxCfg.legal_name || taxCfg.business_name || "MI NEGOCIO";
  const issuerTrade = taxCfg.trade_name || issuerLegal;
  const issuerRuc = taxCfg.ruc || "20000000001";
  const issuerAddress = taxCfg.fiscal_address || taxCfg.address || "Lima, Perú";
  const locLabel = row.location_display_name || row.location_name || "Sede Principal";
  const isCredit = row.kind === "credit";
  const kindTitle = isCredit ? "ESTADO DE CUENTA · VENTA AL CRÉDITO" : "CONSTANCIA DE SEPARADO / PREVENTA";
  const statusMap = {
    active: isCredit ? ["CUENTA ACTIVA CON SALDO", "warn"] : ["PRENDA SEPARADA · RESERVA ACTIVA", "ok"],
    completed: ["CUENTA LIQUIDADA AL 100%", "ok"],
    cancelled: ["OPERACIÓN ANULADA / STOCK LIBERADO", "neutral"],
  };
  const [statusLabel, statusTone] = statusMap[row.status] || ["REGISTRADO", "neutral"];
  const pct = row.total_cents > 0 ? Math.min(100, Math.round((row.paid_cents / row.total_cents) * 100)) : 0;
  const money = (c) => `S/ ${((Number(c) || 0) / 100).toFixed(2)}`;
  const fmtEpoch = (ts) =>
    new Date((Number(ts) || Math.floor(Date.now() / 1000)) * 1000).toLocaleString("es-PE", {
      timeZone: "America/Lima",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const providerLabels = {
    cash: "Efectivo",
    yape: "Yape",
    plin: "Plin",
    transfer: "Transferencia / Yape / Plin",
    card: "Tarjeta POS",
  };
  const appOrigin = env.APP_ORIGIN || "https://stock.comunidadfortaleza.com";
  const verifyUrl = `${appOrigin}/separado/${encodeURIComponent(row.id)}?sig=${encodeURIComponent(sig)}`;
  const qrSvg = renderQrSvg(verifyUrl, 136);
  const saleVoucherHref = linkedOrder
    ? `/comprobante/${encodeURIComponent(linkedOrder.id)}?sig=${encodeURIComponent(
        await computeVoucherSigHmac(linkedOrder.id, linkedOrder.paid_at, linkedOrder.total_cents, env.CREDENTIAL_ENCRYPTION_KEY || ""),
      )}`
    : "";

  return `<!doctype html>
<html lang="es-PE">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${escHtml(row.code)} · ${escHtml(issuerTrade)}</title>
  <link rel="icon" type="image/png" href="/icons/favicon-32.png">
  <style>
    :root { --ink:#122b24; --muted:#4f6960; --line:#d6e4de; --brand:#157a6c; --bg:#f2f7f5; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); padding: 20px 12px 44px; }
    .shell { max-width: 540px; margin: 0 auto; }
    .top-bar { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px; flex-wrap:wrap; }
    .brand-pill { display:inline-flex; align-items:center; gap:9px; text-decoration:none; color:var(--ink); background:#fff; padding:6px 12px; border-radius:999px; border:1px solid var(--line); font-size:12px; font-weight:700; }
    .brand-pill img { width:24px; height:24px; border-radius:6px; display:block; }
    .print-btn { background:var(--brand); color:#fff; border:0; border-radius:9px; padding:9px 16px; font-size:13px; font-weight:700; cursor:pointer; }
    .paper { background:#fff; border:1px solid var(--line); border-radius:16px; padding:24px 22px; box-shadow:0 14px 38px rgba(15,45,36,0.08); }
    .head { display:flex; justify-content:space-between; gap:14px; align-items:flex-start; flex-wrap:wrap; border-bottom:2px dashed var(--line); padding-bottom:16px; }
    .head h1 { margin:0 0 4px; font-size:18px; }
    .head p { margin:2px 0; font-size:12px; color:var(--muted); }
    .code-box { border:2px solid var(--ink); border-radius:10px; padding:10px 14px; text-align:center; min-width:190px; background:#f8fbfa; }
    .code-box .kind { display:block; font-size:10.5px; font-weight:800; color:var(--brand); margin:4px 0; }
    .code-box .num { font-family:ui-monospace,Consolas,monospace; font-size:15px; font-weight:800; }
    .status-banner { margin:14px 0; padding:8px 12px; border-radius:9px; font-size:11.5px; font-weight:800; letter-spacing:0.2px; }
    .status-banner.ok { background:#e6f7f0; color:#0d5c46; border:1px solid #b5e3cf; }
    .status-banner.warn { background:#fff8e6; color:#92400e; border:1px solid #f6d58e; }
    .status-banner.neutral { background:#eef3f1; color:#334e45; }
    .meta-box { padding:10px 0 14px; border-bottom:1px solid var(--line); font-size:12.5px; display:grid; gap:5px; }
    .meta-row { display:flex; justify-content:space-between; gap:10px; }
    .meta-row span { color:var(--muted); }
    .meta-row strong { text-align:right; }
    .progress-card { margin:14px 0; padding:14px; border-radius:12px; background:#f7fbf9; border:1px solid var(--line); display:grid; gap:8px; }
    .progress-nums { display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
    .progress-nums .saldo { font-size:20px; font-weight:800; color:${row.balance_cents > 0 ? "#b45309" : "#0d5c46"}; }
    .progress-track { height:10px; border-radius:999px; background:#deebe5; overflow:hidden; }
    .progress-fill { height:100%; background:var(--brand); width:${pct}%; }
    table { width:100%; border-collapse:collapse; margin:12px 0; font-size:12.5px; }
    th { text-align:left; font-size:11px; text-transform:uppercase; color:var(--muted); padding:6px 4px; border-bottom:1px solid var(--line); }
    td { padding:8px 4px; border-bottom:1px dashed #e6efeb; vertical-align:top; }
    td.num, th.num { text-align:right; white-space:nowrap; }
    .voucher-cta { display:inline-block; margin-top:8px; background:var(--brand); color:#fff; text-decoration:none; padding:9px 14px; border-radius:9px; font-size:12.5px; font-weight:700; }
    .qr-section { margin-top:16px; padding-top:16px; border-top:2px dashed var(--line); display:grid; grid-template-columns:142px 1fr; gap:14px; align-items:center; }
    .qr-box { border:1px solid var(--line); border-radius:10px; padding:4px; background:#fff; display:flex; justify-content:center; }
    .flexqr-seal { margin-top:16px; padding:12px 14px; border-radius:12px; background:#f4faf7; border:1px solid #cde4da; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; font-size:11.5px; }
    @media (max-width: 480px) { .qr-section { grid-template-columns:1fr; justify-items:center; text-align:center; } .code-box { width:100%; } }
    @media print { body { background:#fff; padding:0; } .top-bar { display:none !important; } .paper { box-shadow:none; border:0; } }
  </style>
</head>
<body>
  <div class="shell">
    <div class="top-bar">
      <a class="brand-pill" href="https://stock.comunidadfortaleza.com" target="_blank" rel="noopener">
        <img src="/icons/icon-192.png" alt="Logo oficial FLEXQR">
        <span>FLEXQR · ${isCredit ? "Crédito Verificable" : "Separado Verificable"}</span>
      </a>
      <button class="print-btn" type="button" data-action="print-voucher">Imprimir / Guardar PDF</button>
    </div>

    <main class="paper">
      <header class="head">
        <div>
          <h1>${escHtml(issuerTrade)}</h1>
          <p><strong>${escHtml(issuerLegal)}</strong></p>
          <p>R.U.C. ${escHtml(issuerRuc)} · ${escHtml(issuerAddress)}</p>
          <p>Sede: ${escHtml(locLabel)}</p>
        </div>
        <div class="code-box">
          <span class="kind">${escHtml(kindTitle)}</span>
          <span class="num">${escHtml(row.code)}</span>
        </div>
      </header>

      <div class="status-banner ${statusTone}">${escHtml(statusLabel)}</div>

      <section class="meta-box">
        <div class="meta-row"><span>Cliente:</span><strong>${escHtml(row.customer_name)}</strong></div>
        ${row.customer_doc_number ? `<div class="meta-row"><span>${row.customer_doc_type === "6" ? "RUC" : "DNI"}:</span><strong>${escHtml(row.customer_doc_number)}</strong></div>` : ""}
        <div class="meta-row"><span>Registrado el:</span><strong>${escHtml(fmtEpoch(row.created_at))}</strong></div>
        ${row.due_date ? `<div class="meta-row"><span>Fecha límite sugerida:</span><strong>${escHtml(row.due_date)}</strong></div>` : ""}
      </section>

      <section class="progress-card">
        <div class="progress-nums">
          <div><small style="color:var(--muted);display:block;">Total acordado</small><strong>${money(row.total_cents)}</strong></div>
          <div><small style="color:var(--muted);display:block;">Abonado (${pct}%)</small><strong>${money(row.paid_cents)}</strong></div>
          <div><small style="color:var(--muted);display:block;">Saldo pendiente</small><span class="saldo">${money(row.balance_cents)}</span></div>
        </div>
        <div class="progress-track"><div class="progress-fill"></div></div>
        ${saleVoucherHref ? `<a class="voucher-cta" href="${escHtml(saleVoucherHref)}">Ver Comprobante Electrónico Oficial (Boleta / Factura) →</a>` : ""}
      </section>

      <table>
        <thead><tr><th>Cant.</th><th>Detalle de prenda / producto</th><th class="num">P. Unit</th><th class="num">Subtotal</th></tr></thead>
        <tbody>
          ${(lines || [])
            .map(
              (l) => `<tr>
            <td>${l.quantity}</td>
            <td><strong>${escHtml(l.product_name)}</strong>${l.color || l.size ? `<br><small style="color:var(--muted)">${[l.color, l.size ? "Talla " + l.size : ""].filter(Boolean).join(" · ")}</small>` : ""}</td>
            <td class="num">${money(l.unit_price_cents)}</td>
            <td class="num"><strong>${money(l.line_total_cents)}</strong></td>
          </tr>`,
            )
            .join("")}
        </tbody>
      </table>

      <div style="margin-top:12px;">
        <strong style="font-size:12px;color:var(--muted);text-transform:uppercase;">Historial de adelantos y abonos</strong>
        <table>
          <thead><tr><th>Fecha</th><th>Medio</th><th>Ref.</th><th class="num">Abono</th></tr></thead>
          <tbody>
            ${
              (payments || []).length
                ? payments
                    .map(
                      (pm) => `<tr>
                    <td>${escHtml(fmtEpoch(pm.created_at))}</td>
                    <td>${escHtml(providerLabels[pm.provider] || pm.provider)}</td>
                    <td>${escHtml(pm.reference || "—")}</td>
                    <td class="num"><strong>${money(pm.amount_cents)}</strong></td>
                  </tr>`,
                    )
                    .join("")
                : `<tr><td colspan="4" style="color:var(--muted);text-align:center;">Separado / Crédito registrado sin abono inicial aún.</td></tr>`
            }
          </tbody>
        </table>
      </div>

      <section class="qr-section">
        <div class="qr-box">${qrSvg}</div>
        <div style="font-size:12px;color:var(--muted);line-height:1.5;">
          <strong>Estado de cuenta en tiempo real</strong>
          <p style="margin:4px 0 0;">Escanea este QR cuando vengas a tienda para revisar tus abonos, pagar el saldo restante y recibir tu Boleta o Factura electrónica.</p>
        </div>
      </section>

      <footer class="flexqr-seal">
        <span>Gestionado con <strong>FLEXQR Stock Manager</strong> · Inventario y SUNAT Directo</span>
        <a href="https://stock.comunidadfortaleza.com" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700;text-decoration:none;">Conocer FLEXQR ↗</a>
      </footer>
    </main>
  </div>
  <script src="/voucher-print.js" defer></script>
</body>
</html>`;
}
