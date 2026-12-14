const $ = (s, root = document) => root.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const PEN_FORMATTER = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});
const ES_COLLATOR = new Intl.Collator("es", {
  sensitivity: "base",
  numeric: true,
});
const cash = (n) => PEN_FORMATTER.format((n || 0) / 100);
const date = (n) =>
  n
    ? new Date(n * 1000).toLocaleString("es-PE", {
        timeZone: "America/Lima",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const SOCIAL_LINKS = {
  tiktok: "https://www.tiktok.com/@fabrizzio.pelaez",
  linkedin: "https://www.linkedin.com/in/fabrizzio-pelaez-bautista-2a29a7429",
  bugEmail: "fabrizziopelaez91@gmail.com",
  whatsappNumber: "51992272521",
};
const icons = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  cart: "M3 3h2l3 12h11l2-8H6 M9 21h.01 M18 21h.01",
  bag: "M5 7h14l1 14H4L5 7z M9 7V5a3 3 0 0 1 6 0v2",
  box: "m3 7 9-4 9 4v10l-9 4-9-4V7z m0 0 9 4 9-4 M12 11v10 M7 5l10 4",
  wallet: "M4 5h16v15H4z M4 5V3h13 M15 11h5v5h-5z",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  chart: "M4 3v18h17 M8 16v-4 M13 16V8 M18 16V5",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1 1-3",
  search: "M21 21l-5-5 M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16",
  plus: "M12 5v14 M5 12h14",
  arrow: "M7 17 17 7 M7 7h10v10",
  down: "M12 3v12 m-5-5 5 5 5-5 M5 17v4h14v-4",
  chevron: "m9 5 7 7-7 7",
  chevronUp: "m18 15-6-6-6 6",
  check: "m5 12 4 4L19 6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  close: "m6 6 12 12 M6 18 18 6",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17h.01",
  trend: "m3 17 6-6 4 4 8-10 M15 5h6v6",
  lock: "M7 11V7a5 5 0 0 1 10 0v4 M5 11h14v10H5z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  edit: "M12 20h9 M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  alert: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 16v-4 M12 8h.01",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z",
  rocket: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0 M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
  camera: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  folder: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  tag: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  building: "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18 M6 12H4a2 2 0 0 0-2 2v8h20v-8a2 2 0 0 0-2-2h-2 M10 6h4 M10 10h4 M10 14h4 M10 18h4",
  buildings: "M3 21h18 M5 21V7l8-4v18 M19 21V11l-6-4 M9 9v.01 M9 12v.01 M9 15v.01 M9 18v.01",
  dress: "M9 3h6l1 4-2 3 4 11H6l4-11-2-3 1-4z M9 10h6",
  utensils: "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3v7",
  tooth: "M7 3c-2.5 0-4 2-4 5 0 2.5 1 4.5 1.5 7.5.4 2.3 1.2 5.5 2.5 5.5s1.8-3 2.5-5c.5-1.5 1.5-2 2.5-2s2 .5 2.5 2c.7 2 1.2 5 2.5 5s2.1-3.2 2.5-5.5C20 12.5 21 10.5 21 8c0-3-1.5-5-4-5-1.8 0-3.2 1-5 1S8.8 3 7 3z",
  shoe: "M3 15l2-7 4 3c1.5 1 3.5 1.5 5.5 1.5H18a3 3 0 0 1 3 3v2.5H3V15z M3 18h18",
  pill: "M10.5 20.5 20.5 10.5a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z M8.5 8.5l7 7",
  wrench: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  smartphone: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M12 18h.01",
  contacts: "M17 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M9 16a3 3 0 0 1 6 0 M3 8h2 M3 12h2 M3 16h2",
  clipboard: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 3h6v4H9z M9 12h6 M9 16h4",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h5",
  receipt: "M5 3v18l3-2 2 2 2-2 2 2 2-2 3 2V3l-3 2-2-2-2 2-2-2-2 2-3-2z M9 9h6 M9 13h6 M9 17h4",
  landmark: "M3 22h18 M4 18h16 M6 18v-7 M10 18v-7 M14 18v-7 M18 18v-7 M12 2L2 7v2h20V7L12 2z",
  android: "M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8z M7 10a5 5 0 0 1 10 0 M8 4l1.5 2 M16 4l-1.5 2 M9.5 8h.01 M14.5 8h.01",
  apple: "M12 6c1.5-2 4-2 5 0 2 2 2 7 0 11-1 2-2.5 3-3.5 3s-1.5-.6-2.5-.6-1.5.6-2.5.6-2.5-1-3.5-3c-2-4-2-9 0-11 1-2 3.5-2 5 0z M12 6c0-2 1.5-3.5 3-4",
  whatsapp: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  cash: "M2 6h20v12H2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M6 10h.01 M18 14h.01",
  bug: "M8 2l1.88 1.88 M14.12 3.88L16 2 M9 7.13v-1a3 3 0 1 1 6 0v1 M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z M12 20v-9 M6.53 9C4.6 8.8 3 7.1 3 5 M6 13H2 M3 21c0-2.1 1.7-3.9 3.8-4 M20.97 5c0 2.1-1.6 3.8-3.5 4 M22 13h-4 M17.2 17c2.1.1 3.8 1.9 3.8 4",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6",
  play: "M6 4l14 8-14 8V4z",
  video: "M23 7l-7 5 7 5V7z M14 5H3a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z",
  qr: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h3v3h-3z M18 18h3v3h-3z M14 19h2v2h-2z M19 14h2v2h-2z",
  printer: "M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z",
  calendar: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
};
const BRAND_ICONS = {
  tiktok: "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.8a4.84 4.84 0 0 1-1-.11z",
  linkedin: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z M2 9h4v12H2z M4 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
};
const icon = (name, size = 19) => {
  if (BRAND_ICONS[name]) {
    return `<svg class="ui-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${BRAND_ICONS[name]}"/></svg>`;
  }
  return `<svg class="ui-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.box}"/></svg>`;
};
function setIconText(el, iconName, text, size = 14) {
  if (!el) return;
  el.innerHTML = iconName ? icon(iconName, size) : "";
  if (text) el.appendChild(document.createTextNode(iconName ? " " + text : text));
}
const routes = {
  dashboard: ["Resumen", "grid"],
  pos: ["Punto de venta", "cart"],
  sales: ["Ventas", "bag"],
  inventory: ["Inventario", "box"],
  suppliers: ["Proveedores", "users"],
  locations: ["Sedes", "grid"],
  companies: ["Empresas", "grid"],
  onboarding: ["Asistente paso a paso", "check"],
  cash: ["Caja", "wallet"],
  customers: ["Clientes", "users"],
  reports: ["Reportes", "chart"],
  settings: ["Configuración", "settings"],
  users: ["Usuarios", "users"],
  audit: ["Auditoría", "clock"],
  appointments: ["Citas", "calendar"],
  whatsapp_ai: ["Bot WhatsApp IA", "whatsapp"],
};
const OFFICIAL_CATEGORIES = [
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
const WEB_CARD_CATEGORIES = [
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
const WEB_CATEGORY_SET = new Set(WEB_CARD_CATEGORIES);
const SUPPLIER_RATING_SCALE = [
  [3, "3 · Excelente"],
  [2, "2 · Bueno"],
  [1, "1 · Mala"],
];
function getSupplierTier(rating) {
  const n = Number(rating);
  if (!Number.isInteger(n) || n < 1 || n > 3) {
    return { key: "unrated", label: "Sin calificar", badgeClass: "gray", scoreText: "—" };
  }
  if (n === 3) return { key: "excelente", label: "Excelente", badgeClass: "stock-green", scoreText: "3/3" };
  if (n === 2) return { key: "bueno", label: "Bueno", badgeClass: "blue", scoreText: "2/3" };
  return { key: "mala", label: "Mala", badgeClass: "red", scoreText: "1/3" };
}
function supplierRatingOptionsHtml(currentRating) {
  const cur = Number.isInteger(Number(currentRating)) ? Number(currentRating) : null;
  return `<option value="">Sin calificar</option>${SUPPLIER_RATING_SCALE.map(([val, lbl]) => `<option value="${val}" ${cur === val ? "selected" : ""}>${esc(lbl)}</option>`).join("")}`;
}
function formatSupplierOptionLabel(s) {
  const tier = getSupplierTier(s?.rating);
  const scorePart = s?.rating ? ` · ${s.rating}/3 ${tier.label}` : "";
  const activePart = s?.active ? "" : " · Inactivo";
  return `${s?.name || ""}${scorePart}${activePart}`;
}
function generateRandom4DigitSku(takenSet) {
  const taken = takenSet instanceof Set ? takenSet : new Set();
  for (let i = 0; i < 40; i++) {
    const candidate = String(Math.floor(1000 + Math.random() * 9000));
    if (!taken.has(candidate)) return candidate;
  }
  let seq = 10000;
  for (const code of taken) {
    if (/^\d+$/.test(code)) seq = Math.max(seq, Number(code) + 1);
  }
  while (taken.has(String(seq))) seq++;
  return String(seq);
}
function generateUniqueProductSku() {
  const taken = new Set();
  for (const item of state.products || []) {
    if (item?.sku) taken.add(String(item.sku).trim().toUpperCase());
    if (item?.catalog_id) taken.add(String(item.catalog_id).trim().toUpperCase());
    for (const b of item?.barcodes || []) {
      if (b?.barcode) taken.add(String(b.barcode).trim().toUpperCase());
    }
  }
  return generateRandom4DigitSku(taken);
}
function normalizeDupCode(raw) {
  return String(raw ?? "").trim().toLowerCase();
}
function normalizeDupName(raw) {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function dupNamesSimilar(normA, normB) {
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  if (normA.length >= 10 && normB.length >= 10 && (normA.includes(normB) || normB.includes(normA))) {
    return true;
  }
  const ta = normA.split(" ").filter((t) => t.length >= 2);
  const tb = normB.split(" ").filter((t) => t.length >= 2);
  if (ta.length >= 3 && tb.length >= 3) {
    const sb = new Set(tb);
    let overlap = 0;
    for (const t of ta) if (sb.has(t)) overlap++;
    const union = new Set([...ta, ...tb]).size;
    if (union > 0 && overlap / union >= 0.8) return true;
  }
  return false;
}
function findLocalDuplicates({ sku = "", name = "", branchCodes = [], excludeSku = "" }, items = state.products || []) {
  const codeSet = new Map();
  for (const raw of [sku, ...(Array.isArray(branchCodes) ? branchCodes : [])]) {
    const trimmed = String(raw ?? "").trim();
    const k = normalizeDupCode(trimmed);
    if (k && !codeSet.has(k)) codeSet.set(k, trimmed);
  }
  const codeConflicts = [];
  const nameMatches = [];
  const normInput = normalizeDupName(name);
  for (const item of items) {
    if (!item || item.sku === excludeSku) continue;
    const itemSkuKey = normalizeDupCode(item.sku);
    if (itemSkuKey && codeSet.has(itemSkuKey)) {
      codeConflicts.push({
        code: codeSet.get(itemSkuKey),
        match_kind: "sku",
        sku: item.sku,
        name: item.name,
        category: canonicalCategory(item.category),
        archived_at: item.archived_at ?? null,
      });
    }
    for (const b of item.barcodes || []) {
      const bKey = normalizeDupCode(b?.barcode);
      if (bKey && codeSet.has(bKey)) {
        codeConflicts.push({
          code: codeSet.get(bKey),
          match_kind: "barcode",
          barcode: b.barcode,
          location_id: b.location_id || null,
          sku: item.sku,
          name: item.name,
          category: canonicalCategory(item.category),
          archived_at: item.archived_at ?? null,
        });
      }
    }
    if (normInput.length >= 2) {
      const rowNorm = normalizeDupName(item.name);
      const exact = rowNorm === normInput;
      if (rowNorm && (exact || dupNamesSimilar(normInput, rowNorm))) {
        nameMatches.push({
          sku: item.sku,
          name: item.name,
          category: canonicalCategory(item.category),
          image: item.image || "",
          price_cents: Number(item.price_cents || 0),
          archived_at: item.archived_at ?? null,
          match_type: exact ? "exact" : "similar",
        });
      }
    }
  }
  nameMatches.sort((a, b) => Number(a.match_type !== "exact") - Number(b.match_type !== "exact") || String(a.name).localeCompare(String(b.name), "es"));
  return { code_conflicts: codeConflicts, name_matches: nameMatches.slice(0, 8) };
}
function scanLocalDuplicates(items = state.products || []) {
  const codeGroups = new Map();
  const nameGroupsMap = new Map();
  for (const p of items) {
    if (!p) continue;
    const ck = normalizeDupCode(p.sku);
    if (ck) {
      if (!codeGroups.has(ck)) codeGroups.set(ck, []);
      codeGroups.get(ck).push({ ...p, source: "sku" });
    }
    const nk = normalizeDupName(p.name);
    if (nk) {
      if (!nameGroupsMap.has(nk)) nameGroupsMap.set(nk, []);
      nameGroupsMap.get(nk).push(p);
    }
    for (const b of p.barcodes || []) {
      const bk = normalizeDupCode(b?.barcode);
      if (!bk) continue;
      if (!codeGroups.has(bk)) codeGroups.set(bk, []);
      codeGroups.get(bk).push({ ...p, source: "barcode", barcode: b.barcode, location_id: b.location_id || null });
    }
  }
  const code_conflicts = [];
  for (const [code_key, entries] of codeGroups.entries()) {
    if (new Set(entries.map((e) => e.sku)).size > 1) {
      code_conflicts.push({ code_key, display_code: entries[0].barcode || entries[0].sku, entries });
    }
  }
  const name_groups = [];
  for (const [name_key, entries] of nameGroupsMap.entries()) {
    if (entries.length > 1) {
      name_groups.push({ name_key, display_name: entries[0].name, entries });
    }
  }
  return {
    total_products: items.length,
    code_conflicts,
    name_groups,
    summary: {
      code_conflict_count: code_conflicts.length,
      name_group_count: name_groups.length,
      has_duplicates: code_conflicts.length > 0 || name_groups.length > 0,
    },
  };
}
async function openDuplicatesAuditModal() {
  let report;
  try {
    report = await api("inventory/duplicates");
  } catch {
    report = scanLocalDuplicates(state.products || []);
  }
  const codeConflicts = report?.code_conflicts || [];
  const nameGroups = report?.name_groups || [];
  const totalScanned = Number(report?.total_products ?? (state.products || []).length);

  const renderEntryRow = (e) => {
    const thumb = galleryImageUrl(e.image);
    const statusText = e.archived_at ? "Archivado" : "Activo";
    const originNote = e.source === "barcode"
      ? `Código alternativo: ${e.barcode}${e.location_name ? ` (${e.location_name})` : ""}`
      : `Código principal: ${e.sku}`;
    return `
      <div class="dup-audit-row">
        <div class="dup-audit-thumb">${thumb ? `<img src="${esc(thumb)}" alt="">` : "<span>Sin foto</span>"}</div>
        <div class="dup-audit-meta">
          <strong>${esc(e.name)}</strong>
          <div class="dup-audit-sub">Cód. ${esc(e.sku)} · ${esc(e.category || "Sin categoría")} · ${cash(e.price_cents || 0)} · <span class="badge ${e.archived_at ? "" : "green"}">${statusText}</span></div>
          ${e.source ? `<div class="dup-audit-origin">${esc(originNote)}</div>` : ""}
        </div>
        <button type="button" class="button small secondary" data-dup-edit-sku="${esc(e.sku)}">Editar</button>
      </div>
    `;
  };

  const body = `
    <div class="duplicates-audit-panel">
      <div class="dup-audit-summary">
        <span class="badge ${codeConflicts.length ? "red" : "green"}">${codeConflicts.length} conflictos de código</span>
        <span class="badge ${nameGroups.length ? "orange" : "green"}">${nameGroups.length} nombres repetidos</span>
        <span class="subtle">${totalScanned} prendas revisadas (activas y archivadas)</span>
      </div>
      ${(!codeConflicts.length && !nameGroups.length)
        ? `<div class="dup-audit-clean"><strong>Sin duplicados detectados.</strong> Todas las prendas tienen códigos únicos y no hay nombres idénticos repetidos.</div>`
        : ""}
      ${codeConflicts.length ? `
        <section class="dup-audit-section">
          <h3>Códigos repetidos o cruzados (${codeConflicts.length})</h3>
          <p class="subtle">Un mismo código aparece en dos productos distintos o como código principal en uno y código alternativo en otro.</p>
          ${codeConflicts.map((g) => `
            <div class="dup-audit-group is-error">
              <div class="dup-audit-group-head"><strong>Código en conflicto: ${esc(g.display_code || g.code_key)}</strong></div>
              ${(g.entries || []).map(renderEntryRow).join("")}
            </div>
          `).join("")}
        </section>
      ` : ""}
      ${nameGroups.length ? `
        <section class="dup-audit-section">
          <h3>Nombres repetidos (${nameGroups.length})</h3>
          <p class="subtle">Productos que comparten el mismo nombre normalizado. Revisa si son tallas/colores diferentes o un registro duplicado.</p>
          ${nameGroups.map((g) => `
            <div class="dup-audit-group is-warn">
              <div class="dup-audit-group-head"><strong>Nombre: ${esc(g.display_name)}</strong> (${(g.entries || []).length})</div>
              ${(g.entries || []).map(renderEntryRow).join("")}
            </div>
          `).join("")}
        </section>
      ` : ""}
    </div>
  `;
  modal("Consulta interna de duplicados", body, "Cerrar", null);
  const modalBox = $("#modal");
  if (modalBox) {
    modalBox.querySelectorAll("[data-dup-edit-sku]").forEach((b) => {
      b.onclick = () => {
        const targetSku = b.dataset.dupEditSku;
        if (targetSku) unifiedProductModal(targetSku);
      };
    });
  }
}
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
function canonicalCategory(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  return CATEGORY_ALIAS_MAP.get(clean.toLowerCase()) || clean;
}
function orderedAllCategories(productsList = []) {
  const known = new Set(OFFICIAL_CATEGORIES);
  const extras = Array.from(
    new Set(
      (productsList || [])
        .map((item) => canonicalCategory(item?.category))
        .filter((c) => c && !known.has(c)),
    ),
  ).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  return [...OFFICIAL_CATEGORIES, ...extras];
}

function appendInlineFormatted(parent, line) {
  const str = String(line ?? "");
  let idx = 0;
  while (idx < str.length) {
    const start = str.indexOf("**", idx);
    if (start === -1) {
      parent.appendChild(document.createTextNode(str.slice(idx)));
      break;
    }
    const end = str.indexOf("**", start + 2);
    if (end === -1) {
      parent.appendChild(document.createTextNode(str.slice(idx)));
      break;
    }
    if (start > idx) {
      parent.appendChild(document.createTextNode(str.slice(idx, start)));
    }
    const boldText = str.slice(start + 2, end);
    if (boldText) {
      const strong = document.createElement("strong");
      strong.textContent = boldText;
      parent.appendChild(strong);
    }
    idx = end + 2;
  }
}

function appendFormattedWebDescription(container, rawText, placeholderText = "") {
  container.textContent = "";
  const cleaned = String(rawText ?? "").replace(/\r\n/g, "\n").trim();
  if (!cleaned) {
    if (placeholderText) {
      const emptyP = document.createElement("p");
      emptyP.style.color = "#7a766d";
      emptyP.style.fontStyle = "italic";
      emptyP.textContent = placeholderText;
      container.appendChild(emptyP);
    }
    return;
  }
  let list = null;
  for (const rawLine of cleaned.split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      list = null;
      continue;
    }
    if (/^(?:[•\-\*])\s+/.test(line)) {
      if (!list) {
        list = document.createElement("ul");
        container.appendChild(list);
      }
      const li = document.createElement("li");
      appendInlineFormatted(li, line.replace(/^(?:[•\-\*])\s+/, ""));
      list.appendChild(li);
      continue;
    }
    list = null;
    const p = document.createElement("p");
    appendInlineFormatted(p, line);
    container.appendChild(p);
  }
}

function applyWebFormatSnippet(textarea, kind) {
  if (!textarea) return;
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const val = textarea.value;
  const selected = val.slice(start, end);
  const needsLeadingBreak = start > 0 && val[start - 1] !== "\n";
  const prefixBreak = needsLeadingBreak ? "\n" : "";

  let insertText = "";
  let cursorStartOffset = 0;
  let cursorEndOffset = 0;

  if (kind === "bold") {
    const inner = selected || "detalle destacado";
    insertText = `**${inner}**`;
    cursorStartOffset = 2;
    cursorEndOffset = 2 + inner.length;
  } else if (kind === "bullet") {
    insertText = `${prefixBreak}• ${selected}`;
    cursorStartOffset = insertText.length;
    cursorEndOffset = insertText.length;
  } else if (kind === "fabric") {
    insertText = `${prefixBreak}• **Tela y caída:** ${selected}`;
    cursorStartOffset = insertText.length;
    cursorEndOffset = insertText.length;
  } else if (kind === "occasion") {
    insertText = `${prefixBreak}• **Ideal para:** ${selected}`;
    cursorStartOffset = insertText.length;
    cursorEndOffset = insertText.length;
  } else if (kind === "fit") {
    insertText = `${prefixBreak}• **Entalle y detalles:** ${selected}`;
    cursorStartOffset = insertText.length;
    cursorEndOffset = insertText.length;
  }

  textarea.value = val.slice(0, start) + insertText + val.slice(end);
  textarea.focus();
  textarea.setSelectionRange(start + cursorStartOffset, start + cursorEndOffset);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function getWebDetailTabLabel(category) {
  const cat = canonicalCategory(category);
  if (cat === "Accesorios") return "Al abrir el accesorio";
  if (cat === "Brallete" || cat === "Faldas" || cat === "Enterizos") return "Al abrir la prenda";
  if (WEB_CATEGORY_SET.has(cat)) return "Al abrir el vestido";
  return "Al abrir en la web";
}

function analyzeProductReadiness(snap = {}) {
  const name = String(snap.name || "").trim();
  const category = String(snap.category || "").trim();
  const priceStr = String(snap.priceRaw ?? "").trim();
  const hasMinStockProp = snap.minimumStockRaw !== undefined;
  const minStockStr = hasMinStockProp ? String(snap.minimumStockRaw ?? "").trim() : "2";
  const enforceStep1Details = Boolean(snap.enforceStep1Details);
  const skuStr = String(snap.sku ?? "").trim();
  const costStr = String(snap.costRaw ?? "").trim();
  const sizeStr = String(snap.size ?? "").trim();
  const colorStr = String(snap.color ?? "").trim();
  const requireFashionSpecs = snap.requireFashionSpecs !== false;
  const supplierIdStr = String(snap.supplierId ?? "").trim();
  const supplierRatingNum = Number(snap.supplierRating ?? 0);
  const note = String(snap.note || "").trim();
  const photos = Array.isArray(snap.photos) ? snap.photos.filter(Boolean) : [];
  const countedBranches = Number(snap.countedBranches || 0);
  const hasAnyStock = Boolean(snap.hasAnyStock);
  const inWebCat = Boolean(snap.inWebCat);
  const wantWeb = Boolean(snap.wantWeb);
  const requireExtraColorsChoice = Boolean(snap.requireExtraColorsChoice);
  const extraColorsChoice = snap.extraColorsChoice === "yes" || snap.extraColorsChoice === "no" ? snap.extraColorsChoice : null;
  const extraVariantsList = Array.isArray(snap.extraVariants) ? snap.extraVariants : [];

  const hasName = name.length > 0;
  const hasSku = !enforceStep1Details || skuStr.length > 0;
  const hasValidCost = !enforceStep1Details || (costStr !== "" && /^\d+(\.\d{1,2})?$/.test(costStr));
  const hasSize = !enforceStep1Details || !requireFashionSpecs || sizeStr.length > 0;
  const hasColor = !enforceStep1Details || !requireFashionSpecs || colorStr.length > 0;
  const hasSupplier = !enforceStep1Details || supplierIdStr.length > 0;
  const hasSupplierRating = !enforceStep1Details || (Number.isInteger(supplierRatingNum) && supplierRatingNum >= 1 && supplierRatingNum <= 3);
  const hasNote = note.length > 0;
  const hasCategory = category.length > 0;
  const hasValidPrice = priceStr !== "" && /^\d+(\.\d{1,2})?$/.test(priceStr);
  const hasMinimumStock = !hasMinStockProp || (minStockStr !== "" && /^\d+$/.test(minStockStr));

  const requiredMissing = [];
  if (!hasName) {
    requiredMissing.push({
      key: "name",
      label: "Nombre del producto",
      hint: "ALERTA: Te falta ingresar el nombre",
      chipLabel: "ALERTA: Te falta ingresar nombre",
    });
  }
  if (!hasSku) {
    requiredMissing.push({
      key: "sku",
      label: "Código de la prenda (SKU)",
      hint: "ALERTA: Te falta ingresar el código (SKU)",
      chipLabel: "ALERTA: Te falta código (SKU)",
    });
  }
  if (!hasValidCost) {
    requiredMissing.push({
      key: "cost",
      label: "Precio de costo (S/)",
      hint: costStr ? "ALERTA: Ingresa un precio de costo válido (ej. 95.00)" : "ALERTA: Te falta ingresar precio de costo",
      chipLabel: "ALERTA: Te falta precio de costo",
    });
  }
  if (!hasSize) {
    requiredMissing.push({
      key: "size",
      label: "Talla",
      hint: "ALERTA: Te falta ingresar la talla",
      chipLabel: "ALERTA: Te falta talla",
    });
  }
  if (!hasColor) {
    requiredMissing.push({
      key: "color",
      label: "Color",
      hint: "ALERTA: Te falta ingresar el color",
      chipLabel: "ALERTA: Te falta color",
    });
  }
  if (!hasSupplier) {
    requiredMissing.push({
      key: "supplier",
      label: "Proveedor",
      hint: "ALERTA: Te falta seleccionar el proveedor",
      chipLabel: "ALERTA: Te falta proveedor",
    });
  }
  if (!hasSupplierRating) {
    requiredMissing.push({
      key: "supplier_rating",
      label: "Calificación del proveedor (1 al 3)",
      hint: "ALERTA: Te falta calificar al proveedor (1 al 3)",
      chipLabel: "ALERTA: Te falta calificación proveedor",
    });
  }
  if (!hasCategory) {
    requiredMissing.push({
      key: "category",
      label: "Categoría",
      hint: "ALERTA: Te falta ingresar categoría",
      chipLabel: "ALERTA: Te falta categoría",
    });
  }
  if (!hasValidPrice) {
    requiredMissing.push({
      key: "price",
      label: "Precio de venta (S/)",
      hint: priceStr ? "ALERTA: Ingresa un precio válido (ej. 120.00)" : "ALERTA: Te falta ingresar precio",
      chipLabel: "ALERTA: Te falta precio",
    });
  }
  if (!hasMinimumStock) {
    requiredMissing.push({
      key: "minimum_stock",
      label: "Stock mínimo",
      hint: "ALERTA: Te falta stock mínimo",
      chipLabel: "ALERTA: Te falta stock mínimo",
    });
  }

  let extraColorsComplete = true;
  if (requireExtraColorsChoice) {
    if (!extraColorsChoice) {
      extraColorsComplete = false;
      requiredMissing.push({
        key: "extra_colors",
        label: "Colores adicionales (Sí o No)",
        hint: "ALERTA: Responde en el Paso 6 si el producto tiene colores adicionales (Sí o No)",
        chipLabel: "ALERTA: Falta responder Colores adicionales",
      });
    } else if (extraColorsChoice === "yes") {
      if (extraVariantsList.length === 0) {
        extraColorsComplete = false;
        requiredMissing.push({
          key: "extra_colors",
          label: "Elegir colores adicionales",
          hint: "ALERTA: Elige al menos 1 color adicional o selecciona «No»",
          chipLabel: "ALERTA: Elige al menos 1 color adicional",
        });
      } else {
        for (let i = 0; i < extraVariantsList.length; i++) {
          const ev = extraVariantsList[i] || {};
          const evColor = String(ev.color || "").trim();
          const evLoc = String(ev.location_id || "").trim();
          const evSku = String(ev.sku || "").trim();
          const evPhotos = Array.isArray(ev.photos) ? ev.photos.filter(Boolean) : [];
          if (!evColor) {
            extraColorsComplete = false;
            requiredMissing.push({
              key: "extra_colors",
              label: `Nombre del color adicional #${i + 1}`,
              hint: `ALERTA: Falta el nombre del color adicional #${i + 1}`,
              chipLabel: `ALERTA: Falta nombre de color #${i + 1}`,
            });
            break;
          }
          if (!evLoc) {
            extraColorsComplete = false;
            requiredMissing.push({
              key: "extra_colors",
              label: `Sede del color «${evColor}»`,
              hint: `ALERTA: Elige en qué sede está el color «${evColor}»`,
              chipLabel: `ALERTA: Falta sede en «${evColor}»`,
            });
            break;
          }
          if (!evSku) {
            extraColorsComplete = false;
            requiredMissing.push({
              key: "extra_colors",
              label: `SKU del color «${evColor}»`,
              hint: `ALERTA: Falta el código SKU para el color «${evColor}»`,
              chipLabel: `ALERTA: Falta SKU en «${evColor}»`,
            });
            break;
          }
          if (evPhotos.length === 0) {
            extraColorsComplete = false;
            requiredMissing.push({
              key: "extra_colors",
              label: `Fotos del color «${evColor}»`,
              hint: `ALERTA: Sube al menos 1 foto para el color «${evColor}»`,
              chipLabel: `ALERTA: Falta foto en «${evColor}»`,
            });
            break;
          }
        }
      }
    }
  }

  const webMissing = [];
  if (inWebCat && wantWeb) {
    if (photos.length === 0) {
      webMissing.push({
        key: "photo",
        label: "Ingresar al menos 1 foto",
        hint: "ALERTA: Falta ingresar la foto",
        chipLabel: "ALERTA: Falta ingresar la foto",
      });
    }
    if (countedBranches === 0) {
      webMissing.push({
        key: "stock",
        label: "Ingresar stock en al menos una sede",
        hint: "ALERTA: Te falta ingresar stock en sede",
        chipLabel: "ALERTA: Te falta ingresar stock",
      });
    } else if (!hasAnyStock) {
      webMissing.push({
        key: "stock_zero",
        label: "Stock mayor a 0 para mostrarse en la web",
        hint: "ALERTA: Te falta stock mayor a 0 para la web",
        chipLabel: "ALERTA: Stock en 0 (falta stock web)",
        softOnly: true,
      });
    }
  }

  const optionalTips = [];
  if (inWebCat && wantWeb && !note) {
    optionalTips.push({
      key: "note",
      label: "Agregar descripción para clientas (opcional)",
      hint: "Ayuda a explicar tela, tallas o detalles",
      chipLabel: "+ Descripción (opcional)",
    });
  }

  const step1Complete =
    hasName &&
    hasSku &&
    hasValidCost &&
    hasSize &&
    hasColor &&
    hasSupplier &&
    hasSupplierRating;

  const canSave = requiredMissing.length === 0;
  const canPublishNow = canSave && inWebCat && wantWeb && photos.length > 0 && hasAnyStock;
  const needsWebBlockConfirm = canSave && inWebCat && wantWeb && (photos.length === 0 || countedBranches === 0);

  return {
    hasName,
    hasSku,
    hasValidCost,
    hasSize,
    hasColor,
    hasSupplier,
    hasSupplierRating,
    hasNote,
    step1Complete,
    hasCategory,
    hasValidPrice,
    hasMinimumStock,
    extraColorsComplete,
    canSave,
    canPublishNow,
    needsWebBlockConfirm,
    requiredMissing,
    webMissing,
    optionalTips,
  };
}

function computeGuidedProductProgress(snap = {}) {
  const r = analyzeProductReadiness(snap);
  const countedBranches = Number(snap.countedBranches || 0);
  const hasStockReady =
    r.hasMinimumStock &&
    (snap.wantWeb && snap.inWebCat ? Boolean(snap.hasAnyStock) : countedBranches > 0);
  const hasPhoto = Array.isArray(snap.photos) && snap.photos.filter(Boolean).length > 0;
  const steps = [
    { key: "name", num: 1, short: "Datos", prompt: "Completa los datos obligatorios de la prenda", done: r.step1Complete },
    { key: "category", num: 2, short: "Categoría", prompt: "Elige la categoría", done: r.hasCategory },
    { key: "price", num: 3, short: "Precio", prompt: "Escribe el precio en soles (S/)", done: r.hasValidPrice },
    { key: "stock", num: 4, short: "Stock", prompt: "Indica cuántas unidades tienes", done: hasStockReady },
    { key: "photo", num: 5, short: "Foto", prompt: "Sube al menos 1 foto de la prenda", done: hasPhoto },
  ];
  if (snap.hasExtraColorsStep || snap.requireExtraColorsChoice) {
    steps.push({
      key: "colors",
      num: 6,
      short: "Colores",
      prompt: snap.extraColorsChoice === "yes"
        ? "Completa los colores adicionales (sede, stock, SKU y fotos)"
        : "Responde si el producto tiene colores adicionales (Sí o No)",
      done: r.extraColorsComplete,
    });
  }
  const completedCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done) || null;
  return {
    steps,
    completedCount,
    totalSteps: steps.length,
    percent: Math.round((completedCount / steps.length) * 100),
    nextStep,
    allComplete: nextStep === null,
  };
}

function syncAdjacentFieldHint(containerEl, hintText, isTip = false) {
  if (!containerEl) return;
  let headerRow = containerEl.querySelector(":scope > .field-label-row");
  const primaryLabel =
    headerRow?.querySelector("span:not(.field-inline-hint), label") ||
    containerEl.querySelector(":scope > span:not(.field-inline-hint), :scope > label");

  if (!headerRow && primaryLabel) {
    headerRow = document.createElement("span");
    headerRow.className = "field-label-row";
    primaryLabel.parentNode.insertBefore(headerRow, primaryLabel);
    headerRow.appendChild(primaryLabel);
  }
  if (!headerRow) return;

  let hintEl = headerRow.querySelector(":scope > .field-inline-hint");
  if (!hintText) {
    if (hintEl) hintEl.remove();
    return;
  }
  if (!hintEl) {
    hintEl = document.createElement("span");
    headerRow.appendChild(hintEl);
  }
  hintEl.className = "field-inline-hint" + (isTip ? " is-tip" : "");
  hintEl.textContent = hintText;
}

function flashFieldAttention(boxEl, focusEl = null) {
  const target = focusEl || boxEl;
  if (boxEl && typeof boxEl.scrollIntoView === "function") {
    boxEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  const ringTarget = focusEl || boxEl;
  if (ringTarget) {
    ringTarget.classList.add("is-field-attention");
    clearTimeout(ringTarget._attentionTimer);
    ringTarget._attentionTimer = setTimeout(() => {
      ringTarget.classList.remove("is-field-attention");
    }, 2600);
  }
  if (target && typeof target.focus === "function") {
    try {
      target.focus({ preventScroll: true });
    } catch {
      target.focus();
    }
  }
}

function formatLiquidationDiscountInfo(priceCents, originalPriceCents) {
  const p = Number(priceCents || 0);
  const o = Number(originalPriceCents || 0);
  if (!(o > p && p >= 0)) return null;
  const savedCents = o - p;
  const pct = p > 0 ? Math.round((1 - p / o) * 100) : 100;
  return { savedCents, pct };
}

function parseSpecTokens(raw) {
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

const _inventoryColorGroupCache = new WeakMap();

function getInventoryColorGroupIndex(allProducts) {
  let index = _inventoryColorGroupCache.get(allProducts);
  if (index) return index;
  const byNameCat = new Map();
  const byNameAll = new Map();
  for (const sib of allProducts) {
    if (!sib || sib.archived_at) continue;
    const normName = normalizeDupName(sib.name);
    if (!normName) continue;
    const sibCat = canonicalCategory(sib.category || "");
    const entry = {
      sku: sib.sku,
      size: sib.size || "",
      available: sib.available,
      tokens: parseSpecTokens(sib.color),
    };
    let allList = byNameAll.get(normName);
    if (!allList) {
      allList = [];
      byNameAll.set(normName, allList);
    }
    allList.push(entry);

    const catKey = `${normName}\0${sibCat}`;
    let catList = byNameCat.get(catKey);
    if (!catList) {
      catList = [];
      byNameCat.set(catKey, catList);
    }
    catList.push(entry);
  }
  index = { byNameCat, byNameAll };
  _inventoryColorGroupCache.set(allProducts, index);
  return index;
}

function collectInventoryRowColors(product, allProducts = []) {
  const ownColors = parseSpecTokens(product?.color);
  const seen = new Set(ownColors.map((c) => c.toLowerCase()));
  const siblingColors = [];
  const normName = normalizeDupName(product?.name);
  const curCat = canonicalCategory(product?.category || "");
  if (normName && Array.isArray(allProducts)) {
    const index = getInventoryColorGroupIndex(allProducts);
    const group = curCat
      ? index.byNameCat.get(`${normName}\0${curCat}`)
      : index.byNameAll.get(normName);
    if (group) {
      for (const sib of group) {
        if (sib.sku === product.sku) continue;
        for (const col of sib.tokens) {
          const key = col.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          siblingColors.push({
            color: col,
            sku: sib.sku,
            size: sib.size,
            available: sib.available,
          });
        }
      }
    }
  }
  const totalColors = ownColors.length + siblingColors.length;
  return {
    ownColors,
    siblingColors,
    totalColors,
    isMultiColor: totalColors > 1,
  };
}

function renderInventoryColorCell(p, allProducts = []) {
  const info = collectInventoryRowColors(p, allProducts);
  const ownHtml = info.ownColors.length
    ? info.ownColors
        .map(
          (col) =>
            `<span class="inv-color-badge is-primary"><span class="color-swatch-dot" style="background:${esc(resolveColorHex(col))};"></span>${esc(col)}</span>`,
        )
        .join("")
    : '<span class="subtle">—</span>';
  const sizeHtml = p.size ? `<span class="inv-size-tag">${esc(p.size)}</span>` : "";
  if (!info.isMultiColor) {
    return `<div class="inv-color-cell"><div class="inv-color-main-row">${ownHtml}${sizeHtml}</div></div>`;
  }
  const multiBadge = `<span class="inv-multicolor-pill" title="Este modelo cuenta con ${info.totalColors} colores registrados"><span class="color-swatch-dot" style="background:conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444);"></span>${info.totalColors} colores</span>`;
  const siblingsHtml = info.siblingColors.length
    ? `<div class="inv-color-siblings-row">${multiBadge}${info.siblingColors
        .map(
          (s) =>
            `<button type="button" class="inv-color-sibling-chip" data-product-edit="${esc(s.sku)}" title="Ver / editar color ${esc(s.color)} (Cód. ${esc(s.sku)})"><span class="color-swatch-dot" style="background:${esc(resolveColorHex(s.color))};"></span><span>${esc(s.color)}</span></button>`,
        )
        .join("")}</div>`
    : `<div class="inv-color-siblings-row">${multiBadge}</div>`;
  return `<div class="inv-color-cell"><div class="inv-color-main-row">${ownHtml}${sizeHtml}</div>${siblingsHtml}</div>`;
}

function collectPreviewVariantSummary(name, category, sizeRaw, colorRaw, extraVariants = []) {
  const cleanName = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  const curCat = canonicalCategory(category || "");
  const colors = [];
  const seenColors = new Set();
  const sizes = [];
  const seenSizes = new Set();
  const photosByColor = {};
  const addColor = (c, photoUrls = []) => {
    const k = c.toLowerCase();
    if (!c) return;
    if (!seenColors.has(k)) {
      seenColors.add(k);
      colors.push(c);
    }
    if (Array.isArray(photoUrls) && photoUrls.length && !photosByColor[k]) {
      photosByColor[k] = photoUrls.filter(Boolean);
    }
  };
  const addSize = (s) => {
    const k = s.toLowerCase();
    if (s && !seenSizes.has(k)) {
      seenSizes.add(k);
      sizes.push(s);
    }
  };
  for (const c of parseSpecTokens(colorRaw)) addColor(c);
  for (const s of parseSpecTokens(sizeRaw)) addSize(s);
  if (Array.isArray(extraVariants)) {
    for (const ev of extraVariants) {
      const evPhotos = Array.isArray(ev?.photos) ? ev.photos : [];
      for (const c of parseSpecTokens(ev?.color)) addColor(c, evPhotos);
      for (const s of parseSpecTokens(ev?.size)) addSize(s);
    }
  }
  if (cleanName && Array.isArray(state.products)) {
    for (const pr of state.products) {
      if (pr.archived_at) continue;
      const prName = String(pr.name || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
      if (prName !== cleanName) continue;
      if (curCat && canonicalCategory(pr.category) !== curCat) continue;
      const sibImg = pr.image ? [galleryImageUrl(pr.image)] : [];
      for (const c of parseSpecTokens(pr.color)) addColor(c, sibImg);
      for (const s of parseSpecTokens(pr.size)) addSize(s);
    }
  }
  return { colors, sizes, photosByColor };
}

function renderWebPreviewPrice(el, priceCents, originalPriceCents, category, showDiscount = false) {
  if (!el) return;
  const isSaleCat = canonicalCategory(category) === "Liquidación";
  const p = Number(priceCents || 0);
  const o = Number(originalPriceCents || 0);
  const hasOrig = o > p && p > 0;
  const isSale = isSaleCat || hasOrig;
  el.classList.toggle("is-sale", isSale);
  el.textContent = "";
  el.appendChild(document.createTextNode(cash(p)));
  if (hasOrig) {
    const del = document.createElement("del");
    del.textContent = cash(o);
    el.appendChild(del);
    if (showDiscount) {
      const info = formatLiquidationDiscountInfo(p, o);
      if (info && info.pct > 0) {
        const disc = document.createElement("span");
        disc.className = "discount-label";
        disc.textContent = `Ahorras ${info.pct}%`;
        el.appendChild(disc);
      }
    }
  }
}

function formatPanelPriceCell(p) {
  const isLiq = canonicalCategory(p?.category) === "Liquidación";
  const saleCents = Number(p?.price_cents || 0);
  const origCents = Number(p?.original_price_cents || 0);
  const info = formatLiquidationDiscountInfo(saleCents, origCents);
  if (isLiq || info) {
    const delHtml = info ? ` <del class="price-orig-panel">${cash(origCents)}</del>` : "";
    const pctHtml = info && info.pct > 0 ? ` <span class="badge red">-${info.pct}%</span>` : "";
    return `<strong class="price-sale-panel">${cash(saleCents)}</strong>${delHtml}${pctHtml}`;
  }
  return `<strong>${cash(saleCents)}</strong>`;
}

function openFullWebPreviewStudio(opts) {
  let studio = $("#web-full-preview-dialog");
  if (!studio) {
    studio = document.createElement("dialog");
    studio.id = "web-full-preview-dialog";
    studio.className = "web-studio-dialog";
    document.body.appendChild(studio);
  }

  const snap = opts.getSnapshot();
  let activeView = "detail";
  let activePhotoIdx = 0;
  let activePreviewColor = "";
  let activePreviewSize = "";
  let showRequiredErrors = false;
  let pendingWebConfirm = false;

  const catOptionsHtml = (opts.categoryOptions || [])
    .map((o) => `<option value="${esc(o.value)}" ${o.value === snap.category ? "selected" : ""}>${esc(o.label)}</option>`)
    .join("");

  studio.innerHTML = `
    <div class="web-studio-shell" data-mobile-pane="editor">
      <div class="web-studio-head">
        <div class="web-studio-title-wrap">
          <h3>Vista previa completa en ${esc(state.company?.name || "tu catálogo web")}</h3>
          <p>Personaliza cómo se verá este modelo y revisa qué tiendas mostrarán disponibilidad.</p>
        </div>
        <button type="button" class="icon-button" id="wfs-close-top" aria-label="Volver al producto sin guardar">${icon("close")}</button>
      </div>
      <div class="web-studio-mobile-switch" role="tablist" aria-label="Cambiar entre edición y vista previa móvil">
        <button type="button" class="web-studio-mobile-tab is-active" data-studio-pane="editor" role="tab" aria-selected="true">${icon("edit", 14)} 1. Editar datos</button>
        <button type="button" class="web-studio-mobile-tab" data-studio-pane="canvas" role="tab" aria-selected="false">${icon("eye", 14)} 2. Ver en la web</button>
      </div>
      <div class="web-studio-body">
        <div class="web-studio-editor">
          <div class="web-studio-field">
            <label for="wfs-name">Nombre en la web</label>
            <input id="wfs-name" type="text" maxlength="180" value="${esc(snap.name)}" placeholder="Nombre del vestido o accesorio" />
          </div>
          <div class="web-studio-row2">
            <div class="web-studio-field">
              <label for="wfs-category">Colección web</label>
              <select id="wfs-category">${catOptionsHtml}</select>
            </div>
            <div class="web-studio-field">
              <label for="wfs-price" id="wfs-price-label">${canonicalCategory(snap.category) === "Liquidación" ? "Precio en liquidación (S/)" : "Precio (S/)"}</label>
              <input id="wfs-price" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(snap.priceRaw)}" placeholder="0.00" />
            </div>
          </div>
          <div class="web-studio-row2" id="wfs-liq-row" style="${canonicalCategory(snap.category) === "Liquidación" ? "" : "display:none;"}">
            <div class="web-studio-field">
              <label for="wfs-original-price">Precio real / antes (S/)</label>
              <input id="wfs-original-price" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(snap.originalPriceRaw || "")}" placeholder="Ej. 289.00" />
            </div>
            <div class="web-studio-field">
              <label>Descuento en tienda</label>
              <div id="wfs-discount-preview" class="subtle" style="padding:8px 0;font-weight:700;color:#b71925;">—</div>
            </div>
          </div>
          <div class="web-studio-row2">
            <div class="web-studio-field">
              <label for="wfs-size">Talla visible</label>
              <input id="wfs-size" type="text" maxlength="30" value="${esc(snap.size)}" placeholder="Ej: S / M / Estándar" />
            </div>
            <div class="web-studio-field">
              <label for="wfs-color">Color visible</label>
              <input id="wfs-color" type="text" maxlength="40" value="${esc(snap.color)}" placeholder="Ej: Rojo rubí" />
            </div>
          </div>
          <div class="web-studio-field">
            <label for="wfs-note">Descripción personalizada para tus clientas</label>
            <div class="web-studio-toolbar" id="wfs-toolbar">
              <button type="button" class="web-studio-tool-btn" data-fmt="bold">Negrita</button>
              <button type="button" class="web-studio-tool-btn" data-fmt="bullet">• Viñeta</button>
              <button type="button" class="web-studio-tool-btn" data-fmt="fabric">+ Tela</button>
              <button type="button" class="web-studio-tool-btn" data-fmt="occasion">+ Ocasión</button>
              <button type="button" class="web-studio-tool-btn" data-fmt="fit">+ Entalle</button>
            </div>
            <textarea id="wfs-note" rows="5" maxlength="2000" placeholder="Escribe libremente los detalles que enamorarán a tu clienta: caída de la tela, escote, ocasiones ideales o recomendaciones de uso…">${esc(snap.note)}</textarea>
            <div class="web-studio-hint-row">
              <span>Tip: usa **texto** para resaltar y «• » para listas.</span>
              <span id="wfs-char-count">${snap.note.length} / 2000</span>
            </div>
          </div>
          <button type="button" class="button secondary web-studio-mobile-cta" id="wfs-jump-canvas">${icon("eye", 15)} Ver cómo queda en la web →</button>
          <div class="prod-readiness-bar" id="wfs-readiness-banner" aria-live="polite"></div>
        </div>
        <div class="web-studio-stage">
          <div class="web-studio-stage-bar">
            <div class="web-studio-tabs" role="tablist">
              <button type="button" class="web-studio-tab" id="wfs-tab-detail" data-studio-view="detail" role="tab" aria-selected="true">${esc(getWebDetailTabLabel(snap.category))}</button>
              <button type="button" class="web-studio-tab" data-studio-view="collection" role="tab" aria-selected="false">En la colección</button>
            </div>
            <span class="badge" id="wfs-web-status-pill">Calculando…</span>
          </div>
          <div class="web-studio-browser-frame" id="wfs-preview-canvas"></div>
          <p class="subtle" id="wfs-privacy-note" style="margin:0;">
            En la página web tus clientas nunca ven las cantidades exactas de tu inventario: solo si cada sede tiene stock o no.
          </p>
        </div>
      </div>
      <div class="web-studio-foot">
        <span class="web-studio-foot-status" id="wfs-foot-status">Los cambios se ven en tiempo real. Pulsa «Guardar datos» para guardarlos.</span>
        <div class="web-studio-foot-group">
          <button type="button" class="button" id="wfs-apply-btn">← Volver al producto</button>
          <button type="button" class="button primary" id="wfs-save-btn">Guardar datos</button>
        </div>
      </div>
    </div>
  `;

  const wfsName = $("#wfs-name", studio);
  const wfsCategory = $("#wfs-category", studio);
  const wfsPrice = $("#wfs-price", studio);
  const wfsOrigPrice = $("#wfs-original-price", studio);
  const wfsPriceLabel = $("#wfs-price-label", studio);
  const wfsLiqRow = $("#wfs-liq-row", studio);
  const wfsDiscountPreview = $("#wfs-discount-preview", studio);
  const wfsSize = $("#wfs-size", studio);
  const wfsColor = $("#wfs-color", studio);
  const wfsNote = $("#wfs-note", studio);
  const charCount = $("#wfs-char-count", studio);
  const statusPill = $("#wfs-web-status-pill", studio);
  const tabDetailBtn = $("#wfs-tab-detail", studio);
  const readinessEl = $("#wfs-readiness-banner", studio);
  const footStatusEl = $("#wfs-foot-status", studio);
  const canvas = $("#wfs-preview-canvas", studio);

  const buildStudioSnapshot = () => {
    const live = opts.getSnapshot();
    const curCat = canonicalCategory(wfsCategory.value.trim() || live.category || "Vestidos cortos con brillo");
    const pRaw = wfsPrice.value;
    const pNum = Number(pRaw);
    const priceCents = pRaw === "" || isNaN(pNum) ? live.priceCents : Math.round(pNum * 100);
    const oRaw = wfsOrigPrice ? wfsOrigPrice.value : (live.originalPriceRaw || "");
    const oNum = Number(oRaw);
    const origPriceCents = curCat === "Liquidación" && oRaw !== "" && !isNaN(oNum) && oNum > 0
      ? Math.round(oNum * 100)
      : (curCat === "Liquidación" ? (live.originalPriceCents || null) : null);
    return {
      ...live,
      name: wfsName.value,
      displayName: wfsName.value.trim() || "Nuevo modelo en catálogo",
      category: curCat,
      priceRaw: pRaw,
      priceCents,
      originalPriceRaw: curCat === "Liquidación" ? oRaw : "",
      originalPriceCents: origPriceCents,
      size: wfsSize.value.trim(),
      color: wfsColor.value.trim(),
      note: wfsNote.value,
      inWebCat: WEB_CATEGORY_SET.has(curCat),
      wantWeb: WEB_CATEGORY_SET.has(curCat) && live.wantWeb,
    };
  };

  const studioShell = $(".web-studio-shell", studio);
  const setMobileStudioPane = (pane) => {
    const nextPane = pane === "canvas" ? "canvas" : "editor";
    if (studioShell) studioShell.dataset.mobilePane = nextPane;
    studio.querySelectorAll("[data-studio-pane]").forEach((btn) => {
      const active = btn.dataset.studioPane === nextPane;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const bodyEl = $(".web-studio-body", studio);
    if (bodyEl) bodyEl.scrollTop = 0;
  };
  studio.querySelectorAll("[data-studio-pane]").forEach((btn) => {
    btn.onclick = () => setMobileStudioPane(btn.dataset.studioPane);
  });
  const jumpCanvasBtn = $("#wfs-jump-canvas", studio);
  if (jumpCanvasBtn) jumpCanvasBtn.onclick = () => setMobileStudioPane("canvas");

  const focusStudioTarget = (key) => {
    if (key === "name" || key === "category" || key === "price" || key === "note") {
      setMobileStudioPane("editor");
    }
    if (key === "name") return flashFieldAttention(wfsName.closest(".web-studio-field"), wfsName);
    if (key === "category") return flashFieldAttention(wfsCategory.closest(".web-studio-field"), wfsCategory);
    if (key === "price") return flashFieldAttention(wfsPrice.closest(".web-studio-field"), wfsPrice);
    if (key === "note") return flashFieldAttention(wfsNote.closest(".web-studio-field"), wfsNote);
    if (key === "photo" || key === "stock" || key === "stock_zero" || key === "minimum_stock") {
      closeStudio();
      opts.onSaveRequest?.({ action: "jump", targetKey: key });
    }
  };

  const renderReadiness = (curSnap) => {
    const r = analyzeProductReadiness(curSnap);
    if (showRequiredErrors) {
      const reqMap = Object.fromEntries(r.requiredMissing.map((x) => [x.key, x]));
      syncAdjacentFieldHint(wfsName.closest(".web-studio-field"), reqMap.name?.hint || "");
      syncAdjacentFieldHint(wfsCategory.closest(".web-studio-field"), reqMap.category?.hint || "");
      syncAdjacentFieldHint(wfsPrice.closest(".web-studio-field"), reqMap.price?.hint || "");
    } else {
      syncAdjacentFieldHint(wfsName.closest(".web-studio-field"), "");
      syncAdjacentFieldHint(wfsCategory.closest(".web-studio-field"), "");
      syncAdjacentFieldHint(wfsPrice.closest(".web-studio-field"), "");
    }

    readinessEl.textContent = "";

    if (pendingWebConfirm && r.canSave && r.needsWebBlockConfirm) {
      readinessEl.className = "prod-readiness-bar is-alert";
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      head.textContent = "Aún falta completar requisitos para mostrarse en la web:";
      const desc = document.createElement("div");
      desc.textContent = r.webMissing.map((x) => `• ${x.label}`).join(" · ");
      const actions = document.createElement("div");
      actions.className = "prod-readiness-chips";
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "readiness-chip is-required";
      jumpBtn.textContent = "Ir a completar foto / stock";
      jumpBtn.onclick = () => focusStudioTarget(r.webMissing[0]?.key || "photo");
      const forceSaveBtn = document.createElement("button");
      forceSaveBtn.type = "button";
      forceSaveBtn.className = "readiness-chip";
      forceSaveBtn.textContent = "Guardar en el panel igual";
      forceSaveBtn.onclick = () => {
        closeStudio();
        opts.onSaveRequest?.({ action: "save" });
      };
      actions.append(jumpBtn, forceSaveBtn);
      readinessEl.append(head, desc, actions);
      footStatusEl.className = "web-studio-foot-status is-warn";
      footStatusEl.textContent = "Elige si prefieres completar foto/stock o guardar ahora en el panel.";
      return r;
    }

    if (!r.canSave) {
      readinessEl.className = "prod-readiness-bar" + (showRequiredErrors ? " is-alert" : "");
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      head.textContent = showRequiredErrors
        ? "Completa estos datos obligatorios antes de guardar:"
        : "Te falta completar para poder guardar:";
      const chips = document.createElement("div");
      chips.className = "prod-readiness-chips";
      for (const item of r.requiredMissing) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "readiness-chip is-required";
        setIconText(b, "alert", item.chipLabel, 13);
        b.onclick = () => focusStudioTarget(item.key);
        chips.appendChild(b);
      }
      for (const item of r.webMissing) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "readiness-chip";
        b.textContent = item.chipLabel;
        b.onclick = () => focusStudioTarget(item.key);
        chips.appendChild(b);
      }
      readinessEl.append(head, chips);
      footStatusEl.className = "web-studio-foot-status " + (showRequiredErrors ? "is-error" : "is-warn");
      footStatusEl.textContent = "Los cambios aquí aún no se guardan. Completa los datos pendientes.";
    } else if (r.webMissing.length > 0) {
      readinessEl.className = "prod-readiness-bar is-alert";
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      setIconText(head, "alert", "ALERTA: Para aparecer en la web te falta completar:", 14);
      const chips = document.createElement("div");
      chips.className = "prod-readiness-chips";
      for (const item of r.webMissing) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "readiness-chip is-required";
        setIconText(b, "alert", `${item.chipLabel} →`, 13);
        b.onclick = () => focusStudioTarget(item.key);
        chips.appendChild(b);
      }
      readinessEl.append(head, chips);
      footStatusEl.className = "web-studio-foot-status is-error";
      footStatusEl.textContent = "Completa lo marcado en rojo (foto o stock) para mostrarse en la web.";
    } else {
      readinessEl.className = "prod-readiness-bar is-ok";
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      setIconText(
        head,
        "check",
        r.canPublishNow
          ? "Completo: listo para guardar y mostrarse en tu catálogo web"
          : "Datos listos para guardar en tu panel",
        14,
      );
      readinessEl.appendChild(head);
      if (r.optionalTips.length) {
        const chips = document.createElement("div");
        chips.className = "prod-readiness-chips";
        for (const tip of r.optionalTips) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "readiness-chip";
          b.textContent = tip.chipLabel;
          b.onclick = () => focusStudioTarget(tip.key);
          chips.appendChild(b);
        }
        readinessEl.appendChild(chips);
      }
      footStatusEl.className = "web-studio-foot-status";
      footStatusEl.textContent = "Pulsa «Guardar datos» para confirmar o «Volver al producto» para seguir en la ficha.";
    }
    return r;
  };

  const renderStage = () => {
    const live = buildStudioSnapshot();
    const curName = live.displayName;
    const curCat = live.category;
    const priceCents = live.priceCents;
    const origPriceCents = live.originalPriceCents;
    const curSize = live.size;
    const curColor = live.color;
    const curNote = live.note;
    const isLiqCat = curCat === "Liquidación";
    if (wfsPriceLabel) wfsPriceLabel.textContent = isLiqCat ? "Precio en liquidación (S/)" : "Precio (S/)";
    if (wfsLiqRow) wfsLiqRow.style.display = isLiqCat ? "" : "none";
    if (wfsDiscountPreview) {
      const dInfo = isLiqCat ? formatLiquidationDiscountInfo(priceCents, origPriceCents) : null;
      wfsDiscountPreview.textContent = dInfo
        ? `-${dInfo.pct}% · Ahorro de ${cash(dInfo.savedCents)}`
        : isLiqCat
          ? "Se mostrará en rojo en la web"
          : "—";
    }
    charCount.textContent = `${curNote.length} / 2000`;
    if (tabDetailBtn) tabDetailBtn.textContent = getWebDetailTabLabel(curCat);
    renderReadiness(live);

    const inWebCat = live.inWebCat;
    const isVisible = inWebCat && live.wantWeb && live.hasAnyStock;

    if (!inWebCat) {
      statusPill.className = "badge gray";
      statusPill.textContent = "Solo en tu tienda";
    } else if (!live.wantWeb) {
      statusPill.className = "badge gray";
      statusPill.textContent = "Oculto en la web";
    } else if (live.isSoldOut) {
      statusPill.className = "badge red";
      statusPill.textContent = "Agotado · Oculto en la web";
    } else if (live.countedBranches === 0) {
      statusPill.className = "badge orange";
      statusPill.textContent = "Falta contar stock";
    } else {
      statusPill.className = "badge stock-green";
      statusPill.textContent = "Publicado automáticamente";
    }

    const previewSpec = collectPreviewVariantSummary(curName, curCat, curSize, curColor, live.extraVariants || []);
    if (!activePreviewColor || !previewSpec.colors.includes(activePreviewColor)) {
      activePreviewColor = previewSpec.colors[0] || "";
    }
    if (!activePreviewSize || !previewSpec.sizes.includes(activePreviewSize)) {
      activePreviewSize = previewSpec.sizes[0] || "";
    }
    const colorSpecificPhotos = activePreviewColor ? previewSpec.photosByColor[activePreviewColor.toLowerCase()] : null;
    const photos = (colorSpecificPhotos && colorSpecificPhotos.length) ? colorSpecificPhotos : (live.photos || []);
    if (activePhotoIdx >= photos.length) activePhotoIdx = 0;

    canvas.textContent = "";

    if (activeView === "detail") {
      const grid = document.createElement("div");
      grid.className = "web-studio-detail-grid";

      const gallery = document.createElement("div");
      gallery.className = "web-studio-gallery";
      const mainBox = document.createElement("div");
      mainBox.className = "web-studio-main-photo";
      if (photos[activePhotoIdx]) {
        const img = document.createElement("img");
        img.src = photos[activePhotoIdx];
        img.alt = curName;
        mainBox.appendChild(img);
      } else {
        const ph = document.createElement("span");
        ph.style.cssText = "font-size:0.78rem;color:#858279;text-align:center;padding:12px;";
        ph.textContent = "Sin foto aún";
        mainBox.appendChild(ph);
      }
      gallery.appendChild(mainBox);

      if (photos.length > 1) {
        const thumbs = document.createElement("div");
        thumbs.className = "web-studio-thumbs";
        photos.forEach((src, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "web-studio-thumb-btn" + (i === activePhotoIdx ? " is-active" : "");
          btn.setAttribute("aria-label", `Ver foto ${i + 1}`);
          const tImg = document.createElement("img");
          tImg.src = src;
          tImg.alt = "";
          btn.appendChild(tImg);
          btn.onclick = () => {
            activePhotoIdx = i;
            renderStage();
          };
          thumbs.appendChild(btn);
        });
        gallery.appendChild(thumbs);
      }

      const copy = document.createElement("div");
      copy.className = "web-studio-detail-copy";

      const eyebrow = document.createElement("div");
      eyebrow.className = "web-studio-eyebrow";
      eyebrow.textContent = inWebCat ? `Colección · ${curCat}` : `Categoría · ${curCat}`;
      copy.appendChild(eyebrow);

      const h4 = document.createElement("h4");
      h4.className = "web-studio-detail-title";
      h4.textContent = curName;
      copy.appendChild(h4);

      const priceEl = document.createElement("div");
      priceEl.className = "web-studio-detail-price";
      renderWebPreviewPrice(priceEl, priceCents, origPriceCents, curCat, true);
      copy.appendChild(priceEl);

      if (previewSpec.colors.length || previewSpec.sizes.length) {
        const variantBox = document.createElement("div");
        variantBox.className = "web-studio-variant-box";
        if (previewSpec.colors.length) {
          const cGroup = document.createElement("div");
          cGroup.className = "web-studio-variant-group";
          const cLbl = document.createElement("span");
          cLbl.className = "web-studio-variant-label";
          cLbl.textContent = `Color: ${activePreviewColor}`;
          const cRow = document.createElement("div");
          cRow.className = "web-studio-swatch-row";
          for (const colName of previewSpec.colors) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "web-studio-color-swatch" + (colName === activePreviewColor ? " is-active" : "");
            btn.setAttribute("aria-pressed", String(colName === activePreviewColor));
            const dot = document.createElement("span");
            dot.className = "web-studio-swatch-square";
            dot.style.background = resolveColorHex(colName);
            const txt = document.createElement("span");
            txt.textContent = colName;
            btn.append(dot, txt);
            btn.onclick = () => {
              activePreviewColor = colName;
              renderStage();
            };
            cRow.appendChild(btn);
          }
          cGroup.append(cLbl, cRow);
          variantBox.appendChild(cGroup);
        }
        if (previewSpec.sizes.length) {
          const sGroup = document.createElement("div");
          sGroup.className = "web-studio-variant-group";
          const sLbl = document.createElement("span");
          sLbl.className = "web-studio-variant-label";
          sLbl.textContent = `Talla: ${activePreviewSize}`;
          const sRow = document.createElement("div");
          sRow.className = "web-studio-swatch-row";
          for (const szName of previewSpec.sizes) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "web-studio-size-box" + (szName === activePreviewSize ? " is-active" : "");
            btn.setAttribute("aria-pressed", String(szName === activePreviewSize));
            btn.textContent = szName;
            btn.onclick = () => {
              activePreviewSize = szName;
              renderStage();
            };
            sRow.appendChild(btn);
          }
          sGroup.append(sLbl, sRow);
          variantBox.appendChild(sGroup);
        }
        copy.appendChild(variantBox);
      }

      const rich = document.createElement("div");
      rich.className = "web-studio-rich-desc";
      appendFormattedWebDescription(
        rich,
        curNote,
        "Escribe una descripción a la izquierda para contarle a tus clientas sobre la tela, entalle y ocasión.",
      );
      copy.appendChild(rich);

      const saga = document.createElement("div");
      saga.className = "web-studio-saga-box";
      const sagaHead = document.createElement("div");
      sagaHead.className = "web-studio-saga-head";
      const shLeft = document.createElement("span");
      shLeft.textContent = "Buscar en qué tiendas hay";
      const shRight = document.createElement("small");
      shRight.textContent = "Sin mostrar cantidades";
      sagaHead.append(shLeft, shRight);
      saga.appendChild(sagaHead);

      const sagaList = document.createElement("div");
      sagaList.className = "web-studio-saga-list";
      const branches = live.branches || [];
      if (branches.length) {
        for (const b of branches) {
          const row = document.createElement("div");
          row.className = "web-studio-saga-row";
          const st = document.createElement("div");
          st.className = "web-studio-saga-store";
          const stName = document.createElement("strong");
          stName.textContent = b.name;
          st.appendChild(stName);
          if (b.address) {
            const stAddr = document.createElement("span");
            stAddr.textContent = b.address;
            st.appendChild(stAddr);
          }
          const badge = document.createElement("span");
          badge.className = "web-studio-saga-status " + (b.has_qty ? "is-in" : "is-out");
          badge.textContent = b.has_qty ? "Con stock" : "Sin stock";
          row.append(st, badge);
          sagaList.appendChild(row);
        }
      } else {
        const emptyRow = document.createElement("div");
        emptyRow.className = "web-studio-saga-row";
        emptyRow.textContent = "Aún no hay sedes registradas.";
        sagaList.appendChild(emptyRow);
      }
      saga.appendChild(sagaList);
      copy.appendChild(saga);

      const cta = document.createElement("span");
      cta.className = "web-studio-cta";
      cta.textContent = "Consultar por WhatsApp ↗";
      copy.appendChild(cta);

      grid.append(gallery, copy);
      canvas.appendChild(grid);
    } else {
      const collGrid = document.createElement("div");
      collGrid.className = "web-studio-coll-grid";

      const mainCard = document.createElement("div");
      mainCard.className = "web-studio-coll-card" + (isVisible ? "" : " is-ghost");
      const imgWrap = document.createElement("div");
      imgWrap.className = "web-studio-coll-img";
      if (photos[0]) {
        const img = document.createElement("img");
        img.src = photos[0];
        img.alt = curName;
        imgWrap.appendChild(img);
      } else {
        const ph = document.createElement("span");
        ph.style.cssText = "font-size:0.78rem;color:#858279;";
        ph.textContent = "Sin foto aún";
        imgWrap.appendChild(ph);
      }
      if (curSize) {
        const badge = document.createElement("span");
        badge.className = "web-studio-coll-badge";
        badge.textContent = `TALLA ${curSize.toUpperCase()}`;
        imgWrap.appendChild(badge);
      }
      const cEyebrow = document.createElement("div");
      cEyebrow.className = "web-studio-eyebrow";
      cEyebrow.textContent = curCat;
      const cTitle = document.createElement("h4");
      cTitle.className = "web-studio-coll-title";
      cTitle.textContent = curName;
      const cPrice = document.createElement("div");
      cPrice.className = "web-studio-detail-price";
      renderWebPreviewPrice(cPrice, priceCents, origPriceCents, curCat, false);
      const collSpec = collectPreviewVariantSummary(curName, curCat, curSize, curColor, live.extraVariants || []);
      let cSwatches = null;
      if (collSpec.colors.length || collSpec.sizes.length) {
        cSwatches = document.createElement("div");
        cSwatches.className = "web-studio-coll-variants";
        if (collSpec.colors.length) {
          const dotRow = document.createElement("div");
          dotRow.className = "web-studio-coll-swatches";
          for (const colName of collSpec.colors.slice(0, 6)) {
            const dot = document.createElement("span");
            dot.className = "web-studio-coll-dot";
            dot.style.background = resolveColorHex(colName);
            dot.title = colName;
            dotRow.appendChild(dot);
          }
          if (collSpec.colors.length > 1) {
            const lbl = document.createElement("small");
            lbl.textContent = `${collSpec.colors.length} colores`;
            dotRow.appendChild(lbl);
          }
          cSwatches.appendChild(dotRow);
        }
        if (collSpec.sizes.length) {
          const szRow = document.createElement("div");
          szRow.className = "web-studio-coll-sizes";
          for (const szName of collSpec.sizes.slice(0, 5)) {
            const chip = document.createElement("span");
            chip.className = "web-studio-coll-size";
            chip.textContent = szName;
            szRow.appendChild(chip);
          }
          cSwatches.appendChild(szRow);
        }
      }
      const cMeta = document.createElement("div");
      cMeta.className = "web-studio-coll-meta";
      const inStores = (live.branches || []).filter((b) => b.has_qty).map((b) => b.name);
      cMeta.textContent = isVisible
        ? inStores.length
          ? `Disponible en: ${inStores.join(" · ")}`
          : "Visible en la web"
        : !inWebCat
          ? "Categoría sin tarjeta web aún"
          : live.isSoldOut
            ? "Oculto por stock 0 (sigue en tu panel)"
            : "Oculto por ahora en la página web";
      if (cSwatches) mainCard.append(imgWrap, cEyebrow, cTitle, cPrice, cSwatches, cMeta);
      else mainCard.append(imgWrap, cEyebrow, cTitle, cPrice, cMeta);
      collGrid.appendChild(mainCard);

      const refCard = document.createElement("div");
      refCard.className = "web-studio-coll-card";
      refCard.style.opacity = "0.72";
      const refBox = document.createElement("div");
      refBox.className = "web-studio-coll-img";
      const refLabel = document.createElement("span");
      refLabel.style.cssText = "font-size:0.75rem;color:#7a766d;text-align:center;padding:16px;";
      refLabel.textContent = inWebCat
        ? `Otros modelos de ${curCat} ya publicados (${live.activeInCatCount})`
        : "Colecciones existentes de la web";
      refBox.appendChild(refLabel);
      const rEye = document.createElement("div");
      rEye.className = "web-studio-eyebrow";
      rEye.textContent = curCat;
      const rTit = document.createElement("h4");
      rTit.className = "web-studio-coll-title";
      rTit.textContent = "Modelo de referencia";
      const rMeta = document.createElement("div");
      rMeta.className = "web-studio-coll-meta";
      rMeta.textContent = "Misma grilla y tipografía aprobada";
      refCard.append(refBox, rEye, rTit, rMeta);
      collGrid.appendChild(refCard);

      canvas.appendChild(collGrid);
    }
  };

  const syncBack = () => {
    pendingWebConfirm = false;
    opts.applyToForm({
      name: wfsName.value,
      category: wfsCategory.value,
      price: wfsPrice.value,
      original_price: wfsOrigPrice ? wfsOrigPrice.value : "",
      size: wfsSize.value,
      color: wfsColor.value,
      note: wfsNote.value,
    });
    renderStage();
  };

  wfsName.oninput = syncBack;
  wfsCategory.onchange = syncBack;
  wfsPrice.oninput = syncBack;
  if (wfsOrigPrice) wfsOrigPrice.oninput = syncBack;
  wfsSize.oninput = syncBack;
  wfsColor.oninput = syncBack;
  wfsNote.oninput = syncBack;

  $("#wfs-toolbar", studio).onclick = (e) => {
    const toolBtn = e.target.closest("[data-fmt]");
    if (!toolBtn) return;
    applyWebFormatSnippet(wfsNote, toolBtn.dataset.fmt);
  };

  studio.querySelectorAll("[data-studio-view]").forEach((tabBtn) => {
    tabBtn.onclick = () => {
      activeView = tabBtn.dataset.studioView || "detail";
      studio.querySelectorAll("[data-studio-view]").forEach((t) => {
        t.setAttribute("aria-selected", String(t === tabBtn));
      });
      renderStage();
    };
  });

  const closeStudio = () => {
    opts.applyToForm({
      name: wfsName.value,
      category: wfsCategory.value,
      price: wfsPrice.value,
      original_price: wfsOrigPrice ? wfsOrigPrice.value : "",
      size: wfsSize.value,
      color: wfsColor.value,
      note: wfsNote.value,
    });
    if (studio.open) studio.close();
  };
  $("#wfs-close-top", studio).onclick = closeStudio;
  $("#wfs-apply-btn", studio).onclick = closeStudio;
  $("#wfs-save-btn", studio).onclick = () => {
    const live = buildStudioSnapshot();
    const r = analyzeProductReadiness(live);
    if (!r.canSave) {
      showRequiredErrors = true;
      pendingWebConfirm = false;
      renderReadiness(live);
      if (r.requiredMissing[0]) focusStudioTarget(r.requiredMissing[0].key);
      return;
    }
    if (r.needsWebBlockConfirm) {
      pendingWebConfirm = true;
      renderReadiness(live);
      readinessEl.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      return;
    }
    closeStudio();
    opts.onSaveRequest?.({ action: "save" });
  };
  studio.onclick = (e) => {
    if (e.target === studio) closeStudio();
  };
  studio.oncancel = () => syncBack();

  renderStage();
  if (!studio.open) studio.showModal();
  if (!matchMedia("(max-width:820px)").matches) {
    const initialR = analyzeProductReadiness(buildStudioSnapshot());
    if (!initialR.hasName) wfsName.focus();
    else wfsNote.focus();
  } else {
    $("#wfs-close-top", studio)?.focus();
  }
}
const state = {
  route: "dashboard",
  mode: (typeof localStorage !== "undefined" ? localStorage.getItem("flexqr-mode") : null) === "demo" ? "demo" : "real",
  period: "month",
  products: [],
  sales: [],
  creditNotes: [],
  layaways: [],
  layawaySummary: null,
  layawayFilter: "active",
  layawayLimit: 150,
  offlineReadOnly: false,
  paymentAlerts: [],
  paymentAlertsMeta: null,
  paymentAlertsEnabled: (typeof localStorage !== "undefined" && localStorage.getItem("flexqr-yape-alerts") === "1"),
  paymentVoiceEnabled: (typeof localStorage === "undefined" || localStorage.getItem("flexqr-yape-voice") !== "0"),
  detectedGpsLocId: "",
  selectedVerifiedPaymentId: "",
  selectedVerifiedPayment: null,
  appointments: [],
  appointmentsLoaded: false,
  pendingAppointmentsCount: 0,
  saasOverview: null,
  saasOverviewLoaded: false,
  subscription: null,
  planCatalog: null,
  customers: [],
  dashboard: {},
  cash: {},
  cart: new Map(),
  search: "",
  category: "",
  colorFilter: "",
  status: "all",
  page: 1,
  requestId: null,
  nameSort: null,
  remote: false,
  user: { role: "owner", name: "Mi negocio" },
  company: {
    id: "company-xiliana",
    slug: "xiliana-boutique",
    name: "Xiliana Boutique",
    tagline: "Moda que te hace lucir",
    industry: "boutique",
  },
  companies: [],
  onboarding: {
    completed: true,
    current_step: 1,
    default_min_stock: 2,
    notifications_enabled: true,
    sede_mode: "single",
    doc_mode: "nv_only",
    completed_steps: [],
  },
  onboardingDraft: null,
  users: [],
  audit: [],
  credentials: {available:false,fields:[]},
  drafts: [],
  locations: [],
  suppliers: [],
  supplierTierFilter: "",
  locationLevels: [],
  activeLocationId: (typeof localStorage !== "undefined" ? localStorage.getItem("flexqr-location") : null) || "",
  taxConfig: {
    ruc: "20000000001",
    business_name: "XILIANA BOUTIQUE S.A.C.",
    trade_name: "Xiliana Boutique",
    fiscal_address: "AV. HORACIO URTEAGA 1438 TIENDA 166, JESUS MARIA, LIMA",
    ubigeo: "150113",
    tax_mode: "igv18",
    igv_rate: 18,
    environment: "test",
    auto_send_sunat: true,
    pse_url: "",
  },
};
function calcTaxBreakdown(totalCents) {
  const exonerated = state.taxConfig?.tax_mode === "exonerated";
  const subtotalCents = exonerated ? totalCents : Math.round(totalCents / 1.18);
  const igvCents = exonerated ? 0 : totalCents - subtotalCents;
  return { subtotalCents, igvCents, exonerated };
}
function sunatBadge(s) {
  const st = s?.sunat_status || (s?.doc_type === "NV" ? "internal" : "");
  if (st === "accepted") return '<span class="badge stock-green" title="Aceptado por SUNAT">SUNAT Aceptado</span>';
  if (st === "internal" || !s?.doc_type || s?.doc_type === "NV") return '<span class="badge gray">Nota interna</span>';
  if (st === "rejected") return '<span class="badge red">SUNAT Rechazado</span>';
  return '<span class="badge orange">SUNAT Pendiente</span>';
}
let csrf = "",
  toastTimer,
  focusBefore,
  closeTimer;
const inflightApiGets = new Map();
async function api(path, body) {
  const getKey = !body ? `${state.mode}:${path}` : "";
  if (getKey && inflightApiGets.has(getKey)) {
    return inflightApiGets.get(getKey);
  }
  const run = (async () => {
    const r = await fetch("/api/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "X-Workspace": state.mode,
        ...(body
          ? { "Content-Type": "application/json", "X-CSRF-Token": csrf }
          : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await r.json();
    if (!r.ok) {
      if (r.status === 401 && location.protocol === "https:")
        location.replace("/login");
      throw Error(data.error || "No se pudo completar la operación");
    }
    return data;
  })();
  if (getKey) {
    inflightApiGets.set(getKey, run);
    run.finally(() => inflightApiGets.delete(getKey));
  }
  return run;
}
const roleNames = {
  owner: "Propietario",
  support: "Soporte",
  cashier: "Cajero",
  inventory: "Inventario",
};
const allowedRoutes = {
  owner: Object.keys(routes),
  support: Object.keys(routes).filter((r) => !["users", "companies", "onboarding"].includes(r)),
  cashier: ["pos", "sales"],
  inventory: ["inventory", "suppliers", "locations"],
};
function routeAllowed(route) {
  return state.remote
    ? allowedRoutes[state.user.role]?.includes(route)
    : !["users", "audit", "companies", "onboarding", "appointments"].includes(route);
}
function resolveInitialShortcutRoute() {
  try {
    const candidates = [];
    if (typeof location !== "undefined") {
      const rawHash = String(location.hash || "").replace(/^#\/?/, "").split("?")[0].trim().toLowerCase();
      if (rawHash) candidates.push(rawHash);
      const qp = new URLSearchParams(location.search || "");
      const qView = String(qp.get("view") || qp.get("route") || "").trim().toLowerCase();
      if (qView) candidates.push(qView);
    }
    for (const cand of candidates) {
      if (routes[cand] && routeAllowed(cand)) return cand;
    }
  } catch {}
  return null;
}
function hasPlanFeature(key) {
  if (!state.remote || !state.subscription?.features) return true;
  return Boolean(state.subscription.features[key]);
}
function canAddLocation() {
  if (!state.remote || !state.subscription?.limits) return true;
  return Boolean(state.subscription.limits.can_add_location);
}
function buildCitasPrefillUrl(planSlug = "negocio-web", notesText = "") {
  const qp = new URLSearchParams();
  if (state.company?.name) qp.set("negocio", state.company.name);
  if (state.user?.name) qp.set("nombre", state.user.name);
  if (state.user?.email) qp.set("correo", state.user.email);
  if (planSlug) qp.set("plan", planSlug);
  if (notesText) qp.set("notas", notesText);
  return `/citas?${qp.toString()}`;
}
const LOCK_META = {
  yape_detector: {
    title: "Detector Anti-Estafas Yape / Plin con Voz",
    planSlug: "negocio",
    planLabel: "Plan Negocio Anti-Estafas (S/ 169.90/mes)",
    desc: "Recibe alertas reales desde la APK del dueño directo al POS con lectura por voz y Auditoría Anti-Robo en Arqueo Z.",
  },
  layaways: {
    title: "Separados, Preventas y Créditos QR",
    planSlug: "negocio",
    planLabel: "Plan Negocio Anti-Estafas (S/ 169.90/mes)",
    desc: "Reserva prendas con adelanto, descuenta stock automáticamente y cobra cuotas con comprobante QR verificable.",
  },
  purchases_kardex: {
    title: "Compras a Proveedores, Costo Promedio y Kárdex 13.1",
    planSlug: "negocio",
    planLabel: "Plan Negocio Anti-Estafas (S/ 169.90/mes)",
    desc: "Registra facturas de proveedores con flete, controla cuentas por pagar y visualiza utilidad neta real.",
  },
  credit_notes: {
    title: "Notas de Crédito SUNAT (07) y Cambios",
    planSlug: "negocio",
    planLabel: "Plan Negocio Anti-Estafas (S/ 169.90/mes)",
    desc: "Emite Notas de Crédito directas a SUNAT y reingresa prendas al stock en un clic.",
  },
  web_catalog: {
    title: "Catálogo Web Conectado en Vivo",
    planSlug: "omnicanal",
    planLabel: "Plan Omnicanal + Catálogo Web (S/ 249.90/mes)",
    desc: "Muestra tus productos, fotos, colores y disponibilidad en tiempo real directo en tu tienda web.",
  },
  gps_multisede: {
    title: "Geocerca GPS Automática Multi-Sede",
    planSlug: "multisede",
    planLabel: "Plan Multi-Sede Pro + GPS (S/ 379.90/mes)",
    desc: "Rutea automáticamente cada pago Yape o Plin a la sucursal exacta donde se encuentra el celular del dueño.",
  },
  whatsapp_ai: {
    title: "Bot Vendedor WhatsApp con IA + Stock Real",
    planSlug: "omnicanal",
    planLabel: "Complemento Bot WhatsApp IA (+ S/ 129.90/mes)",
    desc: "Atiende clientes por WhatsApp 24/7 consultando tallas, precios y stock en vivo desde FLEXQR.",
  },
  extra_locations: {
    title: "Sede Adicional",
    planSlug: "multisede",
    planLabel: "Sede Adicional (+ S/ 79.90/mes) o Plan Multi-Sede Pro (S/ 379.90/mes)",
    desc: "Has alcanzado el límite de sucursales activas de tu plan actual. Agrega más sedes sin perder inventario.",
  },
  extra_companies: {
    title: "Empresa / RUC Adicional",
    planSlug: "omnicanal",
    planLabel: "Complemento Empresa / RUC Extra (+ S/ 99.90/mes)",
    desc: "Opera otra empresa o RUC independiente con tus mismos accesos cambiando en 1 clic.",
  },
};
function lockedFeatureModal(lockKey) {
  const info = LOCK_META[lockKey] || LOCK_META.yape_detector;
  const citasHref = buildCitasPrefillUrl(info.planSlug, `Deseo desbloquear: ${info.title}`);
  const waMsg = encodeURIComponent(`Hola Fabrizzio, quiero activar "${info.title}" (${info.planLabel}) para mi negocio "${state.company?.name || "Mi negocio"}".`);
  modal(
    `Módulo con candado · ${info.title}`,
    `<div class="notice">
      <strong>${icon("lock", 15)} Función incluida en: ${esc(info.planLabel)}</strong>
      <p style="margin:6px 0 0;">${esc(info.desc)}</p>
    </div>
    <p class="subtle">Tu prueba o plan actual mantiene esta sección visible para que sepas qué puedes desbloquear cuando tu negocio crezca.</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
      <a class="button primary" href="${esc(citasHref)}" target="_blank" rel="noopener">${icon("calendar", 14)} Agendar activación en /citas</a>
      <a class="button" href="https://wa.me/51992272521?text=${waMsg}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 14)} Activar por WhatsApp</a>
      <button type="button" class="button" id="btn-view-all-plans">Ver tabla de planes y add-ons</button>
      ${state.user?.is_super_admin ? `<button type="button" class="button" id="btn-admin-unlock">Desbloquear ahora (Soporte FLEXQR)</button>` : ""}
    </div>`,
    null,
  );
  $("#btn-view-all-plans")?.addEventListener("click", () => {
    closeModal(true);
    subscriptionPlansModal();
  });
  $("#btn-admin-unlock")?.addEventListener("click", () => {
    closeModal(true);
    subscriptionPlansModal();
  });
}
function subscriptionPlansModal(opts = {}) {
  const sub = state.subscription || {};
  const plans = Object.values(state.planCatalog?.plans || {
    emprendedor: { id: "emprendedor", name: "Emprendedor QR", monthly_cents: 9990, setup_cents: 39000, tagline: "1 sede, 2 usuarios, POS, QR y hasta 300 CPE SUNAT/mes." },
    negocio: { id: "negocio", name: "Negocio Anti-Estafas", monthly_cents: 16990, setup_cents: 79000, tagline: "APK Yape/Plin con Voz, Separados QR, Compras, Kárdex 13.1 y CPE ilimitados." },
    omnicanal: { id: "omnicanal", name: "Omnicanal + Catálogo Web", monthly_cents: 24990, setup_cents: 159000, tagline: "Hasta 2 sedes + Catálogo Web SEO sincronizado al stock real." },
    multisede: { id: "multisede", name: "Multi-Sede Pro + GPS", monthly_cents: 37990, setup_cents: 259000, tagline: "3 sedes + Geocerca GPS por sucursal + SEO Pro." },
  });
  const addons = Object.values(state.planCatalog?.addons || {
    whatsapp_ai: { id: "whatsapp_ai", name: "Bot Vendedor WhatsApp con IA", monthly_cents: 12990, setup_cents: 65000, description: "Stock y reservas por WhatsApp 24/7." },
    extra_locations: { id: "extra_locations", name: "Sede Adicional", monthly_cents: 7990, setup_cents: 25000, description: "+1 sucursal activa." },
    extra_companies: { id: "extra_companies", name: "Empresa / RUC Adicional", monthly_cents: 9990, setup_cents: 30000, description: "+1 empresa / RUC independiente." },
  });
  const isTrial = Boolean(sub.is_trial);
  const isExpired = Boolean(sub.trial_expired);
  const daysLeft = Number(sub.trial_remaining_days ?? 3);
  const headerBanner = isExpired
    ? `<div class="notice trial-expired"><strong>Tu prueba gratuita de 3 días finalizó.</strong> Tus productos siguen guardados. Elige tu mensualidad o agenda tu cita en /citas para activar tu cuenta.</div>`
    : isTrial || opts.fromLogin
      ? `<div class="notice trial-banner"><strong>Prueba gratuita activa (Plan base Emprendedor) · Te quedan ${daysLeft} ${daysLeft === 1 ? "día" : "días"}.</strong> Carga tu inventario y prueba el POS; agenda en /citas cuando quieras activar tu cuenta o desbloquear funciones con candado.</div>`
      : `<div class="notice"><strong>Plan actual: ${esc(sub.plan_name || "Omnicanal + Catálogo Web")}</strong> (${cash(sub.total_monthly_cents || 24990)}/mes).</div>`;

  const citasHref = buildCitasPrefillUrl(sub.plan_id || "negocio", "Activar cuenta FLEXQR");
  const waHref = `https://wa.me/51992272521?text=${encodeURIComponent(`Hola Fabrizzio, quiero activar mi cuenta de "${state.company?.name || "Mi negocio"}" (correo: ${state.user?.email || ""}).`)}`;

  const superAdminForm = state.user?.is_super_admin
    ? `<div class="card" style="margin-top:14px;padding:12px;border:1.5px solid #0a6d62;">
        <strong>Control Maestro de Suscripción (Soporte FLEXQR Irrevocable)</strong>
        ${sub.current_period_ends_at ? `<div class="subtle" style="margin-top:4px;font-size:12px;">Próximo cobro registrado: <strong>${date(sub.current_period_ends_at)}</strong> (${Number(sub.billing_remaining_days || 0)} días restantes)</div>` : ""}
        <div class="form-grid" style="margin-top:8px;">
          <label class="field"><span>Plan activo</span>
            <select id="adm-plan-id">
              ${plans.map((pl) => `<option value="${esc(pl.id)}" ${sub.plan_id === pl.id ? "selected" : ""}>${esc(pl.name)} (S/ ${(pl.monthly_cents / 100).toFixed(2)})</option>`).join("")}
            </select>
          </label>
          <label class="field"><span>Estado</span>
            <select id="adm-plan-status">
              <option value="active" ${sub.plan_status === "active" ? "selected" : ""}>Activo (pagado)</option>
              <option value="trial" ${sub.plan_status === "trial" ? "selected" : ""}>Prueba 3 días (trial)</option>
              <option value="expired" ${sub.plan_status === "expired" ? "selected" : ""}>Vencido (bloqueado)</option>
              <option value="suspended" ${sub.plan_status === "suspended" ? "selected" : ""}>Suspendido</option>
            </select>
          </label>
          <label class="check-field field"><input type="checkbox" id="adm-addon-wa" ${sub.addons?.whatsapp_ai ? "checked" : ""}> Add-on Bot WhatsApp IA (+S/ 129.90)</label>
          <label class="field"><span>Sedes extra (+S/ 79.90 c/u)</span><input type="number" id="adm-addon-locs" min="0" max="20" value="${Number(sub.addons?.extra_locations || 0)}"></label>
          <label class="field"><span>Empresas extra (+S/ 99.90 c/u)</span><input type="number" id="adm-addon-cos" min="0" max="20" value="${Number(sub.addons?.extra_companies || 0)}"></label>
          <label class="field"><span>Extender días de prueba (si es trial)</span><input type="number" id="adm-extend-days" min="0" max="60" value="0"></label>
          <label class="field"><span>Registrar pago (+días de vigencia)</span>
            <select id="adm-paid-days">
              <option value="0">Mantener vencimiento actual</option>
              <option value="30">+30 días (1 mes pagado)</option>
              <option value="90">+90 días (trimestre)</option>
              <option value="365">+365 días (1 año pagado)</option>
            </select>
          </label>
          <label class="field"><span>Nota de cobro / operación</span><input type="text" id="adm-sub-notes" maxlength="200" value="${esc(sub.notes || "")}" placeholder="Ej. Pagó Yape S/ 249.90 · 30 Nov"></label>
        </div>
        <button type="button" class="button small primary" id="btn-adm-save-sub" style="margin-top:10px;">Aplicar plan / desbloquear candados ahora</button>
      </div>`
    : "";

  modal(
    opts.fromLogin ? "Activa tu cuenta · Prueba gratis de 3 días" : "Planes, Mensualidades y Add-ons FLEXQR",
    `${headerBanner}
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
      <a class="button primary" href="${esc(citasHref)}" target="_blank" rel="noopener">${icon("calendar", 14)} Agendar Cita / Activar Cuenta en /citas</a>
      <a class="button" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 14)} Hablar por WhatsApp</a>
    </div>
    <div class="sub-plans-grid">
      ${plans
        .map(
          (pl) => `<div class="sub-plan-card ${sub.plan_id === pl.id ? "is-current" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong>${esc(pl.name)}</strong>
              ${sub.plan_id === pl.id ? `<span class="badge stock-green">${sub.is_trial ? "Base prueba" : "Actual"}</span>` : ""}
            </div>
            <div style="font-size:18px;font-weight:800;color:#0a6d62;">S/ ${(pl.monthly_cents / 100).toFixed(2)} <small style="font-size:11px;font-weight:600;color:#526763;">/ mes</small></div>
            <small class="subtle">Implementación única: S/ ${(pl.setup_cents / 100).toFixed(0)}</small>
            <p class="subtle" style="margin:2px 0 0;font-size:12px;">${esc(pl.tagline)}</p>
          </div>`,
        )
        .join("")}
    </div>
    <div style="margin-top:12px;">
      <strong style="font-size:13px;">Complementos (Add-ons) que quitan candados individuales:</strong>
      <div style="display:grid;gap:6px;margin-top:6px;">
        ${addons
          .map(
            (ad) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid #e2e8f0;border-radius:9px;font-size:12.5px;">
              <span><strong>${esc(ad.name)}</strong> — <span class="subtle">${esc(ad.description)}</span></span>
              <span class="badge blue">+ S/ ${(ad.monthly_cents / 100).toFixed(2)}/mes</span>
            </div>`,
          )
          .join("")}
      </div>
    </div>
    ${superAdminForm}`,
    null,
  );
  $("#btn-adm-save-sub")?.addEventListener("click", async () => {
    const btn = $("#btn-adm-save-sub");
    btn.disabled = true;
    try {
      const res = await api("subscription/admin", {
        company_id: state.company?.id,
        plan_id: $("#adm-plan-id").value,
        plan_status: $("#adm-plan-status").value,
        addon_whatsapp_ai: $("#adm-addon-wa").checked,
        addon_extra_locations: Number($("#adm-addon-locs").value || 0),
        addon_extra_companies: Number($("#adm-addon-cos").value || 0),
        extend_trial_days: Number($("#adm-extend-days").value || 0),
        paid_days: Number($("#adm-paid-days")?.value || 0),
        notes: $("#adm-sub-notes")?.value.trim() || "",
      });
      toast(res.message || "Plan actualizado");
      state.saasOverviewLoaded = false;
      closeModal(true);
      await load();
      shell();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn.isConnected) btn.disabled = false;
    }
  });
}
function companyInitials(raw) {
  const words = String(raw || "FX")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "FX";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
const OFFLINE_BOOT_CACHE_KEY = "flexqr-offline-bootstrap-v1";

function saveOfflineBootstrapSnapshot(sessionData, bootData) {
  try {
    if (typeof localStorage === "undefined" || !bootData || !Array.isArray(bootData.products)) return;
    localStorage.setItem(
      OFFLINE_BOOT_CACHE_KEY,
      JSON.stringify({
        savedAt: Date.now(),
        session: sessionData || null,
        boot: bootData,
      }),
    );
  } catch {}
}

function readOfflineBootstrapSnapshot() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(OFFLINE_BOOT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.boot || !Array.isArray(parsed.boot.products)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function applyBootstrapPayload(boot) {
  state.locations = boot.locations || [];
  if (boot.activeLocationId) {
    state.activeLocationId = boot.activeLocationId;
    try {
      localStorage.setItem("flexqr-location", state.activeLocationId);
    } catch {}
  }
  const locationLevels = boot.locationLevels || [];
  const levelsBySku = new Map(locationLevels.map((row) => [row.sku, row]));
  const branchProducts = boot.products.map((product) => {
    const level = levelsBySku.get(product.sku);
    return level
      ? {
          ...product,
          aggregate_on_hand: product.on_hand,
          on_hand: level.on_hand,
          reserved: level.reserved !== undefined ? level.reserved : product.reserved,
          available: level.available,
        }
      : product;
  });
  Object.assign(state, {
    company: boot.company || state.company,
    companies: Array.isArray(boot.companies) && boot.companies.length ? boot.companies : state.companies,
    subscription: boot.subscription || state.subscription,
    planCatalog: boot.planCatalog || state.planCatalog,
    onboarding: boot.onboarding || state.onboarding,
    products: branchProducts,
    sales: boot.sales || [],
    creditNotes: boot.creditNotes || [],
    layaways: boot.layaways || [],
    layawaySummary: boot.layawaySummary || null,
    purchases: boot.purchases || [],
    customers: boot.customers || [],
    dashboard: boot.dashboard || {},
    cash: boot.cash || {},
    integrations: boot.integrations || {},
    users: boot.users || [],
    audit: boot.audit || [],
    drafts: boot.drafts || [],
    credentials: boot.credentials || { available: false, fields: [] },
    suppliers: boot.suppliers || [],
    locationLevels,
    taxConfig: boot.taxConfig || state.taxConfig,
  });
}

async function load() {
  if (state.remote) {
    try {
      const boot = await api(
        "bootstrap?period=" +
          encodeURIComponent(state.period) +
          "&location_id=" +
          encodeURIComponent(state.activeLocationId || ""),
      );
      if (boot && Array.isArray(boot.products)) {
        state.offlineReadOnly = false;
        applyBootstrapPayload(boot);
        saveOfflineBootstrapSnapshot(
          {
            remote: state.remote,
            user: state.user,
            company: state.company,
            companies: state.companies,
          },
          boot,
        );
        return;
      }
    } catch (bootErr) {
      const isOfflineErr =
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        bootErr instanceof TypeError ||
        /sin conexi[oó]n|network|failed to fetch/i.test(String(bootErr?.message || ""));
      if (isOfflineErr) {
        const snap = readOfflineBootstrapSnapshot();
        if (snap?.boot) {
          state.offlineReadOnly = true;
          applyBootstrapPayload(snap.boot);
          if (typeof document !== "undefined") document.body.classList.add("is-offline");
          return;
        }
      }
      if (!String(bootErr?.message || "").includes("no encontrada")) throw bootErr;
    }
  }

  const owner = !state.remote || state.user.role === "owner",
    operator = owner || state.user.role === "support",
    cashier = state.user.role === "cashier";
  state.locations = (await api("locations").catch(() => [])) || [];
  if (state.locations.length) {
    if (!state.locations.some((l) => l.id === state.activeLocationId && l.active))
      state.activeLocationId = state.locations.find((l) => l.is_default && l.active)?.id || state.locations.find((l) => l.active)?.id || "";
    localStorage.setItem("flexqr-location", state.activeLocationId);
  }
  const [
    products,
    sales,
    customers,
    dashboard,
    box,
    integrations,
    users,
    audit,
    drafts,
    credentials,
    suppliers,
    locationLevels,
    taxConfig,
  ] = await Promise.all([
    api("products"),
    operator || cashier ? api("sales") : [],
    operator ? api("customers") : [],
    operator ? api("dashboard?period=" + state.period + "&location_id=" + encodeURIComponent(state.activeLocationId)) : {},
    operator
      ? api("cash?location_id="+encodeURIComponent(state.activeLocationId))
      : cashier
        ? api("pos-context?location_id="+encodeURIComponent(state.activeLocationId)).then((c) => ({
            current: c.cash_open ? { id: "open" } : null,
          }))
        : {},
    operator ? api("integrations") : {},
    state.remote && owner ? api("users") : [],
    state.remote && operator ? api("audit") : [],
    state.remote && !cashier ? api("product-drafts") : [],
    state.remote && owner ? api("integration-credentials") : {available:false,fields:[]},
    !cashier ? api("suppliers").catch(() => []) : [],
    api("inventory/levels?location_id=" + encodeURIComponent(state.activeLocationId)).catch(() => []),
    operator || cashier ? api("tax-config").catch(() => state.taxConfig) : state.taxConfig,
  ]);
  const levelsBySku = new Map(locationLevels.map((row) => [row.sku, row]));
  const branchProducts = products.map((product) => {
    const level = levelsBySku.get(product.sku);
    return level ? {...product,aggregate_on_hand:product.on_hand,on_hand:level.on_hand,available:level.available} : product;
  });
  Object.assign(state, {
    products: branchProducts,
    sales,
    customers,
    dashboard,
    cash: box,
    integrations,
    users,
    audit,
    drafts,
    credentials,
    suppliers,
    locationLevels,
    taxConfig: taxConfig || state.taxConfig,
  });
}
function toast(text) {
  clearTimeout(toastTimer);
  $("#toast").textContent = text;
  $("#toast").classList.add("is-open");
  toastTimer = setTimeout(() => $("#toast").classList.remove("is-open"), 3500);
}
const btn = (label, action, style = "", ic = "") =>
  `<button class="button ${style}" data-action="${action}">${ic ? icon(ic) : ""}${label}</button>`;
function head(title, sub, actions = "") {
  const companyEyebrow = esc((state.company?.name || "FLEXQR").toUpperCase());
  return `<div class="page-heading"><div><p class="eyebrow">${companyEyebrow}</p><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>`;
}
function empty(title, sub, action = "") {
  return `<div class="empty"><span class="empty-icon">${icon("box", 26)}</span><h3>${title}</h3><p>${sub}</p>${action}</div>`;
}
const photo = (p, cls = "product-thumb") =>
  p.image
    ? `<img class="${cls}" src="${esc(galleryImageUrl(p.image))}" alt="${esc(p.name)}" loading="lazy">`
    : `<span class="${cls}">${icon("box")}</span>`;
function galleryImageUrl(url) {
  const value=String(url||"");
  if(value.startsWith("/uploads/")) return value;
  if(value.startsWith("uploads/")) return "/"+value;
  const prefix="https://xilianaboutique.comunidadfortaleza.com/";
  if(value.startsWith(prefix)) return "/media/"+value.slice(prefix.length);
  return value.startsWith("images/")?"/media/"+value:value;
}
function stockBadge(p) {
  if (p.archived_at) return '<span class="badge gray">Archivado</span>';
  const resCount = Number(p.reserved || 0);
  const resTag = resCount > 0 ? ` <span class="badge blue" title="${resCount} unidad(es) separadas en preventa">${resCount} sep.</span>` : "";
  if (p.available === null) return `<span class="badge orange">Por contar</span>${resTag}`;
  if (p.available === 0) return `<span class="badge red">Agotado</span>${resTag}`;
  return `<span class="badge ${p.available <= (p.minimum_stock ?? 2) ? "stock-yellow" : "stock-green"}">${p.available} disponibles</span>${resTag}`;
}
function publicationMissing(p) {
  return [
    !String(p.name || "").trim() && "nombre",
    !String(p.category || "").trim() && "categoría",
    p.price_cents === null || p.price_cents === undefined ? "precio" : null,
    !String(p.image || "").trim() && "fotografía principal",
    p.on_hand === null || p.on_hand === undefined ? "stock sin contar" : null,
  ].filter(Boolean);
}
function publicationCell(p) {
  if (!hasPlanFeature("web_catalog")) {
    return `<td class="web-publication" data-label="Web"><span class="badge gray">Solo en tienda</span><button type="button" class="button small is-locked-btn" data-locked-feature="web_catalog">${icon("lock", 12)} Catálogo Web</button></td>`;
  }
  const missing = publicationMissing(p),
    inWebCat = WEB_CATEGORY_SET.has(canonicalCategory(p.category)),
    published = inWebCat && p.web_published && (!missing.length || p.web_risk_ack),
    blocked = p.archived_at || p.available === 0 || !inWebCat,
    supported = Boolean(p.catalog_id && p.catalog_id.trim());
  if (!inWebCat) {
    return '<td class="web-publication" data-label="Web"><span class="badge gray" title="Esta categoría aún no tiene sección en la página web.">Solo en tienda</span><button class="button small" disabled title="Esta categoría aún no tiene sección en la página web.">Solo tienda</button></td>';
  }
  if (!supported) return '<td class="web-publication" data-label="Web"><span class="badge gray">Sin ficha web</span><button class="button small" disabled title="La tienda necesita una ficha de catálogo antes de publicar este producto.">Mostrar en la web</button></td>';
  const label = p.archived_at ? "Archivado" : p.available === 0 ? "Agotado · Oculto en web" : published ? "Visible en web" : missing.length ? "Faltan datos" : "Oculto de la web";
  return `<td class="web-publication" data-label="Web"><span class="badge ${published ? "" : blocked ? "gray" : "orange"}" title="${missing.length ? "Falta: " + esc(missing.join(", ")) : ""}">${label}</span><button class="button small" data-publication="${esc(p.sku)}" ${blocked ? "disabled" : ""}>${published ? "Ocultar de la web" : "Mostrar en la web"}</button></td>`;
}
function shell() {
  document.body.classList.remove("menu-open");

  const isCashier = state.user?.role === "cashier";
  const isInventory = state.user?.role === "inventory";
  let bottomNav = [];
  if (isCashier) {
    bottomNav = [
      { id: "pos", label: "Vender", icon: "cart" },
      { id: "sales", label: "Ventas", icon: "bag" },
      { action: "alerts", label: "Yape", icon: "bell" },
      ...(state.cash?.current ? [{ action: "blind-close", label: "Cierre", icon: "wallet" }] : []),
    ];
  } else if (isInventory) {
    bottomNav = [
      { id: "inventory", label: "Stock", icon: "box" },
      { id: "suppliers", label: "Proveedores", icon: "users" },
    ];
  } else {
    bottomNav = [
      { id: "inventory", label: "Stock", icon: "box" },
      { id: "pos", label: "Vender", icon: "cart" },
      { id: "cash", label: "Caja", icon: "wallet" },
      { id: "dashboard", label: "Resumen", icon: "grid" },
    ];
  }

  const bottomNavHtml = `
    <nav class="bottom-nav" aria-label="Navegación rápida móvil">
      ${bottomNav.map(item => item.action
        ? `<button class="bottom-nav-item" data-action="${item.action}">
            ${icon(item.icon, 20)}
            <span>${item.label}</span>
          </button>`
        : `<button class="bottom-nav-item ${state.route === item.id ? "active" : ""}" data-nav="${item.id}" ${state.route === item.id ? 'aria-current="page"' : ""}>
            ${icon(item.icon, 20)}
            <span>${item.label}</span>
          </button>`).join("")}
      <button class="bottom-nav-item" data-action="menu" aria-label="Abrir menú completo">
        ${icon("menu", 20)}
        <span>Más</span>
      </button>
    </nav>
  `;

  $("#app").innerHTML =
    `<div class="shell">
      <div class="offline-banner" id="offline-banner">${icon("alert", 15)} ${state.offlineReadOnly ? "Modo sin conexión (solo lectura) · Mostrando últimos datos guardados." : "Modo sin conexión · Los cambios se sincronizarán al reconectar."}</div>
      <button class="mobile-shade" data-action="menu" aria-label="Cerrar menú"></button>
      <aside class="sidebar" aria-label="Menú lateral">
        <div class="sidebar-mobile-head">
          <strong>Menú principal</strong>
          <button type="button" class="icon-button sidebar-close-btn" data-action="menu" aria-label="Cerrar menú">${icon("close", 20)}</button>
        </div>
        <a href="#" class="brand" data-nav="${state.user.role === "cashier" ? "pos" : state.user.role === "inventory" ? "inventory" : "dashboard"}">
          <img src="/icons/icon-192.png" alt="Logo oficial FLEXQR" class="brand-logo-img" width="38" height="38">
          <span><span class="brand-name">FLEX<span class="brand-qr">QR</span></span><span class="brand-caption">STOCK MANAGER</span></span>
        </a>
        <button type="button" class="tenant tenant-btn" data-action="company-switcher" title="Cambiar o registrar empresa">
          ${
            state.company?.id === "company-xiliana" || (!state.remote && /xiliana/i.test(state.company?.name || ""))
              ? `<img src="/icons/xiliana-logo.png" alt="Logo oficial Xiliana Boutique" class="avatar-logo-img" width="34" height="34">`
              : `<span class="avatar">${esc(companyInitials(state.company?.name))}</span>`
          }
          <div class="tenant-meta">
            <strong>${esc(state.company?.name || "Mi Empresa")}</strong>
            <small>${esc(state.company?.tagline || "Espacio de trabajo")}</small>
          </div>
          ${state.companies?.length > 1 ? `<span class="tenant-count-pill">${state.companies.length}</span>` : ""}
          ${icon("chevron", 14)}
        </button>
        ${
          state.remote && state.subscription
            ? `<button type="button" class="sidebar-plan-pill ${state.subscription.requires_activation ? "is-trial" : ""}" data-action="open-subscription">
                <span>${state.subscription.is_trial ? `Prueba ${state.subscription.trial_remaining_days}d · Activa tu cuenta` : `${esc(state.subscription.plan_name)} · S/ ${(Number(state.subscription.total_monthly_cents || 16990) / 100).toFixed(2)}/m`}</span>
                ${icon("arrow", 12)}
              </button>`
            : ""
        }
        <p class="nav-label">OPERACIÓN</p>
        <nav class="nav-group" aria-label="Principal">${Object.entries(routes)
          .slice(0, 6)
          .filter(([id]) => routeAllowed(id))
          .map(([id, [name, ic]]) => `<button class="nav-item ${state.route === id ? "active" : ""}" data-nav="${id}" ${state.route === id ? 'aria-current="page"' : ""}>${icon(ic)}${name}${id === "inventory" ? `<span class="nav-badge">${state.products.length}</span>` : ""}</button>`)
          .join("")}
        </nav>
        <p class="nav-label">ANÁLISIS Y GESTIÓN</p>
        <nav class="nav-group">${Object.entries(routes)
          .slice(6)
          .filter(([id]) => routeAllowed(id))
          .map(([id, [name, ic]]) => {
            const lockedTag = id === "whatsapp_ai" && !hasPlanFeature("whatsapp_ai")
              ? `<span class="nav-lock-pill">${icon("lock", 11)} +S/ 99.90</span>`
              : "";
            const apptBadge = id === "appointments" && state.user?.is_super_admin && Number(state.pendingAppointmentsCount || 0) > 0
              ? `<span class="nav-badge is-alert">${state.pendingAppointmentsCount}</span>`
              : "";
            return `<button class="nav-item ${state.route === id ? "active" : ""}" data-nav="${id}">${icon(ic)}${name}${id === "companies" && state.companies?.length ? `<span class="nav-badge">${state.companies.length}</span>` : ""}${apptBadge}${lockedTag}</button>`;
          })
          .join("")}
        </nav>
        <div class="sidebar-bottom">
          ${state.remote ? `<div class="sidebar-mobile-account"><div><strong>${esc(state.user.name)}</strong><small>${roleNames[state.user.role]} · Google</small></div><button type="button" class="button small" data-action="logout">Salir</button></div>` : ""}
          <div class="social-follow-box social-follow-prominent" aria-label="Redes sociales del creador">
            <div class="social-follow-head">
              <img src="/icons/flexcoreos-192.png" alt="FLEXCOREOS" class="creator-mini-logo" width="22" height="22">
              <div>
                <strong>Fabrizzio Peláez</strong>
                <small>Sígueme en mis redes sociales para saber más novedades</small>
              </div>
            </div>
            <div class="social-follow-links">
              <a class="social-follow-pill is-tiktok" href="${SOCIAL_LINKS.tiktok}" target="_blank" rel="noopener noreferrer">
                <img src="/icons/tiktok-official.png" alt="TikTok oficial" width="16" height="16">
                <span>TikTok</span>
              </a>
              <a class="social-follow-pill is-linkedin" href="${SOCIAL_LINKS.linkedin}" target="_blank" rel="noopener noreferrer">
                <img src="/icons/linkedin-official.png" alt="LinkedIn oficial" width="16" height="16">
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
          <div class="help-box">
            ${icon("help")}<strong>Todo bajo control.</strong>
            <p>Tu inventario y tus ventas,<br>en un mismo lugar.</p>
            <button data-action="guide">Conoce tu espacio ${icon("arrow", 14)}</button>
            <button type="button" class="updates-side-btn" data-action="updates">
              ${icon("spark", 14)} Actualizaciones y cómo funciona (v41)
            </button>
            <button type="button" class="biz-talk-side-btn" data-action="business-talk">
              ${icon("phone", 14)} Hablemos de Negocios
            </button>
            <button type="button" class="bug-report-side-btn" data-action="report-bug">
              ${icon("bug", 14)} ¿Encontraste un error o bug? Repórtalo
            </button>
            <button class="pwa-install-btn" id="btn-pwa-install" data-action="pwa-install">
              ${icon("down", 14)} Instalar app
            </button>
          </div>
          <div class="local-status"><span class="status-dot"></span>${state.remote ? "Sistema conectado" : "Modo prueba local"}</div>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <button class="icon-button menu-toggle" data-action="menu" aria-label="Abrir menú">${icon("menu")}</button>
          <div class="breadcrumbs">Mi negocio <span>/</span> <strong>${routes[state.route][0]}</strong></div>
          <div class="topbar-spacer"></div>
          <form class="global-search" id="global-search">
            ${icon("search", 16)}<input name="query" placeholder="Buscar producto o código…" aria-label="Buscar en inventario"><span class="kbd">↵</span>
          </form>
          ${state.remote ? `<label class="location-switch"><span>Sede</span><select id="location-switch" aria-label="Sede activa">${state.locations.filter(l=>l.active).map(l=>`<option value="${esc(l.id)}" ${l.id===state.activeLocationId?"selected":""}>${esc(l.name)}</option>`).join("")}</select></label>` : `<select class="mode-switch ${state.mode === "demo" ? "demo" : ""}" id="mode" aria-label="Base de trabajo"><option value="real" ${state.mode === "real" ? "selected" : ""}>Catálogo real</option><option value="demo" ${state.mode === "demo" ? "selected" : ""}>Demostración</option></select>`}
          ${state.remote && state.subscription?.requires_activation ? `<button type="button" class="button small primary trial-activate-top-btn" data-action="open-subscription">${icon("spark", 14)}<span>Activa tu cuenta</span></button>` : ""}
          ${["owner", "support", "cashier"].includes(state.user?.role) ? (hasPlanFeature("yape_detector") ? `<button type="button" class="button small vp-top-btn ${state.paymentAlertsEnabled ? "is-on" : ""}" data-action="toggle-payment-alerts" title="Activar notificaciones de Yape, Plin, BBVA e Interbank en esta PC o celular">${icon("bell", 14)}<span>${state.paymentAlertsEnabled ? "Yape Verídico: ON" : "Alertas Yape"}</span></button>` : `<button type="button" class="button small is-locked-btn" data-locked-feature="yape_detector">${icon("lock", 13)}<span>Alertas Yape</span></button>`) : ""}
          ${["owner", "support", "cashier", "inventory"].includes(state.user?.role) ? (() => {
            const vpUnread = (state.paymentAlerts || []).filter((p) => p.status === "unclaimed").length;
            return `<button class="icon-button vp-bell-btn ${vpUnread > 0 ? "has-vp" : ""}" data-action="alerts" aria-label="Notificaciones internas de FLEXQR y Yape verificado" title="Notificaciones internas de FLEXQR (Yape verificado y pendientes)">${icon("bell")}<span class="vp-bell-count" id="vp-bell-count" ${vpUnread > 0 ? "" : "hidden"}>${vpUnread}</span><span class="notification-dot" ${vpUnread > 0 ? "hidden" : ""}></span></button>`;
          })() : ""}
          <div class="user"><span class="avatar">${esc(companyInitials(state.user?.name || state.company?.name))}</span><div class="user-name"><strong>${esc(state.user.name)}</strong><small>${roleNames[state.user.role]} · ${state.remote ? "Google" : "Local"}</small></div></div>
          ${state.remote ? `<button class="button text small" data-action="logout">Salir</button>` : ""}
        </header>
        <div class="content" id="content"></div>
      </main>
      ${bottomNavHtml}
    </div>`;
  renderContent();
  syncMenu();
}
function syncMenu() {
  const mobile = matchMedia("(max-width:768px)").matches,
    open = document.body.classList.contains("menu-open");
  const sidebar = $(".sidebar");
  if (sidebar) sidebar.inert = mobile && !open;
  $(".menu-toggle")?.setAttribute("aria-expanded", String(open));
}
function notice() {
  const trialHtml =
    state.remote && state.subscription?.requires_activation
      ? state.subscription.trial_expired
        ? `<div class="notice trial-expired"><span>${icon("lock", 15)} <strong>Tu prueba gratuita de 3 días finalizó.</strong> Tus ${state.products.length} productos siguen guardados. Activa tu cuenta para continuar vendiendo.</span><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" data-action="open-subscription">Activa tu cuenta →</button><a class="button small" href="${esc(buildCitasPrefillUrl("negocio", "Activar cuenta tras prueba"))}" target="_blank" rel="noopener">Agendar cita (/citas)</a></div></div>`
        : `<div class="notice trial-banner"><span>${icon("spark", 15)} <strong>Activa tu cuenta · Prueba gratuita (${state.subscription.trial_remaining_days} ${state.subscription.trial_remaining_days === 1 ? "día restante" : "días restantes"}).</strong> Carga tu stock y prueba el POS; las funciones avanzadas muestran candado hasta elegir plan.</span><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" data-action="open-subscription">Activa tu cuenta →</button><a class="button small" href="${esc(buildCitasPrefillUrl("negocio", "Activar cuenta en prueba"))}" target="_blank" rel="noopener">Agendar en /citas</a></div></div>`
      : "";
  if (state.route === "onboarding") return trialHtml;
  if (state.remote && state.user?.role === "owner" && state.onboarding && state.onboarding.completed === false) {
    return trialHtml + `<div class="notice"><span>${icon("spark", 15)} <strong>¡Bienvenido! Terminemos de preparar «${esc(state.company?.name || "tu negocio")}» paso a paso.</strong> Configura sedes, stock mínimo, inventario, contactos y app móvil fácilmente.</span><button data-nav="onboarding">Continuar paso a paso →</button></div>`;
  }
  const unknownCount = Number(state.dashboard.unknown_stock || 0);
  return trialHtml + (state.mode === "demo"
    ? `<div class="notice demo"><span>${icon("spark", 15)} <strong>Espacio de demostración.</strong> Estas ventas y cantidades son ejemplos; tu catálogo real permanece separado.</span><button data-action="real">Ir al catálogo real →</button></div>`
    : unknownCount
      ? `<div class="notice"><span>${icon("box", 16)} <strong>Tu catálogo está listo.</strong> Confirma el conteo de ${unknownCount} ${unknownCount === 1 ? "producto" : "productos"} para empezar a vender.</span><button data-nav="inventory">Completar inventario →</button></div>`
      : "");
}
function renderContent(skipPill = false) {
  const views = {
    dashboard: dashboardView,
    pos: posView,
    inventory: inventoryView,
    suppliers: suppliersView,
    locations: locationsView,
    companies: companiesView,
    onboarding: onboardingView,
    sales: salesView,
    cash: cashView,
    customers: customersView,
    reports: reportsView,
    settings: settingsView,
    users: usersView,
    audit: auditView,
    appointments: appointmentsView,
    whatsapp_ai: whatsappAiView,
  };
  const activeEl = typeof document !== "undefined" ? document.activeElement : null;
  const keepSearchFocus = Boolean(activeEl && activeEl.id === "list-search");
  const searchSelStart = keepSearchFocus ? activeEl.selectionStart : null;
  const searchSelEnd = keepSearchFocus ? activeEl.selectionEnd : null;
  const searchSelDir = keepSearchFocus ? activeEl.selectionDirection || "none" : "none";
  const viewFn = views[state.route] || dashboardView;
  $("#content").innerHTML =
    notice() +
    viewFn() +
    `<footer class="footer"><span>FLEXQR Stock Manager <span class="subtle">· ${esc(state.company?.name || "Tu negocio")}, en orden.</span></span><div class="footer-social-bar"><span class="footer-social-label">Sígueme en mis redes sociales para saber más novedades:</span><a class="footer-social-link" href="${SOCIAL_LINKS.tiktok}" target="_blank" rel="noopener noreferrer"><img src="/icons/tiktok-official.png" alt="TikTok oficial" width="15" height="15"><span>TikTok</span></a><a class="footer-social-link" href="${SOCIAL_LINKS.linkedin}" target="_blank" rel="noopener noreferrer"><img src="/icons/linkedin-official.png" alt="LinkedIn oficial" width="15" height="15"><span>LinkedIn</span></a><button type="button" class="footer-bug-btn" data-action="report-bug">${icon("bug", 13)}<span>¿Encontraste un error o bug? Repórtalo</span></button></div><span>${state.mode === "demo" ? "Datos de demostración" : state.remote ? "Base compartida D1 · Multi-Empresas" : "Datos locales"} · Lima, Perú</span></footer>`;
  if (keepSearchFocus) {
    const nextSearch = $("#list-search");
    if (nextSearch) {
      nextSearch.focus({ preventScroll: true });
      if (typeof searchSelStart === "number" && typeof searchSelEnd === "number") {
        try {
          nextSearch.setSelectionRange(searchSelStart, searchSelEnd, searchSelDir);
        } catch {}
      }
    }
  }
  if (state.route === "onboarding") {
    bindOnboardingViewEvents();
  }
  if (!skipPill) requestAnimationFrame(positionPill);
}
function renderLoadingSkeleton(label = "Actualizando datos…") {
  const host = $("#content");
  if (!host) return;
  host.innerHTML = `<div class="boot-skeleton" aria-busy="true"><p class="subtle">${esc(label)}</p><div class="skel-kpis"><span class="skel-card"></span><span class="skel-card"></span><span class="skel-card"></span></div><div class="skel-table"><span class="skel-row"></span><span class="skel-row"></span><span class="skel-row"></span><span class="skel-row"></span></div></div>`;
}
function nav(route) {
  if (!routes[route] || !routeAllowed(route)) return;
  state.route = route;
  state.search = "";
  state.category = "";
  state.status = "all";
  state.page = 1;
  state.posLimit = 60;
  state.layawayLimit = 150;
  if ($("#content") && $(".shell")) {
    document.body.classList.remove("menu-open");
    document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((el) => {
      const active = el.dataset.nav === route;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    const crumb = $(".breadcrumbs strong");
    if (crumb) crumb.textContent = routes[route][0];
    renderContent();
    syncMenu();
  } else {
    shell();
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  if (route === "appointments" && state.remote) {
    loadAppointments();
  }
  if (route === "companies" && state.remote && state.user?.is_super_admin && !state.saasOverviewLoaded) {
    loadSaasOverview();
  }
  if (
    route === "sales" &&
    state.remote &&
    state.company?.id &&
    state.company.id !== "company-xiliana" &&
    (state.sales || []).length === 0
  ) {
    try {
      const seenKey = `flexqr-biz-autoprompt-${state.company.id}`;
      if (!localStorage.getItem(seenKey)) {
        localStorage.setItem(seenKey, "1");
        requestAnimationFrame(() => businessTalkModal());
      }
    } catch {}
  }
}
function periodSelect() {
  return `<select class="filter" id="period" aria-label="Periodo del resumen">${[
    ["today", "Hoy"],
    ["week", "Últimos 7 días"],
    ["30days", "Últimos 30 días"],
    ["month", "Este mes"],
  ]
    .map(
      ([v, l]) =>
        `<option value="${v}" ${state.period === v ? "selected" : ""}>${l}</option>`,
    )
    .join("")}</select>`;
}
function lineChart(trend) {
  const max = Math.max(4000, ...trend.map((t) => t.amount));
  const w = 650,
    h = 180;
  const pts = trend.map((p, i) => [
    45 + (i * (w - 60)) / Math.max(1, trend.length - 1),
    h - 15 - (p.amount / max) * (h - 30),
  ]);
  const path = pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${path} L${pts.at(-1)?.[0] || w},${h - 15} L45,${h - 15} Z`;
  const lastX = pts.at(-1)?.[0] ?? w;
  const step = Math.max(1, Math.ceil(trend.length / 5));
  const labelIndices = [];
  for (let i = 0; i < trend.length; i++) {
    const isLast = i === trend.length - 1;
    if (i === 0 || isLast || (i % step === 0 && lastX - pts[i][0] >= 56)) {
      const prevIdx = labelIndices.at(-1);
      if (prevIdx == null || pts[i][0] - pts[prevIdx][0] >= 48 || isLast) {
        if (isLast && prevIdx != null && pts[i][0] - pts[prevIdx][0] < 48) {
          labelIndices.pop();
        }
        labelIndices.push(i);
      }
    }
  }
  return `<svg class="line-chart" viewBox="0 0 670 220" role="img" aria-label="Ventas diarias del periodo en soles"><defs><linearGradient id="income-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#25a28e" stop-opacity=".18"/><stop offset="1" stop-color="#25a28e" stop-opacity="0"/></linearGradient></defs>${[0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="45" y1="${h - 15 - v * (h - 30)}" x2="650" y2="${h - 15 - v * (h - 30)}" stroke="#edf0f3"/><text x="0" y="${h - 11 - v * (h - 30)}" fill="#8a96a3" font-size="10">${Math.round((max * v) / 100).toLocaleString("es-PE")}</text>`).join("")}<path d="${area}" fill="url(#income-fill)"/><path d="${path}" fill="none" stroke="#209b88" stroke-width="2.8" stroke-linejoin="round"/>${labelIndices
    .map((i) => {
      const p = trend[i];
      return `<text x="${pts[i][0].toFixed(1)}" y="205" text-anchor="middle" fill="#8a96a3" font-size="10">${p.date.slice(8)}/${p.date.slice(5, 7)}</text>`;
    })
    .join("")}</svg>`;
}
const methods = {
  cash: "Efectivo",
  transfer: "Transferencia / Yape / Plin",
  terminal: "Tarjeta / POS externo",
  mixed: "Pago mixto dividido",
  culqi: "Culqi · web",
};
function dashboardView() {
  const d = state.dashboard;
  const total = d.total_cents || 0;
  const palette = ["#198b78", "#77c4b4", "#b8dbd3", "#dce9e5"];
  let acc = 0;
  const entries = Object.entries(d.methods || {});
  const segments = entries.map(([_, v], i) => {
    const start = acc;
    acc += (v / Math.max(1, total)) * 100;
    return `${palette[i % 4]} ${start}% ${acc}%`;
  });
  const kpis = [
    [
      "Ventas del periodo",
      cash(total),
      "wallet",
      d.change_pct === null
        ? "Tu siguiente venta empieza aquí"
        : `${d.change_pct >= 0 ? "+" : ""}${d.change_pct}% frente al periodo anterior`,
    ],
    ["Ventas realizadas", d.orders, "bag", "Operaciones confirmadas"],
    ["Productos vendidos", d.units, "box", "Unidades en el periodo"],
    [
      "Ticket promedio",
      cash(d.average_cents),
      "chart",
      "Por cada venta realizada",
    ],
  ];
  const low = state.products
    .filter((p) => p.available !== null && p.available <= (p.minimum_stock ?? 2))
    .slice(0, 3);
  return (
    head(
      "Resumen del negocio",
      "Un vistazo a lo que está pasando con tu boutique.",
      periodSelect() +
        btn("Exportar", "export", "", "down") +
        btn("Nueva venta", "new-sale", "primary", "plus"),
    ) +
    `<div class="kpis">${kpis.map(([name, value, ic, foot], i) => `<article class="kpi"><div class="kpi-head">${name}<span class="kpi-icon">${icon(ic, 18)}</span></div><div class="kpi-value">${value}</div><div class="kpi-foot ${i === 0 && d.change_pct > 0 ? "trend-up" : ""}">${i === 0 && d.change_pct !== null ? icon("trend", 13) : ""}${foot}</div></article>`).join("")}</div><div class="chart-grid"><section class="card chart-card"><div class="card-head"><div><h2>Así van tus ventas</h2><p>Ingresos por ventas confirmadas · PEN</p></div><span class="chart-legend"><i></i>Ventas</span></div><div class="chart-area">${lineChart(d.trend || [])}${!d.orders ? '<div class="chart-zero">Aún no tienes ventas en este periodo.</div>' : ""}</div></section><section class="card payment-card"><div class="card-head"><div><h2>Medios de pago</h2><p>Cómo pagan tus clientes</p></div>${icon("wallet", 18)}</div><div class="donut-area"><div class="donut" style="background:conic-gradient(${segments.length ? segments.join(",") : "#edf2f3 0% 100%"})"><div class="donut-center"><small>Total vendido</small><strong>${cash(total)}</strong></div></div></div><div class="payment-legend">${entries.length ? entries.map(([key, value], i) => `<div class="payment-row"><span><i style="background:${palette[i % 4]}"></i>${methods[key] || esc(key)}</span><strong>${cash(value)}</strong></div>`).join("") : '<div class="payment-row"><span>Sin movimientos todavía</span><strong>—</strong></div>'}</div></section></div><div class="bottom-grid"><section class="card table-card"><div class="card-head"><div><h2>Últimas ventas</h2><p>Cada venta, un paso más para tu negocio</p></div><button class="button text small" data-nav="sales">Ver todas ${icon("chevron", 13)}</button></div>${salesTable(d.recent || [], true)}</section><section class="card"><div class="card-head"><div><h2>Tu inventario</h2><p>${d.product_count} productos en tu catálogo</p></div><span class="badge ${d.unknown_stock ? "orange" : ""}">${d.unknown_stock ? "Por completar" : "Al día"}</span></div>${d.unknown_stock ? `<div class="alert-list"><div class="alert-row"><span class="kpi-icon">${icon("box")}</span><div class="detail"><strong>${d.unknown_stock} productos por contar</strong><p>El stock real empieza con un conteo físico.</p></div></div><div class="progress"><span style="width:${(d.counted / Math.max(1, d.product_count)) * 100}%"></span></div><p class="subtle">${d.counted} de ${d.product_count} productos contados</p></div>` : `<div class="alert-list">${low.length ? low.map((p) => `<div class="alert-row">${photo(p)}<div class="detail"><strong>${esc(p.name)}</strong><p>${esc(p.sku)}</p></div><span class="badge ${p.available ? "stock-yellow" : "red"}">${p.available ? "Quedan " + p.available : "Agotado"}</span></div>`).join("") : '<div class="alert-row">Stock disponible, sin alertas.</div>'}</div>`}<div class="alert-bottom"><button class="button text small" data-nav="inventory">Revisar inventario ${icon("chevron", 14)}</button></div></section></div>`
  );
}
function salesTable(rows, compact = false) {
  if (!rows.length)
    return empty(
      "Aquí verás tus ventas",
      "Registra una venta o explora la demostración.",
      btn("Nueva venta", "new-sale", "small primary"),
    );
  return `<div class="table-wrap"><table><thead><tr><th>Venta / cliente</th><th>Comprobante</th><th>Canal</th>${compact?"":"<th>Sede</th>"}<th>Total</th><th>Estado</th>${compact ? "" : "<th></th>"}</tr></thead><tbody>${rows.map((s) => `<tr><td><button class="name button text small" data-receipt="${esc(s.id)}">${esc(s.customer)}</button><div class="date-small">${date(s.paid_at)} · ${esc(s.customer_doc_number ? `${s.customer_doc_type === "6" ? "RUC" : "DNI"} ${s.customer_doc_number}` : s.id.slice(-8))}</div></td><td><strong>${esc(s.number_formatted || s.id.slice(-8))}</strong><div class="date-small">${sunatBadge(s)}</div></td><td><span class="channel">${s.channel === "web" ? icon("box", 13) : icon("bag", 13)}${s.channel === "web" ? "Tienda web" : "Tienda física"}</span></td>${compact?"":`<td>${esc(s.location_name||"—")}</td>`}<td><strong>${cash(s.total_cents)}</strong></td><td><span class="badge ${s.state === "paid" ? "" : "orange"}">${s.state === "paid" ? "Pagado" : "Revisar stock"}</span></td>${compact ? "" : `<td><button class="icon-button" data-receipt="${esc(s.id)}" aria-label="Ver venta">${icon("chevron", 15)}</button></td>`}</tr>`).join("")}</tbody></table></div>`;
}
function searchControl(placeholder) {
  return `<label class="search-field">${icon("search", 17)}<input id="list-search" value="${esc(state.search)}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`;
}
function categoryControl() {
  const cats = orderedAllCategories(state.products);
  return `<select class="filter" id="category" aria-label="Categoría"><option value="">Todas las categorías</option>${cats
    .map(
      (c) =>
        `<option value="${esc(c)}" ${state.category === c ? "selected" : ""}>${esc(c)}</option>`,
    )
    .join("")}</select>`;
}
function resolveProductByBarcode(code, activeLocationId = state.activeLocationId, includeArchived = false) {
  if (!code) return null;
  const target = String(code).trim().toLowerCase();
  if (!target) return null;

  const pool = (state.products || []).filter(p => includeArchived ? true : !p.archived_at);

  // Priority 1: Exact match on active branch barcode
  if (activeLocationId) {
    for (const p of pool) {
      if (Array.isArray(p.barcodes)) {
        const match = p.barcodes.find(
          b => b.location_id && b.location_id === activeLocationId && String(b.barcode).trim().toLowerCase() === target
        );
        if (match) return { product: p, matchType: "branch", matchedBarcode: match };
      }
    }
  }

  // Priority 2: Exact match on universal barcode (location_id is null/empty)
  for (const p of pool) {
    if (Array.isArray(p.barcodes)) {
      const match = p.barcodes.find(
        b => (!b.location_id || b.location_id === "") && String(b.barcode).trim().toLowerCase() === target
      );
      if (match) return { product: p, matchType: "universal", matchedBarcode: match };
    }
  }

  // Priority 3: Legacy p.barcode, p.sku, or p.catalog_id
  for (const p of pool) {
    if (p.barcode && String(p.barcode).trim().toLowerCase() === target) {
      return { product: p, matchType: "legacy", matchedBarcode: { barcode: p.barcode, location_id: null } };
    }
    if (p.sku && String(p.sku).trim().toLowerCase() === target) {
      return { product: p, matchType: "sku", matchedBarcode: null };
    }
    if (p.catalog_id && String(p.catalog_id).trim().toLowerCase() === target) {
      return { product: p, matchType: "catalog_id", matchedBarcode: null };
    }
  }

  return null;
}
function buildPosCartData() {
  const cart = [...state.cart]
    .map(([sku, quantity]) => {
      const prod = state.products.find((p) => p.sku === sku);
      return prod ? { ...prod, quantity } : null;
    })
    .filter(Boolean);
  const total = cart.reduce((s, p) => s + p.price_cents * p.quantity, 0);
  const cartCount = cart.reduce((n, p) => n + p.quantity, 0);
  return { cart, total, cartCount };
}
function posCartInnerHtml(cart, total, cartCount) {
  return `<div class="card-head"><div><h2>Venta actual</h2><p>${cartCount} productos seleccionados</p></div><div style="display:flex; align-items:center; gap:8px;">${icon("cart")}<button type="button" class="icon-button cart-mobile-close" data-action="toggle-mobile-cart" aria-label="Cerrar carrito">${icon("close", 18)}</button></div></div>${cart.length ? `<div class="cart-items">${cart.map((p) => `<div class="cart-item">${photo(p)}<div class="detail"><strong>${esc(p.name)}</strong><small>${cash(p.price_cents)}</small><div class="quantity"><button data-qty="${esc(p.sku)}" data-delta="-1" aria-label="Quitar una unidad">−</button><span>${p.quantity}</span><button data-qty="${esc(p.sku)}" data-delta="1" aria-label="Agregar una unidad">+</button></div></div><strong>${cash(p.price_cents * p.quantity)}</strong></div>`).join("")}</div><div class="cart-total"><span>Total a pagar</span><strong>${cash(total)}</strong></div><div class="cart-note">El precio incluye el importe del catálogo.<br>También puedes separar prendas con adelanto o fiar al crédito.</div><div class="modal-actions pos-cart-actions-stack">${btn("Cobrar " + cash(total), "checkout", "primary")}${hasPlanFeature("layaways") ? `<button type="button" class="button secondary" data-action="layaway-from-cart">${icon("clock", 15)} Separar / Crédito</button>` : `<button type="button" class="button is-locked-btn" data-locked-feature="layaways">${icon("lock", 14)} Separar / Crédito (S/ 119.90)</button>`}</div>` : `<div class="cart-empty">${icon("cart", 34)}<h3>Comienza una nueva venta</h3><p>Agrega productos del catálogo.<br>Solo puedes vender stock contado.</p></div>`}`;
}
function posFloatingCartHtml(cart, total, cartCount) {
  return cart.length ? `
    <div class="pos-floating-cart" id="pos-floating-cart" data-action="toggle-mobile-cart" role="button" aria-label="Ver carrito actual y cobrar">
      <div class="cart-info">
        ${icon("cart", 20)}
        <span class="cart-badge">${cartCount} ${cartCount === 1 ? 'prenda' : 'prendas'}</span>
        <span class="cart-total">${cash(total)}</span>
      </div>
      <div class="cart-cta">
        <span>Ver Carrito</span>
        ${icon("arrow", 14)}
      </div>
    </div>
  ` : "";
}
function patchPosCart() {
  const aside = $("#pos-cart-aside");
  if (!aside || state.route !== "pos") return false;
  const { cart, total, cartCount } = buildPosCartData();
  aside.innerHTML = posCartInnerHtml(cart, total, cartCount);
  const existingFloat = $("#pos-floating-cart");
  const nextFloatHtml = posFloatingCartHtml(cart, total, cartCount).trim();
  if (nextFloatHtml) {
    if (existingFloat) {
      existingFloat.outerHTML = nextFloatHtml;
    } else {
      $("#content")?.insertAdjacentHTML("beforeend", nextFloatHtml);
    }
  } else if (existingFloat) {
    existingFloat.remove();
  }
  return true;
}
function addToCart(sku) {
  const p = (state.products || []).find((p) => p.sku === sku);
  if (!p) {
    toast("Prenda no encontrada");
    return false;
  }
  if (p.available === null) {
    toast(`Stock no confirmado para "${p.name}". Cuenta la prenda en Inventario antes de vender.`);
    return false;
  }
  const current = state.cart.get(sku) || 0;
  if (current + 1 > p.available) {
    toast(`No hay más unidades disponibles de "${p.name}" en esta sede (Disponibles: ${p.available})`);
    return false;
  }
  state.cart.set(sku, current + 1);
  state.requestId = null;
  if (!patchPosCart()) renderContent();
  toast(`Agregado al carrito: ${p.name} (${current + 1})`);
  return true;
}
function handleBarcodeScan(code) {
  const trimmed = String(code || "").trim();
  if (!trimmed) return;

  const match = resolveProductByBarcode(
    trimmed,
    state.activeLocationId,
    state.route === "inventory" && state.status === "archived"
  );

  if (state.route === "pos") {
    if (!match) {
      toast(`Código no encontrado: "${trimmed}"`);
      const input = $("#list-search");
      if (input) input.select();
      return;
    }
    const hadSearch = Boolean(state.search);
    const added = addToCart(match.product.sku);
    if (added) {
      state.search = "";
      if (hadSearch) renderContent();
      const input = $("#list-search");
      if (input) {
        input.value = "";
        input.focus();
      }
    }
    return;
  }

  if (state.route === "inventory") {
    if (!match) {
      toast(`Código no encontrado: "${trimmed}"`);
      return;
    }
    state.search = match.product.sku;
    state.page = 1;
    renderContent();
    const input = $("#list-search");
    if (input) {
      input.value = match.product.sku;
      input.focus();
      input.select();
    }
    return;
  }

  if (state.user && state.user.role === "cashier") {
    nav("pos");
    handleBarcodeScan(trimmed);
  } else {
    nav("inventory");
    handleBarcodeScan(trimmed);
  }
}
let _filteredCache = { key: "", ref: null, len: -1, items: [] };
function filtered() {
  const activeColor = industryUsesFashionSpecs() ? String(state.colorFilter || "").trim().toLowerCase() : "";
  const cacheKey = `${state.activeLocationId}|${state.status}|${state.category}|${activeColor}|${state.search}`;
  if (
    _filteredCache.ref === state.products &&
    _filteredCache.len === (state.products?.length || 0) &&
    _filteredCache.key === cacheKey
  ) {
    return _filteredCache.items.slice();
  }
  const q = state.search.trim().toLowerCase();
  const result = state.products.filter(
    (p) =>
      (state.status === "archived" ? Boolean(p.archived_at) : !p.archived_at) &&
      (!q ||
        [p.name, p.sku, p.catalog_id, p.color, p.size].some((v) =>
          v && String(v).toLowerCase().includes(q),
        ) ||
        (p.barcode && String(p.barcode).toLowerCase().includes(q)) ||
        (Array.isArray(p.barcodes) &&
          p.barcodes.some(
            (b) =>
              (!b.location_id || !state.activeLocationId || b.location_id === state.activeLocationId) &&
              String(b.barcode).toLowerCase().includes(q),
          ))) &&
      (!state.category || p.category === state.category) &&
      (!activeColor ||
        (activeColor === "__multicolor__"
          ? collectInventoryRowColors(p, state.products).isMultiColor
          : String(p.color || "").trim().toLowerCase().includes(activeColor))) &&
      (state.status === "all" ||
        state.status === "archived" ||
        (state.status === "pending" && p.available === null) ||
        (state.status === "low" && p.available !== null && p.available <= (p.minimum_stock ?? 2))),
  );
  _filteredCache = { key: cacheKey, ref: state.products, len: state.products?.length || 0, items: result };
  return result.slice();
}
function inventoryView() {
  const usesFashionSpecs = industryUsesFashionSpecs();
  const items = filtered();
  if (state.nameSort)
    items.sort(
      (a, b) =>
        ES_COLLATOR.compare(a.name, b.name) * (state.nameSort === "asc" ? 1 : -1) ||
        a.sku.localeCompare(b.sku),
    );
  const pages = Math.max(1, Math.ceil(items.length / 15));
  state.page = Math.min(state.page, pages);
  const rows = items.slice((state.page - 1) * 15, state.page * 15);
  const canTransfer = !state.remote || ["owner", "support", "inventory"].includes(state.user?.role);

  const colorCounts = new Map();
  let multiColorProductCount = 0;
  if (usesFashionSpecs) {
    for (const pr of state.products || []) {
      if (pr.archived_at) continue;
      if (collectInventoryRowColors(pr, state.products).isMultiColor) {
        multiColorProductCount++;
      }
      if (!pr.color) continue;
      const cLabel = String(pr.color).trim();
      if (!cLabel) continue;
      colorCounts.set(cLabel, (colorCounts.get(cLabel) || 0) + 1);
    }
  }
  const colorList = [...colorCounts.entries()]
    .sort((a, b) => b[1] - a[1] || ES_COLLATOR.compare(a[0], b[0]))
    .slice(0, 14);
  const curColorFilter = String(state.colorFilter || "");

  return (
    head(
      "Inventario",
      usesFashionSpecs
        ? "Cada prenda, colores, tallas, etiquetas QR, compras y Kárdex en tiempo real."
        : "Cada producto, su código, etiquetas QR, compras y Kárdex en tiempo real.",
      (canTransfer
        ? btn("Importar Excel / CSV", "smart-import-products", "", "file") +
          (hasPlanFeature("purchases_kardex") ? btn("Recibir compra", "purchase-new", "", "bag") : `<button type="button" class="button is-locked-btn" data-locked-feature="purchases_kardex">${icon("lock", 14)} Recibir compra</button>`) +
          btn("Etiquetas QR", "qr-labels-modal", "", "qr") +
          btn("Modo Ráfaga", "burst-count-modal", "", "camera") +
          btn("Merma / Baja", "adjustment-modal", "", "alert") +
          (hasPlanFeature("purchases_kardex") ? btn("Kárdex 13.1", "kardex-modal", "", "clipboard") : `<button type="button" class="button is-locked-btn" data-locked-feature="purchases_kardex">${icon("lock", 14)} Kárdex 13.1</button>`)
        : "") +
        btn("Revisar duplicados", "duplicates-audit", "", "search") +
        btn("Exportar", "export", "", "down") +
        btn("Subir por fotos", "photo-draft", "", "camera") +
        btn("Nuevo producto", "product", "primary", "plus"),
    ) +
    (state.remote && state.drafts.length ? `<section class="card draft-section"><div class="card-head"><div><h2>Datos pendientes · ${state.drafts.length}</h2><p>Fotos guardadas. Completa nombre, código, categoría y precio antes de vender.</p></div></div><div class="draft-grid">${state.drafts.map(d=>`<article class="draft-item"><div class="draft-photos">${d.images.map((im,i)=>`<img src="${esc(im.url)}" alt="Producto pendiente · Foto ${i+1}" loading="lazy">`).join("")}</div><span class="badge orange">Datos pendientes</span><small>${date(d.created_at)}</small><button class="btn" data-action="complete-draft" data-id="${esc(d.id)}">Completar datos</button></article>`).join("")}</div></section>` : "") +
    `<div class="card table-card" id="inv-drop-surface"><div class="toolbar">${searchControl("Buscar nombre, código o color…")}${categoryControl()}<span class="count">${items.length} productos</span></div>${
      usesFashionSpecs && colorList.length
        ? `<div class="inv-color-filter-bar" role="group" aria-label="Filtrar inventario por color">
            <span class="inv-color-bar-label">Colores:</span>
            <button type="button" class="inv-color-chip ${!curColorFilter ? "active" : ""}" data-color-filter="">Todos</button>
            ${
              multiColorProductCount > 0
                ? `<button type="button" class="inv-color-chip ${curColorFilter === "__multicolor__" ? "active" : ""}" data-color-filter="__multicolor__"><span class="color-swatch-dot" style="background:conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444);"></span><span>Varios colores</span><small>${multiColorProductCount}</small></button>`
                : ""
            }
            ${colorList
              .map(([cName, cCnt]) => {
                const isAct = curColorFilter.toLowerCase() === cName.toLowerCase();
                const hex = resolveColorHex(cName);
                return `<button type="button" class="inv-color-chip ${isAct ? "active" : ""}" data-color-filter="${esc(cName)}"><span class="color-swatch-dot" style="background:${esc(hex)};"></span><span>${esc(cName)}</span><small>${cCnt}</small></button>`;
              })
              .join("")}
          </div>`
        : ""
    }<div class="toolbar"><div class="t-tabs" role="tablist" aria-label="Estado de inventario"><div class="t-tabs-bar"><span class="t-tabs-pill"></span>${[
      ["all", "Todos"],
      ["pending", "Por contar"],
      ["low", "Stock bajo / agotado"],
      ["archived", "Archivados"],
    ]
      .map(
        ([id, label]) =>
          `<button class="t-tab" role="tab" aria-selected="${state.status === id}" tabindex="${state.status === id ? "0" : "-1"}" data-status="${id}">${label}</button>`,
      )
      .join(
        "",
      )}</div></div></div>${rows.length ? `<div class="table-wrap"><table class="inventory-table"><thead><tr><th aria-sort="${state.nameSort === "asc" ? "ascending" : state.nameSort === "desc" ? "descending" : "none"}"><button class="sort-product" data-action="sort-name" aria-label="Ordenar por nombre del producto">Producto <span>${state.nameSort === "asc" ? "↑ A–Z" : state.nameSort === "desc" ? "↓ Z–A" : "↕"}</span></button></th><th>Código</th><th>Categoría</th>${usesFashionSpecs ? "<th>Color / Talla</th>" : ""}<th>Precio venta</th>${state.remote ? "<th>Precio costo</th><th>Proveedor</th><th>Mínimo</th>" : ""}<th>Stock en sede</th>${state.remote ? "<th>Web</th>" : ""}</tr></thead><tbody>${rows.map((p) => `<tr class="${p.available === null ? "pending-row" : ""}"><td data-label="Producto"><div class="product-cell"><button class="thumb-button" data-gallery="${esc(p.sku)}" aria-label="Ver fotos de ${esc(p.name)}">${photo(p)}</button><div class="product-cell-meta"><strong class="name">${esc(p.name)}</strong><div class="date-small">${p.catalog_id.startsWith("CUSTOM-") ? "Producto nuevo" : esc(p.catalog_id)}${usesFashionSpecs && p.size ? " · " + esc(p.size) : ""}</div></div><div class="product-cell-actions"><button class="button small" data-product-edit="${esc(p.sku)}" aria-label="Editar ${esc(p.name)}">Editar</button><button class="button small" data-qr-single="${esc(p.sku)}" title="Imprimir etiqueta QR">${icon("qr", 13)} QR</button>${p.archived_at ? "" : `<button class="button small" data-count="${esc(p.sku)}">${p.available === null ? "Contar" : "Ajustar"}</button>${canTransfer ? `<button class="button small" data-transfer="${esc(p.sku)}" title="Trasladar stock entre sedes">Trasladar</button>` : ""}`}<button class="icon-button archive-button" data-archive="${esc(p.sku)}" aria-label="${p.archived_at ? "Restaurar" : "Archivar"} ${esc(p.name)}" title="${p.archived_at ? "Restaurar" : "Archivar"}">${icon(p.archived_at ? "plus" : "box", 16)}</button></div></div></td><td data-label="Código">${esc(p.sku)}</td><td data-label="Categoría">${esc(p.category)}</td>${usesFashionSpecs ? `<td data-label="Color / Talla">${renderInventoryColorCell(p, state.products)}</td>` : ""}<td data-label="Precio venta">${formatPanelPriceCell(p)}</td>${state.remote ? `<td data-label="Precio costo">${p.cost_cents===null||p.cost_cents===undefined?"—":cash(p.cost_cents)}</td><td data-label="Proveedor">${esc(p.supplier_name||"—")}</td><td data-label="Mínimo"><button class="button small" data-cost="${esc(p.sku)}">${p.minimum_stock??2} · Editar</button></td>` : ""}<td data-label="Stock en sede">${stockBadge(p)}</td>${state.remote ? publicationCell(p) : ""}</tr>`).join("")}</tbody></table></div><div class="table-foot"><span>Mostrando ${(state.page - 1) * 15 + 1}–${Math.min(state.page * 15, items.length)} de ${items.length}</span><div class="pagination"><button data-action="prev" ${state.page === 1 ? "disabled" : ""}>←</button><span class="current">${state.page} / ${pages}</span><button data-action="next" ${state.page === pages ? "disabled" : ""}>→</button></div></div>` : empty("Sin coincidencias", "Prueba con otro nombre, código, color o categoría.")}</div>`
  );
}
function posView() {
  const allFiltered = filtered();
  const limit = state.posLimit || 60;
  const items = allFiltered.slice(0, limit);
  const { cart, total, cartCount } = buildPosCartData();
  const floatingCartHtml = posFloatingCartHtml(cart, total, cartCount);

  return (
    head(
      "Punto de venta",
      "Selecciona las prendas y registra el pago de tu cliente.",
      `${state.user?.role === "cashier" && state.cash?.current ? `<button type="button" class="button small" data-action="blind-close">${icon("wallet", 14)} Cierre ciego</button>` : ""}<span class="badge ${state.cash.current ? "" : "orange"}">Caja ${state.cash.current ? "abierta" : "cerrada"}</span>`,
    ) +
    paymentAlertsLiveBarHtml() +
    `<div class="pos-grid"><section><div class="toolbar">${searchControl("Buscar una prenda o código…")}${categoryControl()}</div><div class="product-grid">${items.map((p) => `<button class="product-tile" data-add="${esc(p.sku)}" ${!p.available ? "disabled" : ""}><div class="product-photo">${photo(p, "")} ${stockBadge(p)}</div><div class="tile-text"><small>${esc(p.category)} · ${esc(p.sku)}</small><h3>${esc(p.name)}</h3><span class="price">${cash(p.price_cents)}</span><span class="tile-plus">+</span></div></button>`).join("")}</div>${!items.length ? empty("No encontramos esa prenda", "Prueba otra búsqueda.") : ""}${allFiltered.length > limit ? `<div class="table-foot"><span>Mostrando ${items.length} de ${allFiltered.length} productos</span><button class="button small" data-action="pos-more">Ver más productos</button></div>` : ""}</section><aside class="card cart" id="pos-cart-aside">${posCartInnerHtml(cart, total, cartCount)}</aside></div>${floatingCartHtml}`
  );
}
const XILIANA_SHOWCASE_URL = "https://xilianaboutique.comunidadfortaleza.com";

function businessTalkBannerHtml() {
  const cid = state.company?.id || "demo";
  const isNewOrDemo = state.mode === "demo" || cid !== "company-xiliana" || (state.sales || []).length === 0;
  let dismissed = false;
  try {
    dismissed = localStorage.getItem(`flexqr-biz-banner-dismissed-${cid}`) === "1";
  } catch {}
  if (!isNewOrDemo && dismissed) return "";
  if (dismissed && (state.sales || []).length > 0) return "";
  return `<section class="biz-talk-banner" aria-label="Hablemos de Negocios">
    <div class="biz-talk-banner-copy">
      <span class="biz-talk-eyebrow">${icon("spark", 13)} HABLEMOS DE NEGOCIOS · ASESORÍA COMERCIAL Y CATÁLOGO WEB</span>
      <h2>¿Quieres implementar FLEXQR en tu negocio o sumar un Catálogo Web como Xiliana Boutique?</h2>
      <p>Cuéntanos en 4 preguntas rápidas tu disponibilidad (<strong>cita remota o presencial</strong>), tu <strong>presupuesto</strong> y si deseas <strong>catálogo web en vivo</strong> con colores, tallas y stock conectado.</p>
    </div>
    <div class="biz-talk-banner-actions">
      <button type="button" class="button primary" data-action="business-talk">${icon("phone", 15)} Hablemos de Negocios →</button>
      <a class="button" href="${XILIANA_SHOWCASE_URL}" target="_blank" rel="noopener noreferrer">Ver ejemplo: Xiliana Boutique ↗</a>
      <button type="button" class="button small" data-action="copy-xiliana-link">${icon("clipboard", 13)} Copiar link Xiliana</button>
      ${!isNewOrDemo ? `<button type="button" class="button text small" data-action="dismiss-biz-banner">Ocultar</button>` : ""}
    </div>
  </section>`;
}

function salesView() {
  const q = state.search.toLowerCase();
  const rows = state.sales.filter((s) =>
    [s.customer, s.id, s.number_formatted || "", s.customer_doc_number || ""].some((v) => String(v).toLowerCase().includes(q)),
  );
  const perPage = 20;
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  state.page = Math.min(state.page, pages);
  const pageRows = rows.slice((state.page - 1) * perPage, state.page * perPage);
  const canLoadMoreRemote = state.remote && !q && state.sales.length >= 200 && state.sales.length % 200 === 0;
  const creditNotes = state.creditNotes || [];
  return (
    head(
      "Ventas, Separados y Créditos",
      state.remote
        ? "Comprobantes SUNAT con QR oficial, separados con reserva de stock, ventas al crédito y recordatorios WhatsApp."
        : "Tu historial de tienda física, separados, créditos y pedidos de demostración.",
      btn("Hablemos de Negocios", "business-talk", "", "spark") +
        btn("Exportar", "export", "", "down") +
        btn("Nueva venta / Separar", "new-sale", "primary", "plus"),
    ) +
    businessTalkBannerHtml() +
    layawaysPanelHtml(q) +
    `<div class="card"><div class="toolbar">${searchControl("Buscar cliente, RUC/DNI o comprobante…")}<span class="count">${rows.length} ventas</span></div>${salesTable(pageRows)}${rows.length > perPage || canLoadMoreRemote ? `<div class="table-foot"><span>Mostrando ${rows.length ? (state.page - 1) * perPage + 1 : 0}–${Math.min(state.page * perPage, rows.length)} de ${rows.length}</span><div class="pagination">${canLoadMoreRemote ? `<button class="button small" data-action="sales-load-more">Cargar más historial</button>` : ""}<button data-action="prev" ${state.page === 1 ? "disabled" : ""}>←</button><span class="current">${state.page} / ${pages}</span><button data-action="next" ${state.page === pages ? "disabled" : ""}>→</button></div></div>` : ""}</div>` +
    (creditNotes.length
      ? `<section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Notas de Crédito y Devoluciones (${creditNotes.length})</h2><p>Cambios de talla, anulaciones y reingresos de prendas al inventario</p></div></div><div class="table-wrap"><table><thead><tr><th>Nota de Crédito</th><th>Comprobante afectado</th><th>Cliente</th><th>Motivo</th><th>Importe</th><th>Estado SUNAT</th><th>Archivos</th></tr></thead><tbody>${creditNotes
          .slice(0, 25)
          .map(
            (cn) => `<tr><td><strong>${esc(cn.number_formatted)}</strong><div class="date-small">${date(cn.created_at)}</div></td><td>${esc(cn.original_number)}</td><td>${esc(cn.customer_name)}</td><td>${esc(cn.reason_text)}</td><td><strong>${cash(cn.total_cents)}</strong></td><td><span class="badge ${cn.sunat_status === "accepted" ? "stock-green" : "gray"}">${cn.sunat_status === "accepted" ? "Aceptada SUNAT" : esc(cn.sunat_status)}</span></td><td>${cn.has_xml ? `<a class="button small" href="/api/credit-notes/xml?id=${encodeURIComponent(cn.id)}&kind=xml" download>XML ↓</a>` : ""} ${cn.has_cdr ? `<a class="button small" href="/api/credit-notes/xml?id=${encodeURIComponent(cn.id)}&kind=cdr" download>CDR ↓</a>` : ""}</td></tr>`,
          )
          .join("")}</tbody></table></div></section>`
      : "")
  );
}
function cashView() {
  const c = state.cash.current;
  const isBlind = localStorage.getItem("flexqr-blind-cash") === "1";
  return (
    head(
      "Control de caja",
      "Conoce cuánto efectivo entra, sale y queda en tu caja.",
      c
        ? btn("Cerrar caja", "cash-close", "")
        : btn("Abrir caja", "cash-open", "primary", "plus"),
    ) +
    `<div class="cash-grid"><section class="card cash-card"><div class="kpi-head">Efectivo esperado ${icon("wallet")} <button type="button" class="button text small blind-toggle-btn" data-action="toggle-blind-cash">${isBlind ? icon("eye", 13) + " Mostrar saldo" : icon("lock", 13) + " Modo Cierre Ciego"}</button></div><div class="large">${isBlind ? "••••••" : cash(c?.expected_cents)}</div><span class="badge ${c ? "" : "gray"}">${c ? "Caja abierta desde " + date(c.opened_at) : "Sin caja abierta"}</span><div class="cash-summary"><div><span>Fondo inicial</span><strong>${cash(c?.opening_cents)}</strong></div><div><span>Ventas en efectivo</span><strong>${isBlind ? "••••••" : cash(c?.sales_cents)}</strong></div><div><span>Entradas / salidas netas</span><strong>${isBlind ? "••••••" : cash(c?.movements_cents)}</strong></div></div>${c ? `<div class="actions">${btn("Entrada", "cash-in", "", "plus")}${btn("Retiro", "cash-out", "")}</div>` : '<p class="subtle">Abre una caja para empezar a registrar efectivo.</p>'}</section><section class="card table-card"><div class="card-head"><div><h2>Movimientos de efectivo</h2><p>Las transferencias y tarjetas se mantienen fuera de caja.</p></div></div>${state.cash.movements?.length ? `<div class="table-wrap"><table><thead><tr><th>Motivo</th><th>Fecha</th><th>Importe</th></tr></thead><tbody>${state.cash.movements.map((m) => `<tr><td>${esc(m.note)}</td><td>${date(m.created_at)}</td><td class="${m.amount_cents < 0 ? "trend-down" : "trend-up"}">${cash(m.amount_cents)}</td></tr>`).join("")}</tbody></table></div>` : empty("Sin movimientos manuales", "Aquí aparecerán tus entradas y retiros de efectivo.")}</section></div><section class="card"><div class="card-head"><div><h2>Historial de turnos</h2><p>Compara el efectivo esperado con tu conteo al cierre y genera Reportes Z.</p></div></div>${state.cash.history?.length ? `<div class="table-wrap"><table><thead><tr><th>Apertura</th><th>Cierre</th><th>Fondo</th><th>Esperado</th><th>Contado</th><th>Diferencia</th><th>Reporte Z</th></tr></thead><tbody>${state.cash.history.map((s) => {
      const diff = s.closed_at ? ((s.counted_cents ?? 0) - (s.expected_cents ?? 0)) : null;
      const diffBadge = s.closed_at
        ? diff === 0
          ? `<span class="badge stock-green">${icon("check", 12)} Cuadrado</span>`
          : diff < 0
            ? `<span class="badge orange">Faltante ${cash(diff)}</span>`
            : `<span class="badge blue">Sobrante +${cash(diff)}</span>`
        : '<span class="badge gray">Abierta</span>';
      return `<tr><td>${date(s.opened_at)}</td><td>${s.closed_at ? date(s.closed_at) : '<span class="badge">Abierta</span>'}</td><td>${cash(s.opening_cents)}</td><td>${s.closed_at ? cash(s.expected_cents) : "—"}</td><td>${s.closed_at ? cash(s.counted_cents) : "—"}</td><td>${diffBadge}</td><td><button type="button" class="button text small" data-cash-report="${esc(s.id)}">Ver Arqueo Z</button></td></tr>`;
    }).join("")}</tbody></table></div>` : empty("Tu primer turno empieza aquí", "La apertura y el cierre quedarán registrados.")}</section>`
  );
}
function normalizePePhone(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.length === 9 && digits.startsWith("9")) return "51" + digits;
  if (digits.length >= 11) return digits;
  return digits;
}
function buildWhatsappVoucherUrl(saleObj, rawPhone) {
  const cleanPhone = normalizePePhone(rawPhone);
  const tc = state.taxConfig || {};
  const storeName = tc.trade_name || state.company?.name || "Tu negocio";
  const docLabel =
    saleObj.doc_type === "01"
      ? "Factura Electrónica"
      : saleObj.doc_type === "03"
        ? "Boleta de Venta Electrónica"
        : "Comprobante de Venta";
  const numberFormatted = saleObj.number_formatted || saleObj.id.slice(-8).toUpperCase();
  const publicUrl = saleObj.voucher_url
    ? `${location.origin}${saleObj.voucher_url}`
    : `${location.origin}/panel`;
  const linesText = [
    `Hola ${saleObj.customer || "cliente"}, gracias por tu compra en *${storeName}*.`,
    ``,
    `Aquí tienes tu *${docLabel} Oficial (${numberFormatted})* verificada con código QR legítimo:`,
    `Importe Total: *${cash(saleObj.total_cents)}*`,
    ...(saleObj.digest_value ? [`Código Hash SUNAT: ${saleObj.digest_value}`] : []),
    ``,
    `Ver, verificar QR o descargar tu comprobante oficial (con sello FLEXQR):`,
    publicUrl,
  ].join("\n");
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(linesText)}`
    : `https://wa.me/?text=${encodeURIComponent(linesText)}`;
}

function buildWhatsappLayawayUrl(acct) {
  if (!acct) return "";
  const cleanPhone = normalizePePhone(acct.customer_phone);
  const tc = state.taxConfig || {};
  const storeName = tc.trade_name || state.company?.name || "Tu negocio";
  const isCredit = acct.kind === "credit";
  const itemsText = (acct.lines || [])
    .map((l) => `- ${l.quantity}x ${l.product_name}${l.color ? ` (${l.color})` : ""}${l.size ? ` T.${l.size}` : ""}`)
    .join("\n");
  const publicUrl = acct.public_url ? `${location.origin}${acct.public_url}` : `${location.origin}/panel`;
  const msg = [
    `Hola ${acct.customer_name || "cliente"}, te escribimos de *${storeName}*.`,
    ``,
    acct.status === "completed"
      ? `Tu ${isCredit ? "cuenta al crédito" : "separado"} *${acct.code}* ya quedó liquidado al 100%. ¡Gracias por tu preferencia!`
      : `Te compartimos el resumen de tu *${isCredit ? "Venta al Crédito" : "Prenda Separada"} (${acct.code})*:`,
    ...(itemsText ? [itemsText] : []),
    `Total: *${cash(acct.total_cents)}* · Abonado: *${cash(acct.paid_cents)}*`,
    `Saldo pendiente: *${cash(acct.balance_cents)}*${acct.due_date ? ` (Fecha límite: ${acct.due_date})` : ""}`,
    ``,
    `Revisa tu estado de cuenta y código QR en tiempo real aquí:`,
    publicUrl,
  ].join("\n");
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

function layawayAddDaysIso(days) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

function layawaysPanelHtml(searchQuery = "") {
  if (!hasPlanFeature("layaways")) {
    return `<section class="card layaway-section-card" id="layaways-board">
      <div class="layaway-section-head">
        <div>
          <h2>${icon("lock", 17)} Separados, Preventas y Cuentas por Cobrar</h2>
          <p>Reserva prendas con adelanto, genera QR verificable para abonos y cobra cuotas directo con SUNAT. Disponible desde el Plan Negocio (S/ 119.90/mes).</p>
        </div>
        <button type="button" class="button is-locked-btn" data-locked-feature="layaways">${icon("lock", 14)} Desbloquear módulo</button>
      </div>
    </section>`;
  }
  const accounts = state.layaways || [];
  const filter = state.layawayFilter || "active";
  const activeOnly = accounts.filter((a) => a.status === "active");
  const overdueOnly = activeOnly.filter((a) => a.is_overdue);
  const layCount = activeOnly.filter((a) => a.kind !== "credit").length;
  const credCount = activeOnly.filter((a) => a.kind === "credit").length;
  const receivableCents = activeOnly.reduce((s, a) => s + Number(a.balance_cents || 0), 0);

  const q = String(searchQuery || "").trim().toLowerCase();
  const visible = accounts.filter((a) => {
    if (filter === "active" && a.status !== "active") return false;
    if (filter === "overdue" && !(a.status === "active" && a.is_overdue)) return false;
    if (filter === "completed" && a.status !== "completed") return false;
    if (!q) return true;
    return [a.code, a.customer_name, a.customer_doc_number, a.customer_phone, ...(a.lines || []).map((l) => l.product_name)]
      .some((v) => v && String(v).toLowerCase().includes(q));
  });

  const filtersHtml = [
    ["active", `Activos (${activeOnly.length})`],
    ["overdue", `Vencidos (${overdueOnly.length})`],
    ["completed", "Liquidados"],
    ["all", `Todos (${accounts.length})`],
  ]
    .map(([k, lbl]) => `<button type="button" class="layaway-filter-pill ${filter === k ? "is-active" : ""}" data-layaway-filter="${k}">${lbl}</button>`)
    .join("");

  const layawayLimit = state.layawayLimit || 150;
  const shownLayaways = visible.slice(0, layawayLimit);
  const remainingLayaways = visible.length - shownLayaways.length;

  return `<section class="card layaway-section-card" id="layaways-board">
    <div class="layaway-section-head">
      <div>
        <h2>Separados, Preventas y Cuentas por Cobrar</h2>
        <p>Reserva prendas con adelanto (oculta sola de la web si es la última unidad), recibe abonos y recuerda por WhatsApp.</p>
      </div>
      <button type="button" class="button primary" data-action="new-sale">${icon("plus", 15)} Separar o Fiar desde POS</button>
    </div>
    <div class="layaway-kpis">
      <div class="layaway-kpi"><span>Separados activos</span><strong>${layCount}</strong></div>
      <div class="layaway-kpi"><span>Créditos por cobrar</span><strong>${credCount}</strong></div>
      <div class="layaway-kpi is-money"><span>Saldo total por cobrar</span><strong>${cash(receivableCents)}</strong></div>
      <div class="layaway-kpi ${overdueOnly.length ? "is-alert" : ""}"><span>Vencidos por contactar</span><strong>${overdueOnly.length}</strong></div>
    </div>
    <div class="layaway-filter-bar">${filtersHtml}</div>
    ${
      visible.length
        ? `<div class="table-wrap"><table>
            <thead><tr><th>Código / Cliente</th><th>Modalidad</th><th>Prendas</th><th>Avance de pago</th><th>Saldo</th><th>Vence</th><th>Acciones rápidas</th></tr></thead>
            <tbody>
              ${shownLayaways
                .map((a) => {
                  const pct = a.total_cents > 0 ? Math.min(100, Math.round((a.paid_cents / a.total_cents) * 100)) : 0;
                  const firstLine = a.lines?.[0];
                  const moreLines = (a.lines?.length || 0) - 1;
                  const statusBadge =
                    a.status === "completed"
                      ? `<span class="badge stock-green">Liquidado 100%</span>`
                      : a.status === "cancelled"
                        ? `<span class="badge gray">Anulado</span>`
                        : a.kind === "credit"
                          ? `<span class="badge orange">Al Crédito</span>`
                          : `<span class="badge blue">Separado</span>`;
                  return `<tr>
                    <td>
                      <button type="button" class="name button text small" data-layaway-detail="${esc(a.id)}">${esc(a.code)} · ${esc(a.customer_name)}</button>
                      <div class="date-small">${a.customer_phone ? esc(a.customer_phone) : "Sin celular"} · ${date(a.created_at)}</div>
                    </td>
                    <td>${statusBadge}</td>
                    <td>
                      <strong>${firstLine ? esc(firstLine.product_name) : "Prendas"}${moreLines > 0 ? ` +${moreLines} más` : ""}</strong>
                      <div class="date-small">${firstLine ? [firstLine.color ? esc(firstLine.color) : "", firstLine.size ? "T." + esc(firstLine.size) : "", firstLine.quantity + " unid."].filter(Boolean).join(" · ") : ""}</div>
                    </td>
                    <td style="min-width:135px;">
                      <div class="layaway-mini-nums"><span>${cash(a.paid_cents)}</span><small>${pct}% de ${cash(a.total_cents)}</small></div>
                      <div class="layaway-mini-bar"><span style="width:${pct}%"></span></div>
                    </td>
                    <td><strong class="${a.balance_cents > 0 ? "layaway-balance-due" : ""}">${cash(a.balance_cents)}</strong></td>
                    <td>${a.due_date ? `<span class="badge ${a.is_overdue ? "red" : "gray"}">${esc(a.due_date)}${a.is_overdue ? " · Vencido" : ""}</span>` : '<span class="subtle">Sin fecha</span>'}</td>
                    <td>
                      <div class="layaway-row-actions">
                        ${a.status === "active" ? `<button type="button" class="button small primary" data-layaway-pay="${esc(a.id)}">+ Abonar</button>` : ""}
                        <a class="button small customer-wa-logo-btn" href="${esc(buildWhatsappLayawayUrl(a))}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 13)} WhatsApp</a>
                        <button type="button" class="button small" data-layaway-detail="${esc(a.id)}">${icon("qr", 13)} QR</button>
                      </div>
                    </td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table></div>${remainingLayaways > 0 ? `<div class="toolbar" style="margin-top:10px;justify-content:center"><button type="button" class="button small secondary" data-action="layaway-more">Mostrar más (${remainingLayaways} restantes)</button></div>` : ""}`
        : `<div class="layaway-empty-note">${filter === "active" ? "Aún no tienes separados ni ventas al crédito activos. Selecciona prendas en Punto de venta y pulsa «Separar / Crédito»." : "No hay registros en este filtro."}</div>`
    }
  </section>`;
}

function layawayCreateModal() {
  const { cart, total } = buildPosCartData();
  if (!cart.length) {
    toast("Agrega primero al menos una prenda al carrito en Punto de venta.");
    nav("pos");
    return;
  }
  const customerDatalist = `<datalist id="layaway-cust-list">${(state.customers || []).map((c) => `<option value="${esc(c.name)}">${esc(c.doc_number || "")}</option>`).join("")}</datalist>`;
  let chosenKind = "layaway";
  let chosenProvider = "cash";

  modal(
    "Separar prendas o vender al Crédito",
    `<div class="layaway-modal-body">
      <div class="layaway-kind-grid" role="group" aria-label="Tipo de operación">
        <button type="button" class="layaway-kind-card is-selected" data-lc-kind="layaway">
          <strong>Separar Prenda / Preventa</strong>
          <small>La prenda se queda apartada en tienda. Reserva el stock hoy y se oculta sola de la web si era la última.</small>
        </button>
        <button type="button" class="layaway-kind-card" data-lc-kind="credit">
          <strong>Venta al Crédito / Fiado</strong>
          <small>El cliente se lleva la prenda hoy. Descuenta inventario, emite comprobante y deja saldo por cobrar.</small>
        </button>
      </div>

      <div class="layaway-summary-hero">
        <div><small>Total de ${cart.length} ${cart.length === 1 ? "prenda" : "prendas"}</small><strong id="lc-hero-total">${cash(total)}</strong></div>
        <div><small>Deja de adelanto hoy</small><strong id="lc-hero-paid">S/ 0.00</strong></div>
        <div class="is-due"><small>Saldo por cobrar</small><strong id="lc-hero-balance">${cash(total)}</strong></div>
      </div>

      <div class="form-grid">
        <div class="field full">
          <span>DNI / RUC del cliente (opcional para Boleta o Separado)</span>
          <div class="lookup-inline">
            <input name="customer_doc_number" id="lc-doc-number" maxlength="15" placeholder="DNI (8 dígitos) o RUC (11 dígitos)">
            <button type="button" class="button" id="btn-lc-lookup">${icon("search", 15)} Buscar DNI / RUC</button>
          </div>
          <small id="lc-lookup-feedback" class="subtle">Busca por DNI/RUC o escribe directo el nombre de tu cliente.</small>
        </div>
        <label class="field">
          <span>Nombre completo o Razón Social</span>
          <input name="customer_name" id="lc-customer-name" list="layaway-cust-list" required maxlength="150" placeholder="Ej. María Pérez">
          ${customerDatalist}
        </label>
        <label class="field">
          <span>WhatsApp del cliente (para enviar su constancia QR)</span>
          <input name="customer_phone" id="lc-customer-phone" type="tel" maxlength="25" placeholder="Ej. 999888777">
        </label>

        <div class="field full">
          <span>Adelanto que deja hoy (S/) · Elige un botón rápido o digita</span>
          <div class="layaway-quick-chips">
            <button type="button" class="biz-chip is-picked" data-lc-pct="0">Sin adelanto (S/ 0)</button>
            <button type="button" class="biz-chip" data-lc-pct="20">20% (${cash(Math.round(total * 0.2))})</button>
            <button type="button" class="biz-chip" data-lc-pct="30">30% (${cash(Math.round(total * 0.3))})</button>
            <button type="button" class="biz-chip" data-lc-pct="50">50% (${cash(Math.round(total * 0.5))})</button>
          </div>
        </div>
        <label class="field">
          <span>Monto de adelanto hoy (S/)</span>
          <input name="initial_soles" id="lc-initial-soles" type="number" step="0.01" min="0" value="0.00">
        </label>
        <label class="field">
          <span>¿Cómo pagó el adelanto?</span>
          <select name="payment_provider" id="lc-provider">
            <option value="cash">Efectivo en caja</option>
            <option value="yape">Yape</option>
            <option value="plin">Plin</option>
            <option value="transfer">Transferencia bancaria</option>
            <option value="card">Tarjeta POS</option>
          </select>
        </label>

        <div class="field full">
          <span>Fecha límite de recojo o cancelación</span>
          <div class="layaway-quick-chips">
            <button type="button" class="biz-chip" data-lc-days="3">En 3 días</button>
            <button type="button" class="biz-chip is-picked" data-lc-days="7">En 7 días</button>
            <button type="button" class="biz-chip" data-lc-days="15">En 15 días</button>
            <button type="button" class="biz-chip" data-lc-days="30">En 30 días</button>
          </div>
        </div>
        <label class="field">
          <span>Fecha límite exacta</span>
          <input name="due_date" id="lc-due-date" type="date" value="${layawayAddDaysIso(7)}">
        </label>
        <label class="field">
          <span>Comprobante al entregar/liquidar</span>
          <select name="doc_preference" id="lc-doc-pref">
            <option value="03">Boleta de Venta (B001)</option>
            <option value="01">Factura Electrónica (F001)</option>
            <option value="NV">Nota de Venta Interna</option>
          </select>
        </label>
        <label class="field full">
          <span>Nota o detalle de costura / entalle (opcional)</span>
          <input name="notes" maxlength="240" placeholder="Ej. Entalle de basta para el sábado">
        </label>
      </div>
    </div>`,
    "Guardar Separado / Crédito",
    async (v) => {
      const custName = String(v.customer_name || "").trim();
      if (!custName) throw Error("Ingresa el nombre del cliente.");
      const initialCents = cents(String(v.initial_soles || "0"));
      if (initialCents >= total) {
        throw Error("Si ya cancelan todo hoy, usa el botón verde «Cobrar» del Punto de venta.");
      }
      const payload = {
        kind: chosenKind,
        location_id: state.activeLocationId || "location-main",
        customer_name: custName,
        customer_doc_number: String(v.customer_doc_number || "").trim(),
        customer_phone: String(v.customer_phone || "").trim(),
        lines: cart.map((it) => ({ sku: it.sku, quantity: it.quantity })),
        initial_payment_cents: initialCents,
        payment_provider: chosenProvider,
        due_date: v.due_date || null,
        doc_preference: v.doc_preference || "03",
        notes: String(v.notes || "").trim(),
      };

      let createdAcct = null;
      if (state.remote) {
        const res = await api("layaways", payload);
        createdAcct = res.account;
      } else {
        const seq = (state.layaways || []).length + 1;
        const code = `${chosenKind === "credit" ? "CRE" : "SEP"}-${String(seq).padStart(4, "0")}`;
        createdAcct = {
          id: "demo-lay-" + Date.now(),
          code,
          kind: chosenKind,
          status: "active",
          customer_name: custName,
          customer_doc_number: payload.customer_doc_number,
          customer_phone: payload.customer_phone,
          total_cents: total,
          paid_cents: initialCents,
          balance_cents: total - initialCents,
          due_date: payload.due_date,
          created_at: Math.floor(Date.now() / 1000),
          is_overdue: false,
          public_url: "/actualizaciones",
          lines: cart.map((it) => ({
            sku: it.sku,
            product_name: it.name,
            size: it.size || "",
            color: it.color || "",
            quantity: it.quantity,
            unit_price_cents: it.price_cents,
            line_total_cents: it.price_cents * it.quantity,
          })),
          payments: initialCents > 0
            ? [{ id: "pm-1", amount_cents: initialCents, provider: chosenProvider, reference: "", note: "Adelanto inicial", created_at: Math.floor(Date.now() / 1000) }]
            : [],
        };
        state.layaways.unshift(createdAcct);
        for (const it of cart) {
          const prod = state.products.find((pr) => pr.sku === it.sku);
          if (prod) {
            if (chosenKind === "layaway") {
              prod.reserved = (prod.reserved || 0) + it.quantity;
            } else {
              prod.on_hand = Math.max(0, (prod.on_hand || 0) - it.quantity);
            }
            prod.available = Math.max(0, (prod.on_hand || 0) - (prod.reserved || 0));
          }
        }
      }

      state.cart.clear();
      state.requestId = null;
      if (state.remote) await load();
      closeModal(true);
      shell();
      toast(`${createdAcct?.code || "Registro"} guardado con éxito`);
      if (createdAcct) layawayDetailModal(createdAcct);
    },
    { wide: true },
  );

  const modalForm = $("#modal-form");
  const initialInp = $("#lc-initial-soles", modalForm);
  const dueInp = $("#lc-due-date", modalForm);
  const docInp = $("#lc-doc-number", modalForm);
  const custInp = $("#lc-customer-name", modalForm);
  const phoneInp = $("#lc-customer-phone", modalForm);
  const provSel = $("#lc-provider", modalForm);
  const lookupBtn = $("#btn-lc-lookup", modalForm);
  const lookupFeed = $("#lc-lookup-feedback", modalForm);

  const syncSummary = () => {
    const paid = Math.max(0, Math.min(total, Math.round((Number(initialInp?.value || 0)) * 100) || 0));
    const rem = Math.max(0, total - paid);
    const heroPaid = $("#lc-hero-paid", modalForm);
    const heroBal = $("#lc-hero-balance", modalForm);
    if (heroPaid) heroPaid.textContent = cash(paid);
    if (heroBal) heroBal.textContent = cash(rem);
  };

  modalForm?.querySelectorAll("[data-lc-kind]").forEach((card) => {
    card.onclick = () => {
      chosenKind = card.dataset.lcKind;
      modalForm.querySelectorAll("[data-lc-kind]").forEach((c) => c.classList.toggle("is-selected", c === card));
    };
  });

  modalForm?.querySelectorAll("[data-lc-pct]").forEach((chip) => {
    chip.onclick = () => {
      modalForm.querySelectorAll("[data-lc-pct]").forEach((c) => c.classList.toggle("is-picked", c === chip));
      const pct = Number(chip.dataset.lcPct || 0);
      const amt = Math.round((total * pct) / 100);
      if (initialInp) initialInp.value = (amt / 100).toFixed(2);
      syncSummary();
    };
  });

  modalForm?.querySelectorAll("[data-lc-days]").forEach((chip) => {
    chip.onclick = () => {
      modalForm.querySelectorAll("[data-lc-days]").forEach((c) => c.classList.toggle("is-picked", c === chip));
      const d = Number(chip.dataset.lcDays || 7);
      if (dueInp) dueInp.value = layawayAddDaysIso(d);
    };
  });

  if (initialInp) initialInp.oninput = syncSummary;
  if (provSel) provSel.onchange = () => { chosenProvider = provSel.value || "cash"; };

  if (custInp) {
    custInp.onchange = () => {
      const found = (state.customers || []).find((c) => c.name.toLowerCase() === custInp.value.trim().toLowerCase());
      if (found) {
        if (found.doc_number && docInp && !docInp.value) docInp.value = found.doc_number;
        if (found.phone && phoneInp && !phoneInp.value) phoneInp.value = found.phone;
      }
    };
  }

  if (lookupBtn) {
    lookupBtn.onclick = async () => {
      const num = (docInp?.value || "").trim();
      if (!num) {
        if (lookupFeed) lookupFeed.textContent = "Ingresa DNI de 8 dígitos o RUC de 11 dígitos.";
        return;
      }
      lookupBtn.disabled = true;
      try {
        const res = await api("lookup/identity", { doc_type: num.length === 11 ? "RUC" : "DNI", number: num });
        if (custInp) custInp.value = res.name || "";
        const matchC = (state.customers || []).find((c) => c.doc_number === num);
        if (matchC?.phone && phoneInp && !phoneInp.value) phoneInp.value = matchC.phone;
        if (lookupFeed) setIconText(lookupFeed, "check", `${res.name} (${res.source})`, 13);
      } catch (err) {
        if (lookupFeed) setIconText(lookupFeed, "alert", err.message, 13);
      } finally {
        lookupBtn.disabled = false;
      }
    };
  }
}

function layawayPayModal(layawayId) {
  const acct = (state.layaways || []).find((a) => a.id === layawayId);
  if (!acct) return;
  const bal = Number(acct.balance_cents || 0);
  const half = Math.max(100, Math.round(bal / 2));

  modal(
    `Registrar Abono · ${acct.code}`,
    `<div class="layaway-pay-box">
      <div><strong>${esc(acct.customer_name)}</strong><small>${acct.kind === "credit" ? "Venta al Crédito" : "Separado con Reserva"}</small></div>
      <div class="layaway-pay-due"><span>Saldo actual:</span><strong>${cash(bal)}</strong></div>
    </div>
    <div class="field full" style="margin:12px 0 8px;">
      <span>Elige rápido cuánto abona hoy o escribe el monto exacto:</span>
      <div class="layaway-quick-chips" style="margin-top:6px;">
        <button type="button" class="biz-chip" data-lp-amt="${half}">Mitad (${cash(half)})</button>
        <button type="button" class="biz-chip is-picked" data-lp-amt="${bal}">Liquidar todo (${cash(bal)})</button>
      </div>
    </div>
    <div class="form-grid">
      <label class="field">
        <span>Monto a abonar (S/)</span>
        <input name="amount" id="lp-amount" type="number" step="0.01" min="0.01" max="${(bal / 100).toFixed(2)}" value="${(bal / 100).toFixed(2)}" required>
      </label>
      <label class="field">
        <span>Medio de pago</span>
        <select name="provider">
          <option value="cash">Efectivo en caja</option>
          <option value="yape">Yape</option>
          <option value="plin">Plin</option>
          <option value="transfer">Transferencia bancaria</option>
          <option value="card">Tarjeta POS</option>
        </select>
      </label>
      <label class="field">
        <span>Referencia Yape / Operación (opcional)</span>
        <input name="reference" maxlength="90" placeholder="Ej. Yape 948120">
      </label>
      <label class="field">
        <span>Nota (opcional)</span>
        <input name="note" maxlength="160" placeholder="Ej. 2da cuota">
      </label>
    </div>
    ${acct.kind === "layaway" ? `<p class="subtle" style="margin-top:8px;">Cuando el saldo llegue a <strong>S/ 0.00</strong>, FLEXQR entregará el stock reservado y emitirá automáticamente la Boleta o Factura.</p>` : ""}`,
    "Confirmar abono",
    async (v) => {
      const amtCents = cents(v.amount);
      if (amtCents <= 0 || amtCents > bal) throw Error(`Ingresa entre S/ 0.01 y ${cash(bal)}.`);
      if (state.remote) {
        const res = await api("layaways/pay", {
          layaway_id: acct.id,
          amount_cents: amtCents,
          provider: v.provider || "cash",
          reference: v.reference || "",
          note: v.note || "",
        });
        await load();
        closeModal(true);
        shell();
        toast(res.message || "Abono registrado");
        if (res.sale) receipt({ ...res.sale, _justPhone: acct.customer_phone || "" });
        else if (res.account) layawayDetailModal(res.account);
      } else {
        acct.paid_cents += amtCents;
        acct.balance_cents = Math.max(0, acct.balance_cents - amtCents);
        acct.payments.push({ id: "pm-" + Date.now(), amount_cents: amtCents, provider: v.provider || "cash", reference: v.reference || "", note: v.note || "Abono", created_at: Math.floor(Date.now() / 1000) });
        if (acct.balance_cents === 0) {
          acct.status = "completed";
          for (const ln of acct.lines || []) {
            const prod = state.products.find((pr) => pr.sku === ln.sku);
            if (prod && acct.kind === "layaway") {
              prod.on_hand = Math.max(0, (prod.on_hand || 0) - ln.quantity);
              prod.reserved = Math.max(0, (prod.reserved || 0) - ln.quantity);
              prod.available = Math.max(0, prod.on_hand - prod.reserved);
            }
          }
        }
        closeModal(true);
        shell();
        toast("Abono registrado en modo prueba");
      }
    },
  );

  const mf = $("#modal-form");
  const amtInp = $("#lp-amount", mf);
  mf?.querySelectorAll("[data-lp-amt]").forEach((chip) => {
    chip.onclick = () => {
      mf.querySelectorAll("[data-lp-amt]").forEach((c) => c.classList.toggle("is-picked", c === chip));
      const cVal = Number(chip.dataset.lpAmt || 0);
      if (amtInp) amtInp.value = (cVal / 100).toFixed(2);
    };
  });
}

function layawayDetailModal(accountOrId) {
  const acct = typeof accountOrId === "string"
    ? (state.layaways || []).find((a) => a.id === accountOrId)
    : accountOrId;
  if (!acct) return;
  const pct = acct.total_cents > 0 ? Math.min(100, Math.round((acct.paid_cents / acct.total_cents) * 100)) : 0;
  const waUrl = buildWhatsappLayawayUrl(acct);
  const publicHref = acct.public_url || "";
  const provLabels = { cash: "Efectivo", yape: "Yape", plin: "Plin", transfer: "Transferencia", card: "Tarjeta" };

  modal(
    `${acct.kind === "credit" ? "Venta al Crédito" : "Separado"} · ${acct.code}`,
    `<div class="layaway-detail-wrap">
      <div class="layaway-detail-top">
        <div>
          <h3>${esc(acct.customer_name)}</h3>
          <small>${acct.customer_doc_number ? `Doc: ${esc(acct.customer_doc_number)} · ` : ""}${acct.customer_phone ? `WhatsApp: ${esc(acct.customer_phone)}` : "Sin celular"}</small>
          ${acct.due_date ? `<small>Fecha límite: <strong>${esc(acct.due_date)}</strong></small>` : ""}
        </div>
        <span class="badge ${acct.status === "completed" ? "stock-green" : acct.status === "cancelled" ? "gray" : acct.is_overdue ? "red" : "blue"}">
          ${acct.status === "completed" ? "Liquidado 100%" : acct.status === "cancelled" ? "Anulado" : acct.is_overdue ? "Vencido" : "Activo"}
        </span>
      </div>

      <div class="layaway-summary-hero">
        <div><small>Total</small><strong>${cash(acct.total_cents)}</strong></div>
        <div><small>Abonado (${pct}%)</small><strong>${cash(acct.paid_cents)}</strong></div>
        <div class="is-due"><small>Saldo por cobrar</small><strong>${cash(acct.balance_cents)}</strong></div>
      </div>

      <div class="layaway-detail-block">
        <strong>Prendas / Productos</strong>
        <ul>
          ${(acct.lines || []).map((l) => `<li><span>${l.quantity}x <strong>${esc(l.product_name)}</strong>${l.color || l.size ? ` (${[l.color ? esc(l.color) : "", l.size ? esc(l.size) : ""].filter(Boolean).join(" · ")})` : ""}</span><strong>${cash(l.line_total_cents)}</strong></li>`).join("")}
        </ul>
      </div>

      <div class="layaway-detail-block">
        <strong>Historial de abonos (${(acct.payments || []).length})</strong>
        ${
          (acct.payments || []).length
            ? `<ul>${acct.payments.map((pm) => `<li><span>${date(pm.created_at)} · ${esc(provLabels[pm.provider] || pm.provider)}${pm.reference ? ` (${esc(pm.reference)})` : ""}</span><strong>${cash(pm.amount_cents)}</strong></li>`).join("")}</ul>`
            : `<p class="subtle">Aún no se registran abonos.</p>`
        }
      </div>

      <div class="layaway-detail-actions">
        ${acct.status === "active" ? `<button type="button" class="button primary" data-layaway-pay="${esc(acct.id)}">+ Registrar abono / Liquidar</button>` : ""}
        <a class="button customer-wa-logo-btn" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 15)} Enviar Constancia QR por WhatsApp</a>
        ${state.remote && publicHref ? `<a class="button" href="${esc(publicHref)}" target="_blank" rel="noopener noreferrer">${icon("qr", 15)} Abrir Constancia QR imprimible ↗</a>` : ""}
        ${acct.voucher_url ? `<a class="button" href="${esc(acct.voucher_url)}" target="_blank" rel="noopener noreferrer">${icon("receipt", 15)} Ver Boleta / Factura SUNAT ↗</a>` : ""}
        ${acct.status === "active" ? `<button type="button" class="button danger" data-layaway-cancel="${esc(acct.id)}">Anular y liberar stock</button>` : ""}
      </div>
    </div>`,
    null,
  );
}

function layawayCancelModal(layawayId) {
  const acct = (state.layaways || []).find((a) => a.id === layawayId);
  if (!acct) return;
  modal(
    `Anular ${acct.code}`,
    `<p>¿Confirmas que deseas anular el ${acct.kind === "credit" ? "crédito" : "separado"} de <strong>${esc(acct.customer_name)}</strong>?</p>
    ${acct.kind === "layaway" ? `<p class="subtle">Las prendas reservadas volverán a quedar disponibles para venta inmediata y catálogo web.</p>` : ""}
    <div class="form-grid">
      <label class="field full">
        <span>Motivo de anulación</span>
        <input name="reason" value="Plazo vencido / cliente desistió" required maxlength="200">
      </label>
      ${acct.paid_cents > 0 ? `<label class="check-field field full"><input type="checkbox" name="refund_cash"><span>Se devolvió ${cash(acct.paid_cents)} en efectivo desde la caja abierta</span></label>` : ""}
    </div>`,
    "Confirmar anulación",
    async (v) => {
      if (state.remote) {
        await saved("layaways/cancel", {
          layaway_id: acct.id,
          reason: v.reason,
          refund_cash: Boolean(v.refund_cash),
        });
      } else {
        acct.status = "cancelled";
        if (acct.kind === "layaway") {
          for (const ln of acct.lines || []) {
            const prod = state.products.find((pr) => pr.sku === ln.sku);
            if (prod) {
              prod.reserved = Math.max(0, (prod.reserved || 0) - ln.quantity);
              prod.available = Math.max(0, (prod.on_hand || 0) - prod.reserved);
            }
          }
        }
        closeModal(true);
        shell();
        toast(`${acct.code} anulado y stock liberado`);
      }
    },
  );
}

// ============================================================================
// Detector Anti-Estafas Yape / Plin / BBVA / Interbank + Voz Corta + GPS Sede
// ============================================================================
let _vpPollTimer = null;
let _vpLastSeenAt = 0;

function vpHaversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function speakVerifiedPayment(p) {
  if (!state.paymentVoiceEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    }
  } catch {}
  try {
    if ("speechSynthesis" in window) {
      const soles = (Number(p.amount_cents || 0) / 100).toFixed(2).replace(".00", "");
      const bankWord = p.app_id === "yape" ? "Yape verídico" : `${p.app_label || "Pago"} verídico`;
      const senderPart = p.sender_name && p.sender_name !== "Cliente verificado" ? ` de ${p.sender_name}` : "";
      const utter = new SpeechSynthesisUtterance(`${bankWord}: ${soles} soles${senderPart}`);
      utter.lang = "es-PE";
      utter.rate = 1.05;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  } catch {}
}

function bankBrandAvatarHtml(appId = "yape", size = 38) {
  const id = String(appId || "yape").toLowerCase();
  if (id === "yape") {
    return `<img class="vp-brand-img" src="/icons/yape-official.png" alt="Yape" width="${size}" height="${size}" style="width:${size}px;height:${size}px;">`;
  }
  const map = {
    interbank: ["IBK", "#009B3A"],
    bbva: ["BBVA", "#004481"],
    bcp: ["BCP", "#002A8D"],
    scotiabank: ["SCO", "#EC111A"],
  };
  const [abbr, bg] = map[id] || ["PAGO", "#0a6d62"];
  return `<span class="vp-brand-mono" style="width:${size}px;height:${size}px;background:${bg};">${abbr}</span>`;
}

const ANDROID_ROBOT_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 9.48l1.84-3.18a.5.5 0 0 0-.87-.5l-1.88 3.25a11.4 11.4 0 0 0-9.38 0L5.43 5.8a.5.5 0 0 0-.87.5l1.84 3.18A10.6 10.6 0 0 0 1 18h22a10.6 10.6 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>`;

function useVerifiedPaymentInPos(vp) {
  if (!vp) return;
  if (Number(vp.is_test || 0) === 1) {
    toast("Las alertas de prueba del APK no pueden usarse en ventas reales.");
    return;
  }
  state.selectedVerifiedPaymentId = vp.id;
  state.selectedVerifiedPayment = vp;
  const openCheckout = () => {
    const { total: cartTotal } = buildPosCartData();
    if (cartTotal > 0) {
      checkout();
    } else {
      toast(`Pago ${vp.app_label} (${cash(vp.amount_cents)}) listo. Agrega prendas al carrito y pulsa Cobrar.`);
    }
  };
  if (state.route !== "pos") {
    nav("pos");
    requestAnimationFrame(openCheckout);
  } else {
    openCheckout();
  }
}

function showFloatingVerifiedBanner(p) {
  const existing = $("#yape-live-toast");
  if (existing) existing.remove();
  const isTest = Number(p.is_test || 0) === 1;
  const banner = document.createElement("div");
  banner.id = "yape-live-toast";
  banner.className = `vp-floating-banner is-min is-${esc(p.app_id || "yape")}`;
  banner.setAttribute("role", "status");
  banner.innerHTML = `
    <div class="vp-min-row">
      ${bankBrandAvatarHtml(p.app_id, 40)}
      <div class="vp-min-main">
        <div class="vp-min-top">
          <span class="vp-min-tag">${esc(p.app_label || "Yape")} · ${isTest ? "Prueba" : "Verídico"}</span>
          <button type="button" class="vp-min-close" id="vp-banner-close" aria-label="Cerrar">${icon("close", 14)}</button>
        </div>
        <div class="vp-min-amount">${cash(p.amount_cents)}</div>
        <div class="vp-min-sender">${esc(p.sender_name || "Cliente verificado")}</div>
        <div class="vp-min-meta">
          ${p.security_code ? `<span>Cód. <strong>${esc(p.security_code)}</strong></span>` : ""}
          ${p.location_name ? `<span>${esc(p.location_name)}</span>` : "<span>Verificado en vivo</span>"}
        </div>
      </div>
    </div>
    <div class="vp-min-foot">
      ${
        isTest
          ? `<button type="button" class="button small" data-claim-payment="${esc(p.id)}">Descartar prueba</button>`
          : `<button type="button" class="button small primary" data-use-verified-payment="${esc(p.id)}">Usar en cobro POS</button>`
      }
    </div>
  `;
  const dlg = $("#dialog");
  (dlg && dlg.open ? dlg : document.body).appendChild(banner);
  $("#vp-banner-close", banner)?.addEventListener("click", () => banner.remove());
  setTimeout(() => banner.remove(), 14000);
}

async function notifyVerifiedPayment(p) {
  showFloatingVerifiedBanner(p);
  speakVerifiedPayment(p);
  const title = `${p.app_badge || "PAGO VERÍDICO"} · ${cash(p.amount_cents)}`;
  const bodyText = `${p.sender_name || "Cliente"}${p.security_code ? ` · Cód. ${p.security_code}` : ""}${p.location_name ? ` · ${p.location_name}` : ""}`;
  const notifIcon = p.app_id === "yape" ? "/icons/yape-official.png" : "/icons/icon-192.png";
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, {
          body: bodyText,
          icon: notifIcon,
          badge: "/icons/icon-192.png",
          tag: `flexqr-vp-${p.id}`,
          renotify: true,
        });
      } else {
        new Notification(title, { body: bodyText, icon: notifIcon, tag: `flexqr-vp-${p.id}` });
      }
    }
  } catch {}
}

let _vpLastRenderSig = "";
let _vpVisibilityBound = false;

function computePaymentAlertsSignature(list, res) {
  const alertsSig = (list || [])
    .map((p) => `${p.id}:${p.status}:${p.amount_cents}:${p.updated_at ?? p.received_at ?? ""}`)
    .join(",");
  return [
    state.activeLocationId || "",
    state.paymentAlertsEnabled ? 1 : 0,
    state.detectedGpsLocId || "",
    res?.enabled ? 1 : 0,
    res?.paused ? 1 : 0,
    res?.is_within_work_hours ? 1 : 0,
    res?.last_heartbeat_at || 0,
    alertsSig,
  ].join("|");
}

async function pollPaymentAlerts(announceNew = true) {
  if (typeof document !== "undefined" && document.hidden) return;
  if (!state.remote || !["owner", "support", "cashier"].includes(state.user?.role)) return;
  try {
    const res = await api(`payment-alerts?location_id=${encodeURIComponent(state.activeLocationId || "")}`);
    const list = Array.isArray(res?.payments) ? res.payments : [];
    state.paymentAlertsMeta = res;
    const prevIds = new Set((state.paymentAlerts || []).map((x) => x.id));
    state.paymentAlerts = list;

    if (announceNew && state.paymentAlertsEnabled && _vpLastSeenAt > 0) {
      const fresh = list.filter(
        (p) => p.status === "unclaimed" && Number(p.received_at || 0) > _vpLastSeenAt && !prevIds.has(p.id),
      );
      for (const item of fresh.slice(0, 2)) {
        await notifyVerifiedPayment(item);
      }
    }
    const maxTs = list.reduce((m, x) => Math.max(m, Number(x.received_at || 0)), _vpLastSeenAt);
    _vpLastSeenAt = maxTs || Number(res?.server_time || Math.floor(Date.now() / 1000));

    const nextSig = computePaymentAlertsSignature(list, res);
    if (nextSig !== _vpLastRenderSig) {
      _vpLastRenderSig = nextSig;
      if (state.route === "pos") {
        const bar = $("#vp-live-bar");
        if (bar) bar.outerHTML = paymentAlertsLiveBarHtml();
      }
      updateBellBadge();
      const notifMount = $("#vp-notif-list");
      if (notifMount) notifMount.innerHTML = renderInternalNotifPaymentsHtml();
    }
  } catch {}
}

function updateBellBadge() {
  const unread = (state.paymentAlerts || []).filter((p) => p.status === "unclaimed").length;
  const badge = $("#vp-bell-count");
  const btn = badge?.closest(".vp-bell-btn");
  const dot = btn?.querySelector(".notification-dot");
  if (badge) {
    badge.textContent = String(unread);
    badge.hidden = unread === 0;
  }
  if (dot) dot.hidden = unread > 0;
  if (btn) btn.classList.toggle("has-vp", unread > 0);
}

function stopPaymentAlertsPolling() {
  if (_vpPollTimer) {
    clearInterval(_vpPollTimer);
    _vpPollTimer = null;
  }
}

function startPaymentAlertsPolling() {
  stopPaymentAlertsPolling();
  if (!state.remote || !["owner", "support", "cashier"].includes(state.user?.role)) return;
  if (!hasPlanFeature("yape_detector")) return;
  if (typeof document !== "undefined" && !_vpVisibilityBound) {
    _vpVisibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || document.visibilityState !== "visible") return;
      if (!state.remote || !["owner", "support", "cashier"].includes(state.user?.role)) return;
      if (!hasPlanFeature("yape_detector")) return;
      if (state.route === "pos" || $("#vp-notif-list") || state.paymentAlertsEnabled) {
        pollPaymentAlerts(Boolean(state.paymentAlertsEnabled));
      }
    });
  }
  pollPaymentAlerts(false);
  _vpPollTimer = setInterval(() => {
    if (!document.hidden && document.visibilityState === "visible" && state.paymentAlertsEnabled && hasPlanFeature("yape_detector")) {
      pollPaymentAlerts(true);
    }
  }, 5000);
}

async function togglePaymentAlerts() {
  if (!hasPlanFeature("yape_detector")) {
    lockedFeatureModal("yape_detector");
    return;
  }
  const next = !state.paymentAlertsEnabled;
  if (next && "Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch {}
  }
  state.paymentAlertsEnabled = next;
  try { localStorage.setItem("flexqr-yape-alerts", next ? "1" : "0"); } catch {}
  if (next) {
    await pollPaymentAlerts(false);
    startPaymentAlertsPolling();
    toast("Alertas de Yape / Plin / BBVA / Interbank activadas en este dispositivo");
  } else {
    stopPaymentAlertsPolling();
    toast("Alertas de pagos pausadas en este dispositivo");
  }
  shell();
}

function detectEmployeeGpsLocation() {
  if (!navigator.geolocation) {
    toast("Tu navegador no permite geolocalización GPS.");
    return;
  }
  toast("Verificando tu ubicación GPS contra las sedes…");
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      let best = null;
      for (const loc of state.locations || []) {
        if (!loc.active || loc.lat == null || loc.lng == null) continue;
        const dist = vpHaversineMeters(latitude, longitude, Number(loc.lat), Number(loc.lng));
        const rad = Number(loc.geofence_radius_m || 150);
        if (dist <= rad && (!best || dist < best.dist)) {
          best = { loc, dist };
        }
      }
      if (best) {
        state.detectedGpsLocId = best.loc.id;
        if (state.activeLocationId !== best.loc.id) {
          state.activeLocationId = best.loc.id;
          try { localStorage.setItem("flexqr-location", best.loc.id); } catch {}
          if (state.remote) await load();
        }
        shell();
        toast(`Sede confirmada por GPS: ${best.loc.name} (a ${best.dist} m)`);
      } else {
        toast("GPS leído, pero no coincide con el radio de ninguna sede configurada. Configura GPS en Sedes.");
      }
    },
    (err) => {
      toast("No se pudo obtener ubicación GPS: " + (err.message || "permiso denegado"));
    },
    { enableHighAccuracy: true, timeout: 10000 },
  );
}

function paymentAlertsLiveBarHtml() {
  if (!["owner", "support", "cashier"].includes(state.user?.role)) return "";
  if (!hasPlanFeature("yape_detector")) {
    return `<section class="vp-live-bar" id="vp-live-bar" aria-label="Detector Anti-Estafas Yape bloqueado">
      <div class="vp-live-bar-top">
        <div class="vp-live-title">
          ${bankBrandAvatarHtml("yape", 22)}
          <strong>${icon("lock", 15)} Monitor Anti-Estafas · Yape / Plin / BBVA / Interbank</strong>
          <span class="badge orange">Plan Negocio · S/ 119.90/mes</span>
        </div>
        <div class="vp-live-controls">
          <button type="button" class="button primary small" data-locked-feature="yape_detector">${icon("lock", 13)} Desbloquear Detector APK y Voz</button>
        </div>
      </div>
    </section>`;
  }
  const list = (state.paymentAlerts || []).slice(0, 6);
  const meta = state.paymentAlertsMeta || {};
  const isOwner = !state.remote || state.user?.role === "owner";
  const detectedLoc = (state.locations || []).find((l) => l.id === state.detectedGpsLocId);
  const hbTs = Number(meta.last_heartbeat_at || 0);
  const serverNow = Number(meta.server_time || Math.floor(Date.now() / 1000));
  const hbAge = hbTs > 0 ? Math.max(0, serverNow - hbTs) : null;
  const hbBadge = !meta.enabled
    ? ""
    : hbTs > 0 && hbAge <= 1200
      ? `<span class="badge stock-green" title="Último latido de APK: ${esc(vpRelativeTime(hbTs))}">APK en línea</span>`
      : hbTs > 0
        ? `<span class="badge orange" title="Último latido de APK: ${esc(vpRelativeTime(hbTs))}">APK sin señal (${esc(vpRelativeTime(hbTs))})</span>`
        : `<span class="badge gray">APK sin vincular</span>`;

  return `<section class="vp-live-bar" id="vp-live-bar" aria-label="Pagos Verídicos Yape y Bancos">
    <div class="vp-live-bar-top">
      <div class="vp-live-title">
        ${bankBrandAvatarHtml("yape", 22)}
        <strong>Monitor Anti-Estafas · Yape / Plin / BBVA / Interbank</strong>
        <span class="badge ${state.paymentAlertsEnabled ? "stock-green" : "gray"}">
          ${state.paymentAlertsEnabled ? "Escuchando en vivo" : "Desactivado en esta pantalla"}
        </span>
        ${hbBadge}
        ${meta.paused ? `<span class="badge orange">Pausado por el dueño</span>` : meta.enabled && !meta.is_within_work_hours ? `<span class="badge gray">Fuera de horario (${esc(meta.work_start_hhmm)}–${esc(meta.work_end_hhmm)})</span>` : ""}
        ${detectedLoc ? `<span class="badge blue">GPS: ${esc(detectedLoc.name)}</span>` : ""}
      </div>
      <div class="vp-live-controls">
        <button type="button" class="button small ${state.paymentAlertsEnabled ? "primary" : "secondary"}" data-action="toggle-payment-alerts">
          ${state.paymentAlertsEnabled ? "Alertas PC/Cel: ON" : "Activar alertas aquí"}
        </button>
        <button type="button" class="button small" data-action="toggle-payment-voice">
          ${state.paymentVoiceEnabled ? "Voz corta: SÍ" : "Voz corta: NO"}
        </button>
        <button type="button" class="button small" data-action="detect-gps-location">
          Detectar sede GPS
        </button>
        ${isOwner ? `<button type="button" class="button small" data-action="payment-verifier-config">APK Dueño y Horario</button>` : ""}
      </div>
    </div>
    ${
      list.length
        ? `<div class="vp-cards-strip">
            ${list
              .map((p) => {
                const isClaimed = p.status === "claimed";
                const isTest = Number(p.is_test || 0) === 1;
                return `<article class="vp-pay-card ${isClaimed ? "is-claimed" : ""}">
                  <div class="vp-pay-card-head">
                    <span class="vp-bank-pill is-${esc(p.app_id || "yape")}">${esc(p.app_badge || p.app_label)}</span>
                    <span class="vp-pay-amount">${cash(p.amount_cents)}</span>
                  </div>
                  <div class="vp-pay-meta">
                    <strong>${esc(p.sender_name || "Cliente")}</strong>${p.security_code ? ` · Cód. <strong>${esc(p.security_code)}</strong>` : ""}${isTest ? ` <span class="badge orange">Prueba</span>` : ""}<br>
                    ${date(p.received_at)}${p.location_name ? ` · ${esc(p.location_name)}` : ""}
                  </div>
                  <div class="vp-pay-actions">
                    ${
                      isClaimed
                        ? `<span class="badge gray">Ya cobrado en ${esc(p.claimed_location_name || "tienda")}</span>`
                        : isTest
                          ? `<button type="button" class="button small" data-claim-payment="${esc(p.id)}">Descartar prueba</button>`
                          : `<button type="button" class="button small primary" data-use-verified-payment="${esc(p.id)}">Usar en cobro</button>
                             <button type="button" class="button small" data-claim-payment="${esc(p.id)}">Marcar usado</button>`
                    }
                  </div>
                </article>`;
              })
              .join("")}
          </div>`
        : `<small class="subtle">Cuando un cliente pague por Yape, Interbank Plin, BBVA, BCP o Scotiabank dentro del horario laboral, aparecerá aquí al instante como <strong>VERÍDICO</strong> sin necesidad de revisar el celular del dueño.</small>`
    }
  </section>`;
}

async function paymentVerifierConfigModal() {
  if (state.remote && state.user?.role !== "owner") {
    toast("Solo el propietario puede configurar la APK y el horario laboral.");
    return;
  }
  let cfg = {
    enabled: false,
    paused: false,
    webhook_token: "MODO-DEMO-LOCAL",
    webhook_url: `${location.origin}/api/webhooks/payment-push`,
    work_days: [1, 2, 3, 4, 5, 6],
    work_start_hhmm: "09:00",
    work_end_hhmm: "21:00",
    require_work_hours: true,
    allowed_apps: ["yape", "interbank", "bbva", "bcp", "scotiabank"],
    default_location_id: "",
    pair_qr_svg: "",
  };
  if (state.remote) {
    try {
      cfg = await api("payment-alerts/config");
    } catch (err) {
      toast(err.message);
      return;
    }
  }
  const dayNames = [[1, "Lun"], [2, "Mar"], [3, "Mié"], [4, "Jue"], [5, "Vie"], [6, "Sáb"], [0, "Dom"]];
  const banks = [
    ["yape", "Yape (BCP)"],
    ["interbank", "Interbank / Plin"],
    ["bbva", "BBVA / Plin"],
    ["bcp", "BCP Móvil"],
    ["scotiabank", "Scotiabank / Plin"],
  ];

  modal(
    "Detector Anti-Estafas · APK Propia del Dueño y Horario Laboral",
    `<div class="vp-cfg-wrap">
      <div class="notice">
        <strong>Solo el dueño instala la APK «FLEXQR Detector Pagos» en su celular Android.</strong>
        <p style="margin:4px 0 0;">Tus colaboradores NO instalan ninguna APK ni ven tu celular ni tu saldo: solo reciben notificaciones de <strong>Pago Verídico</strong> en la PC o celular dentro de tu horario laboral.</p>
      </div>

      <div class="vp-apk-install-card">
        <div class="vp-apk-install-head">
          ${bankBrandAvatarHtml("yape", 42)}
          <div>
            <strong>Instala la APK solo en el celular Android del dueño</strong>
            <small class="subtle" style="display:block;margin-top:2px;">En la APK no configuras nada: solo inicias sesión con tu Gmail de propietario y se conecta sola. Horarios, bancos y zonas GPS se controlan aquí.</small>
          </div>
        </div>
        <div class="vp-apk-install-actions">
          <a class="button small vp-android-btn" href="/descargar-apk">${ANDROID_ROBOT_SVG}<span>1. Descargar APK (Android)</span></a>
          <a class="button small primary" href="/conectar-apk" target="_blank" rel="noopener">${icon("globe", 13)}<span>2. Conectar con mi Gmail</span></a>
          <button type="button" class="button small ${hasPlanFeature("gps_multisede") ? "" : "is-locked-btn"}" id="btn-vp-open-geo">${hasPlanFeature("gps_multisede") ? icon("building", 13) : icon("lock", 13)} Mapa GPS de sedes</button>
          <button type="button" class="button small" id="btn-vp-send-test">${icon("bell", 13)} Probar alerta con voz</button>
        </div>
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${cfg.last_heartbeat_at
            ? `<span class="badge stock-green">Señal APK: ${esc(vpRelativeTime(cfg.last_heartbeat_at))}</span>`
            : `<span class="badge gray">Sin latido reciente de APK</span>`}
          ${cfg.last_device_info ? `<small class="subtle">${esc(cfg.last_device_info)}</small>` : ""}
        </div>
        <details style="margin-top:6px;">
          <summary class="subtle" style="cursor:pointer;font-size:12px;">Opción avanzada: ver token manual o regenerar</summary>
          <code class="vp-token-code" id="vp-token-display" style="margin-top:6px;">${esc(cfg.webhook_token)}</code>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
            <button type="button" class="button small" id="btn-vp-copy-token">${icon("clipboard", 13)} Copiar token</button>
            <button type="button" class="button small" id="btn-vp-regen-token">Regenerar token</button>
          </div>
        </details>
        ${
          Array.isArray(cfg.recent_events) && cfg.recent_events.length
            ? `<details style="margin-top:6px;">
                <summary class="subtle" style="cursor:pointer;font-size:12px;">Diagnóstico APK (${cfg.recent_events.length} eventos recientes)</summary>
                <div class="vp-diag-list">
                  ${cfg.recent_events
                    .slice(0, 10)
                    .map(
                      (ev) => `<div class="vp-diag-row">
                        <span><strong>${esc(ev.app_id || "webhook")}</strong> · ${esc(ev.reason || (ev.accepted ? "aceptado" : "rechazado"))}</span>
                        <span class="badge ${ev.accepted ? "stock-green" : "orange"}">${ev.accepted ? "OK" : "Bloqueado"} · ${esc(vpRelativeTime(ev.created_at))}</span>
                      </div>`,
                    )
                    .join("")}
                </div>
              </details>`
            : ""
        }
      </div>

      <div class="form-grid">
        <label class="check-field field">
          <input type="checkbox" name="enabled" ${cfg.enabled ? "checked" : ""}>
          <span><strong>Activar recepción de pagos verídicos</strong></span>
        </label>
        <label class="check-field field">
          <input type="checkbox" name="paused" ${cfg.paused ? "checked" : ""}>
          <span><strong>Pausar ahora (Modo Privado del dueño)</strong></span>
        </label>
        <label class="check-field field full">
          <input type="checkbox" name="require_work_hours" ${cfg.require_work_hours ? "checked" : ""}>
          <span><strong>Bloquear fuera de horario laboral (Hora Perú)</strong> — protege tus Yapes personales de noche o feriados</span>
        </label>
        <label class="field">
          <span>Hora inicio laboral</span>
          <input name="work_start_hhmm" type="time" value="${esc(cfg.work_start_hhmm || "09:00")}" required>
        </label>
        <label class="field">
          <span>Hora fin laboral</span>
          <input name="work_end_hhmm" type="time" value="${esc(cfg.work_end_hhmm || "21:00")}" required>
        </label>
        <div class="field full">
          <span>Días laborales permitidos</span>
          <div class="vp-days-row">
            ${dayNames.map(([dNum, dLbl]) => `<label class="biz-chip ${(cfg.work_days || []).includes(dNum) ? "is-picked" : ""}" style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" name="work_day_${dNum}" ${(cfg.work_days || []).includes(dNum) ? "checked" : ""} style="margin:0;">${dLbl}</label>`).join("")}
          </div>
        </div>
        <div class="field full">
          <span>Bancos / Billeteras peruanas habilitadas</span>
          <div class="vp-days-row">
            ${banks.map(([bId, bLbl]) => `<label class="biz-chip ${(cfg.allowed_apps || []).includes(bId) ? "is-picked" : ""}" style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" name="bank_${bId}" ${(cfg.allowed_apps || []).includes(bId) ? "checked" : ""} style="margin:0;">${bLbl}</label>`).join("")}
          </div>
        </div>
        <label class="field full">
          <span>Sede por defecto (si el GPS del celular no está en tienda)</span>
          <select name="default_location_id">
            <option value="">Todas las sedes activas (con bloqueo anti-doble uso)</option>
            ${(state.locations || []).filter((l) => l.active).map((l) => `<option value="${esc(l.id)}" ${cfg.default_location_id === l.id ? "selected" : ""}>${esc(l.name)}</option>`).join("")}
          </select>
        </label>
      </div>
    </div>`,
    "Guardar configuración",
    async (v) => {
      const workDays = dayNames.filter(([d]) => v[`work_day_${d}`] === "on").map(([d]) => d);
      const allowedApps = banks.filter(([b]) => v[`bank_${b}`] === "on").map(([b]) => b);
      if (!allowedApps.length) throw Error("Marca al menos un banco o billetera (ej. Yape).");
      if (state.remote) {
        await api("payment-alerts/config", {
          enabled: v.enabled === "on",
          paused: v.paused === "on",
          require_work_hours: v.require_work_hours === "on",
          work_start_hhmm: v.work_start_hhmm,
          work_end_hhmm: v.work_end_hhmm,
          work_days: workDays,
          allowed_apps: allowedApps,
          default_location_id: v.default_location_id || "",
        });
        await pollPaymentAlerts(false);
      }
      closeModal(true);
      shell();
      toast("Detector Anti-Estafas configurado con éxito");
    },
  );

  const mf = $("#modal-form");
  mf?.querySelectorAll(".vp-days-row input[type=checkbox]").forEach((cb) => {
    cb.onchange = () => cb.closest("label")?.classList.toggle("is-picked", cb.checked);
  });
  $("#btn-vp-copy-token", mf)?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(cfg.webhook_token);
      toast("Token secreto copiado para pegar en tu APK");
    } catch {
      toast(cfg.webhook_token);
    }
  });
  $("#btn-vp-regen-token", mf)?.addEventListener("click", async () => {
    if (!state.remote) return;
    const res = await api("payment-alerts/config", { regenerate_token: true });
    if (res?.config) {
      cfg = res.config;
      const tokEl = $("#vp-token-display", mf);
      if (tokEl) tokEl.textContent = cfg.webhook_token;
      const qrBox = $(".vp-qr-svg", mf);
      if (qrBox && cfg.pair_qr_svg) qrBox.innerHTML = cfg.pair_qr_svg;
      toast("Token regenerado · Actualízalo en tu celular");
    }
  });
  $("#btn-vp-send-test", mf)?.addEventListener("click", async () => {
    state.paymentAlertsEnabled = true;
    try { localStorage.setItem("flexqr-yape-alerts", "1"); } catch {}
    if ("Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch {}
    }
    if (state.remote) {
      const res = await api("payment-alerts/test", {
        app_id: "yape",
        amount_cents: 12000,
        sender_name: "María Pérez (Prueba)",
        location_id: state.activeLocationId,
      });
      if (res?.payment) await notifyVerifiedPayment(res.payment);
      await pollPaymentAlerts(false);
    } else {
      await notifyVerifiedPayment({
        id: "demo-vp-" + Date.now(),
        app_id: "yape",
        app_label: "Yape",
        app_badge: "YAPE VERÍDICO",
        amount_cents: 12000,
        sender_name: "María Pérez (Prueba)",
        security_code: "482",
        location_name: "Tienda principal",
      });
    }
    toast("Alerta de prueba Yape Verídico enviada");
  });
  $("#btn-vp-open-geo", mf)?.addEventListener("click", () => {
    closeModal();
    if (!hasPlanFeature("gps_multisede")) {
      lockedFeatureModal("gps_multisede");
      return;
    }
    businessGeoConfigModal(state.activeLocationId);
  });
}

function vpRelativeTime(ts) {
  const sec = Math.max(0, Math.floor(Date.now() / 1000) - Number(ts || 0));
  if (sec < 60) return "Hace instantes";
  if (sec < 3600) return `Hace ${Math.floor(sec / 60)} min`;
  if (sec < 86400) return `Hace ${Math.floor(sec / 3600)} h`;
  return new Date(Number(ts || 0) * 1000).toLocaleDateString("es-PE", { day: "2-digit", month: "short" });
}

function renderInternalNotifPaymentsHtml() {
  const list = (state.paymentAlerts || []).slice(0, 20);
  if (!list.length) {
    return `<div class="vp-notif-empty">
      <strong>Aún no llegan pagos Yape / Plin / Bancos hoy</strong>
      <p class="subtle" style="margin:4px 0 0;">Cuando un cliente te yapee o plinee dentro de tu horario laboral, aparecerá aquí al instante con el monto exacto y quién te lo envió.</p>
    </div>`;
  }
  return list.map((p) => {
    const claimed = p.status === "claimed";
    return `<div class="vp-notif-card ${claimed ? "is-claimed" : "is-live"}">
      <div class="vp-notif-head">
        <div style="display:inline-flex;align-items:center;gap:8px;">
          ${bankBrandAvatarHtml(p.app_id, 26)}
          <span class="badge ${claimed ? "gray" : "stock-green"}">${esc(p.app_badge || "YAPE VERÍDICO")}</span>
        </div>
        <span class="subtle" style="font-size:12px;">${esc(vpRelativeTime(p.received_at))}</span>
      </div>
      <div class="vp-notif-body">
        <div>
          <strong class="vp-notif-amount">${cash(p.amount_cents)}</strong>
          <div class="vp-notif-sender">De: <strong>${esc(p.sender_name || "Cliente verificado")}</strong></div>
          <div class="vp-notif-meta">
            ${p.security_code ? `<span>Cód. seguridad: <strong>${esc(p.security_code)}</strong></span>` : ""}
            ${p.location_name ? `<span>Sede GPS: <strong>${esc(p.location_name)}</strong>${p.gps_distance_m !== null && p.gps_distance_m !== undefined ? ` (${p.gps_distance_m}m)` : ""}</span>` : ""}
            ${p.is_test ? `<span class="badge orange">Prueba</span>` : ""}
          </div>
        </div>
        <div class="vp-notif-actions">
          ${claimed
            ? `<span class="badge gray">Cobrado${p.claimed_location_name ? ` · ${esc(p.claimed_location_name)}` : ""}</span>`
            : Number(p.is_test || 0) === 1
              ? `<button type="button" class="button small" data-claim-payment="${esc(p.id)}">Descartar prueba</button>`
              : `<button type="button" class="button small primary" data-use-verified-payment="${esc(p.id)}" data-close-notif="1">Usar en caja</button>`}
        </div>
      </div>
    </div>`;
  }).join("");
}

async function internalNotificationsModal() {
  if (state.remote && ["owner", "support", "cashier"].includes(state.user?.role)) {
    await pollPaymentAlerts(false);
  }
  const canSeePayments = ["owner", "support", "cashier"].includes(state.user?.role);
  const canSeeInv = routeAllowed("inventory");
  const isOwner = state.user?.role === "owner";
  const pendingProducts = (state.products || []).filter((p) => p.active && (p.stock_known === 0 || Number(p.available || 0) <= Number(p.low_stock_threshold || 2)));

  modal(
    "Notificaciones Internas de FLEXQR",
    `<div class="vp-notif-modal">
      ${canSeePayments ? `
        <div class="vp-notif-toolbar">
          <button type="button" class="button small ${state.paymentAlertsEnabled ? "primary" : ""}" id="btn-notif-toggle-alerts">
            ${icon("bell", 13)} ${state.paymentAlertsEnabled ? "Alertas en vivo: ON" : "Activar alertas"}
          </button>
          <button type="button" class="button small ${state.paymentVoiceEnabled ? "primary" : ""}" id="btn-notif-toggle-voice">
            Voz corta: ${state.paymentVoiceEnabled ? "ON" : "OFF"}
          </button>
          ${isOwner ? `<button type="button" class="button small" id="btn-notif-geo">${icon("building", 13)} Zona GPS</button>` : ""}
          ${isOwner ? `<button type="button" class="button small" id="btn-notif-cfg">Configurar APK</button>` : ""}
        </div>
        <div class="vp-notif-section-title">
          <strong>Pagos Yape / Plin / BBVA / Interbank Verificados</strong>
          <span class="subtle">${(state.paymentAlerts || []).filter((p) => p.status === "unclaimed").length} por cobrar en caja</span>
        </div>
        <div class="vp-notif-list" id="vp-notif-list">
          ${renderInternalNotifPaymentsHtml()}
        </div>
      ` : ""}
      ${canSeeInv ? `
        <div class="vp-notif-section-title" style="margin-top:14px;">
          <strong>Alertas de Inventario</strong>
          <span class="subtle">${pendingProducts.length} pendientes</span>
        </div>
        <div class="vp-notif-inv-row">
          <span>${pendingProducts.length ? `Tienes <strong>${pendingProducts.length}</strong> productos con stock bajo o por contar.` : "Tu inventario está al día, sin alertas pendientes."}</span>
          <button type="button" class="button small" id="btn-notif-go-inv">Revisar inventario</button>
        </div>
      ` : ""}
    </div>`,
    "Cerrar",
    null,
  );

  const mf = $("#modal-form");
  $("#btn-notif-toggle-alerts", mf)?.addEventListener("click", async () => {
    await togglePaymentAlerts();
    internalNotificationsModal();
  });
  $("#btn-notif-toggle-voice", mf)?.addEventListener("click", () => {
    state.paymentVoiceEnabled = !state.paymentVoiceEnabled;
    try { localStorage.setItem("flexqr-yape-voice", state.paymentVoiceEnabled ? "1" : "0"); } catch {}
    toast(state.paymentVoiceEnabled ? "Voz corta activada" : "Voz corta silenciada");
    internalNotificationsModal();
  });
  $("#btn-notif-geo", mf)?.addEventListener("click", () => {
    closeModal();
    businessGeoConfigModal(state.activeLocationId);
  });
  $("#btn-notif-cfg", mf)?.addEventListener("click", () => {
    closeModal();
    paymentVerifierConfigModal();
  });
  $("#btn-notif-go-inv", mf)?.addEventListener("click", () => {
    closeModal();
    nav("inventory");
    state.status = "pending";
    renderContent();
  });
  mf?.addEventListener("click", (ev) => {
    const useBtn = ev.target.closest("[data-use-verified-payment][data-close-notif]");
    if (useBtn) {
      const pid = useBtn.dataset.useVerifiedPayment;
      const item = (state.paymentAlerts || []).find((x) => x.id === pid);
      if (item) {
        closeModal();
        useVerifiedPaymentInPos(item);
      }
    }
  });
}

function osmLatLngToPixel(lat, lng, zoom) {
  const n = Math.pow(2, zoom) * 256;
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function osmPixelToLatLng(px, py, zoom) {
  const n = Math.pow(2, zoom) * 256;
  const lng = (px / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * py) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lng };
}

function businessGeoConfigModal(selectedLocId = null) {
  const activeLocs = (state.locations || []).filter((l) => l.active);
  const initialLoc =
    activeLocs.find((l) => l.id === selectedLocId) ||
    activeLocs.find((l) => l.id === state.activeLocationId) ||
    activeLocs[0] || { id: "location-main", name: "Tienda principal", address: "", lat: -12.0464, lng: -77.0428, geofence_radius_m: 150 };

  let currentLocId = initialLoc.id;
  let lat = Number.isFinite(Number(initialLoc.lat)) && initialLoc.lat !== null && initialLoc.lat !== "" ? Number(initialLoc.lat) : -12.0464;
  let lng = Number.isFinite(Number(initialLoc.lng)) && initialLoc.lng !== null && initialLoc.lng !== "" ? Number(initialLoc.lng) : -77.0428;
  let radiusM = Number(initialLoc.geofence_radius_m || 150);
  let zoom = 16;
  let searchTimer = null;

  modal(
    "Ubicación del Negocio y Zona GPS (OpenStreetMap)",
    `<div class="geo-cfg-wrap">
      <div class="notice">
        <strong>Paso a paso con auto-ayuda:</strong>
        <p style="margin:4px 0 0;">1) Elige la sede, 2) busca tu dirección en OpenStreetMap o toca <strong>«Ubicar donde estoy»</strong>, 3) ajusta el círculo en metros y guarda.</p>
      </div>

      <div class="geo-split-layout">
        <div class="geo-controls-col">
          <label class="field">
            <span>1. ¿Qué sede vas a delimitar?</span>
            <select id="geo-loc-select">
              ${activeLocs.map((l) => {
                const hasGps = l.lat !== null && l.lat !== undefined && l.lng !== null && l.lng !== undefined;
                return `<option value="${esc(l.id)}" ${l.id === currentLocId ? "selected" : ""}>${esc(l.name)}${hasGps ? ` (Zona activa · ${l.geofence_radius_m || 150}m)` : " (Sin mapa aún)"}</option>`;
              }).join("")}
            </select>
          </label>

          <div class="field">
            <span>2. Busca tu dirección en OpenStreetMap (Perú) o usa tu GPS</span>
            <div class="geo-search-row">
              <input type="text" id="geo-osm-search" placeholder="Ej. Av. Larco 345 Miraflores, Gamarra..." value="${esc(initialLoc.address || "")}" autocomplete="off">
              <button type="button" class="button small primary" id="btn-geo-my-gps">Ubicar donde estoy</button>
            </div>
            <div class="geo-suggestions" id="geo-osm-results" hidden></div>
          </div>

          <div class="field">
            <span>4. ¿En cuántos metros alrededor funcionará esta sede? <strong id="geo-radius-label">${radiusM} m</strong></span>
            <div class="geo-radius-chips">
              ${[50, 100, 150, 250, 500].map((m) => `<button type="button" class="biz-chip ${radiusM === m ? "is-picked" : ""}" data-geo-radius="${m}">${m} m</button>`).join("")}
            </div>
            <input type="range" id="geo-radius-slider" min="30" max="1000" step="10" value="${radiusM}" style="width:100%;margin-top:8px;">
            <small class="subtle">Recomendado: <strong>100 m – 150 m</strong> para tienda o galería, o <strong>250 m</strong> si entregas en la cuadra.</small>
          </div>
        </div>

        <div class="geo-map-col">
          <div class="geo-map-head">
            <span>3. Toca el mapa para mover el pin exacto de tu local</span>
            <div class="geo-zoom-btns">
              <button type="button" class="button small" id="btn-geo-zoom-out" title="Alejar mapa">-</button>
              <button type="button" class="button small" id="btn-geo-zoom-in" title="Acercar mapa">+</button>
            </div>
          </div>
          <div class="geo-map-viewport" id="geo-map-viewport" role="region" aria-label="Mapa interactivo OpenStreetMap">
            <div class="geo-tiles-layer" id="geo-tiles-layer"></div>
            <div class="geo-radius-circle" id="geo-radius-circle"></div>
            <div class="geo-pin-marker" id="geo-pin-marker"></div>
            <div class="geo-map-credit">Mapa © OpenStreetMap</div>
          </div>
          <small class="subtle" id="geo-coords-readout" style="display:block;margin-top:6px;"></small>
        </div>
      </div>
    </div>`,
    "Guardar ubicación y zona GPS",
    async () => {
      const target = (state.locations || []).find((l) => l.id === currentLocId) || initialLoc;
      const addressVal = ($("#geo-osm-search", $("#modal-form"))?.value || target.address || "").trim();
      const payload = {
        id: target.id,
        name: target.name,
        address: addressVal,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        geofence_radius_m: Math.max(30, Math.min(2000, Math.round(radiusM))),
      };
      if (state.remote) {
        const res = await api("locations", payload);
        if (res?.locations) state.locations = res.locations;
        else await refreshAll();
      } else {
        target.address = payload.address;
        target.lat = payload.lat;
        target.lng = payload.lng;
        target.geofence_radius_m = payload.geofence_radius_m;
      }
      closeModal(true);
      renderContent();
      toast(`Zona GPS guardada para ${target.name} (${payload.geofence_radius_m} m)`);
    },
  );

  const mf = $("#modal-form");
  const viewport = $("#geo-map-viewport", mf);
  const tilesLayer = $("#geo-tiles-layer", mf);
  const circleEl = $("#geo-radius-circle", mf);
  const readout = $("#geo-coords-readout", mf);
  const radiusLabel = $("#geo-radius-label", mf);
  const radiusSlider = $("#geo-radius-slider", mf);
  const searchInput = $("#geo-osm-search", mf);
  const resultsBox = $("#geo-osm-results", mf);

  function renderOsmMap() {
    if (!viewport || !tilesLayer) return;
    const vw = viewport.clientWidth || 520;
    const vh = viewport.clientHeight || 270;
    const centerPx = osmLatLngToPixel(lat, lng, zoom);
    const tileX = Math.floor(centerPx.x / 256);
    const tileY = Math.floor(centerPx.y / 256);
    const maxTile = Math.pow(2, zoom);
    let html = "";
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = ((tileX + dx) % maxTile + maxTile) % maxTile;
        const ty = tileY + dy;
        if (ty < 0 || ty >= maxTile) continue;
        const left = Math.round(vw / 2 + (tileX + dx) * 256 - centerPx.x);
        const top = Math.round(vh / 2 + ty * 256 - centerPx.y);
        html += `<img class="geo-tile" src="https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png" alt="" style="left:${left}px;top:${top}px;" loading="eager">`;
      }
    }
    tilesLayer.innerHTML = html;

    const metersPerPixel = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
    const pxRadius = Math.max(14, Math.min(Math.round(radiusM / metersPerPixel), Math.max(vw, vh)));
    if (circleEl) {
      circleEl.style.width = `${pxRadius * 2}px`;
      circleEl.style.height = `${pxRadius * 2}px`;
    }
    if (readout) {
      readout.textContent = `Punto exacto: ${lat.toFixed(6)}, ${lng.toFixed(6)} · Radio: ${radiusM} metros · Zoom: ${zoom}`;
    }
    if (radiusLabel) radiusLabel.textContent = `${radiusM} m`;
    if (radiusSlider) radiusSlider.value = String(radiusM);
    mf.querySelectorAll("[data-geo-radius]").forEach((b) => {
      b.classList.toggle("is-picked", Number(b.dataset.geoRadius) === radiusM);
    });
  }

  requestAnimationFrame(renderOsmMap);

  $("#geo-loc-select", mf)?.addEventListener("change", (ev) => {
    currentLocId = ev.target.value;
    const found = (state.locations || []).find((l) => l.id === currentLocId);
    if (found) {
      if (Number.isFinite(Number(found.lat)) && found.lat !== null && found.lat !== "") lat = Number(found.lat);
      if (Number.isFinite(Number(found.lng)) && found.lng !== null && found.lng !== "") lng = Number(found.lng);
      radiusM = Number(found.geofence_radius_m || 150);
      if (searchInput) searchInput.value = found.address || "";
      renderOsmMap();
    }
  });

  viewport?.addEventListener("click", async (ev) => {
    if (ev.target.closest("button")) return;
    const rect = viewport.getBoundingClientRect();
    const clickX = ev.clientX - rect.left;
    const clickY = ev.clientY - rect.top;
    const centerPx = osmLatLngToPixel(lat, lng, zoom);
    const next = osmPixelToLatLng(centerPx.x + (clickX - rect.width / 2), centerPx.y + (clickY - rect.height / 2), zoom);
    lat = next.lat;
    lng = next.lng;
    renderOsmMap();
    if (state.remote) {
      try {
        const rev = await api(`geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
        if (rev?.display_name && searchInput) searchInput.value = rev.display_name;
      } catch {}
    }
  });

  $("#btn-geo-zoom-in", mf)?.addEventListener("click", () => {
    zoom = Math.min(18, zoom + 1);
    renderOsmMap();
  });
  $("#btn-geo-zoom-out", mf)?.addEventListener("click", () => {
    zoom = Math.max(13, zoom - 1);
    renderOsmMap();
  });
  radiusSlider?.addEventListener("input", () => {
    radiusM = Number(radiusSlider.value || 150);
    renderOsmMap();
  });
  mf.querySelectorAll("[data-geo-radius]").forEach((btn) => {
    btn.addEventListener("click", () => {
      radiusM = Number(btn.dataset.geoRadius || 150);
      renderOsmMap();
    });
  });

  searchInput?.addEventListener("input", () => {
    const q = searchInput.value.trim();
    if (searchTimer) clearTimeout(searchTimer);
    if (q.length < 3 || !state.remote) {
      if (resultsBox) resultsBox.hidden = true;
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        const res = await api(`geo/search?q=${encodeURIComponent(q)}`);
        const items = res?.results || [];
        if (!resultsBox) return;
        if (!items.length) {
          resultsBox.innerHTML = `<div class="geo-sug-item subtle">No se encontraron direcciones. Prueba con avenida y distrito (ej. Av. Pardo Miraflores).</div>`;
          resultsBox.hidden = false;
          return;
        }
        resultsBox.innerHTML = items
          .map(
            (r, i) =>
              `<button type="button" class="geo-sug-item" data-geo-pick="${i}"><strong>${esc(r.road || r.district || "Ubicación")}</strong><small>${esc(r.display_name)}</small></button>`,
          )
          .join("");
        resultsBox.hidden = false;
        resultsBox.querySelectorAll("[data-geo-pick]").forEach((b) => {
          b.addEventListener("click", () => {
            const pick = items[Number(b.dataset.geoPick)];
            if (!pick) return;
            lat = pick.lat;
            lng = pick.lng;
            zoom = 17;
            searchInput.value = pick.display_name;
            resultsBox.hidden = true;
            renderOsmMap();
          });
        });
      } catch {}
    }, 380);
  });

  $("#btn-geo-my-gps", mf)?.addEventListener("click", () => {
    if (!navigator.geolocation) {
      toast("Tu navegador no permite GPS.");
      return;
    }
    toast("Obteniendo tu ubicación GPS exacta…");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        zoom = 17;
        renderOsmMap();
        if (state.remote) {
          try {
            const rev = await api(`geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
            if (rev?.display_name && searchInput) searchInput.value = rev.display_name;
          } catch {}
        }
        toast("Ubicación GPS capturada en el mapa");
      },
      () => toast("Activa el permiso de ubicación en tu navegador o busca tu dirección arriba."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}
function customersView() {
  const perPage = 24;
  const pages = Math.max(1, Math.ceil(state.customers.length / perPage));
  state.page = Math.min(state.page, pages);
  const pageCustomers = state.customers.slice((state.page - 1) * perPage, state.page * perPage);
  const salesByCustomer = new Map();
  const latestSaleByCustomer = new Map();
  const dueByCustomer = new Map();
  for (const a of state.layaways || []) {
    if (a.status !== "active" || Number(a.balance_cents || 0) <= 0) continue;
    const kn = String(a.customer_name || "").trim().toLowerCase();
    const kd = String(a.customer_doc_number || "").trim();
    if (kn) dueByCustomer.set(kn, (dueByCustomer.get(kn) || 0) + Number(a.balance_cents || 0));
    if (kd) dueByCustomer.set(`doc:${kd}`, (dueByCustomer.get(`doc:${kd}`) || 0) + Number(a.balance_cents || 0));
  }
  for (const s of state.sales || []) {
    const keyName = String(s.customer || "").trim().toLowerCase();
    const keyDoc = String(s.customer_doc_number || "").trim();
    if (keyName) {
      salesByCustomer.set(keyName, (salesByCustomer.get(keyName) || 0) + 1);
      if (!latestSaleByCustomer.has(keyName)) latestSaleByCustomer.set(keyName, s);
    }
    if (keyDoc && keyDoc !== "00000000") {
      if (!latestSaleByCustomer.has(`doc:${keyDoc}`)) latestSaleByCustomer.set(`doc:${keyDoc}`, s);
    }
  }
  return (
    head(
      "Clientes y Envío WhatsApp",
      "Contacta por WhatsApp en 1 clic o reenvía su Boleta/Factura oficial con código QR y logo FLEXQR.",
      btn("Importar Excel / CSV", "smart-import-customers", "", "file") +
        btn("Nuevo cliente", "customer", "primary", "plus"),
    ) +
    (state.customers.length
      ? `<div class="customer-grid">${pageCustomers
          .map((c) => {
            const keyName = String(c.name || "").trim().toLowerCase();
            const countSales = salesByCustomer.get(keyName) || 0;
            const dueCents =
              (c.doc_number && dueByCustomer.get(`doc:${String(c.doc_number).trim()}`)) ||
              dueByCustomer.get(keyName) ||
              0;
            const lastSale =
              (c.doc_number && latestSaleByCustomer.get(`doc:${String(c.doc_number).trim()}`)) ||
              latestSaleByCustomer.get(keyName) ||
              null;
            const waPhone = normalizePePhone(c.phone);
            const waChatHref = waPhone
              ? `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hola ${c.name}, te escribimos de ${state.company?.name || "nuestra tienda"}.`)}`
              : "";
            const waReceiptHref = lastSale ? buildWhatsappVoucherUrl(lastSale, c.phone || "") : "";
            return `<article class="card customer-card">
              <div class="customer-card-top">
                <span class="avatar">${esc(
                  c.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join(""),
                )}</span>
                ${waChatHref
                  ? `<a class="customer-wa-logo-btn" href="${esc(waChatHref)}" target="_blank" rel="noopener noreferrer" title="Abrir WhatsApp de ${esc(c.name)}">${icon("whatsapp", 16)} WhatsApp</a>`
                  : `<button type="button" class="button small" data-cust-wa-prompt="${esc(c.id)}">${icon("whatsapp", 14)} WhatsApp</button>`}
              </div>
              <h2>${esc(c.name)}</h2>
              <p>${c.doc_number ? `<strong>${c.doc_type === "6" || String(c.doc_number).length === 11 ? "RUC" : "DNI"}:</strong> ${esc(c.doc_number)}` : "Sin DNI / RUC registrado"}</p>
              ${c.fiscal_address ? `<p class="subtle">${esc(c.fiscal_address)}</p>` : ""}
              <p>${esc(c.phone) || "Sin celular WhatsApp"} · ${esc(c.email) || "Sin correo"}</p>
              <div class="customer-card-actions">
                <span class="badge gray">${countSales} ${countSales === 1 ? "compra" : "compras"}</span>
                ${dueCents > 0 ? `<button type="button" class="badge orange" style="cursor:pointer;border:0;" data-customer-layaways="${esc(c.name)}" title="Ver separados / créditos por cobrar">Por cobrar: ${cash(dueCents)}</button>` : ""}
                ${lastSale
                  ? `<a class="button small customer-wa-boleta-btn" href="${esc(waReceiptHref)}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 13)} Enviar Boleta QR</a>
                     <button type="button" class="button small" data-receipt="${esc(lastSale.id)}">${icon("qr", 13)} Ver Boleta</button>`
                  : ""}
              </div>
            </article>`;
          })
          .join("")}</div>${state.customers.length > perPage ? `<div class="table-foot"><span>Mostrando ${(state.page - 1) * perPage + 1}–${Math.min(state.page * perPage, state.customers.length)} de ${state.customers.length}</span><div class="pagination"><button data-action="prev" ${state.page === 1 ? "disabled" : ""}>←</button><span class="current">${state.page} / ${pages}</span><button data-action="next" ${state.page === pages ? "disabled" : ""}>→</button></div></div>` : ""}`
      : empty(
          "Conoce mejor a tus clientes",
          "Agrega sus datos o consúltalos por DNI/RUC para enviarles su boleta con QR por WhatsApp.",
          btn("Agregar cliente", "customer", "primary"),
        ))
  );
}
function reportsView() {
  if (state.remote && hasPlanFeature("purchases_kardex") && !state.kardexReportLoading && !state.kardexReport) {
    state.kardexReportLoading = true;
    api("kardex")
      .then((res) => {
        state.kardexReport = res;
        state.kardexReportLoading = false;
        if (state.route === "reports") renderContent(true);
      })
      .catch(() => {
        state.kardexReportLoading = false;
      });
  }
  const fin = hasPlanFeature("purchases_kardex") ? (state.kardexReport?.financials || null) : null;
  const months = {};
  for (const s of state.sales.filter((s) => s.state === "paid")) {
    const k = new Date(s.paid_at * 1000).toLocaleDateString("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
    });
    const row = (months[k] ??= { total: 0, units: 0, orders: 0 });
    row.total += s.total_cents;
    row.units += s.units;
    row.orders++;
  }
  const data = Object.entries(months).sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...data.map(([_, v]) => v.total));
  return (
    head(
      "Reportes, Utilidad Real y Kárdex",
      "Ventas netas, costo promedio de mercadería, ganancia bruta real y stock sin rotación.",
      (state.remote ? (hasPlanFeature("purchases_kardex") ? btn("Abrir Kárdex SUNAT 13.1", "kardex-modal", "", "clipboard") : `<button type="button" class="button is-locked-btn" data-locked-feature="purchases_kardex">${icon("lock", 14)} Kárdex SUNAT 13.1</button>`) : "") +
        btn("Exportar ventas", "export", "", "down"),
    ) +
    (fin
      ? `<div class="kpis" style="margin-bottom:16px">
          <article class="kpi"><div class="kpi-head">Ventas netas confirmadas<span class="kpi-icon">${icon("wallet", 18)}</span></div><div class="kpi-value">${cash(fin.net_revenue_cents)}</div><div class="kpi-foot">Descontando devoluciones (${cash(fin.returns_cents)})</div></article>
          <article class="kpi"><div class="kpi-head">Costo de ventas (Promedio)<span class="kpi-icon">${icon("box", 18)}</span></div><div class="kpi-value">${cash(fin.cogs_cents)}</div><div class="kpi-foot">Mermas valorizadas: ${cash(fin.shrinkage_loss_cents)}</div></article>
          <article class="kpi"><div class="kpi-head">Utilidad bruta real<span class="kpi-icon">${icon("trend", 18)}</span></div><div class="kpi-value">${cash(fin.net_profit_cents)}</div><div class="kpi-foot trend-up">Margen real: ${fin.margin_pct}%</div></article>
          <article class="kpi"><div class="kpi-head">Capital en inventario<span class="kpi-icon">${icon("chart", 18)}</span></div><div class="kpi-value">${cash(fin.inventory_cost_value_cents)}</div><div class="kpi-foot">Por pagar a proveedores: ${cash(fin.supplier_payable_cents)}</div></article>
        </div>`
      : "") +
    `<section class="card report-card"><div class="card-head"><div><h2>Evolución mensual</h2><p>${fin ? "Ventas netas, costo de mercadería y ganancia real por mes" : "Ventas confirmadas por mes"}</p></div></div>${data.length ? `<div class="report-bars">${data.map(([m, v]) => `<div class="report-bar"><strong>${cash(v.total)}</strong><div class="bar" style="height:${Math.max(3, (v.total / max) * 180)}px"></div><span>${m}</span></div>`).join("")}</div><div class="table-wrap"><table><thead><tr><th>Mes</th><th>Ventas</th><th>Prendas vendidas</th><th>Total vendido</th>${fin ? "<th>Costo ventas</th><th>Ganancia real</th>" : ""}<th>Ticket promedio</th></tr></thead><tbody>${data.map(([m, v]) => {
      const fm = fin?.monthly?.find((x) => x.month === m);
      return `<tr><td>${m}</td><td>${v.orders}</td><td>${v.units}</td><td>${cash(v.total)}</td>${fin ? `<td>${cash(fm?.cogs_cents || 0)}</td><td><strong class="${(fm?.profit_cents || 0) >= 0 ? "trend-up" : "trend-down"}">${cash(fm?.profit_cents || 0)}</strong></td>` : ""}<td>${cash(v.total / v.orders)}</td></tr>`;
    }).join("")}</tbody></table></div>` : empty("Aún no hay historial de ventas", "El progreso mensual se construye con tus ventas registradas.")}</section>` +
    (fin && (fin.top_profitable?.length || fin.slow_moving?.length)
      ? `<div class="bottom-grid" style="margin-top:16px">
          <section class="card table-card">
            <div class="card-head"><div><h2>Prendas que más ganancia dejan</h2><p>Ranking por utilidad real (Precio venta − Costo promedio)</p></div></div>
            ${fin.top_profitable.length
              ? `<div class="table-wrap"><table><thead><tr><th>Prenda</th><th>Unid.</th><th>Ingresos</th><th>Ganancia neta</th></tr></thead><tbody>${fin.top_profitable.slice(0, 8).map((tp) => `<tr><td><strong>${esc(tp.name)}</strong><div class="date-small">${esc(tp.sku)}</div></td><td>${tp.units_sold}</td><td>${cash(tp.revenue_cents)}</td><td><strong class="trend-up">${cash(tp.profit_cents)}</strong></td></tr>`).join("")}</tbody></table></div>`
              : `<p class="subtle">Vende productos con precio de costo registrado para ver su rentabilidad.</p>`}
          </section>
          <section class="card table-card">
            <div class="card-head"><div><h2>Alerta de stock sin rotación (+45 días)</h2><p>Capital inmovilizado ideal para promocionar o pasar a Liquidación</p></div></div>
            ${fin.slow_moving.length
              ? `<div class="table-wrap"><table><thead><tr><th>Prenda</th><th>Stock</th><th>Capital detenido</th><th></th></tr></thead><tbody>${fin.slow_moving.slice(0, 8).map((sm) => `<tr><td><strong>${esc(sm.name)}</strong><div class="date-small">${esc(sm.sku)} · ${esc(sm.category)}</div></td><td>${sm.on_hand}</td><td><strong>${cash(sm.tied_capital_cents)}</strong></td><td><button class="button small" data-product-edit="${esc(sm.sku)}">Liquidar</button></td></tr>`).join("")}</tbody></table></div>`
              : `<p class="subtle">Excelente rotación: no tienes stock estancado.</p>`}
          </section>
        </div>`
      : "")
  );
}
const SUNAT_DEV_DEFAULTS = {
  ruc: "20000000001",
  legal_name: "EMPRESA DE PRUEBA SUNAT BETA S.A.C.",
  trade_name: "Comercio Demo SUNAT Directo",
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
const credentialLabels = {
  culqi: {
    title: "Culqi · Llaves API",
    fields: [
      ["public_key", "Llave pública (ej. pk_test_... o pk_live_...)"],
      ["secret_key", "Llave privada (ej. sk_test_... o sk_live_...)"],
    ],
  },
  sunat: {
    title: "SUNAT · Conexión Directa Propia",
    fields: [
      ["ruc", "RUC del emisor (11 dígitos)"],
      ["sol_user", "Usuario SOL secundario (ej. MODDATOS o FACTURADOR)"],
      ["sol_password", "Clave SOL"],
      ["certificate_pem", "Certificado Digital X.509 (.cer / .pem)"],
      ["private_key_pem", "Llave Privada RSA sin contraseña (.key / .pem)"],
    ],
  },
  reniec: {
    title: "RENIEC · Identidad (Opcional)",
    fields: [
      ["token", "Clave o Token del servicio de consultas"],
      ["user", "Enlace personalizado (opcional)"],
      ["password", "Contraseña (opcional)"],
    ],
  },
  ruc: {
    title: "Consulta de RUC (Opcional)",
    fields: [
      ["token", "Clave o Token del servicio de consultas"],
      ["user", "Enlace personalizado (opcional)"],
      ["password", "Contraseña (opcional)"],
    ],
  },
};
function arrayBufferToBase64Lines(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return (btoa(bin).match(/.{1,64}/g) || []).join("\n");
}
function credentialModal(provider) {
  const config = credentialLabels[provider];
  if (!config || !state.remote) return;
  if (provider === "sunat") {
    const sunatInfo = state.integrations?.sunat || {};
    const defaultEnv = (state.taxConfig?.environment || sunatInfo.environment) === "live" ? "live" : "test";
    modal(
      "Claves y Certificado · Conexión Directa SUNAT",
      `<p>FLEXQR se conecta <strong>directamente al Web Service oficial de SUNAT</strong> sin depender de proveedores PSE/OSE externos. Tus credenciales y llaves se cifran con AES-256-GCM.</p>
      <div class="sunat-dev-preset-bar">
        <div>
          <strong>Valores oficiales de prueba SUNAT (Desarrolladores)</strong>
          <span>RUC <code>20000000001</code> · Usuario <code>MODDATOS</code> · Clave <code>MODDATOS</code> · Certificado X.509 integrado</span>
        </div>
        <button type="button" class="button small" id="btn-cred-fill-sunat-dev">${icon("spark", 14)} Autocompletar Beta</button>
      </div>
      <div class="video-inline-strip" aria-label="Videotutoriales paso a paso para este formulario">
        <span class="video-inline-label">${icon("video", 14)} ¿Lo harás tú mismo? Mira el video:</span>
        <button type="button" class="button small" data-video-tutorial="sunat_cdt_oficial">${icon("play", 11)} Oficial SUNAT: Certificado gratis</button>
        <button type="button" class="button small" data-video-tutorial="sunat_cdt_descarga">${icon("play", 11)} Cómo descargarlo</button>
        <button type="button" class="button small" data-video-tutorial="sunat_usuario_secundario">${icon("play", 11)} Crear Usuario SOL</button>
        <button type="button" class="button small" data-video-tutorial="sunat_convertir_certificado">${icon("play", 11)} Pasar .p12 a .cer/.pem</button>
      </div>
      <div class="form-grid">
        <label class="field">
          <span>Ambiente SUNAT</span>
          <select name="environment" id="sunat-cred-env">
            <option value="test" ${defaultEnv !== "live" ? "selected" : ""}>Pruebas / Desarrolladores (e-beta.sunat.gob.pe)</option>
            <option value="live" ${defaultEnv === "live" ? "selected" : ""}>Producción directa en vivo (e-factura.sunat.gob.pe)</option>
          </select>
        </label>
        <label class="field">
          <span>RUC del emisor (11 dígitos)</span>
          <input type="text" name="ruc" id="sunat-cred-ruc" maxlength="11" placeholder="Ej. 20000000001">
        </label>
        <label class="field">
          <span>Usuario SOL secundario</span>
          <input type="text" name="sol_user" id="sunat-cred-user" maxlength="60" placeholder="Ej. MODDATOS o FACTURADOR">
          <small>Puedes escribir solo el usuario (ej. <code>MODDATOS</code>) o concatenado con tu RUC.</small>
        </label>
        <label class="field">
          <span>Clave SOL</span>
          <input type="password" name="sol_password" id="sunat-cred-pass" autocomplete="new-password" maxlength="120" placeholder="Clave SOL">
        </label>
        <div class="field full">
          <div class="pem-field-head">
            <span>Certificado Digital X.509 (.cer / .crt / .pem) — Requerido solo en Producción Directa</span>
            <label class="button small pem-upload-btn">${icon("folder", 13)} Cargar .cer / .pem<input type="file" id="sunat-cert-file" accept=".pem,.cer,.crt,.txt" hidden></label>
          </div>
          <textarea name="certificate_pem" id="sunat-cred-cert" rows="3" maxlength="16000" placeholder="-----BEGIN CERTIFICATE-----&#10;... (En modo Pruebas Beta puedes dejarlo vacío: usa el certificado X.509 integrado)"></textarea>
        </div>
        <div class="field full">
          <div class="pem-field-head">
            <span>Llave Privada RSA sin contraseña (.key / .pem) — Requerida solo en Producción Directa</span>
            <label class="button small pem-upload-btn">${icon("lock", 13)} Cargar .key / .pem<input type="file" id="sunat-key-file" accept=".pem,.key,.txt" hidden></label>
          </div>
          <textarea name="private_key_pem" id="sunat-cred-key" rows="3" maxlength="16000" placeholder="-----BEGIN PRIVATE KEY-----&#10;... (Soporta PKCS#8 y RSA PKCS#1 sin contraseña)"></textarea>
          <small>Descarga gratis tu Certificado Digital Tributario (CDT) en SUNAT Operaciones en Línea. Si dejas un campo vacío se conserva lo ya guardado.</small>
        </div>
      </div>
      <details class="sunat-optional-pse">
        <summary>Opcional secundario: Proveedor externo PSE / OSE (no requerido)</summary>
        <div class="form-grid" style="margin-top:10px">
          <label class="field"><span>Enlace PSE / OSE (dejar vacío para conexión directa)</span><input type="url" name="pse_url" maxlength="300" placeholder="https://..."></label>
          <label class="field"><span>Token PSE opcional</span><input type="password" name="certificate_password" autocomplete="new-password" maxlength="500"></label>
          <label class="check-field field full"><input type="checkbox" name="clear_pse"> Eliminar cualquier enlace PSE guardado y forzar 100% Conexión Directa Propia a SUNAT</label>
        </div>
      </details>`,
      "Guardar credenciales directas",
      (v) => {
        const { environment, clear_pse, ...values } = v;
        return saved("integration-credentials", {
          provider: "sunat",
          environment,
          clear_pse: clear_pse === "on",
          values,
        });
      },
    );
    const fillBtn = $("#btn-cred-fill-sunat-dev");
    if (fillBtn) {
      fillBtn.onclick = () => {
        $("#sunat-cred-env").value = "test";
        $("#sunat-cred-ruc").value = SUNAT_DEV_DEFAULTS.ruc;
        $("#sunat-cred-user").value = SUNAT_DEV_DEFAULTS.sol_user;
        $("#sunat-cred-pass").value = SUNAT_DEV_DEFAULTS.sol_password;
        toast("Valores oficiales SUNAT Beta cargados en el formulario");
      };
    }
    const bindPemFile = (inputSel, targetSel, headerLabel) => {
      const inp = $(inputSel);
      if (!inp) return;
      inp.onchange = async () => {
        const f = inp.files?.[0];
        if (!f) return;
        const buf = await f.arrayBuffer();
        const textSample = new TextDecoder("utf-8", { fatal: false }).decode(buf);
        const out = $(targetSel);
        if (textSample.includes("-----BEGIN")) {
          out.value = textSample.trim();
        } else {
          out.value = `-----BEGIN ${headerLabel}-----\n${arrayBufferToBase64Lines(buf)}\n-----END ${headerLabel}-----`;
        }
        toast(`Archivo ${f.name} cargado correctamente`);
      };
    };
    bindPemFile("#sunat-cert-file", "#sunat-cred-cert", "CERTIFICATE");
    bindPemFile("#sunat-key-file", "#sunat-cred-key", "PRIVATE KEY");
    return;
  }
  const selector=`<label class="field"><span>Modo de uso</span><select name="environment"><option value="test">Modo pruebas</option><option value="live">Tienda real (en vivo)</option></select></label>`;
  const fields=config.fields.map(([name,label])=>`<label class="field"><span>${label}</span><input type="password" name="${name}" autocomplete="new-password" maxlength="4096"><small>Si lo dejas vacío se mantiene lo que ya guardaste.</small></label>`).join("");
  const extraHint =
    provider === "culqi"
      ? '<p class="subtle">En Modo Pruebas usa tus llaves de <code>integ-panel.culqi.com</code> (empiezan con <code>pk_test_</code> y <code>sk_test_</code>). Si prefieres cobrar sin llaves API, usa <strong>Link de pago CulqiLink</strong> en «Configurar cobro».</p>'
      : '<p class="subtle">Opcional: el sistema ya valida formato, dígito verificador Módulo 11 y clientes guardados localmente sin requerir tokens externos.</p>';
  modal("Claves de conexión · "+config.title,`<p>Tus claves se guardan encriptadas con AES-256-GCM y nunca vuelven a mostrarse en pantalla.</p><div class="form-grid">${selector}${fields}</div>${extraHint}`,"Guardar claves",v=>{const {environment,...values}=v;return saved("integration-credentials",{provider,environment,values});});
}
const integrationGuides = {
  culqi: {
    title: "Cómo conectar Culqi (3 formas disponibles)",
    intro: "No necesitas programar si no quieres: elige la opción más práctica para tu negocio.",
    steps: [
      ["Opción 1 · Link de pago CulqiLink (Sin código ni llaves)", "Crea un enlace de cobro desde tu CulqiApp o CulqiPanel y pégalo aquí. Tus clientas pueden pagar por WhatsApp o web con tarjeta, Yape, Plin o PagoEfectivo."],
      ["Opción 2 · POS físico CulqiFull en tienda", "Cobra presencialmente con tarjeta o QR en tu terminal física registrando la venta en Punto de Venta como «Tarjeta / POS externo»."],
      ["Opción 3 · Pasarela web automática (Checkout + API v2)", "Ingresa gratis a integ-panel.culqi.com (Desarrollo > API Keys) para obtener tus llaves de prueba pk_test_ y sk_test_, o usa pk_live_/sk_live_ en tienda real."],
      ["Comprueba antes de vender en vivo", "Usa el botón «Probar conexión Culqi» para validar en vivo el servidor de Culqi o tu Link de pago sin hacer cobros reales."]
    ],
    note: "Tu llave privada (sk_) solo se guarda cifrada si eres propietario; nunca se comparte con el navegador ni por WhatsApp.",
    url: "https://docs.culqi.com/es/documentacion/pagos-online/llaves",
    link: "Ver documentación oficial de Culqi"
  },
  sunat: {
    title: "Conexión Directa a SUNAT (Sin PSE ni intermediarios)",
    intro: "FLEXQR construye el XML UBL 2.1, lo firma digitalmente con RSA-SHA256, lo comprime en ZIP y se comunica directo con los Web Services SOAP oficiales de SUNAT.",
    steps: [
      ["Pruebas para desarrolladores listas de fábrica", "Incluye preconfigurados los valores oficiales de SUNAT Beta: RUC 20000000001, Usuario SOL 20000000001MODDATOS, Clave MODDATOS, Certificado X.509 RSA-2048 y endpoint directo e-beta.sunat.gob.pe."],
      ["Firma digital propia en el borde (Zero PSE)", "Cada Boleta (B001) y Factura (F001) se firma con XMLDSig RSA-SHA256 nativo y recibe el archivo CDR oficial (Código 0) directo de SUNAT sin pagar comisiones a terceros."],
      ["Paso a Producción Directa (Tienda en vivo)", "Solicita gratis tu Certificado Digital Tributario (CDT) en SUNAT Operaciones en Línea, crea un Usuario SOL secundario con permiso SEE Contribuyente y cárgalos en «Claves SOL y Certificado PEM»."],
      ["Verificación en tiempo real sin afectar tu caja", "Usa «Probar API directa SUNAT» para enviar una Factura F001 y una Boleta B001 reales al servidor de SUNAT y descargar tanto el XML firmado como la constancia CDR."]
    ],
    note: "No dependes de ningún proveedor PSE u OSE externo: la comunicación viaja directamente entre tu sistema FLEXQR y los servidores oficiales de SUNAT.",
    url: "https://cpe.sunat.gob.pe/informacion_general/certificados_digitales",
    link: "Certificado Digital Tributario Gratuito SUNAT"
  },
  reniec: {
    title: "Búsqueda rápida de nombres por DNI",
    intro: "Al escribir un DNI de 8 dígitos en una venta o cliente, el nombre se llena solo.",
    steps: [
      ["Listo para probar", "Puedes probar ahora mismo con los DNI de ejemplo 45678901, 72345678, 10000001 o 40000001."],
      ["Para consultar cualquier DNI real", "Obtén tu clave de consultas en Apis.net.pe (Decolecta), ApisPeru o Factiliza."],
      ["Pega tu clave", "Pulsa Configurar claves en RENIEC, elige Tienda real y pega tu Token."]
    ],
    note: "Recuerda: para boletas desde S/ 700.00 SUNAT pide colocar el DNI del cliente.",
    url: "https://www.gob.pe/13543-solicitar-acceso-al-servicio-de-verificacion-de-identidad-de-personas-en-reniec",
    link: "Más información"
  },
  ruc: {
    title: "Búsqueda automática de empresas por RUC",
    intro: "Al ingresar un RUC de 11 dígitos se valida el número y se llena la razón social y dirección.",
    steps: [
      ["Revisión automática", "El sistema verifica al instante que el RUC tenga el formato correcto de 11 dígitos antes de facturar."],
      ["RUCs de ejemplo para probar", "Prueba con 20000000001, 20100070970, 20508565934 o 20601234565."],
      ["Para consultar cualquier empresa real", "Guarda tu clave de consultas (Apis.net.pe / Decolecta o ApisPeru) en Tienda real."]
    ],
    note: "Para emitir Facturas (F001) siempre se necesita un RUC válido de 11 dígitos.",
    url: "https://www.datosabiertos.gob.pe/dataset/padr%C3%B3n-ruc-superintendencia-nacional-de-aduanas-y-de-administraci%C3%B3n-tributaria-sunat-52",
    link: "Ver padrón RUC público"
  }
};
const SETTINGS_VIDEO_TUTORIALS = [
  {
    id: "sunat_clave_sol",
    provider: "sunat",
    step: "Paso 1 · Clave SOL",
    badge: "Oficial SUNAT",
    badgeClass: "stock-green",
    title: "Obtén o recupera tu Clave SOL desde tu celular",
    channel: "Canal Oficial SUNAT Perú",
    youtubeId: "XG9a8EdxMow",
    summary: "Aprende en menos de 2 minutos a generar o recuperar tu Clave SOL con la App Personas de SUNAT usando la cámara de tu teléfono, sin ir a una oficina.",
    easySteps: [
      "Instala gratis la aplicación oficial «App Personas SUNAT» en tu celular y escribe tu DNI.",
      "Toca «Genera tu Clave SOL», valida tu identidad con la cámara y confirma tu correo y celular.",
      "Crea tu contraseña y anótala: con ella entrarás al portal de SUNAT para activar tus boletas y facturas."
    ],
    ctaLabel: "Ir a datos tributarios del negocio",
    ctaAction: "tax-config-modal",
  },
  {
    id: "sunat_cdt_oficial",
    provider: "sunat",
    step: "Paso 2 · Firma gratuita SUNAT",
    badge: "Oficial SUNAT",
    badgeClass: "stock-green",
    title: "Datos oficiales sobre el Certificado Digital Tributario gratuito",
    channel: "Canal Oficial SUNAT Perú",
    youtubeId: "c9UR_hyIgo0",
    summary: "Video oficial de SUNAT donde explica en lenguaje claro cómo obtener gratis por 3 años tu firma digital propia sin pagar mensualidades a intermediarios.",
    easySteps: [
      "SUNAT entrega sin costo el Certificado Digital Tributario (CDT) a negocios con RUC activo y domicilio habido.",
      "Sirve como tu firma digital legal para validar cada Boleta (B001) y Factura (F001) durante 3 años.",
      "Al usarlo en FLEXQR te conectas directo a SUNAT sin depender ni pagar a proveedores PSE externos."
    ],
    ctaLabel: "Ver video de cómo descargarlo paso a paso",
    nextVideoId: "sunat_cdt_descarga",
  },
  {
    id: "sunat_cdt_descarga",
    provider: "sunat",
    step: "Paso 3 · Solicitar y bajar CDT",
    badge: "Lenguaje sencillo",
    badgeClass: "",
    title: "Cómo pedir y descargar gratis tu Certificado Digital en SUNAT",
    channel: "Excel Negocios Perú · Guía práctica",
    youtubeId: "8hByHdhIh1w",
    summary: "Muestra en pantalla cada clic dentro de SUNAT Operaciones en Línea para solicitar el certificado gratuito y descargarlo desde tu Buzón SOL.",
    easySteps: [
      "Entra a sunat.gob.pe > Operaciones en Línea (SOL) > Mis Trámites y Consultas con tu RUC y Clave SOL.",
      "Sigue la ruta Empresas > Comprobantes de Pago > Certificado Digital Tributario > Solicitar Certificado.",
      "Abre tu Buzón Electrónico SOL arriba a la derecha, crea una contraseña segura y descarga tu archivo."
    ],
    ctaLabel: "Abrir formulario de Certificado en FLEXQR",
    ctaAction: "credentials",
    ctaProvider: "sunat",
  },
  {
    id: "sunat_usuario_secundario",
    provider: "sunat",
    step: "Paso 4 · Usuario Secundario SOL",
    badge: "Paso a paso fácil",
    badgeClass: "",
    title: "Cómo crear tu Usuario Secundario Clave SOL para facturar",
    channel: "Guía Práctica de Facturación Perú",
    youtubeId: "1eGWoiGaTUk",
    altOfficialUrl: "https://www.youtube.com/watch?v=t8HX2Vluznc",
    altOfficialLabel: "Ver también guía de entidad pública APN Perú ↗",
    summary: "Por seguridad nunca uses tu clave principal: aprende en 2 minutos a crear un usuario secundario exclusivo para enviar tus comprobantes automáticos.",
    easySteps: [
      "Dentro del portal de SUNAT haz clic arriba a la derecha sobre el nombre de tu empresa y elige «Administración de usuarios secundarios».",
      "Pulsa «Crear Usuario», ingresa un DNI, escribe un nombre corto (ej. FACTURADOR1) y su contraseña.",
      "Marca los permisos de Comprobantes de Pago / Envío de Documentos Electrónicos, guarda y escríbelo en FLEXQR."
    ],
    ctaLabel: "Guardar mi Usuario SOL en FLEXQR",
    ctaAction: "credentials",
    ctaProvider: "sunat",
  },
  {
    id: "sunat_convertir_certificado",
    provider: "sunat",
    step: "Paso 5 · Preparar archivo .cer / .pem",
    badge: "Explicado sin código",
    badgeClass: "",
    title: "Cómo transformar tu certificado .p12 / .pfx de SUNAT a .cer / .pem",
    channel: "Quipu8 Training · Paso a paso visual",
    youtubeId: "kDAcB6gMchg",
    summary: "SUNAT entrega un archivo .p12 con clave: mira cómo exportarlo visualmente a certificado (.cer/.pem) y llave (.key/.pem) para cargarlo en 2 clics.",
    easySteps: [
      "Ten a la mano el archivo .p12 o .pfx que bajaste de SUNAT y la contraseña que creaste al descargarlo.",
      "Sigue los pasos visuales del video para obtener el archivo de Certificado (.cer o .pem) y la Llave privada sin clave (.key o .pem).",
      "En FLEXQR entra a «Claves SOL y Certificado PEM» y súbelos con los botones «Cargar .cer / .pem» y «Cargar .key / .pem»."
    ],
    ctaLabel: "Subir mi Certificado a FLEXQR",
    ctaAction: "credentials",
    ctaProvider: "sunat",
  },
  {
    id: "culqi_link_panel",
    provider: "culqi",
    step: "Paso 6 · Cobros con Tarjeta, Yape y Plin",
    badge: "Oficial Culqi",
    badgeClass: "stock-green",
    title: "Cómo crear tu Link de cobro en CulqiPanel sin programar",
    channel: "Canal Oficial Culqi Perú",
    youtubeId: "0U7uoXweKJQ",
    altVideoId: "343YKrj6mBE",
    altVideoLabel: "Ver cómo crearlo desde el celular (CulqiApp)",
    summary: "Tutorial oficial de Culqi para emprendedores: crea en 1 minuto tu enlace de pago para aceptar tarjetas, Yape y Plin sin conocimientos técnicos.",
    easySteps: [
      "Ingresa a tu cuenta en CulqiPanel desde tu computadora o celular y entra a «Mis links de cobro».",
      "Pulsa «Crear nuevo link», elige moneda Soles, activa Yape, Plin y Tarjetas, y copia tu enlace.",
      "En FLEXQR abre «Configurar forma de cobro», elige «Link de pago CulqiLink» y pega el enlace."
    ],
    ctaLabel: "Configurar mi cobro Culqi",
    ctaAction: "culqi-config-modal",
  },
  {
    id: "culqi_link_app",
    provider: "culqi",
    step: "Extra · Cobrar desde el celular",
    badge: "Oficial Culqi",
    badgeClass: "stock-green",
    title: "Crea y comparte Links de cobro desde CulqiApp",
    channel: "Canal Oficial Culqi Perú",
    youtubeId: "343YKrj6mBE",
    summary: "Guía oficial en video de Culqi para generar y enviar enlaces de cobro por WhatsApp directamente desde la aplicación móvil CulqiApp.",
    easySteps: [
      "Abre CulqiApp en tu celular e ingresa a la opción «Links de cobro».",
      "Crea un link abierto o con monto fijo y cópialo en el portapapeles.",
      "Pégalo en FLEXQR dentro de «Configurar forma de cobro» para tenerlo integrado en tu tienda."
    ],
    ctaLabel: "Pegar mi Link en FLEXQR",
    ctaAction: "culqi-config-modal",
  },
];

function videoTutorialModal(tutorialId) {
  const tut = SETTINGS_VIDEO_TUTORIALS.find((t) => t.id === tutorialId) || SETTINGS_VIDEO_TUTORIALS[0];
  if (!tut) return;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(tut.youtubeId)}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(tut.youtubeId)}?rel=0`;
  const stepsHtml = tut.easySteps
    .map(
      (s, idx) =>
        `<li><span class="guide-number" aria-hidden="true">${idx + 1}</span><p>${esc(s)}</p></li>`,
    )
    .join("");
  const canRunOwnerAction =
    tut.ctaAction === "credentials"
      ? state.remote && state.user.role === "owner" && state.credentials?.available
      : tut.ctaAction === "tax-config-modal"
        ? !state.remote || state.user.role === "owner"
        : true;
  const primaryActionBtn = tut.nextVideoId
    ? `<button type="button" class="button primary" data-video-tutorial="${esc(tut.nextVideoId)}">${icon("play", 13)} ${esc(tut.ctaLabel)}</button>`
    : tut.ctaAction && canRunOwnerAction
      ? `<button type="button" class="button primary" data-action="${esc(tut.ctaAction)}" ${tut.ctaProvider ? `data-provider="${esc(tut.ctaProvider)}"` : ""}>${esc(tut.ctaLabel)}</button>`
      : "";
  const extraVideoBtn = tut.altVideoId
    ? `<button type="button" class="button" data-video-tutorial="${esc(tut.altVideoId)}">${icon("play", 13)} ${esc(tut.altVideoLabel)}</button>`
    : "";
  const extraLinkBtn = tut.altOfficialUrl
    ? `<a class="button" href="${esc(tut.altOfficialUrl)}" target="_blank" rel="noopener noreferrer">${esc(tut.altOfficialLabel)}</a>`
    : "";

  modal(
    `${tut.step} · ${tut.title}`,
    `<div class="video-tutorial-dialog">
      <div class="video-tutorial-meta">
        <span class="badge ${tut.badgeClass || ""}">${esc(tut.badge)}</span>
        <span class="subtle">Fuente: <strong>${esc(tut.channel)}</strong></span>
      </div>
      <p class="video-tutorial-lead">${esc(tut.summary)}</p>
      <div class="video-embed-frame">
        <iframe
          src="${esc(embedUrl)}"
          title="${esc(tut.title)}"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
      </div>
      <div class="video-easy-box">
        <strong>${icon("check", 14)} Resumen fácil en 3 pasos (sin tecnicismos)</strong>
        <ol class="video-easy-steps">${stepsHtml}</ol>
      </div>
      <div class="guide-actions">
        ${primaryActionBtn}
        ${extraVideoBtn}
        ${extraLinkBtn}
        <a class="button" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">Abrir en YouTube ↗</a>
      </div>
    </div>`,
  );
}

function integrationGuide(provider) {
  const guide=integrationGuides[provider]; if(!guide) return;
  const steps=guide.steps.map(([title,description],i)=>`<li><span class="guide-number" aria-hidden="true">${i+1}</span><div><h3>${esc(title)}</h3><p>${esc(description)}</p></div></li>`).join("");
  const relatedVideos = SETTINGS_VIDEO_TUTORIALS.filter((v) => v.provider === provider).slice(0, 4);
  const videosBlock = relatedVideos.length
    ? `<div class="guide-videos-box"><strong>${icon("video", 14)} Videotutoriales oficiales y prácticos:</strong><div class="guide-videos-pills">${relatedVideos
        .map(
          (v) =>
            `<button type="button" class="button small" data-video-tutorial="${esc(v.id)}">${icon("play", 11)} ${esc(v.step)}: ${esc(v.badge)}</button>`,
        )
        .join("")}</div></div>`
    : "";
  const action=state.remote && state.user.role === "owner" ? `<button type="button" class="button primary" data-action="guide-credentials" data-provider="${esc(provider)}">Configurar claves</button>` : "";
  modal(guide.title, `<div class="integration-guide"><p class="guide-intro">${esc(guide.intro)}</p><ol class="guide-steps">${steps}</ol>${videosBlock}<div class="guide-note">${esc(guide.note)}</div><div class="guide-actions">${action}<a class="button" href="${esc(guide.url)}" target="_blank" rel="noopener noreferrer">${esc(guide.link)} ↗</a></div></div>`);
}
function settingsView() {
  const cloud = state.integrations?.cloudflare;
  const tc = state.taxConfig || {};
  const culqi = state.integrations?.culqi || {};
  const isOwner = !state.remote || state.user.role === "owner";
  const defaultLoc = (state.locations || []).find((l) => l.is_default) || (state.locations || [])[0];
  const canCredentials = state.remote && isOwner && state.credentials?.available;
  const culqiMethod = culqi.method || (culqi.connected ? "checkout_api" : "none");
  const culqiBadgeClass = culqi.connected ? "stock-green" : culqiMethod === "none" ? "gray" : "orange";
  const culqiBadgeText =
    culqi.status_badge ||
    (culqi.connected ? "Listo" : "Sin configurar");
  const webPayStatus =
    culqiMethod === "culqilink" && culqi.web_checkout_ready
      ? "Link de pago Culqi"
      : culqi.web_checkout_ready
        ? "Culqi Checkout / API"
        : culqiMethod === "pos_culqifull"
          ? "POS físico + WhatsApp web"
          : "Por WhatsApp";
  const culqiMethods = [
    ["culqilink", "Link de pago (CulqiLink)", "Sin programar · tarjeta, Yape, Plin y PagoEfectivo por enlace"],
    ["pos_culqifull", "POS físico en tienda (CulqiFull)", "Cobra con terminal en boutique y coordina web por WhatsApp"],
    ["checkout_api", "Pasarela en tu web (Checkout + API)", "Cobros directos dentro de la web con llaves pk_ / sk_"],
  ];

  return (
    head("Configuración", "Tu tienda, cómo cobras con Culqi y boletas electrónicas en un solo lugar.") +
    `<div class="settings-stack">
      <section class="settings-section">
        <div class="settings-section-head">
          <div>
            <h2>Tu tienda y equipo</h2>
            <p>${esc(tc.trade_name || state.company?.name || "Tu negocio")} · Soles (PEN) · Horario Lima</p>
          </div>
          <span class="badge stock-green">${state.remote ? "Nube activa" : "Modo local"}</span>
        </div>
        <div class="settings-list">
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Datos para boletas y facturas</strong>
              <span>${esc(tc.business_name || state.company?.name || "Tu negocio")} · RUC ${esc(tc.ruc || "20000000001")} · ${tc.tax_mode === "exonerated" ? "Exonerado (0%)" : "IGV 18% incluido"}</span>
            </div>
            <div class="settings-row-actions">
              ${isOwner
                ? `<button type="button" class="button small" data-action="tax-config-modal">Editar datos</button>`
                : `<span class="badge gray">Solo propietario</span>`}
            </div>
          </div>
          <div class="settings-row settings-row-industry">
            <div class="settings-row-main" style="width:100%;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;">
                <strong>Rubro del negocio y campos de producto</strong>
                <span class="badge ${industryUsesFashionSpecs() ? "stock-green" : "blue"}">
                  ${industryUsesFashionSpecs() ? "Colores y Tallas activos" : "Modo sin Colores ni Tallas (adaptado)"}
                </span>
              </div>
              <span style="display:block;margin:4px 0 10px;">
                En <strong>Boutique / Moda</strong> y <strong>Tienda / Retail</strong> se muestra el apartado de <strong>Colores y Tallas</strong>. Si tu negocio es <strong>Farmacia / Botica</strong>, <strong>Clínica</strong> o <strong>Restaurante</strong>, FLEXQR oculta automáticamente Color y Talla para registrar productos más rápido.
              </span>
              <div class="settings-industry-chips" role="group" aria-label="Elegir rubro de la empresa">
                ${COMPANY_INDUSTRIES.map((ind) => {
                  const activeInd = currentCompanyIndustry() === ind.id;
                  return `<button type="button" class="settings-industry-chip ${activeInd ? "is-active" : ""}" data-set-industry="${ind.id}" ${state.remote && !isOwner ? "disabled" : ""}>${icon(ind.icon, 15)}<span>${esc(ind.label)}</span></button>`;
                }).join("")}
              </div>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Ubicación del negocio y Zona GPS (OpenStreetMap)</strong>
              <span>${(() => {
                const withGps = (state.locations || []).filter((l) => l.active && l.lat !== null && l.lat !== undefined && l.lng !== null && l.lng !== undefined);
                return withGps.length
                  ? `${withGps.length} ${(withGps.length === 1 ? "sede delimitada" : "sedes delimitadas")} en mapa · Radio activo (${withGps.map((l) => `${esc(l.name)}: ${l.geofence_radius_m || 150}m`).join(", ")})`
                  : "Busca tu dirección en OpenStreetMap o usa tu GPS para delimitar qué sede es y en cuántos metros funcionará.";
              })()}</span>
            </div>
            <div class="settings-row-actions">
              <button type="button" class="button small primary" data-action="business-geo-config">${icon("building", 14)} Delimitar zona en mapa</button>
              <button type="button" class="button small" data-nav="locations">Ver sedes</button>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Detector Anti-Estafas Yape / Plin / BBVA / Interbank (APK Dueño)</strong>
              <span>Recibe pagos verídicos en la PC y celular de tus colaboradores con voz corta, horario laboral privado y bloqueo anti-doble uso por sede.</span>
            </div>
            <div class="settings-row-actions">
              ${isOwner
                ? `<button type="button" class="button small primary" data-action="payment-verifier-config">${icon("bell", 14)} Configurar APK y Horario</button>`
                : `<span class="badge gray">Exclusivo del dueño</span>`}
            </div>
          </div>
          ${cloud ? `
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Catálogo sincronizado con la web</strong>
              <span>${cloud.catalog_products} productos y ${cloud.image_references} fotos conectados automáticamente · Cobros web: ${esc(webPayStatus)}</span>
            </div>
            <div class="settings-row-actions">
              <span class="badge stock-green">${cloud.web_connected ? "Sincronizada" : "Pendiente"}</span>
            </div>
          </div>` : ""}
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Personas con acceso (Google)</strong>
              <span>${state.remote ? "Tú decides qué cuentas de Gmail pueden entrar y su rol." : "Trabajando solo en este equipo."}</span>
            </div>
            <div class="settings-row-actions">
              ${isOwner && state.remote
                ? `<button type="button" class="button small" data-action="manage-users">Gestionar equipo</button>`
                : `<span class="badge gray">Solo propietario</span>`}
            </div>
          </div>
        </div>
      </section>

      <section class="settings-section">
        <div class="settings-section-head">
          <div>
            <h2>Cobros con Culqi (tienda y web)</h2>
            <p>${esc(culqi.reason || "Elige la forma más sencilla para tu boutique: Link de pago sin código, POS físico o pasarela web.")}</p>
          </div>
          <span class="badge ${culqiBadgeClass}">${esc(culqiBadgeText)}</span>
        </div>
        <div class="culqi-mode-list" role="group" aria-label="Formas disponibles para conectar Culqi">
          ${culqiMethods.map(([id, label, desc]) => `
            <button type="button" class="culqi-mode-item ${culqiMethod === id ? "is-selected" : ""}" data-action="culqi-config-modal" data-culqi-method="${id}">
              <div>
                <strong>${esc(label)}</strong>
                <span>${esc(desc)}</span>
              </div>
              <span class="badge ${culqiMethod === id ? "stock-green" : "gray"}">${culqiMethod === id ? "Elegida" : "Elegir"}</span>
            </button>
          `).join("")}
        </div>
        ${culqi.payment_link ? `
        <div class="settings-link-preview">
          <span>Link de pago activo:</span>
          <a href="${esc(culqi.payment_link)}" target="_blank" rel="noopener noreferrer">${esc(culqi.payment_link)} ↗</a>
          <button type="button" class="button small" data-action="culqi-copy-link" data-link="${esc(culqi.payment_link)}">Copiar</button>
        </div>` : ""}
        <div class="settings-actions-bar">
          <button type="button" class="button primary" data-action="test-culqi">Probar conexión Culqi</button>
          <button type="button" class="button" data-action="culqi-config-modal">Configurar forma de cobro</button>
          ${isOwner && state.remote ? `<button type="button" class="button" data-action="credentials" data-provider="culqi" ${canCredentials ? "" : "disabled"}>Llaves API (pk_ / sk_)</button>` : ""}
          <button type="button" class="button text small" data-action="integration-guide" data-provider="culqi">Cómo elegir ↗</button>
        </div>
      </section>

      <section class="settings-section">
        ${(() => {
          const sunat = state.integrations?.sunat || {};
          const isLive = tc.environment === "live";
          const isDirect = sunat.connection_mode !== "external_pse" && !tc.pse_url;
          const liveDirectReady = Boolean(sunat.live_direct_ready);
          const sunatBadgeClass = !isLive
            ? "stock-green"
            : (isDirect ? (liveDirectReady ? "stock-green" : "orange") : "stock-green");
          const sunatBadgeText = !isLive
            ? "Conexión directa Beta lista"
            : (isDirect
                ? (liveDirectReady ? "Producción directa activa" : "Falta Certificado / SOL en vivo")
                : "Modo PSE secundario");
          const activeEndpoint = isLive
            ? (sunat.endpoint_live || SUNAT_DEV_DEFAULTS.endpoint_live)
            : (sunat.endpoint_beta || SUNAT_DEV_DEFAULTS.endpoint_beta);
          return `
        <div class="settings-section-head">
          <div>
            <h2>Facturación Electrónica Directa SUNAT (Sin PSE externo)</h2>
            <p>Motor propio UBL 2.1 + Firma Digital XMLDSig RSA-SHA256 + Web Service SOAP directo a SUNAT, sin intermediarios.</p>
          </div>
          <span class="badge ${sunatBadgeClass}">${esc(sunatBadgeText)}</span>
        </div>
        <div class="sunat-direct-grid">
          <div class="sunat-direct-card">
            <div class="sunat-direct-card-top">
              <strong>${icon("landmark", 15)} Canal de transmisión</strong>
              <span class="badge ${isDirect ? "stock-green" : "gray"}">${isDirect ? "100% Directo SUNAT" : "PSE opcional"}</span>
            </div>
            <p>${isDirect ? "SEE del Contribuyente propio · Cero dependencia de PSE/OSE externos." : "Usando URL PSE opcional configurada."}</p>
            <code>${esc(activeEndpoint)}</code>
          </div>
          <div class="sunat-direct-card">
            <div class="sunat-direct-card-top">
              <strong>${icon("spark", 15)} Valores Desarrollador / Beta</strong>
              <span class="badge stock-green">Preconfigurados</span>
            </div>
            <p>RUC <code>20000000001</code> · Usuario <code>20000000001MODDATOS</code> · Clave <code>MODDATOS</code></p>
            <small>Certificado X.509 RSA-2048 autogenerado listo para pruebas reales.</small>
          </div>
          <div class="sunat-direct-card">
            <div class="sunat-direct-card-top">
              <strong>${icon("receipt", 15)} Series, RUC e IGV activos</strong>
              <span class="badge ${tc.doc_mode === "nv_only" ? "gray" : "stock-green"}">${tc.doc_mode === "nv_only" ? "Notas internas" : "F001 y B001"}</span>
            </div>
            <p>RUC <code>${esc(tc.ruc || "20000000001")}</code> · ${tc.tax_mode === "exonerated" ? "Exonerado (0%)" : "Gravado IGV (18%)"}</p>
            <small>Envío ${tc.auto_send_sunat !== false ? "automático a SUNAT al cobrar" : "manual desde Ventas"}.</small>
          </div>
          <div class="sunat-direct-card">
            <div class="sunat-direct-card-top">
              <strong>${icon("lock", 15)} Producción directa en vivo</strong>
              <span class="badge ${liveDirectReady ? "stock-green" : "gray"}">${liveDirectReady ? "Lista para vivo" : "Opcional al pasar a vivo"}</span>
            </div>
            <p>Clave SOL: <strong>${sunat.live_sol_configured ? "Guardada" : "Pendiente"}</strong> · Certificado PEM: <strong>${sunat.live_cert_configured ? "Cargado" : "Pendiente"}</strong></p>
            <small>Usa tu Certificado Digital Tributario gratuito de SUNAT (.cer/.pem + .key).</small>
          </div>
        </div>
        <div class="settings-actions-bar" style="margin-bottom:14px">
          <button type="button" class="button primary" data-action="test-sunat-beta">${icon("rocket", 14)} Probar API directa SUNAT</button>
          <button type="button" class="button" data-action="test-sunat-both">${icon("check", 14)} Probar Factura + Boleta (1 clic)</button>
          ${isOwner ? `<button type="button" class="button" data-action="tax-config-modal">Datos del emisor e IGV</button>` : ""}
          ${canCredentials ? `<button type="button" class="button" data-action="credentials" data-provider="sunat">Claves SOL y Certificado PEM</button>` : ""}
          <button type="button" class="button text small" data-action="integration-guide" data-provider="sunat">Arquitectura directa sin terceros ↗</button>
        </div>`;
        })()}
        <div class="settings-list">
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Validación y autocompletado por DNI (8 dígitos)</strong>
              <span>${state.integrations?.reniec?.live_token_configured ? "Token externo conectado + Cartera local" : "Autónomo sin terceros: valida formato, busca en tu cartera local e incluye fixtures de prueba (ej. 45678901)"}</span>
            </div>
            <div class="settings-row-actions">
              <button type="button" class="button small" data-action="test-lookup" data-doc-type="DNI">Probar DNI</button>
              ${canCredentials ? `<button type="button" class="button small" data-action="credentials" data-provider="reniec">Token opcional</button>` : ""}
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-main">
              <strong>Validación Módulo 11 SUNAT y autocompletado por RUC (11 dígitos)</strong>
              <span>${state.integrations?.ruc?.live_token_configured ? "Token externo conectado + Módulo 11 propio" : "Autónomo sin terceros: algoritmo oficial Módulo 11 SUNAT + cartera local + RUCs de prueba (ej. 20100070970)"}</span>
            </div>
            <div class="settings-row-actions">
              <button type="button" class="button small" data-action="test-lookup" data-doc-type="RUC">Probar RUC</button>
              ${canCredentials ? `<button type="button" class="button small" data-action="credentials" data-provider="ruc">Token opcional</button>` : ""}
            </div>
          </div>
        </div>
      </section>

      <section class="settings-section" id="settings-video-academy">
        <div class="settings-section-head">
          <div>
            <h2>Videotutoriales paso a paso · Configúralo tú mismo</h2>
            <p>Videos oficiales de SUNAT, Culqi Perú y guías prácticas en lenguaje claro (sin tecnicismos) para dejar todo listo sin depender de terceros.</p>
          </div>
          <span class="badge stock-green">6 guías en video</span>
        </div>
        <div class="tutorial-video-grid">
          ${SETTINGS_VIDEO_TUTORIALS.slice(0, 6)
            .map(
              (tut) => `
            <article class="tutorial-video-card">
              <button type="button" class="tutorial-thumb-btn" data-video-tutorial="${esc(tut.id)}" aria-label="Reproducir tutorial: ${esc(tut.title)}">
                <img src="https://i.ytimg.com/vi/${esc(tut.youtubeId)}/hqdefault.jpg" alt="${esc(tut.title)}" loading="lazy">
                <span class="tutorial-play-pill">${icon("play", 15)} Ver video</span>
                <span class="tutorial-step-chip">${esc(tut.step)}</span>
              </button>
              <div class="tutorial-card-body">
                <div class="tutorial-card-badges">
                  <span class="badge ${tut.badgeClass || ""}">${esc(tut.badge)}</span>
                  <small>${esc(tut.channel)}</small>
                </div>
                <h3>${esc(tut.title)}</h3>
                <p>${esc(tut.summary)}</p>
                <div class="tutorial-card-actions">
                  <button type="button" class="button small primary" data-video-tutorial="${esc(tut.id)}">${icon("play", 12)} Reproducir aquí</button>
                  <a class="button small" href="https://www.youtube.com/watch?v=${encodeURIComponent(tut.youtubeId)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
                </div>
              </div>
            </article>`,
            )
            .join("")}
        </div>
      </section>

      <footer class="settings-footer-links">
        ${state.remote ? `<a href="/privacidad" target="_blank" rel="noopener">Privacidad de tus datos ↗</a>` : ""}
        <a href="/docs/04-CULQI.md" target="_blank" rel="noopener">Detalles técnicos Culqi ↗</a>
        <a href="/docs/12-AUDITORIA-RENIEC-SUNAT.md" target="_blank" rel="noopener">Detalles SUNAT y RENIEC ↗</a>
      </footer>
    </div>`
  );
}
function usersView() {
  const q = state.search.toLowerCase(),
    rows = state.users.filter((u) =>
      [u.name, u.email, roleNames[u.role] || ""].some((v) =>
        String(v).toLowerCase().includes(q),
      ),
    );
  return (
    head(
      "Usuarios y permisos",
      "Solo los Gmail registrados y activos pueden acceder al panel.",
      btn("Registrar Gmail", "user-new", "primary", "plus"),
    ) +
    `<section class="card"><div class="toolbar">${searchControl("Buscar usuario, Gmail o rol…")}<span class="count">${rows.length} usuarios</span></div><div class="table-wrap"><table><thead><tr><th>Persona</th><th>Gmail</th><th>Rol</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map((u) => {
      const isIrrev = Boolean(u.irrevocable || String(u.email || "").toLowerCase() === "fabrizziopelaez91@gmail.com");
      const canEditRow = !isIrrev || Boolean(state.user?.is_super_admin);
      return `<tr><td><strong>${esc(u.name)}</strong>${u.id === state.user.id ? '<span class="badge gray">Tú</span>' : ""}</td><td>${esc(u.email)}</td><td>${isIrrev ? `<span class="badge blue">${u.role === "owner" ? "Propietario · " : ""}Soporte FLEXQR · Irrevocable</span>` : esc(roleNames[u.role] || u.role)}</td><td><span class="badge ${u.active ? "" : "gray"}">${u.active ? "Activo" : "Desactivado"}</span></td><td>${canEditRow ? `<button class="button small" data-user-edit="${esc(u.id)}">Editar</button>` : `<span class="subtle" style="font-size:12px;">Protegido</span>`}</td></tr>`;
    }).join("")}</tbody></table></div></section><section class="role-summary"><p><strong>Propietario:</strong> todas las secciones, usuarios y auditoría.</p><p><strong>Soporte:</strong> todo salvo usuarios y credenciales.</p><p><strong>Cajero:</strong> ventas y punto de venta.</p><p><strong>Inventario:</strong> productos, fotografías y existencias.</p></section>`
  );
}
async function loadAppointments() {
  if (!state.remote) return;
  try {
    const res = await api("appointments");
    state.appointments = Array.isArray(res?.appointments) ? res.appointments : [];
    state.appointmentsLoaded = true;
    state.pendingAppointmentsCount = state.appointments.filter((a) => (a.status || "pending") === "pending").length;
    const navAppt = document.querySelector('.nav-item[data-nav="appointments"]');
    if (navAppt) {
      let badge = navAppt.querySelector(".nav-badge");
      if (state.user?.is_super_admin && state.pendingAppointmentsCount > 0) {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "nav-badge is-alert";
          navAppt.appendChild(badge);
        }
        badge.textContent = String(state.pendingAppointmentsCount);
      } else if (badge) {
        badge.remove();
      }
    }
    if (state.route === "appointments") renderContent(true);
  } catch (err) {
    toast(err.message);
  }
}
function appointmentsView() {
  const list = state.appointments || [];
  const q = state.search.toLowerCase();
  const rows = list.filter((a) =>
    [a.contact_name, a.business_name, a.whatsapp, a.code, a.industry].some((v) =>
      String(v || "").toLowerCase().includes(q),
    ),
  );
  return (
    head(
      "Agenda de Citas (/citas)",
      "Solicitudes comerciales y asesorías agendadas desde el formulario público.",
      `<a class="button small" href="/citas" target="_blank" rel="noopener">Abrir /citas ↗</a>`,
    ) +
    `<section class="card"><div class="toolbar">${searchControl("Buscar cliente, negocio o WhatsApp…")}<span class="count">${rows.length} citas</span></div>${
      rows.length
        ? `<div class="table-wrap"><table><thead><tr><th>Código</th><th>Contacto y Negocio</th><th>Fecha y Hora (Perú)</th><th>Presupuesto / Modalidad</th><th>Estado</th></tr></thead><tbody>${rows
            .map((a) => {
              const waDigits = String(a.whatsapp || "").replace(/\D/g, "");
              const waLink = waDigits ? `https://wa.me/${waDigits.startsWith("51") ? waDigits : "51" + waDigits}` : "";
              const st = a.status || "pending";
              return `<tr>
                <td><strong>${esc(a.code)}</strong></td>
                <td><strong>${esc(a.contact_name)}</strong>${a.business_name ? `<div class="date-small">${esc(a.business_name)} · ${esc(a.industry || "")}</div>` : ""}<div class="date-small">${esc(a.whatsapp)}${waLink ? ` · <a href="${esc(waLink)}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>` : ""}</div></td>
                <td><strong>${esc(a.appointment_date)}</strong><div class="date-small">${esc(a.appointment_time)} h</div></td>
                <td><strong>S/ ${esc(String(a.budget_pen || 650))}</strong><div class="date-small">${esc(a.modality || "")}</div></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <span class="badge ${st === "attended" ? "stock-green" : st === "cancelled" ? "gray" : "orange"}">${st === "attended" ? "Atendida" : st === "cancelled" ? "Cancelada" : "Pendiente"}</span>
                    <button type="button" class="button small" data-appt-status="attended" data-appt-id="${esc(a.id)}" ${st === "attended" ? "disabled" : ""}>Atendida</button>
                    <button type="button" class="button small" data-appt-status="cancelled" data-appt-id="${esc(a.id)}" ${st === "cancelled" ? "disabled" : ""}>Cancelar</button>
                  </div>
                </td>
              </tr>`;
            })
            .join("")}</tbody></table></div>`
        : empty(state.appointmentsLoaded ? "Sin citas registradas" : "Cargando agenda de citas…", "Las reservas enviadas desde /citas aparecerán aquí automáticamente.")
    }</section>`
  );
}
function blindCloseCashModal() {
  if (!state.cash?.current) {
    toast("No hay una sesión de caja abierta en esta sede.");
    return;
  }
  modal(
    "Cierre ciego de caja",
    `<div class="notice"><strong>Modo seguro para cajero:</strong> Ingresa el efectivo físico total que contaste en gaveta. El propietario revisará la comparación en el Arqueo Z.</div><div class="form-grid" style="margin-top:10px;">${field("Efectivo físico contado (S/)", "counted", "number", "0.00", 'required min="0" step="0.01"')}<label class="field full"><span>Observación de turno (opcional)</span><input name="note" maxlength="200" placeholder="Ej. Cambio dejado en gaveta o novedades del turno"></label></div>`,
    "Confirmar cierre ciego",
    async (v) => {
      const countedCents = cents(v.counted);
      const res = await api("pos/blind-close", {
        location_id: state.activeLocationId,
        counted_cents: countedCents,
        note: v.note || "",
      });
      closeModal(true);
      await load();
      shell();
      toast(res?.message || "Cierre ciego registrado");
    },
  );
}
function userModal(id) {
  const u = id ? state.users.find((u) => u.id === id) : null,
    self = u?.id === state.user.id;
  modal(
    u ? "Editar usuario" : "Registrar Gmail",
    `<div class="form-grid">${field("Nombre", "name", "text", u?.name || "", 'required maxlength="100"')}${field("Cuenta Gmail", "email", "email", u?.email || "", `required maxlength="180" ${self ? "readonly" : ""}`)}<label class="field"><span>Rol</span><select name="role" ${self ? "disabled" : ""}>${Object.entries(
      roleNames,
    )
      .map(
        ([value, label]) =>
          `<option value="${value}" ${(u?.role || "cashier") === value ? "selected" : ""}>${label}</option>`,
      )
      .join(
        "",
      )}</select></label><label class="check-field"><input name="active" type="checkbox" ${!u || u.active ? "checked" : ""} ${self ? "disabled" : ""}> Cuenta activa</label></div><p class="subtle">${self ? "Tu propia cuenta conserva el acceso de propietario." : "Cambiar o desactivar una cuenta cerrará sus sesiones anteriores. El historial se conserva."}</p>`,
    "Guardar usuario",
    (v) =>
      saved("users", {
        ...(u ? { id: u.id, version: u.version } : {}),
        name: v.name,
        email: v.email,
        role: self ? "owner" : v.role,
        active: self ? true : v.active === "on",
      }),
  );
}
const COMPANY_INDUSTRIES = [
  { id: "boutique", label: "Boutique / Moda", icon: "dress" },
  { id: "restaurant", label: "Restaurante / Café", icon: "utensils" },
  { id: "clinic", label: "Clínica / Consultorio", icon: "tooth" },
  { id: "retail", label: "Tienda / Minimarket", icon: "shoe" },
  { id: "pharmacy", label: "Farmacia / Botica", icon: "pill" },
  { id: "services", label: "Servicios / General", icon: "wrench" },
];
const FASHION_SPECS_INDUSTRIES = new Set(["boutique", "retail"]);
function currentCompanyIndustry() {
  const localSaved = typeof localStorage !== "undefined" && !state.remote
    ? localStorage.getItem("flexqr-local-industry")
    : "";
  const raw = String(localSaved || state.company?.industry || "").trim().toLowerCase();
  if (!raw || raw === "general") return "boutique";
  return COMPANY_INDUSTRIES.some((i) => i.id === raw) ? raw : "boutique";
}
function industryUsesFashionSpecs(ind = currentCompanyIndustry()) {
  return FASHION_SPECS_INDUSTRIES.has(String(ind || "").toLowerCase());
}
const PRODUCT_COLOR_PALETTE = [
  { name: "Negro", hex: "#111827" },
  { name: "Blanco", hex: "#ffffff" },
  { name: "Marrón", hex: "#6b3e26" },
  { name: "Chocolate", hex: "#4a2c1d" },
  { name: "Camel", hex: "#92400e" },
  { name: "Esmeralda", hex: "#059669" },
  { name: "Rojo", hex: "#dc2626" },
  { name: "Vino", hex: "#7f1d1d" },
  { name: "Azul Noche", hex: "#1e3a8a" },
  { name: "Celeste", hex: "#38bdf8" },
  { name: "Perla", hex: "#f5efe6" },
  { name: "Dorado", hex: "#d97706" },
  { name: "Plateado", hex: "#94a3b8" },
  { name: "Rosa", hex: "#ec4899" },
  { name: "Lila", hex: "#9333ea" },
  { name: "Multicolor", hex: "conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)" },
];
const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "Standard", "Única"];
function resolveColorHex(colorName) {
  const c = String(colorName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  if (!c) return "#cbd5e1";
  const exact = PRODUCT_COLOR_PALETTE.find((x) => {
    const xn = x.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return c.includes(xn);
  });
  if (exact) return exact.hex;
  if (/azul|marino/.test(c)) return "#1d4ed8";
  if (/verde|oliva|menta/.test(c)) return "#16a34a";
  if (/beige|crema|arena|champ/.test(c)) return "#e7d8c1";
  if (/gris|plomo|plata/.test(c)) return "#94a3b8";
  if (/marron|cafe|chocolate|tabaco|canela|camel/.test(c)) return "#6b3e26";
  if (/fucsia|rosado|rosa/.test(c)) return "#ec4899";
  if (/morado|violeta|lila|uva/.test(c)) return "#7e22ce";
  if (/amarillo|mostaza/.test(c)) return "#eab308";
  if (/naranja|coral|terracota/.test(c)) return "#ea580c";
  if (/^#[0-9a-f]{3,6}$/i.test(c)) return c;
  return "#64748b";
}

const SAMPLE_PRODUCTS_BY_INDUSTRY = {
  boutique: [
    { name: "Vestido Gala Esmeralda", category: "Moda", price_soles: "249.00", quantity: "8", minimum_stock: "2" },
    { name: "Blusa Satén Perla", category: "Blusas", price_soles: "89.00", quantity: "12", minimum_stock: "3" },
    { name: "Pantalón Palazzo Negro", category: "Pantalones", price_soles: "129.00", quantity: "10", minimum_stock: "2" },
    { name: "Cartera Sobre Dorada", category: "Accesorios", price_soles: "79.00", quantity: "6", minimum_stock: "2" },
  ],
  restaurant: [
    { name: "Combo Parrillero Familiar", category: "Platos fuertes", price_soles: "65.00", quantity: "20", minimum_stock: "4" },
    { name: "Lomo Saltado Clásico", category: "Fondos", price_soles: "38.00", quantity: "25", minimum_stock: "5" },
    { name: "Limonada Frozen Jarra 1L", category: "Bebidas", price_soles: "18.00", quantity: "30", minimum_stock: "5" },
    { name: "Cheesecake de Maracuyá", category: "Postres", price_soles: "14.00", quantity: "12", minimum_stock: "3" },
  ],
  clinic: [
    { name: "Kit Blanqueamiento LED", category: "Odontología", price_soles: "180.00", quantity: "10", minimum_stock: "2" },
    { name: "Profilaxis + Destartraje", category: "Tratamientos", price_soles: "120.00", quantity: "30", minimum_stock: "5" },
    { name: "Resina Fotocurado 3M", category: "Insumos", price_soles: "95.00", quantity: "8", minimum_stock: "3" },
    { name: "Pack Cepillo Ortodoncia", category: "Cuidado oral", price_soles: "25.00", quantity: "18", minimum_stock: "4" },
  ],
  retail: [
    { name: "Zapatillas Urban Pro", category: "Calzado", price_soles: "159.00", quantity: "11", minimum_stock: "2" },
    { name: "Mochila Impermeable 25L", category: "Accesorios", price_soles: "85.00", quantity: "9", minimum_stock: "2" },
    { name: "Audífonos Bluetooth Pro", category: "Tecnología", price_soles: "110.00", quantity: "14", minimum_stock: "3" },
    { name: "Termo Acero Inox 750ml", category: "Hogar", price_soles: "45.00", quantity: "16", minimum_stock: "3" },
  ],
  pharmacy: [
    { name: "Vitamina C + Zinc Tubo", category: "Vitaminas", price_soles: "24.50", quantity: "22", minimum_stock: "5" },
    { name: "Alcohol Medicinal 96° 1L", category: "Botiquín", price_soles: "12.00", quantity: "30", minimum_stock: "6" },
    { name: "Bloqueador Solar FPS 50+", category: "Dermocosmética", price_soles: "68.00", quantity: "10", minimum_stock: "3" },
    { name: "Termómetro Digital Clínico", category: "Equipos", price_soles: "29.00", quantity: "8", minimum_stock: "2" },
  ],
  services: [
    { name: "Servicio Mantenimiento General", category: "Servicios", price_soles: "120.00", quantity: "25", minimum_stock: "3" },
    { name: "Diagnóstico Técnico Express", category: "Consultoría", price_soles: "50.00", quantity: "40", minimum_stock: "5" },
    { name: "Kit Repuestos Estándar", category: "Repuestos", price_soles: "75.00", quantity: "12", minimum_stock: "3" },
    { name: "Suscripción Mensual Soporte", category: "Planes", price_soles: "190.00", quantity: "15", minimum_stock: "2" },
  ],
};

async function switchCompanyById(companyId, launchOnboarding = false) {
  if (!companyId) return;
  renderLoadingSkeleton("Cambiando espacio de empresa…");
  const res = await api("companies/switch", { company_id: companyId });
  state.activeLocationId = "";
  localStorage.removeItem("flexqr-location");
  state.cart.clear();
  state.onboardingDraft = null;
  const sess = await api("session");
  csrf = sess.token || csrf;
  state.user = sess.user || state.user;
  state.company = sess.company || res.company || state.company;
  state.companies = sess.companies || state.companies;
  if (typeof sess.pending_appointments_count === "number") {
    state.pendingAppointmentsCount = sess.pending_appointments_count;
  }
  state.saasOverviewLoaded = false;
  await load();
  if (launchOnboarding) {
    state.route = "onboarding";
  } else if (!routeAllowed(state.route)) {
    state.route = state.user.role === "cashier" ? "pos" : state.user.role === "inventory" ? "inventory" : "dashboard";
  }
  closeModal(true);
  shell();
  toast(res.message || `Trabajando en ${state.company?.name}`);
}

function whatsappAiView() {
  const unlocked = hasPlanFeature("whatsapp_ai");
  const citasHref = buildCitasPrefillUrl(state.subscription?.plan_id || "omnicanal", "Contratar Add-on Bot WhatsApp IA (+S/ 99.90/mes)");
  if (!unlocked) {
    return (
      head("Bot Vendedor WhatsApp con IA", "Complemento opcional conectado en vivo a tu inventario y cobros Yape.") +
      `<section class="card" style="padding:20px;display:grid;gap:12px;">
        <div class="notice">
          <strong>${icon("lock", 17)} Módulo con candado · Complemento Add-on (+ S/ 99.90 / mes)</strong>
          <p style="margin:6px 0 0;">Tu bot oficial de WhatsApp consulta tallas, colores y stock exacto de FLEXQR, envía fotos del catálogo y verifica comprobantes Yape/Plin sin digitar nada.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a class="button primary" href="${esc(citasHref)}" target="_blank" rel="noopener">${icon("calendar", 14)} Agendar activación en /citas</a>
          <button type="button" class="button is-locked-btn" data-locked-feature="whatsapp_ai">${icon("lock", 14)} Ver detalles del complemento (+ S/ 99.90/mes)</button>
        </div>
      </section>`
    );
  }
  return (
    head("Bot Vendedor WhatsApp con IA", "Complemento activo para tu negocio conectado en vivo a FLEXQR.") +
    `<section class="card" style="padding:20px;">
      <span class="badge stock-green">Complemento Activo</span>
      <p style="margin-top:10px;">Tu empresa ya tiene habilitado el acceso API y vinculación para el Bot Vendedor WhatsApp IA.</p>
      <a class="button primary" href="${esc(buildCitasPrefillUrl("omnicanal", "Soporte / ajuste Bot WhatsApp IA"))}" target="_blank" rel="noopener">Solicitar ajuste o flujo en /citas</a>
    </section>`
  );
}

async function loadSaasOverview() {
  if (!state.remote || !state.user?.is_super_admin) return;
  try {
    const res = await api("admin/saas-overview");
    state.saasOverview = res;
    state.saasOverviewLoaded = true;
    if (typeof res?.counts?.pending_appointments === "number") {
      state.pendingAppointmentsCount = res.counts.pending_appointments;
    }
    if (state.route === "companies") renderContent(true);
  } catch (err) {
    toast(err.message);
  }
}
function formatBillingDueBadge(c) {
  if (c.plan_status === "expired" || c.plan_status === "suspended") {
    return `<span class="badge red">Vencido · Cobrar</span>`;
  }
  if (c.due_days === null || c.due_days === undefined) {
    return `<span class="badge gray">Sin fecha fija</span>`;
  }
  if (c.due_days < 0) {
    return `<span class="badge red">Vencido hace ${Math.abs(c.due_days)}d</span>`;
  }
  if (c.due_days === 0) {
    return `<span class="badge orange">Vence hoy</span>`;
  }
  const cls = c.is_due_soon ? "orange" : "stock-green";
  return `<span class="badge ${cls}">${c.plan_status === "trial" ? "Prueba" : "Vence"} en ${c.due_days}d</span>`;
}
function superAdminSaasSectionHtml() {
  if (!state.user?.is_super_admin) return "";
  const ov = state.saasOverview;
  if (!ov) {
    return `<section class="card saas-master-panel" style="margin-bottom:16px;"><div class="toolbar"><strong>Panel Maestro SaaS · Cobros, MRR y Respaldos</strong><button type="button" class="button small" data-action="admin-refresh-saas">Cargar resumen MRR</button></div><p class="subtle" style="margin:0;">Cargando suscripciones y vencimientos de clientes…</p></section>`;
  }
  const counts = ov.counts || {};
  return `<section class="card saas-master-panel" style="margin-bottom:18px;">
    <div class="toolbar" style="margin-bottom:12px;">
      <div>
        <strong>Panel Maestro SaaS · Cobros, MRR y Respaldos (Solo Soporte FLEXQR)</strong>
        <div class="date-small">Control mensual de clientes activos, pruebas de 3 días, vencimientos y respaldo completo en D1/R2.</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="button small" data-action="admin-refresh-saas">Actualizar cobros</button>
        <button type="button" class="button small primary" data-action="admin-download-backup">${icon("down", 14)} Respaldo D1 (JSON)</button>
      </div>
    </div>
    <div class="saas-kpi-strip">
      <div class="saas-kpi-card"><span>MRR Activo Mensual</span><strong>${cash(ov.mrr_cents || 0)}</strong></div>
      <div class="saas-kpi-card"><span>Empresas Activas</span><strong>${Number(counts.active || 0)}</strong></div>
      <div class="saas-kpi-card"><span>Pruebas 3 Días</span><strong>${Number(counts.trial || 0)}</strong></div>
      <div class="saas-kpi-card"><span>Por Vencer / Vencidas</span><strong class="${Number(counts.expiring_soon || 0) + Number(counts.expired || 0) > 0 ? "text-warn" : ""}">${Number(counts.expiring_soon || 0) + Number(counts.expired || 0)}</strong></div>
    </div>
    <div class="table-wrap" style="margin-top:12px;">
      <table>
        <thead>
          <tr><th>Empresa y Propietario</th><th>Plan y Add-ons</th><th>Estado / Vencimiento</th><th>Mensualidad</th><th>Acciones de Cobro</th></tr>
        </thead>
        <tbody>
          ${(ov.companies || [])
            .map((c) => {
              const waDigits = String(c.phone || "").replace(/\D/g, "");
              const waHref = waDigits
                ? `https://wa.me/${waDigits.startsWith("51") ? waDigits : "51" + waDigits}?text=${encodeURIComponent(`Hola ${c.owner_name || ""}, te saluda Fabrizzio de FLEXQR. Te recordamos la renovación de tu plan ${c.plan_name} (${cash(c.total_monthly_cents)}/mes) para "${c.name}".`)}`
                : "";
              const addonBadges = [
                c.addons?.whatsapp_ai ? "+Bot WA" : "",
                c.addons?.extra_locations ? `+${c.addons.extra_locations} Sede` : "",
                c.addons?.extra_companies ? `+${c.addons.extra_companies} Emp` : "",
              ].filter(Boolean).join(" · ");
              const statusBadge =
                c.plan_status === "active"
                  ? '<span class="badge stock-green">Activo</span>'
                  : c.plan_status === "trial"
                    ? '<span class="badge blue">Prueba 3d</span>'
                    : '<span class="badge red">Vencido</span>';
              return `<tr>
                <td><strong>${esc(c.name)}</strong><div class="date-small">${esc(c.owner_email || "Sin correo")} · ${Number(c.product_count || 0)} prod · ${Number(c.location_count || 1)} sedes</div>${c.phone ? `<div class="date-small">Tel: ${esc(c.phone)}</div>` : ""}</td>
                <td><strong>${esc(c.plan_name)}</strong>${addonBadges ? `<div class="date-small">${esc(addonBadges)}</div>` : ""}${c.notes ? `<div class="date-small">${esc(c.notes)}</div>` : ""}</td>
                <td><div style="display:flex;gap:5px;flex-wrap:wrap;">${statusBadge}${formatBillingDueBadge(c)}</div></td>
                <td><strong>${cash(c.total_monthly_cents || 0)}</strong><div class="date-small">/mes</div></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="button small primary" data-saas-paid30="${esc(c.company_id)}">+30d Pagado</button>
                    ${waHref ? `<a class="button small" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">Cobrar WA</a>` : ""}
                    <button type="button" class="button small" data-company-switch="${esc(c.company_id)}">Entrar</button>
                  </div>
                </td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  </section>`;
}
function companiesView() {
  const list = state.companies?.length ? state.companies : [state.company];
  const isOwner = state.user?.role === "owner";
  const canCreateCompany = Boolean(state.user?.is_super_admin || hasPlanFeature("extra_companies"));
  return (
    head(
      "Multi-Empresas",
      "Administra varios negocios independientes con inventario, sedes, caja y SUNAT 100% separados.",
      isOwner || state.user?.is_super_admin
        ? `${isOwner ? btn("Asistente paso a paso", "open-onboarding", "", "spark") + " " : ""}${canCreateCompany ? btn("Nueva empresa", "company-new", "primary", "plus") : `<button type="button" class="button is-locked-btn" data-locked-feature="extra_companies">${icon("lock", 14)} Nueva empresa (+S/ 79.90)</button>`}`
        : "",
    ) +
    superAdminSaasSectionHtml() +
    `<div class="company-grid">
      ${list
        .map((c) => {
          const active = c.id === state.company?.id;
          const ind = COMPANY_INDUSTRIES.find((i) => i.id === c.industry) || COMPANY_INDUSTRIES[5];
          return `<article class="company-card ${active ? "is-active-company" : ""}">
            <div class="company-card-head">
              <span class="avatar">${esc(companyInitials(c.name))}</span>
              <div>
                <h3>${esc(c.name)}</h3>
                <small class="subtle inline-ico-text">${icon(ind.icon, 13)} ${esc(ind.label)}${c.ruc ? ` · RUC ${esc(c.ruc)}` : ""}</small>
              </div>
              ${active ? '<span class="badge stock-green" style="margin-left:auto;">Activa</span>' : ""}
            </div>
            <p class="subtle" style="margin:0;">${esc(c.tagline || "Tu negocio, en orden")}</p>
            <div class="company-card-stats">
              <span class="badge gray">${Number(c.product_count ?? (active ? state.products.length : 0))} productos</span>
              <span class="badge gray">${Number(c.location_count ?? (active ? state.locations.length : 1))} sedes</span>
              <span class="badge blue">${esc(roleNames[c.role || state.user.role] || "Propietario")}</span>
            </div>
            <div class="company-card-actions">
              ${
                active
                  ? `<button type="button" class="button small" data-nav="onboarding">${icon("spark", 14)} Asistente paso a paso</button>`
                  : `<button type="button" class="button small primary" data-company-switch="${esc(c.id)}">Entrar a esta empresa →</button>`
              }
              ${isOwner ? `<button type="button" class="button small" data-company-edit="${esc(c.id)}">Editar datos</button>` : ""}
            </div>
          </article>`;
        })
        .join("")}
    </div>`
  );
}

function companySwitcherModal() {
  const list = state.companies?.length ? state.companies : [state.company];
  const canCreate = state.user?.role === "owner";
  modal(
    "Tus Empresas en FLEXQR",
    `<p class="subtle" style="margin-top:0;">Selecciona con qué negocio deseas trabajar ahora. Cada empresa mantiene su propio stock, ventas, sedes y clientes separados.</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px;">
      ${list
        .map((c) => {
          const active = c.id === state.company?.id;
          return `<div class="company-card ${active ? "is-active-company" : ""}" style="padding:14px;">
            <div style="display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="avatar">${esc(companyInitials(c.name))}</span>
                <div>
                  <strong>${esc(c.name)}</strong>
                  <small class="subtle" style="display:block;">${esc(c.tagline || "Espacio independiente")}</small>
                </div>
              </div>
              ${
                active
                  ? `<span class="badge stock-green">En uso ahora</span>`
                  : `<button type="button" class="button small primary" data-company-switch="${esc(c.id)}">Cambiar aquí →</button>`
              }
            </div>
          </div>`;
        })
        .join("")}
    </div>
    ${
      canCreate
        ? `<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="button primary" data-action="company-new">${icon("plus", 14)} Crear nueva empresa</button>
            <button type="button" class="button" data-action="open-onboarding">${icon("spark", 14)} Abrir asistente paso a paso</button>
          </div>`
        : ""
    }`,
  );
}

function companyModal(companyId = null) {
  const existing = companyId
    ? (state.companies || []).find((c) => c.id === companyId) || (state.company?.id === companyId ? state.company : null)
    : null;
  modal(
    existing ? `Editar empresa · ${existing.name}` : "Registrar nueva empresa",
    `<div class="form-grid">
      ${field("Nombre comercial del negocio *", "name", "text", existing?.name || "", 'required maxlength="120" placeholder="Ej. Clínica Dental Sonrisa"')}
      <label class="field">
        <span>Rubro principal</span>
        <select name="industry">
          ${COMPANY_INDUSTRIES.map((ind) => `<option value="${ind.id}" ${(existing?.industry || "general") === ind.id ? "selected" : ""}>${esc(ind.label)}</option>`).join("")}
        </select>
      </label>
      ${field("Frase corta / eslogan", "tagline", "text", existing?.tagline || "Tu negocio, en orden", 'maxlength="140"')}
      ${field("RUC (11 dígitos, opcional)", "ruc", "text", existing?.ruc || "", 'maxlength="11" inputmode="numeric" placeholder="Ej. 20601234567"')}
      ${field("Teléfono / WhatsApp", "phone", "tel", existing?.phone || "", 'maxlength="40" placeholder="Ej. +51 999 888 777"')}
      ${field("Dirección principal", "address", "text", existing?.address || "", 'maxlength="240" placeholder="Av. / Calle / Distrito"')}
      ${
        !existing
          ? `${field("Gmail de otro propietario (opcional)", "owner_email", "email", "", 'maxlength="180" placeholder="Déjalo vacío si tú eres el dueño"')}<label class="check-field" style="grid-column:1/-1;"><input type="checkbox" name="open_wizard" checked> ${icon("spark", 14)} Abrir el asistente paso a paso para cargar sedes, stock, contactos y SUNAT</label>`
          : ""
      }
    </div>`,
    existing ? "Guardar cambios" : "Crear empresa y entrar →",
    async (v) => {
      if (!String(v.name || "").trim()) {
        throw Error("ALERTA: Te falta ingresar el nombre comercial del negocio.");
      }
      if (existing) {
        const res = await api("companies/update", {
          id: existing.id,
          name: v.name,
          industry: v.industry,
          tagline: v.tagline,
          ruc: v.ruc,
          phone: v.phone,
          address: v.address,
        });
        await load();
        closeModal(true);
        shell();
        toast(res.message || "Empresa actualizada");
      } else {
        const res = await api("companies", {
          name: v.name,
          industry: v.industry,
          tagline: v.tagline,
          ruc: v.ruc,
          phone: v.phone,
          address: v.address,
          owner_email: v.owner_email,
          switch_now: true,
        });
        state.activeLocationId = "";
        state.onboardingDraft = null;
        const sess = await api("session");
        csrf = sess.token || csrf;
        state.user = sess.user || state.user;
        state.company = sess.company || res.company;
        state.companies = sess.companies || state.companies;
        state.saasOverviewLoaded = false;
        await load();
        if (v.open_wizard === "on") {
          state.route = "onboarding";
        }
        closeModal(true);
        shell();
        toast(res.message || "Empresa creada");
      }
    },
  );
}

// ============================================================================
// 6-Step Senior-Friendly Guided Business Onboarding Wizard
// ============================================================================
function ensureOnboardingDraft() {
  if (state.onboardingDraft && state.onboardingDraft.companyId === state.company?.id) {
    return state.onboardingDraft;
  }
  const activeLocs = (state.locations || []).filter((l) => l.active);
  const defaultMin = Number.isInteger(state.onboarding?.default_min_stock)
    ? state.onboarding.default_min_stock
    : 2;
  const rawBizName = String(state.company?.name || "");
  state.onboardingDraft = {
    companyId: state.company?.id || "company-xiliana",
    step: Math.min(6, Math.max(1, Number(state.onboarding?.current_step || 1))),
    alertMsg: "",
    name: /^Negocio de /i.test(rawBizName) ? "" : rawBizName,
    namePlaceholder: rawBizName || "Ej. Bodega San Martín / Clínica Sonrisa",
    industry: COMPANY_INDUSTRIES.some((i) => i.id === state.company?.industry)
      ? state.company.industry
      : "retail",
    tagline: state.company?.tagline || "Tu negocio, en orden",
    phone: state.company?.phone || "",
    address: state.company?.address || "",
    sedeMode: activeLocs.length > 1 || state.onboarding?.sede_mode === "multi" ? "multi" : "single",
    locations: activeLocs.length
      ? activeLocs.map((l) => ({ id: l.id, name: l.name, address: l.address || "" }))
      : [{ id: "", name: "Tienda Principal", address: state.company?.address || "" }],
    defaultMinStock: defaultMin,
    notificationsEnabled: state.onboarding?.notifications_enabled !== false,
    showPasteBox: false,
    pasteText: "",
    items: [
      { name: "", category: "General", price_soles: "", quantity: "", minimum_stock: String(defaultMin) },
      { name: "", category: "General", price_soles: "", quantity: "", minimum_stock: String(defaultMin) },
    ],
    customers: [],
    manualCustomer: { name: "", phone: "", doc_number: "" },
    docMode: state.taxConfig?.doc_mode === "sunat" || (state.company?.ruc && state.company.ruc !== "20000000001") ? "sunat" : "nv_only",
    continuityMode: state.taxConfig?.continuity_mode || "",
    boletaSerie: state.taxConfig?.boleta_serie || "B001",
    facturaSerie: state.taxConfig?.factura_serie || "F001",
    boletaLastNum: state.taxConfig?.boleta_last_number ? String(state.taxConfig.boleta_last_number) : "",
    facturaLastNum: state.taxConfig?.factura_last_number ? String(state.taxConfig.factura_last_number) : "",
    sunatGuideFocus: "mode",
    ruc: state.company?.ruc && state.company.ruc !== "20000000001" ? state.company.ruc : "",
    legalName: state.taxConfig?.legal_name && !/XILIANA/i.test(state.taxConfig.legal_name) ? state.taxConfig.legal_name : "",
    fiscalAddress: state.taxConfig?.fiscal_address && !/HORACIO URTEAGA/i.test(state.taxConfig.fiscal_address) ? state.taxConfig.fiscal_address : (state.company?.address || ""),
    taxMode: state.taxConfig?.tax_mode === "exonerated" ? "exonerated" : "igv18",
    taxModePicked: Boolean(state.taxConfig?.tax_mode),
    mobileTab: /iPad|iPhone|iPod/.test(navigator.userAgent || "") ? "ios" : "android",
  };
  return state.onboardingDraft;
}

function parseVcfContacts(vcfText) {
  const cards = String(vcfText || "").split(/BEGIN:VCARD/i).slice(1);
  const results = [];
  const decodeQp = (str) => {
    try {
      const cleaned = str.replace(/=\r?\n/g, "");
      const bytes = [];
      for (let i = 0; i < cleaned.length; i++) {
        if (cleaned[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(cleaned.slice(i + 1, i + 3))) {
          bytes.push(parseInt(cleaned.slice(i + 1, i + 3), 16));
          i += 2;
        } else {
          bytes.push(cleaned.charCodeAt(i));
        }
      }
      return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    } catch {
      return str;
    }
  };
  for (const rawCard of cards) {
    const unfolded = rawCard.replace(/\r?\n[ \t]/g, "");
    const lines = unfolded.split(/\r?\n/);
    let name = "";
    let phone = "";
    let email = "";
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const headPart = line.slice(0, idx).toUpperCase();
      let val = line.slice(idx + 1).trim();
      if (headPart.includes("QUOTED-PRINTABLE")) val = decodeQp(val);
      if ((headPart === "FN" || headPart.startsWith("FN;")) && !name) {
        name = val.replace(/;/g, " ").trim();
      } else if ((headPart === "N" || headPart.startsWith("N;")) && !name) {
        const parts = val.split(";").map((x) => x.trim()).filter(Boolean);
        name = [parts[1], parts[0]].filter(Boolean).join(" ").trim();
      } else if ((headPart === "TEL" || headPart.startsWith("TEL;")) && !phone) {
        phone = val;
      } else if ((headPart === "EMAIL" || headPart.startsWith("EMAIL;")) && !email) {
        email = val;
      }
    }
    if (name || phone) {
      results.push({ name: name || phone, phone, email, source: "Contactos del celular (.vcf)" });
    }
  }
  return results;
}

function parseCsvContacts(csvText) {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split(/[;,|\t]/).map((c) => c.replace(/^"|"$/g, "").trim());
    if (i === 0 && /nombre|name|telefono|phone|celular/i.test(lines[i])) continue;
    const name = cols[0] || "";
    const phone = cols.find((c) => /\+?\d[\d\s-]{6,}/.test(c)) || cols[1] || "";
    const email = cols.find((c) => c.includes("@")) || "";
    if (name || phone) out.push({ name: name || phone, phone, email, source: "Lista CSV" });
  }
  return out;
}

function onboardingView() {
  const d = ensureOnboardingDraft();
  const stepsMeta = [
    [1, "1. Negocio"],
    [2, "2. Sedes y Alertas"],
    [3, "3. Inventario"],
    [4, "4. Contactos"],
    [5, "5. SUNAT"],
    [6, "6. App Celular"],
  ];
  const doneSet = new Set(state.onboarding?.completed_steps || []);
  const notifPerm = typeof Notification !== "undefined" ? Notification.permission : "unsupported";
  const supportsContactPicker =
    typeof navigator !== "undefined" &&
    "contacts" in navigator &&
    typeof navigator.contacts?.select === "function";

  let stepBody = "";

  if (d.step === 1) {
    stepBody = `
      <h2>Paso 1 de 6 · Pongámosle nombre a tu negocio</h2>
      <p class="ob-sub">Escribe los datos básicos de tu empresa. Cuando termines pulsa el botón verde <strong>«Guardar y Continuar →»</strong>.</p>
      <div class="form-grid">
        <label class="field" style="grid-column:1/-1;">
          <span>Nombre comercial de tu negocio *</span>
          <input id="ob-biz-name" type="text" maxlength="120" value="${esc(d.name)}" placeholder="${esc(d.namePlaceholder)}" style="font-size:16px;min-height:48px;">
        </label>
        <div class="field" style="grid-column:1/-1;">
          <span>¿A qué rubro pertenece tu negocio? (Toca una opción)</span>
          <div class="ob-rubro-grid">
            ${COMPANY_INDUSTRIES.map(
              (ind) => `<button type="button" class="ob-choice-card ${d.industry === ind.id ? "active" : ""}" data-ob-industry="${ind.id}">
                <span class="ob-emoji">${icon(ind.icon, 20)}</span>
                <span>${esc(ind.label)}</span>
              </button>`,
            ).join("")}
          </div>
        </div>
        <label class="field">
          <span>Celular / WhatsApp del negocio (opcional)</span>
          <input id="ob-biz-phone" type="tel" maxlength="40" value="${esc(d.phone)}" placeholder="Ej. 999 888 777">
        </label>
        <label class="field">
          <span>Dirección o ciudad (opcional)</span>
          <input id="ob-biz-address" type="text" maxlength="240" value="${esc(d.address)}" placeholder="Ej. Av. Larco 450, Miraflores">
        </label>
      </div>
      <div class="ob-footer-nav">
        <span class="subtle">Todo se guarda en tu propio espacio aislado.</span>
        <button type="button" class="button primary ob-continue-btn" id="ob-next-1">Guardar y Continuar →</button>
      </div>`;
  } else if (d.step === 2) {
    stepBody = `
      <h2>Paso 2 de 6 · Tus sedes, stock mínimo y notificaciones</h2>
      <p class="ob-sub">Indica cuántas tiendas o sucursales tienes y a partir de cuántas unidades quieres que FLEXQR te avise con una alerta roja cuando se esté acabando un producto.</p>
      <div class="ob-two-choices">
        <button type="button" class="ob-choice-card ${d.sedeMode === "single" ? "active" : ""}" data-ob-sedemode="single">
          <span class="ob-emoji">${icon("building", 22)}</span>
          <div><strong>Solo tengo 1 sede</strong><small class="subtle" style="display:block;font-weight:400;">Tienda, consultorio o local único</small></div>
        </button>
        <button type="button" class="ob-choice-card ${d.sedeMode === "multi" ? "active" : ""}" data-ob-sedemode="multi">
          <span class="ob-emoji">${icon("buildings", 22)}</span>
          <div><strong>Tengo varias sedes / almacenes</strong><small class="subtle" style="display:block;font-weight:400;">2 o más locales con traslados entre sí</small></div>
        </button>
      </div>

      <div class="ob-sede-list">
        ${d.locations
          .map(
            (loc, idx) => `<div class="ob-sede-item">
              <label class="field" style="margin:0;">
                <span>Nombre de la sede #${idx + 1} ${idx === 0 ? "(Principal) *" : "*"}</span>
                <input type="text" class="ob-sede-name" data-sede-idx="${idx}" value="${esc(loc.name)}" placeholder="${idx === 0 ? "Ej. Tienda Principal" : `Ej. Sucursal ${idx + 1}`}">
              </label>
              <label class="field" style="margin:0;">
                <span>Dirección de la sede (opcional)</span>
                <input type="text" class="ob-sede-addr" data-sede-idx="${idx}" value="${esc(loc.address || "")}" placeholder="Av. / Calle / Distrito">
              </label>
              ${
                d.sedeMode === "multi" && d.locations.length > 1
                  ? `<button type="button" class="button small" data-ob-remove-sede="${idx}">Quitar</button>`
                  : `<span></span>`
              }
            </div>`,
          )
          .join("")}
      </div>
      ${
        d.sedeMode === "multi"
          ? `<button type="button" class="button small" id="ob-add-sede" style="margin-bottom:18px;">+ Agregar otra sede</button>`
          : ""
      }

      <div class="form-grid" style="align-items:center;">
        <label class="field">
          <span>Stock mínimo para alerta automática *</span>
          <div class="qty-stepper-wrap qty-stepper-wrap--compact">
            <button type="button" class="qty-stepper-btn" id="ob-min-minus" aria-label="Restar 1">−</button>
            <input id="ob-default-min" type="number" min="0" max="999" step="1" value="${esc(d.defaultMinStock)}" style="text-align:center;font-weight:700;">
            <button type="button" class="qty-stepper-btn" id="ob-min-plus" aria-label="Sumar 1">+</button>
          </div>
          <small class="subtle">Cuando un producto baje a ${d.defaultMinStock} unidades o menos, verás el aviso de reposición.</small>
        </label>
      </div>

      <div class="ob-notif-card">
        <div>
          <strong class="inline-ico-text">${icon("bell", 16)} Notificaciones de stock mínimo y ventas en este dispositivo</strong>
          <p class="subtle" style="margin:4px 0 0;">
            Estado del navegador: <strong>${
              notifPerm === "granted"
                ? `Activadas correctamente ${icon("check", 13)}`
                : notifPerm === "denied"
                  ? "Bloqueadas en el navegador (seguiremos mostrándote alertas visuales en el panel)"
                  : "Pendiente de activar permiso"
            }</strong>
          </p>
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <label class="check-field" style="margin:0;"><input type="checkbox" id="ob-notif-check" ${d.notificationsEnabled ? "checked" : ""}> Avisos activos</label>
          ${
            notifPerm !== "granted" && notifPerm !== "unsupported"
              ? `<button type="button" class="button small primary" id="ob-request-notif">${icon("bell", 14)} Dar permiso de notificaciones</button>`
              : `<span class="badge stock-green">${icon("check", 12)} Alertas listas</span>`
          }
        </div>
      </div>

      <div class="ob-footer-nav">
        <button type="button" class="button" data-ob-goto="1">← Volver al Paso 1</button>
        <button type="button" class="button primary ob-continue-btn" id="ob-next-2">Guardar Sedes y Continuar →</button>
      </div>`;
  } else if (d.step === 3) {
    stepBody = `
      <h2>Paso 3 de 6 · Sube tu inventario de manera simple y rápida</h2>
      <p class="ob-sub">Escribe tus primeros productos, carga 4 ejemplos de tu rubro con un toque o pega una lista desde Excel/WhatsApp. Si te falta un precio o stock, una alerta roja te indicará exactamente cuál completar.</p>

      ${
        state.products.length > 0
          ? `<div class="notice" style="margin-bottom:14px;"><span>${icon("check", 15)} Ya tienes <strong>${state.products.length} ${state.products.length === 1 ? "producto registrado" : "productos registrados"}</strong> en tu inventario. Puedes sumar más aquí abajo o pasar directo al Paso 4.</span></div>`
          : ""
      }

      <div class="ob-inv-toolbar">
        <button type="button" class="button small primary" data-action="smart-import-products" data-from-onboarding="1">${icon("file", 14)} Importar Excel / Bsale / Alegra / Shopify</button>
        <button type="button" class="button small" id="ob-load-samples">${icon("spark", 14)} Cargar 4 ejemplos de mi rubro</button>
        <button type="button" class="button small" id="ob-toggle-paste">${icon("clipboard", 14)} Pegar desde Excel / WhatsApp</button>
        <label class="button small" style="cursor:pointer;margin:0;">
          ${icon("file", 14)} Subir CSV simple
          <input type="file" id="ob-csv-products" accept=".csv,.txt" hidden>
        </label>
      </div>

      ${
        d.showPasteBox
          ? `<div class="ob-paste-box">
              <strong>Pega una línea por producto (Nombre, Categoría, Precio, Stock):</strong>
              <small class="subtle" style="display:block;">Ejemplo: <code>Polo Algodón Pima, Ropa, 45.00, 15</code></small>
              <textarea id="ob-paste-textarea" placeholder="Producto 1, General, 35.00, 10&#10;Producto 2, General, 59.90, 6">${esc(d.pasteText)}</textarea>
              <div style="margin-top:8px;display:flex;gap:8px;">
                <button type="button" class="button small primary" id="ob-apply-paste">Convertir en filas de productos</button>
              </div>
            </div>`
          : ""
      }

      <div class="ob-inv-rows">
        ${d.items
          .map(
            (it, idx) => `<div class="ob-inv-row" data-inv-row="${idx}">
              <label class="field" style="margin:0;">
                <span>Nombre del producto #${idx + 1} *</span>
                <input type="text" class="ob-item-name" data-idx="${idx}" value="${esc(it.name)}" placeholder="Ej. Camisa Oxford Azul">
              </label>
              <label class="field" style="margin:0;">
                <span>Categoría</span>
                <input type="text" class="ob-item-cat" data-idx="${idx}" value="${esc(it.category)}" placeholder="General">
              </label>
              <label class="field" style="margin:0;">
                <span>Precio S/ *</span>
                <input type="number" step="0.01" min="0" inputmode="decimal" class="ob-item-price" data-idx="${idx}" value="${esc(it.price_soles)}" placeholder="Ej. 59.90">
              </label>
              <label class="field" style="margin:0;">
                <span>Stock actual *</span>
                <input type="number" step="1" min="0" inputmode="numeric" class="ob-item-qty" data-idx="${idx}" value="${esc(it.quantity)}" placeholder="Ej. 10">
              </label>
              <label class="field" style="margin:0;">
                <span>Stock mín.</span>
                <input type="number" step="1" min="0" inputmode="numeric" class="ob-item-min" data-idx="${idx}" value="${esc(it.minimum_stock)}" placeholder="${esc(d.defaultMinStock)}">
              </label>
              <button type="button" class="button small" data-ob-remove-item="${idx}" ${d.items.length <= 1 ? "disabled" : ""} aria-label="Quitar fila">${icon("close", 14)}</button>
            </div>`,
          )
          .join("")}
      </div>

      <div style="margin-top:14px;">
        <button type="button" class="button" id="ob-add-item">+ Agregar otra fila de producto</button>
      </div>

      <div class="ob-footer-nav">
        <button type="button" class="button" data-ob-goto="2">← Volver al Paso 2</button>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="button" id="ob-skip-3">Saltar por ahora →</button>
          <button type="button" class="button primary ob-continue-btn" id="ob-next-3">Guardar Inventario y Continuar →</button>
        </div>
      </div>`;
  } else if (d.step === 4) {
    stepBody = `
      <h2>Paso 4 de 6 · Importa los clientes y contactos de tu celular</h2>
      <p class="ob-sub">Si estás en tu celular, pulsa el botón verde para dar permiso y extraer tus contactos automáticamente, o sube el archivo de contactos (<code>.vcf</code> o <code>.csv</code>) para tener toda tu cartera lista.</p>

      <div class="ob-contacts-actions">
        <button type="button" class="ob-contact-hero-btn" id="ob-pick-contacts">
          <strong class="inline-ico-text">${icon("smartphone", 17)} Extraer contactos desde mi celular (Con permiso)</strong>
          <small>${
            supportsContactPicker
              ? "Compatible en este dispositivo: toca aquí para elegir todos tus contactos de una vez."
              : "En este navegador/PC te abriremos el selector de archivo de contactos (.vcf/.csv) de tu celular."
          }</small>
        </button>

        <label class="ob-contact-hero-btn" style="background:#f6faf8;border-color:#9fc8b8;">
          <strong class="inline-ico-text">${icon("contacts", 17)} Subir contactos exportados (.vcf de iPhone/Android o .csv)</strong>
          <small>Extrae automáticamente nombres, teléfonos y correos sin escribir uno por uno.</small>
          <input type="file" id="ob-vcf-file" accept=".vcf,text/vcard,.csv,text/csv" hidden>
        </label>

        <button type="button" class="ob-contact-hero-btn" style="background:#eef7f4;border-color:#74b9a6;" data-action="smart-import-customers" data-from-onboarding="1">
          <strong class="inline-ico-text">${icon("file", 17)} Importar cartera desde Excel / Bsale / Alegra / Shopify</strong>
          <small>Detecta automáticamente Nombre, WhatsApp, DNI/RUC, Correo y Dirección en segundos.</small>
        </button>
      </div>

      <div style="border:1px solid var(--line);border-radius:12px;padding:14px;background:#fafcfb;">
        <strong class="inline-ico-text" style="margin-bottom:10px;font-size:13px;">${icon("plus", 14)} O agrega un cliente manualmente:</strong>
        <div class="form-grid" style="grid-template-columns:1.4fr 1fr 1fr auto;align-items:end;">
          <label class="field" style="margin:0;"><span>Nombre completo</span><input type="text" id="ob-cust-name" value="${esc(d.manualCustomer.name)}" placeholder="Ej. María Gómez"></label>
          <label class="field" style="margin:0;"><span>Celular / WhatsApp</span><input type="tel" id="ob-cust-phone" value="${esc(d.manualCustomer.phone)}" placeholder="Ej. 987654321"></label>
          <label class="field" style="margin:0;"><span>DNI o RUC (opcional)</span><input type="text" id="ob-cust-doc" maxlength="11" inputmode="numeric" value="${esc(d.manualCustomer.doc_number)}" placeholder="8 u 11 dígitos"></label>
          <button type="button" class="button small primary" id="ob-add-cust" style="height:42px;">+ Añadir</button>
        </div>
      </div>

      ${
        d.customers.length
          ? `<div class="ob-contacts-preview">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong>${d.customers.length} ${d.customers.length === 1 ? "contacto listo" : "contactos listos"} para guardar:</strong>
                <button type="button" class="button text small" id="ob-clear-contacts">Limpiar lista</button>
              </div>
              ${d.customers
                .slice(0, 60)
                .map(
                  (c, idx) => `<div class="ob-contact-row">
                    <div><strong>${esc(c.name)}</strong> <span class="subtle">${c.phone ? `· ${esc(c.phone)}` : ""}${c.doc_number ? ` · Doc: ${esc(c.doc_number)}` : ""}</span></div>
                    <button type="button" class="button text small" data-ob-del-cust="${idx}">Quitar</button>
                  </div>`,
                )
                .join("")}
              ${d.customers.length > 60 ? `<p class="subtle">+ ${d.customers.length - 60} contactos adicionales incluidos.</p>` : ""}
            </div>`
          : `<p class="subtle" style="margin-top:12px;">${state.customers.length ? `Ya cuentas con ${state.customers.length} clientes guardados en esta empresa.` : "Aún no has seleccionado contactos nuevos (puedes continuar si aún no tienes clientes registrados)."}</p>`
      }

      <div class="ob-footer-nav">
        <button type="button" class="button" data-ob-goto="3">← Volver al Paso 3</button>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="button" id="ob-skip-4">No tengo clientes aún · Continuar →</button>
          <button type="button" class="button primary ob-continue-btn" id="ob-next-4">Guardar Contactos y Continuar →</button>
        </div>
      </div>`;
  } else if (d.step === 5) {
    const gFocus = d.sunatGuideFocus || (d.docMode === "sunat" ? "series" : "mode");
    const guideArrow = (label = "SIGUE AQUÍ") =>
      `<span class="ob-guide-arrow" aria-live="polite"><span class="ob-guide-arrow-txt">${label}</span>${icon("arrow", 18)}</span>`;
    const rucValidLen = /^\d{11}$/.test(String(d.ruc || "").trim());
    const legalReady = String(d.legalName || "").trim().length >= 3;
    const seriesReady = Boolean(d.continuityMode);
    const nextBPreview = `${d.boletaSerie || "B001"}-${String((Number(d.boletaLastNum || 0) || 0) + 1).padStart(8, "0")}`;
    const nextFPreview = `${d.facturaSerie || "F001"}-${String((Number(d.facturaLastNum || 0) || 0) + 1).padStart(8, "0")}`;

    stepBody = `
      <h2>Paso 5 de 6 · Comprobantes y SUNAT (Asistente Guiado)</h2>
      <p class="ob-sub">Solo toca el botón grande que corresponde. La flecha verde avanzará sola al siguiente paso.</p>

      <div class="ob-guided-step ${gFocus === "mode" ? "is-active" : "is-done"}" id="ob-sunat-step-mode">
        <div class="ob-guided-step-head">
          <span class="ob-step-circle">${d.docMode ? icon("check", 14) : "1"}</span>
          <strong>1. ¿Qué comprobante entregarás?</strong>
          ${gFocus === "mode" ? guideArrow("TOCA UNA OPCIÓN") : ""}
        </div>
        <div class="ob-two-choices">
          <button type="button" class="ob-choice-card ob-big-btn ${d.docMode === "nv_only" ? "active" : ""}" data-ob-docmode="nv_only">
            <span class="ob-emoji">${icon("receipt", 24)}</span>
            <div><strong>Solo Notas de Venta</strong><small class="subtle" style="display:block;font-weight:400;">Sin RUC · Rápido para empezar hoy</small></div>
          </button>
          <button type="button" class="ob-choice-card ob-big-btn ${d.docMode === "sunat" ? "active" : ""}" data-ob-docmode="sunat">
            <span class="ob-emoji">${icon("landmark", 24)}</span>
            <div><strong>Boletas y Facturas SUNAT</strong><small class="subtle" style="display:block;font-weight:400;">Tengo RUC de 11 dígitos</small></div>
          </button>
        </div>
      </div>

      ${
        d.docMode === "sunat"
          ? `<div class="ob-guided-step ${gFocus === "series" ? "is-active" : seriesReady ? "is-done" : ""}" id="ob-sunat-step-series">
              <div class="ob-guided-step-head">
                <span class="ob-step-circle">${seriesReady ? icon("check", 14) : "2"}</span>
                <strong>2. ¿Cómo empezamos tus números de Boleta y Factura?</strong>
                ${gFocus === "series" ? guideArrow("ELIGE UN BOTÓN") : ""}
              </div>
              <div class="ob-big-series-grid">
                <button type="button" class="ob-choice-card ob-big-btn ${d.continuityMode === "new_safe_series" ? "active" : ""}" data-ob-continuity="new_safe_series">
                  <span class="ob-emoji">${icon("shield", 24)}</span>
                  <div>
                    <strong>No sé mi último número (Recomendado)</strong>
                    <small class="subtle" style="display:block;font-weight:400;">Creamos serie nueva segura <b>B002</b> y <b>F002</b> desde el 1. Cero riesgo de cruzarse.</small>
                  </div>
                </button>
                <button type="button" class="ob-choice-card ob-big-btn ${d.continuityMode === "first_time" ? "active" : ""}" data-ob-continuity="first_time">
                  <span class="ob-emoji">${icon("spark", 24)}</span>
                  <div>
                    <strong>Es mi primera vez emitiendo</strong>
                    <small class="subtle" style="display:block;font-weight:400;">Empezamos en <b>B001-00000001</b> y <b>F001-00000001</b>.</small>
                  </div>
                </button>
                <button type="button" class="ob-choice-card ob-big-btn ${d.continuityMode === "continue_existing" ? "active" : ""}" data-ob-continuity="continue_existing">
                  <span class="ob-emoji">${icon("clipboard", 24)}</span>
                  <div>
                    <strong>Sí sé mi último número</strong>
                    <small class="subtle" style="display:block;font-weight:400;">Continuar mi serie <b>B001 / F001</b> desde el número que me quedé.</small>
                  </div>
                </button>
              </div>
              ${
                d.continuityMode === "continue_existing"
                  ? `<div class="ob-correlatives-box ${gFocus === "correlatives" ? "is-active" : ""}" id="ob-sunat-step-correlatives">
                      <div class="ob-guided-step-head" style="margin-bottom:8px;">
                        <strong>Escribe solo el número que aparece después del guion (ej. 452)</strong>
                        ${gFocus === "correlatives" ? guideArrow("ESCRIBE AQUÍ") : ""}
                      </div>
                      <div class="form-grid">
                        <label class="field">
                          <span>Última Boleta B001 emitida</span>
                          <input type="number" min="0" step="1" inputmode="numeric" id="ob-sunat-last-b" class="ob-big-input" value="${esc(d.boletaLastNum)}" placeholder="Ej. 452 (o 0 si no emitió)">
                          <small class="ob-preview-num-pill">Siguiente Boleta: <strong id="ob-prev-b">${esc(nextBPreview)}</strong></small>
                        </label>
                        <label class="field">
                          <span>Última Factura F001 emitida</span>
                          <input type="number" min="0" step="1" inputmode="numeric" id="ob-sunat-last-f" class="ob-big-input" value="${esc(d.facturaLastNum)}" placeholder="Ej. 118 (o 0 si no emitió)">
                          <small class="ob-preview-num-pill">Siguiente Factura: <strong id="ob-prev-f">${esc(nextFPreview)}</strong></small>
                        </label>
                      </div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;">
                        <a class="subtle" href="https://e-menu.sunat.gob.pe/cl-ti-itmenu/MenuInternet.htm" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;">¿Dónde verlo? Abrir Consulta SUNAT SOL ↗</a>
                        <button type="button" class="button primary small" id="ob-corr-next-btn">Listo, ir al RUC →</button>
                      </div>
                    </div>`
                  : seriesReady
                    ? `<div class="ob-preview-num-pill" style="margin-top:10px;">${icon("check", 14)} Listo: tu primera boleta será <strong>${esc(nextBPreview)}</strong> y tu primera factura <strong>${esc(nextFPreview)}</strong>.</div>`
                    : ""
              }
            </div>

            <div class="ob-guided-step ${gFocus === "ruc" ? "is-active" : rucValidLen ? "is-done" : ""}" id="ob-sunat-step-ruc">
              <div class="ob-guided-step-head">
                <span class="ob-step-circle">${rucValidLen ? icon("check", 14) : "3"}</span>
                <strong>3. Escribe tu RUC (11 dígitos)</strong>
                ${gFocus === "ruc" ? guideArrow("ESCRIBE TU RUC") : ""}
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                <input type="text" id="ob-sunat-ruc" class="ob-big-input" style="flex:1 1 240px;" maxlength="11" inputmode="numeric" value="${esc(d.ruc)}" placeholder="Ej. 20601234567 o 10456789012">
                <button type="button" class="button primary" id="ob-lookup-ruc" style="min-height:52px;">${icon("search", 16)} Buscar mis datos</button>
              </div>
              <small class="subtle" style="display:block;margin-top:6px;">Al completar los 11 dígitos avanzaremos automáticamente al siguiente recuadro.</small>
            </div>

            <div class="ob-guided-step ${gFocus === "legal" ? "is-active" : legalReady ? "is-done" : ""}" id="ob-sunat-step-legal">
              <div class="ob-guided-step-head">
                <span class="ob-step-circle">${legalReady ? icon("check", 14) : "4"}</span>
                <strong>4. Nombre Legal (Razón Social)</strong>
                ${gFocus === "legal" ? guideArrow("ESCRIBE AQUÍ") : ""}
              </div>
              <div class="form-grid">
                <label class="field" style="margin:0;">
                  <span>Razón Social o tu Nombre Completo *</span>
                  <input type="text" id="ob-sunat-legal" class="ob-big-input" maxlength="150" value="${esc(d.legalName)}" placeholder="Ej. COMERCIAL MI NEGOCIO S.A.C.">
                </label>
                <label class="field" style="margin:0;">
                  <span>Dirección Fiscal (opcional)</span>
                  <input type="text" id="ob-sunat-addr" class="ob-big-input" maxlength="240" value="${esc(d.fiscalAddress)}" placeholder="Av. / Jr. / Distrito">
                </label>
              </div>
            </div>

            <div class="ob-guided-step ${gFocus === "igv" ? "is-active" : d.taxModePicked ? "is-done" : ""}" id="ob-sunat-step-igv">
              <div class="ob-guided-step-head">
                <span class="ob-step-circle">${d.taxModePicked ? icon("check", 14) : "5"}</span>
                <strong>5. ¿Tus ventas llevan IGV 18%?</strong>
                ${gFocus === "igv" ? guideArrow("TOCA UNA OPCIÓN") : ""}
              </div>
              <div class="ob-two-choices">
                <button type="button" class="ob-choice-card ob-big-btn ${d.taxMode === "igv18" ? "active" : ""}" data-ob-taxmode="igv18">
                  <span class="ob-emoji">${icon("check", 22)}</span>
                  <div><strong>Sí, IGV 18% (Normal Perú)</strong><small class="subtle" style="display:block;font-weight:400;">La mayoría de negocios</small></div>
                </button>
                <button type="button" class="ob-choice-card ob-big-btn ${d.taxMode === "exonerated" ? "active" : ""}" data-ob-taxmode="exonerated">
                  <span class="ob-emoji">${icon("spark", 22)}</span>
                  <div><strong>Exonerado 0% (Amazonía / Especial)</strong><small class="subtle" style="display:block;font-weight:400;">Sin IGV en comprobantes</small></div>
                </button>
              </div>
            </div>`
          : `<div class="notice"><span>${icon("check", 15)} <strong>Listo para empezar rápido:</strong> Tus ventas generarán Notas de Venta numeradas al instante. Podrás activar SUNAT cuando gustes.</span></div>`
      }

      <div class="ob-footer-nav ${gFocus === "save" ? "ob-footer-guided-now" : ""}" id="ob-sunat-step-save">
        <button type="button" class="button" data-ob-goto="4">← Volver al Paso 4</button>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${gFocus === "save" ? guideArrow("PULSA PARA GUARDAR") : ""}
          <button type="button" class="button primary ob-continue-btn" id="ob-next-5">Guardar SUNAT y Continuar →</button>
        </div>
      </div>`;
  } else {
    const shareWhatsappUrl = `https://wa.me/?text=${encodeURIComponent(`Abre e instala el aplicativo de mi negocio en FLEXQR aquí: ${location.origin}/panel`)}`;
    stepBody = `
      <h2>Paso 6 de 6 · ¡Último paso! Descarga el aplicativo en tu celular</h2>
      <p class="ob-sub">Instala FLEXQR en la pantalla de tu móvil para entrar con 1 solo toque, vender rápido y recibir alertas de stock mínimo. Mira abajo los recortes paso a paso.</p>

      <div class="ob-notif-card" style="background:#ecfdf5;border-color:#6ee7b7;">
        <div>
          <strong class="inline-ico-text" style="font-size:16px;">${icon("smartphone", 18)} Instalación directa con 1 toque</strong>
          <p class="subtle" style="margin:4px 0 0;">Si ya estás en tu celular o computadora compatible, pulsa el botón para instalar el aplicativo ahora mismo.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="button primary" data-action="pwa-install">${icon("down", 15)} Descargar / Instalar Aplicativo Ahora</button>
          <a class="button" href="${shareWhatsappUrl}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 15)} Enviarme el link por WhatsApp al celular</a>
        </div>
      </div>

      <div class="ob-app-showcase">
        <div style="background:#10352e;border-radius:16px;padding:16px;color:#fff;">
          <small style="color:#6ee7b7;font-weight:700;display:block;margin-bottom:8px;">ASÍ SE VE EN TU CELULAR</small>
          <svg viewBox="0 0 260 360" style="width:100%;height:auto;display:block;" role="img" aria-label="Vista previa móvil de FLEXQR">
            <rect x="6" y="4" width="248" height="352" rx="26" fill="#0b241f" stroke="#2f7666" stroke-width="3"/>
            <rect x="16" y="14" width="228" height="332" rx="20" fill="#f6faf8"/>
            <rect x="16" y="14" width="228" height="54" rx="20" fill="#167e70"/>
            <rect x="16" y="44" width="228" height="24" fill="#167e70"/>
            <rect x="28" y="30" width="26" height="26" rx="7" fill="#ffffff"/>
            <text x="41" y="48" text-anchor="middle" fill="#167e70" font-size="15" font-weight="800">F</text>
            <text x="62" y="43" fill="#ffffff" font-size="11" font-weight="700">${esc((state.company?.name || "Mi Negocio").slice(0, 22))}</text>
            <text x="62" y="56" fill="#d1fae5" font-size="9">App instalada · Pantalla completa</text>
            <rect x="26" y="78" width="208" height="34" rx="8" fill="#fee2e2" stroke="#ef4444"/>
            <path d="M40 87l-6 11h12l-6-11z" fill="none" stroke="#991b1b" stroke-width="1.5" stroke-linejoin="round"/>
            <line x1="40" y1="91" x2="40" y2="94.5" stroke="#991b1b" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="40" cy="96.5" r="0.8" fill="#991b1b"/>
            <text x="51" y="99" fill="#991b1b" font-size="9.5" font-weight="700">ALERTA: 1 producto en stock mínimo</text>
            <rect x="26" y="120" width="100" height="50" rx="10" fill="#fff" stroke="#d5e4dc"/>
            <text x="34" y="137" fill="#52675f" font-size="9">Caja activa</text>
            <text x="34" y="157" fill="#10382f" font-size="14" font-weight="800">S/ 845.00</text>
            <rect x="134" y="120" width="100" height="50" rx="10" fill="#fff" stroke="#d5e4dc"/>
            <text x="142" y="137" fill="#52675f" font-size="9">Stock total</text>
            <text x="142" y="157" fill="#167e70" font-size="14" font-weight="800">${state.products.length} ítems</text>
            <rect x="26" y="180" width="208" height="48" rx="10" fill="#fff" stroke="#d5e4dc"/>
            <text x="36" y="201" fill="#1b302c" font-size="10.5" font-weight="700">Cobro táctil en 2 toques</text>
            <text x="36" y="216" fill="#52675f" font-size="9">Efectivo · Yape/Plin · Tarjeta · SUNAT</text>
            <rect x="176" y="191" width="48" height="24" rx="6" fill="#167e70"/>
            <text x="200" y="207" text-anchor="middle" fill="#fff" font-size="9" font-weight="700">Vender</text>
            <rect x="26" y="236" width="208" height="48" rx="10" fill="#fff" stroke="#d5e4dc"/>
            <text x="36" y="257" fill="#1b302c" font-size="10.5" font-weight="700">Escáner con cámara del móvil</text>
            <text x="36" y="272" fill="#52675f" font-size="9">Busca productos sin escribir</text>
            <rect x="16" y="302" width="228" height="44" fill="#fff"/>
            <line x1="16" y1="302" x2="244" y2="302" stroke="#dce6e0"/>
            <circle cx="35" cy="325" r="3" fill="#167e70"/>
            <text x="56" y="328" text-anchor="middle" fill="#167e70" font-size="9" font-weight="700">Stock</text>
            <text x="108" y="328" text-anchor="middle" fill="#52675f" font-size="9">Vender</text>
            <text x="162" y="328" text-anchor="middle" fill="#52675f" font-size="9">Caja</text>
            <text x="212" y="328" text-anchor="middle" fill="#52675f" font-size="9">Más</text>
          </svg>
        </div>

        <div>
          <strong>Guía paso a paso con recortes según tu celular:</strong>
          <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
            <button type="button" class="button small ${d.mobileTab === "android" ? "primary" : ""}" data-ob-ostab="android">${icon("android", 15)} Tengo Android (Chrome)</button>
            <button type="button" class="button small ${d.mobileTab === "ios" ? "primary" : ""}" data-ob-ostab="ios">${icon("apple", 15)} Tengo iPhone (Safari)</button>
          </div>

          ${
            d.mobileTab === "android"
              ? `<div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#1e293b"/><rect x="12" y="14" width="170" height="30" rx="15" fill="#334155"/><rect x="22" y="27" width="8" height="7" rx="1.5" fill="none" stroke="#6ee7b7" stroke-width="1.3"/><path d="M24 27v-2a2 2 0 0 1 4 0v2" fill="none" stroke="#6ee7b7" stroke-width="1.3"/><text x="35" y="33" fill="#e2e8f0" font-size="10">stock.comunidadfortaleza.com</text><circle cx="210" cy="29" r="15" fill="#dc2626"/><circle cx="210" cy="23" r="2" fill="#fff"/><circle cx="210" cy="29" r="2" fill="#fff"/><circle cx="210" cy="35" r="2" fill="#fff"/><text x="12" y="68" fill="#93c5fd" font-size="10" font-weight="700">Corte 1: Toca los 3 puntos (⋮) arriba</text></svg>
                    <div><strong>1. Toca los 3 puntitos (⋮) arriba a la derecha</strong><p class="subtle" style="margin:4px 0 0;">En el navegador Chrome de tu celular Android verás el icono de menú arriba a la derecha.</p></div>
                  </div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#f8fafc" stroke="#cbd5e1"/><rect x="14" y="12" width="212" height="36" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/><path d="M32 22v10m-3.5-3.5 3.5 3.5 3.5-3.5M26 35h12" fill="none" stroke="#14532d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="46" y="34" fill="#14532d" font-size="11.5" font-weight="800">Instalar aplicación</text><text x="14" y="68" fill="#475569" font-size="10" font-weight="700">Corte 2: Toca «Instalar aplicación»</text></svg>
                    <div><strong>2. Elige «Instalar aplicación» o «Agregar a pantalla principal»</strong><p class="subtle" style="margin:4px 0 0;">Confirma tocando <strong>Instalar</strong> en el aviso.</p></div>
                  </div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#0f172a"/><rect x="28" y="14" width="40" height="40" rx="11" fill="#167e70"/><text x="48" y="40" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">F</text><text x="48" y="70" text-anchor="middle" fill="#fff" font-size="9" font-weight="700">FLEXQR</text><text x="88" y="40" fill="#6ee7b7" font-size="11" font-weight="700">¡Ícono creado en tu inicio!</text><text x="88" y="56" fill="#cbd5e1" font-size="9.5">Ábrelo siempre con 1 toque</text></svg>
                    <div><strong>3. ¡Listo! Ábrelo desde el ícono verde FLEXQR</strong><p class="subtle" style="margin:4px 0 0;">Quedará junto a WhatsApp en la pantalla principal de tu celular.</p></div>
                  </div>
                </div>`
              : `<div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#1e293b"/><rect x="12" y="40" width="216" height="32" rx="8" fill="#334155"/><rect x="104" y="43" width="32" height="26" rx="6" fill="#dc2626"/><text x="120" y="61" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">↑</text><text x="14" y="26" fill="#93c5fd" font-size="10" font-weight="700">Corte 1: Toca «Compartir» (↑) abajo</text></svg>
                    <div><strong>1. Abre Safari en tu iPhone y toca «Compartir» (↑)</strong><p class="subtle" style="margin:4px 0 0;">Está en la barra inferior del navegador Safari.</p></div>
                  </div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#f8fafc" stroke="#cbd5e1"/><rect x="14" y="12" width="212" height="36" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/><rect x="24" y="23" width="14" height="14" rx="3" fill="none" stroke="#14532d" stroke-width="1.6"/><path d="M31 26.5v7M27.5 30h7" stroke="#14532d" stroke-width="1.6" stroke-linecap="round"/><text x="45" y="34" fill="#14532d" font-size="11" font-weight="800">Agregar a pantalla de inicio</text><text x="14" y="68" fill="#475569" font-size="10" font-weight="700">Corte 2: Elige «Agregar a inicio»</text></svg>
                    <div><strong>2. Toca «Agregar a pantalla de inicio»</strong><p class="subtle" style="margin:4px 0 0;">Luego pulsa <strong>Agregar</strong> en la esquina superior derecha.</p></div>
                  </div>
                  <div class="ob-cut-card">
                    <svg viewBox="0 0 240 84" aria-hidden="true"><rect width="240" height="84" rx="10" fill="#0f172a"/><rect x="28" y="14" width="40" height="40" rx="11" fill="#167e70"/><text x="48" y="40" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">F</text><text x="48" y="70" text-anchor="middle" fill="#fff" font-size="9" font-weight="700">FLEXQR</text><text x="88" y="40" fill="#6ee7b7" font-size="11" font-weight="700">¡Instalado en tu iPhone!</text><text x="88" y="56" fill="#cbd5e1" font-size="9.5">Sin barras y súper rápido</text></svg>
                    <div><strong>3. Entra directo como cualquier app de tu iPhone</strong><p class="subtle" style="margin:4px 0 0;">Todo tu inventario, caja y clientes siempre a la mano.</p></div>
                  </div>
                </div>`
          }
        </div>
      </div>

      <div class="ob-footer-nav">
        <button type="button" class="button" data-ob-goto="5">← Volver al Paso 5</button>
        <button type="button" class="button primary ob-continue-btn" id="ob-finish-all">${icon("check", 16)} ¡Todo listo! Entrar a mi Negocio →</button>
      </div>`;
  }

  return `<div class="ob-wizard">
    <div class="ob-hero-bar">
      <div>
        <small style="font-weight:700;letter-spacing:0.8px;color:#a7f3d0;">ASISTENTE GUIADO PASO A PASO</small>
        <h1>Preparemos «${esc(d.name || state.company?.name || "tu negocio")}» de forma fácil</h1>
        <p>Completa cada tarjeta a tu ritmo y pulsa <strong>Continuar</strong>. Si falta algún dato obligatorio te avisaremos en rojo para que no se pierda nada.</p>
      </div>
      <button type="button" class="button small" style="background:#ffffff22;color:#fff;border-color:#ffffff44;" data-nav="dashboard">Ir al panel →</button>
    </div>

    <div class="ob-stepper" role="tablist" aria-label="Pasos de configuración">
      ${stepsMeta
        .map(([num, label]) => {
          const isCurrent = d.step === num;
          const isDone = num < d.step || doneSet.has(["", "business", "locations", "inventory", "customers", "sunat", "complete"][num]);
          return `<button type="button" class="ob-step-pill ${isCurrent ? "is-current" : isDone ? "is-done" : ""}" data-ob-goto="${num}">
            <span class="ob-snum">${isDone && !isCurrent ? icon("check", 12) : num}</span>
            <span>${esc(label)}</span>
          </button>`;
        })
        .join("")}
    </div>

    <div class="ob-card-box">
      <div id="ob-red-alert" class="ob-red-banner" role="alert" ${d.alertMsg ? "" : "hidden"}>
        <span>${icon("alert", 17)}</span>
        <span id="ob-red-alert-text">${esc(d.alertMsg)}</span>
      </div>
      ${stepBody}
    </div>
  </div>`;
}

function showOnboardingFieldAlert(msg, selectorOrEl = null) {
  const d = ensureOnboardingDraft();
  d.alertMsg = msg;
  const banner = $("#ob-red-alert");
  const textNode = $("#ob-red-alert-text");
  document.querySelectorAll(".ob-input-error").forEach((el) => el.classList.remove("ob-input-error"));
  if (banner && textNode) {
    textNode.textContent = msg;
    banner.hidden = false;
  }
  const target =
    typeof selectorOrEl === "string" ? $(selectorOrEl) : selectorOrEl;
  if (target) {
    target.classList.add("ob-input-error");
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => target.focus?.(), 120);
  } else if (banner) {
    banner.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function clearOnboardingAlert() {
  const d = ensureOnboardingDraft();
  d.alertMsg = "";
  const banner = $("#ob-red-alert");
  if (banner) banner.hidden = true;
  document.querySelectorAll(".ob-input-error").forEach((el) => el.classList.remove("ob-input-error"));
}

function syncOnboardingDomInputs() {
  const d = ensureOnboardingDraft();
  if (d.step === 1) {
    if ($("#ob-biz-name")) d.name = $("#ob-biz-name").value;
    if ($("#ob-biz-phone")) d.phone = $("#ob-biz-phone").value;
    if ($("#ob-biz-address")) d.address = $("#ob-biz-address").value;
  } else if (d.step === 2) {
    document.querySelectorAll(".ob-sede-name").forEach((el) => {
      const idx = Number(el.dataset.sedeIdx);
      if (d.locations[idx]) d.locations[idx].name = el.value;
    });
    document.querySelectorAll(".ob-sede-addr").forEach((el) => {
      const idx = Number(el.dataset.sedeIdx);
      if (d.locations[idx]) d.locations[idx].address = el.value;
    });
    if ($("#ob-default-min")) d.defaultMinStock = Number($("#ob-default-min").value || 0);
    if ($("#ob-notif-check")) d.notificationsEnabled = $("#ob-notif-check").checked;
  } else if (d.step === 3) {
    document.querySelectorAll(".ob-item-name").forEach((el) => {
      const idx = Number(el.dataset.idx);
      if (d.items[idx]) d.items[idx].name = el.value;
    });
    document.querySelectorAll(".ob-item-cat").forEach((el) => {
      const idx = Number(el.dataset.idx);
      if (d.items[idx]) d.items[idx].category = el.value;
    });
    document.querySelectorAll(".ob-item-price").forEach((el) => {
      const idx = Number(el.dataset.idx);
      if (d.items[idx]) d.items[idx].price_soles = el.value;
    });
    document.querySelectorAll(".ob-item-qty").forEach((el) => {
      const idx = Number(el.dataset.idx);
      if (d.items[idx]) d.items[idx].quantity = el.value;
    });
    document.querySelectorAll(".ob-item-min").forEach((el) => {
      const idx = Number(el.dataset.idx);
      if (d.items[idx]) d.items[idx].minimum_stock = el.value;
    });
    if ($("#ob-paste-textarea")) d.pasteText = $("#ob-paste-textarea").value;
  } else if (d.step === 4) {
    if ($("#ob-cust-name")) d.manualCustomer.name = $("#ob-cust-name").value;
    if ($("#ob-cust-phone")) d.manualCustomer.phone = $("#ob-cust-phone").value;
    if ($("#ob-cust-doc")) d.manualCustomer.doc_number = $("#ob-cust-doc").value;
  } else if (d.step === 5) {
    if ($("#ob-sunat-ruc")) d.ruc = $("#ob-sunat-ruc").value.trim();
    if ($("#ob-sunat-legal")) d.legalName = $("#ob-sunat-legal").value;
    if ($("#ob-sunat-addr")) d.fiscalAddress = $("#ob-sunat-addr").value;
    if ($("#ob-sunat-last-b")) d.boletaLastNum = $("#ob-sunat-last-b").value.trim();
    if ($("#ob-sunat-last-f")) d.facturaLastNum = $("#ob-sunat-last-f").value.trim();
  }
}

function bindOnboardingViewEvents() {
  const root = $(".ob-wizard");
  if (!root) return;
  const d = ensureOnboardingDraft();

  root.querySelectorAll("[data-ob-goto]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      d.step = Number(btn.dataset.obGoto) || 1;
      renderContent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  });

  // Paso 1
  root.querySelectorAll("[data-ob-industry]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      d.industry = btn.dataset.obIndustry;
      renderContent(true);
    };
  });
  const next1 = $("#ob-next-1", root);
  if (next1) {
    next1.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      const cleanName = String(d.name || "").trim();
      if (!cleanName) {
        showOnboardingFieldAlert("ALERTA: Te falta ingresar el nombre comercial de tu negocio.", "#ob-biz-name");
        return;
      }
      next1.disabled = true;
      try {
        const res = await api("onboarding/save", {
          step: "business",
          name: cleanName,
          industry: d.industry,
          tagline: d.tagline,
          phone: d.phone,
          address: d.address,
        });
        state.onboarding = res.onboarding || state.onboarding;
        await load();
        d.step = 2;
        shell();
        toast(res.message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showOnboardingFieldAlert(err.message, "#ob-biz-name");
        next1.disabled = false;
      }
    };
  }

  // Paso 2
  root.querySelectorAll("[data-ob-sedemode]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      d.sedeMode = btn.dataset.obSedemode;
      if (d.sedeMode === "single") {
        d.locations = [d.locations[0] || { id: "", name: "Tienda Principal", address: d.address || "" }];
      } else if (d.locations.length < 2) {
        d.locations.push({ id: "", name: "Sucursal 2", address: "" });
      }
      renderContent(true);
    };
  });
  const addSedeBtn = $("#ob-add-sede", root);
  if (addSedeBtn) {
    addSedeBtn.onclick = () => {
      syncOnboardingDomInputs();
      d.locations.push({ id: "", name: `Sucursal ${d.locations.length + 1}`, address: "" });
      renderContent(true);
    };
  }
  root.querySelectorAll("[data-ob-remove-sede]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      const idx = Number(btn.dataset.obRemoveSede);
      if (d.locations.length > 1) d.locations.splice(idx, 1);
      renderContent(true);
    };
  });
  const minMinus = $("#ob-min-minus", root);
  const minPlus = $("#ob-min-plus", root);
  if (minMinus) {
    minMinus.onclick = () => {
      syncOnboardingDomInputs();
      d.defaultMinStock = Math.max(0, Number(d.defaultMinStock || 0) - 1);
      renderContent(true);
    };
  }
  if (minPlus) {
    minPlus.onclick = () => {
      syncOnboardingDomInputs();
      d.defaultMinStock = Math.min(999, Number(d.defaultMinStock || 0) + 1);
      renderContent(true);
    };
  }
  const reqNotifBtn = $("#ob-request-notif", root);
  if (reqNotifBtn) {
    reqNotifBtn.onclick = async () => {
      syncOnboardingDomInputs();
      if (typeof Notification === "undefined") {
        toast("Las alertas visuales internas ya están activadas.");
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        if (perm === "granted") {
          d.notificationsEnabled = true;
          try {
            new Notification("FLEXQR · Alertas Activadas", {
              body: `Te avisaremos cuando un producto baje a ${d.defaultMinStock} unidades o menos.`,
              icon: "/icons/icon-192.png",
            });
          } catch {}
          toast("¡Permiso de notificaciones activado!");
        } else {
          toast("Permiso no concedido; mantendremos las alertas rojas dentro del panel.");
        }
        renderContent(true);
      } catch {
        toast("Alertas visuales activadas en el panel.");
      }
    };
  }
  const next2 = $("#ob-next-2", root);
  if (next2) {
    next2.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      for (let i = 0; i < d.locations.length; i++) {
        if (!String(d.locations[i].name || "").trim()) {
          showOnboardingFieldAlert(
            `ALERTA: Te falta ingresar el nombre de la sede #${i + 1}.`,
            `.ob-sede-name[data-sede-idx="${i}"]`,
          );
          return;
        }
      }
      const minInput = $("#ob-default-min");
      const minVal = minInput?.value === "" ? NaN : Number(minInput?.value);
      if (!Number.isFinite(minVal) || minVal < 0) {
        showOnboardingFieldAlert("ALERTA: Te falta ingresar un stock mínimo válido (0 o mayor).", "#ob-default-min");
        return;
      }
      next2.disabled = true;
      try {
        const res = await api("onboarding/save", {
          step: "locations",
          sede_mode: d.sedeMode,
          locations: d.locations,
          default_min_stock: Math.round(minVal),
          notifications_enabled: d.notificationsEnabled,
        });
        state.onboarding = res.onboarding || state.onboarding;
        d.items.forEach((it) => {
          if (!it.name) it.minimum_stock = String(Math.round(minVal));
        });
        await load();
        d.step = 3;
        shell();
        toast(res.message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        next2.disabled = false;
      }
    };
  }

  // Paso 3
  const loadSamplesBtn = $("#ob-load-samples", root);
  if (loadSamplesBtn) {
    loadSamplesBtn.onclick = () => {
      syncOnboardingDomInputs();
      const samples = SAMPLE_PRODUCTS_BY_INDUSTRY[d.industry] || SAMPLE_PRODUCTS_BY_INDUSTRY.retail;
      d.items = samples.map((s) => ({ ...s, minimum_stock: String(d.defaultMinStock ?? s.minimum_stock) }));
      clearOnboardingAlert();
      toast("4 productos de ejemplo cargados. Revísalos o edítalos y pulsa Continuar.");
      renderContent(true);
    };
  }
  const togglePasteBtn = $("#ob-toggle-paste", root);
  if (togglePasteBtn) {
    togglePasteBtn.onclick = () => {
      syncOnboardingDomInputs();
      d.showPasteBox = !d.showPasteBox;
      renderContent(true);
    };
  }
  const parseLinesIntoItems = (rawText) => {
    const lines = String(rawText || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];
    for (let i = 0; i < lines.length; i++) {
      if (i === 0 && /nombre|producto|precio/i.test(lines[i]) && !/\d/.test(lines[i])) continue;
      const parts = lines[i].split(/[;,\t|]/).map((x) => x.trim());
      if (parts.length >= 2) {
        const hasCat = parts.length >= 4 && isNaN(Number(parts[1].replace(",", ".")));
        parsed.push({
          name: parts[0] || "",
          category: hasCat ? parts[1] || "General" : "General",
          price_soles: (hasCat ? parts[2] : parts[1])?.replace(",", ".") || "",
          quantity: (hasCat ? parts[3] : parts[2]) || "10",
          minimum_stock: (hasCat ? parts[4] : parts[3]) || String(d.defaultMinStock ?? 2),
        });
      }
    }
    return parsed;
  };
  const applyPasteBtn = $("#ob-apply-paste", root);
  if (applyPasteBtn) {
    applyPasteBtn.onclick = () => {
      syncOnboardingDomInputs();
      const rows = parseLinesIntoItems(d.pasteText);
      if (!rows.length) {
        showOnboardingFieldAlert(
          "ALERTA: Pega al menos una línea con formato «Nombre, Categoría, Precio, Stock».",
          "#ob-paste-textarea",
        );
        return;
      }
      d.items = rows;
      d.showPasteBox = false;
      clearOnboardingAlert();
      toast(`${rows.length} productos leídos de tu lista.`);
      renderContent(true);
    };
  }
  const csvProdInput = $("#ob-csv-products", root);
  if (csvProdInput) {
    csvProdInput.onchange = async () => {
      const file = csvProdInput.files?.[0];
      if (!file) return;
      const txt = await file.text();
      const rows = parseLinesIntoItems(txt);
      if (!rows.length) {
        showOnboardingFieldAlert("ALERTA: No encontramos filas válidas en el archivo CSV.");
        return;
      }
      d.items = rows;
      clearOnboardingAlert();
      toast(`${rows.length} productos cargados desde ${file.name}`);
      renderContent(true);
    };
  }
  const addItemBtn = $("#ob-add-item", root);
  if (addItemBtn) {
    addItemBtn.onclick = () => {
      syncOnboardingDomInputs();
      d.items.push({
        name: "",
        category: "General",
        price_soles: "",
        quantity: "",
        minimum_stock: String(d.defaultMinStock ?? 2),
      });
      renderContent(true);
    };
  }
  root.querySelectorAll("[data-ob-remove-item]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      const idx = Number(btn.dataset.obRemoveItem);
      if (d.items.length > 1) d.items.splice(idx, 1);
      renderContent(true);
    };
  });
  const skip3 = $("#ob-skip-3", root);
  if (skip3) {
    skip3.onclick = async () => {
      skip3.disabled = true;
      try {
        const res = await api("onboarding/save", { step: "inventory", skip: true, items: [] });
        state.onboarding = res.onboarding || state.onboarding;
        d.step = 4;
        renderContent(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        skip3.disabled = false;
      }
    };
  }
  const next3 = $("#ob-next-3", root);
  if (next3) {
    next3.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      const nonEmptyIndices = [];
      d.items.forEach((it, idx) => {
        if (String(it.name || "").trim() || String(it.price_soles || "").trim() || String(it.quantity || "").trim()) {
          nonEmptyIndices.push(idx);
        }
      });
      if (!nonEmptyIndices.length && state.products.length === 0) {
        showOnboardingFieldAlert(
          "ALERTA: Te falta ingresar al menos un producto (o pulsa «Cargar 4 ejemplos de mi rubro» / «Saltar por ahora»).",
          '.ob-item-name[data-idx="0"]',
        );
        return;
      }
      for (const idx of nonEmptyIndices) {
        const it = d.items[idx];
        if (!String(it.name || "").trim()) {
          showOnboardingFieldAlert(
            `ALERTA en fila #${idx + 1}: Te falta ingresar el nombre del producto.`,
            `.ob-item-name[data-idx="${idx}"]`,
          );
          return;
        }
        const pr = Number(String(it.price_soles || "").replace(",", "."));
        if (!Number.isFinite(pr) || pr <= 0) {
          showOnboardingFieldAlert(
            `ALERTA en «${it.name}» (fila #${idx + 1}): Te falta ingresar el precio de venta en soles.`,
            `.ob-item-price[data-idx="${idx}"]`,
          );
          return;
        }
        const qtRaw = String(it.quantity ?? "").trim();
        const qt = qtRaw === "" ? NaN : Number(qtRaw);
        if (!Number.isFinite(qt) || qt < 0) {
          showOnboardingFieldAlert(
            `ALERTA en «${it.name}» (fila #${idx + 1}): Te falta ingresar el stock inicial.`,
            `.ob-item-qty[data-idx="${idx}"]`,
          );
          return;
        }
      }
      next3.disabled = true;
      try {
        const res = await api("onboarding/save", {
          step: "inventory",
          skip: nonEmptyIndices.length === 0 && state.products.length > 0,
          items: nonEmptyIndices.map((idx) => d.items[idx]),
        });
        state.onboarding = res.onboarding || state.onboarding;
        d.items = [{ name: "", category: "General", price_soles: "", quantity: "", minimum_stock: String(d.defaultMinStock ?? 2) }];
        await load();
        d.step = 4;
        shell();
        toast(res.message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        next3.disabled = false;
      }
    };
  }

  // Paso 4 — Contactos móviles
  const mergeImportedContacts = (incoming = []) => {
    const seen = new Set(
      d.customers.map((c) => `${String(c.name || "").toLowerCase()}|${String(c.phone || "").replace(/\D+/g, "")}`),
    );
    let added = 0;
    for (const c of incoming) {
      const key = `${String(c.name || "").toLowerCase()}|${String(c.phone || "").replace(/\D+/g, "")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      d.customers.push(c);
      added++;
    }
    return added;
  };

  const pickContactsBtn = $("#ob-pick-contacts", root);
  if (pickContactsBtn) {
    pickContactsBtn.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      if (typeof navigator !== "undefined" && "contacts" in navigator && typeof navigator.contacts?.select === "function") {
        try {
          const picked = await navigator.contacts.select(["name", "tel", "email"], { multiple: true });
          if (Array.isArray(picked) && picked.length) {
            const mapped = picked
              .map((c) => ({
                name: (Array.isArray(c.name) ? c.name[0] : c.name) || (Array.isArray(c.tel) ? c.tel[0] : "") || "",
                phone: (Array.isArray(c.tel) ? c.tel[0] : c.tel) || "",
                email: (Array.isArray(c.email) ? c.email[0] : c.email) || "",
                source: "Contactos del móvil",
              }))
              .filter((c) => c.name || c.phone);
            const count = mergeImportedContacts(mapped);
            toast(`${count} contactos extraídos de tu celular.`);
            renderContent(true);
          }
        } catch (err) {
          if (err?.name !== "AbortError") {
            toast("No se pudo abrir la agenda directa; puedes subir el archivo .vcf de contactos.");
          }
        }
      } else {
        toast("Selecciona el archivo de contactos (.vcf o .csv) exportado de tu celular");
        $("#ob-vcf-file", root)?.click();
      }
    };
  }
  const vcfInput = $("#ob-vcf-file", root);
  if (vcfInput) {
    vcfInput.onchange = async () => {
      const file = vcfInput.files?.[0];
      if (!file) return;
      const textContent = await file.text();
      const parsed = /\.vcf$/i.test(file.name) || textContent.includes("BEGIN:VCARD")
        ? parseVcfContacts(textContent)
        : parseCsvContacts(textContent);
      if (!parsed.length) {
        showOnboardingFieldAlert("ALERTA: No se encontraron contactos con nombre o teléfono en el archivo seleccionado.");
        return;
      }
      const added = mergeImportedContacts(parsed);
      clearOnboardingAlert();
      toast(`¡${added} contactos importados desde ${file.name}!`);
      renderContent(true);
    };
  }
  const addCustBtn = $("#ob-add-cust", root);
  if (addCustBtn) {
    addCustBtn.onclick = () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      const name = String(d.manualCustomer.name || "").trim();
      const phone = String(d.manualCustomer.phone || "").trim();
      const doc = String(d.manualCustomer.doc_number || "").trim();
      if (!name) {
        showOnboardingFieldAlert("ALERTA: Te falta ingresar el nombre del cliente.", "#ob-cust-name");
        return;
      }
      if (doc && !/^\d{8}$|^\d{11}$/.test(doc)) {
        showOnboardingFieldAlert("ALERTA: El documento del cliente debe tener 8 dígitos (DNI) u 11 dígitos (RUC).", "#ob-cust-doc");
        return;
      }
      d.customers.unshift({ name, phone, doc_number: doc, source: "Registro manual" });
      d.manualCustomer = { name: "", phone: "", doc_number: "" };
      renderContent(true);
    };
  }
  root.querySelectorAll("[data-ob-del-cust]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      d.customers.splice(Number(btn.dataset.obDelCust), 1);
      renderContent(true);
    };
  });
  const clearContactsBtn = $("#ob-clear-contacts", root);
  if (clearContactsBtn) {
    clearContactsBtn.onclick = () => {
      d.customers = [];
      renderContent(true);
    };
  }
  const saveStep4 = async (customersPayload) => {
    const res = await api("onboarding/save", { step: "customers", customers: customersPayload });
    state.onboarding = res.onboarding || state.onboarding;
    d.customers = [];
    await load();
    d.step = 5;
    shell();
    toast(res.message);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const skip4 = $("#ob-skip-4", root);
  if (skip4) {
    skip4.onclick = async () => {
      skip4.disabled = true;
      try {
        await saveStep4([]);
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        skip4.disabled = false;
      }
    };
  }
  const next4 = $("#ob-next-4", root);
  if (next4) {
    next4.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      if (String(d.manualCustomer.name || "").trim()) {
        d.customers.push({
          name: d.manualCustomer.name.trim(),
          phone: d.manualCustomer.phone.trim(),
          doc_number: d.manualCustomer.doc_number.trim(),
          source: "Registro manual",
        });
        d.manualCustomer = { name: "", phone: "", doc_number: "" };
      }
      next4.disabled = true;
      try {
        await saveStep4(d.customers);
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        next4.disabled = false;
      }
    };
  }

  // Paso 5 — SUNAT Guiado con flecha animada y auto-avance de cursor/scroll
  const advanceSunatGuide = (nextFocus, targetInputSelector = "") => {
    d.sunatGuideFocus = nextFocus;
    renderContent(true);
    requestAnimationFrame(() => {
      const section = document.querySelector(`#ob-sunat-step-${nextFocus}`);
      if (section && typeof section.scrollIntoView === "function") {
        section.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (targetInputSelector) {
        const inp = document.querySelector(targetInputSelector);
        if (inp) {
          inp.focus({ preventScroll: true });
          if (typeof inp.select === "function" && inp.tagName === "INPUT") {
            inp.setSelectionRange?.(inp.value.length, inp.value.length);
          }
        }
      }
    });
  };

  root.querySelectorAll("[data-ob-docmode]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      d.docMode = btn.dataset.obDocmode;
      if (d.docMode === "sunat") {
        advanceSunatGuide("series");
      } else {
        advanceSunatGuide("save", "#ob-next-5");
      }
    };
  });

  root.querySelectorAll("[data-ob-continuity]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      const mode = btn.dataset.obContinuity;
      d.continuityMode = mode;
      if (mode === "new_safe_series") {
        d.boletaSerie = "B002";
        d.facturaSerie = "F002";
        d.boletaLastNum = "0";
        d.facturaLastNum = "0";
        advanceSunatGuide("ruc", "#ob-sunat-ruc");
      } else if (mode === "first_time") {
        d.boletaSerie = "B001";
        d.facturaSerie = "F001";
        d.boletaLastNum = "0";
        d.facturaLastNum = "0";
        advanceSunatGuide("ruc", "#ob-sunat-ruc");
      } else {
        d.boletaSerie = "B001";
        d.facturaSerie = "F001";
        advanceSunatGuide("correlatives", "#ob-sunat-last-b");
      }
    };
  });

  const lastBInp = $("#ob-sunat-last-b", root);
  const lastFInp = $("#ob-sunat-last-f", root);
  if (lastBInp) {
    lastBInp.oninput = () => {
      d.boletaLastNum = lastBInp.value;
      const pv = $("#ob-prev-b", root);
      if (pv) pv.textContent = `${d.boletaSerie || "B001"}-${String((Number(d.boletaLastNum || 0) || 0) + 1).padStart(8, "0")}`;
    };
    lastBInp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        lastFInp?.focus();
      }
    };
  }
  if (lastFInp) {
    lastFInp.oninput = () => {
      d.facturaLastNum = lastFInp.value;
      const pv = $("#ob-prev-f", root);
      if (pv) pv.textContent = `${d.facturaSerie || "F001"}-${String((Number(d.facturaLastNum || 0) || 0) + 1).padStart(8, "0")}`;
    };
    lastFInp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        advanceSunatGuide("ruc", "#ob-sunat-ruc");
      }
    };
  }
  const corrNextBtn = $("#ob-corr-next-btn", root);
  if (corrNextBtn) {
    corrNextBtn.onclick = () => {
      syncOnboardingDomInputs();
      advanceSunatGuide("ruc", "#ob-sunat-ruc");
    };
  }

  const rucInp = $("#ob-sunat-ruc", root);
  if (rucInp) {
    rucInp.oninput = () => {
      const digits = rucInp.value.replace(/\D+/g, "").slice(0, 11);
      if (rucInp.value !== digits) rucInp.value = digits;
      d.ruc = digits;
      if (digits.length === 11) {
        clearOnboardingAlert();
        advanceSunatGuide("legal", "#ob-sunat-legal");
      }
    };
    rucInp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (d.ruc.length === 11) advanceSunatGuide("legal", "#ob-sunat-legal");
      }
    };
  }

  const legalInp = $("#ob-sunat-legal", root);
  if (legalInp) {
    legalInp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        syncOnboardingDomInputs();
        if (String(d.legalName || "").trim().length >= 3) {
          advanceSunatGuide("igv");
        }
      }
    };
    legalInp.onchange = () => {
      syncOnboardingDomInputs();
      if (String(d.legalName || "").trim().length >= 3 && d.sunatGuideFocus === "legal") {
        advanceSunatGuide("igv");
      }
    };
  }

  root.querySelectorAll("[data-ob-taxmode]").forEach((btn) => {
    btn.onclick = () => {
      syncOnboardingDomInputs();
      d.taxMode = btn.dataset.obTaxmode;
      d.taxModePicked = true;
      advanceSunatGuide("save", "#ob-next-5");
    };
  });

  const lookupRucBtn = $("#ob-lookup-ruc", root);
  if (lookupRucBtn) {
    lookupRucBtn.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      if (!/^\d{11}$/.test(d.ruc)) {
        showOnboardingFieldAlert("ALERTA: Ingresa los 11 dígitos numéricos de tu RUC para consultarlo.", "#ob-sunat-ruc");
        return;
      }
      lookupRucBtn.disabled = true;
      try {
        const info = await api("lookup/identity", { type: "RUC", number: d.ruc });
        if (info?.name) d.legalName = info.name;
        if (info?.address) d.fiscalAddress = info.address;
        toast("Datos del RUC completados automáticamente");
        advanceSunatGuide(d.legalName ? "igv" : "legal", d.legalName ? "" : "#ob-sunat-legal");
      } catch (err) {
        showOnboardingFieldAlert(`ALERTA en RUC: ${err.message}`, "#ob-sunat-ruc");
        lookupRucBtn.disabled = false;
      }
    };
  }
  const next5 = $("#ob-next-5", root);
  if (next5) {
    next5.onclick = async () => {
      syncOnboardingDomInputs();
      clearOnboardingAlert();
      if (d.docMode === "sunat") {
        if (!/^\d{11}$/.test(d.ruc)) {
          showOnboardingFieldAlert(
            "ALERTA: Te falta ingresar un RUC válido de 11 dígitos (o selecciona «Solo Notas de Venta»).",
            "#ob-sunat-ruc",
          );
          return;
        }
        if (!String(d.legalName || "").trim()) {
          showOnboardingFieldAlert(
            "ALERTA: Te falta ingresar la Razón Social o Nombre Legal de tu RUC.",
            "#ob-sunat-legal",
          );
          return;
        }
      }
      next5.disabled = true;
      try {
        const res = await api("onboarding/save", {
          step: "sunat",
          doc_mode: d.docMode,
          ruc: d.ruc,
          legal_name: d.legalName || d.name || state.company?.name,
          trade_name: d.name || state.company?.name,
          address: d.fiscalAddress || d.address,
          tax_mode: d.taxMode,
          continuity_mode: d.continuityMode || "first_time",
          boleta_serie: d.boletaSerie || "B001",
          factura_serie: d.facturaSerie || "F001",
          boleta_last_number: Number(d.boletaLastNum || 0) || 0,
          factura_last_number: Number(d.facturaLastNum || 0) || 0,
          environment: "test",
        });
        state.onboarding = res.onboarding || state.onboarding;
        await load();
        d.step = 6;
        shell();
        toast(res.message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showOnboardingFieldAlert(
          err.message,
          err.message.includes("Razón") ? "#ob-sunat-legal" : "#ob-sunat-ruc",
        );
        next5.disabled = false;
      }
    };
  }

  // Paso 6 — App Móvil y Finalizar
  root.querySelectorAll("[data-ob-ostab]").forEach((btn) => {
    btn.onclick = () => {
      d.mobileTab = btn.dataset.obOstab;
      renderContent(true);
    };
  });
  const finishBtn = $("#ob-finish-all", root);
  if (finishBtn) {
    finishBtn.onclick = async () => {
      finishBtn.disabled = true;
      try {
        const res = await api("onboarding/save", { step: "complete" });
        state.onboarding = res.onboarding || { completed: true };
        if (location.search.includes("bienvenida")) {
          history.replaceState(null, "", "/panel");
        }
        await load();
        state.route = "dashboard";
        shell();
        toast(res.message || "¡Tu negocio está listo para trabajar!");
      } catch (err) {
        showOnboardingFieldAlert(err.message);
        finishBtn.disabled = false;
      }
    };
  }
}

function supplierModal(id=null) {
  const s=state.suppliers.find((item)=>item.id===id);
  modal(
    s?"Editar proveedor":"Nuevo proveedor",
    `<div class="form-grid">${field("Nombre del proveedor","name","text",s?.name||"",'required maxlength="140"')}${field("Persona de contacto","contact_name","text",s?.contact_name||"",'maxlength="100"')}${field("Teléfono","phone","tel",s?.phone||"",'maxlength="40"')}${field("Correo electrónico","email","email",s?.email||"",'maxlength="180"')}<label class="field"><span>Calificación (1 a 3)</span><select name="rating" id="supplier-modal-rating">${supplierRatingOptionsHtml(s?.rating)}</select><small class="subtle">1 = Mala · 2 = Bueno · 3 = Excelente. Clasifica automáticamente al proveedor.</small></label>${field("Notas","notes","text",s?.notes||"",'maxlength="500"')}<label class="check-field"><input name="active" type="checkbox" ${!s||s.active?"checked":""}> Proveedor activo</label></div><p class="subtle">Al desactivar un proveedor, el historial y las asignaciones existentes se conservan.</p>`,
    "Guardar proveedor",
    (v)=>saved("suppliers",{...(s?{id:s.id}:{}),name:v.name,contact_name:v.contact_name,phone:v.phone,email:v.email,rating:v.rating?Number(v.rating):null,notes:v.notes,active:v.active==="on"}),
  );
}
function locationModal(id=null) {
  const l=state.locations.find((item)=>item.id===id);
  modal(
    l?"Editar sede":"Agregar sede",
    `<div class="form-grid">
      ${field("Nombre de la sede","name","text",l?.name||"",'required maxlength="120"')}
      ${field("Dirección","address","text",l?.address||"",'maxlength="240"')}
      <div class="field full vp-gps-box">
        <div class="vp-gps-head">
          <div>
            <strong>Ubicación GPS exacta de esta sede (opcional · anti-errores multi-sede)</strong>
            <small>Permite identificar automáticamente en qué tienda cayó un Yape/Plin y en qué sede está cada colaborador.</small>
          </div>
          <button type="button" class="button small secondary" id="btn-loc-capture-gps">${icon("spark", 14)} Usar mi ubicación GPS actual</button>
        </div>
        <div class="form-grid" style="margin-top:8px;">
          <label class="field"><span>Latitud</span><input name="lat" id="loc-lat" type="number" step="0.000001" value="${l?.lat != null ? esc(l.lat) : ""}" placeholder="Ej. -12.073145"></label>
          <label class="field"><span>Longitud</span><input name="lng" id="loc-lng" type="number" step="0.000001" value="${l?.lng != null ? esc(l.lng) : ""}" placeholder="Ej. -77.049821"></label>
          <label class="field"><span>Radio de detección (metros)</span><input name="geofence_radius_m" type="number" min="30" max="5000" step="10" value="${l?.geofence_radius_m || 150}"></label>
        </div>
        <small id="loc-gps-status" class="subtle">${l?.lat != null && l?.lng != null ? `Coordenadas guardadas (${Number(l.lat).toFixed(5)}, ${Number(l.lng).toFixed(5)})` : "Sin coordenadas GPS todavía."}</small>
      </div>
      <label class="check-field"><input name="active" type="checkbox" ${!l||l.active?"checked":""} ${l?.is_default?"disabled":""}> Sede activa</label>
      <label class="check-field"><input name="is_default" type="checkbox" ${l?.is_default?"checked":""}> Usar como sede principal para la web</label>
    </div><p class="subtle">Una sede nueva empieza con existencias pendientes de contar. Las ventas y ajustes se guardarán por sede.</p>`,
    "Guardar sede",
    (v)=>saved("locations",{
      ...(l?{id:l.id}:{}),
      name:v.name,
      address:v.address,
      lat:v.lat !== "" ? Number(v.lat) : null,
      lng:v.lng !== "" ? Number(v.lng) : null,
      geofence_radius_m:v.geofence_radius_m ? Number(v.geofence_radius_m) : 150,
      active:l?.is_default?true:v.active==="on",
      is_default:v.is_default==="on",
    }),
  );
  const capBtn = $("#btn-loc-capture-gps");
  const latInp = $("#loc-lat");
  const lngInp = $("#loc-lng");
  const gpsSt = $("#loc-gps-status");
  if (capBtn) {
    capBtn.onclick = () => {
      if (!navigator.geolocation) {
        if (gpsSt) gpsSt.textContent = "Este navegador no soporta geolocalización GPS.";
        return;
      }
      capBtn.disabled = true;
      if (gpsSt) gpsSt.textContent = "Obteniendo coordenadas GPS precisas…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (latInp) latInp.value = pos.coords.latitude.toFixed(6);
          if (lngInp) lngInp.value = pos.coords.longitude.toFixed(6);
          if (gpsSt) gpsSt.textContent = `Ubicación capturada con precisión de ±${Math.round(pos.coords.accuracy || 0)} m. Pulsa «Guardar sede».`;
          capBtn.disabled = false;
        },
        (err) => {
          if (gpsSt) gpsSt.textContent = "No se pudo leer el GPS (" + (err.message || "permiso denegado") + ").";
          capBtn.disabled = false;
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    };
  }
}
function suppliersView() {
  const canEdit=["owner","inventory","support"].includes(state.user.role);
  const canPay=["owner","support"].includes(state.user.role);
  const allSuppliers=state.suppliers||[];
  const purchases=state.purchases||[];
  const tierCounts={excelente:0,bueno:0,mala:0,unrated:0};
  for(const s of allSuppliers){tierCounts[getSupplierTier(s.rating).key]++;}
  const activeTier=state.supplierTierFilter||"";
  const list=activeTier?allSuppliers.filter((s)=>getSupplierTier(s.rating).key===activeTier):allSuppliers;
  return head("Proveedores y Compras","Calificación (1 a 3), ingreso ágil de mercadería con flete, costo promedio y cuentas por pagar.",(canEdit?btn("Recibir mercadería / Compra","purchase-new","","bag")+btn("Nuevo proveedor","supplier-new","primary","plus"):""))+
  `<section class="card table-card"><div class="toolbar"><span class="count">${list.length} ${list.length===1?"proveedor":"proveedores"}${activeTier?` de ${allSuppliers.length}`:""}</span><label class="supplier-filter-label"><span>Clasificación</span><select id="supplier-tier-filter" aria-label="Filtrar proveedores por clasificación"><option value="" ${!activeTier?"selected":""}>Todas (${allSuppliers.length})</option><option value="excelente" ${activeTier==="excelente"?"selected":""}>Excelente · 3 (${tierCounts.excelente})</option><option value="bueno" ${activeTier==="bueno"?"selected":""}>Bueno · 2 (${tierCounts.bueno})</option><option value="mala" ${activeTier==="mala"?"selected":""}>Mala · 1 (${tierCounts.mala})</option><option value="unrated" ${activeTier==="unrated"?"selected":""}>Sin calificar (${tierCounts.unrated})</option></select></label></div>${list.length?`<div class="table-wrap"><table><thead><tr><th>Proveedor</th><th>Calificación (1–3)</th><th>Clasificación</th><th>Contacto</th><th>Teléfono</th><th>Productos</th><th>Estado</th>${canEdit?"<th>Acciones</th>":""}</tr></thead><tbody>${list.map(s=>{const tier=getSupplierTier(s.rating);return `<tr><td><strong>${esc(s.name)}</strong></td><td>${canEdit?`<select class="supplier-rate-select" data-supplier-rate="${esc(s.id)}" aria-label="Calificar a ${esc(s.name)}">${supplierRatingOptionsHtml(s.rating)}</select>`:`<span class="badge ${tier.badgeClass}">${esc(tier.scoreText)}</span>`}</td><td><span class="badge ${tier.badgeClass}">${esc(tier.label)}</span></td><td>${esc(s.contact_name||"—")}</td><td>${esc(s.phone||"—")}</td><td>${s.product_count}</td><td><span class="badge ${s.active?"stock-green":"gray"}">${s.active?"Activo":"Inactivo"}</span></td>${canEdit?`<td><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="button small" data-purchase-supplier="${esc(s.id)}">Comprar</button><button class="button small" data-supplier-edit="${esc(s.id)}">Editar</button></div></td>`:""}</tr>`;}).join("")}</tbody></table></div>`:empty(activeTier?"Ningún proveedor en esta clasificación":"Todavía no hay proveedores",activeTier?"Prueba cambiando el filtro o califica un proveedor del 1 al 3.":"Agrega un proveedor y podrás calificarlo y registrar ingresos de mercadería.",canEdit?btn("Agregar proveedor","supplier-new","small primary","plus"):"")}</section>`+
  `<section class="card table-card" style="margin-top:16px"><div class="card-head"><div><h2>Historial de Compras e Ingresos de Mercadería (${purchases.length})</h2><p>Modo híbrido: suma stock al instante, prorratea flete en el costo promedio e imprime etiquetas QR</p></div>${canEdit ? (hasPlanFeature("purchases_kardex") ? btn("Nuevo ingreso","purchase-new","small primary","plus") : `<button type="button" class="button small is-locked-btn" data-locked-feature="purchases_kardex">${icon("lock", 13)} Nuevo ingreso</button>`) : ""}</div>${purchases.length?`<div class="table-wrap"><table><thead><tr><th>Código / Fecha</th><th>Proveedor / Sede</th><th>Comprobante</th><th>Prendas</th><th>Flete</th><th>Total</th><th>Pago / Saldo</th><th>Etiquetas</th></tr></thead><tbody>${purchases.slice(0,30).map((pu)=>`<tr><td><strong>${esc(pu.purchase_code)}</strong><div class="date-small">${date(pu.created_at)}</div></td><td><strong>${esc(pu.supplier_name)}</strong><div class="date-small">${esc(pu.location_name)}</div></td><td>${pu.doc_type==="01"?`Factura ${esc(pu.doc_serie)}-${esc(pu.doc_number)}`:pu.doc_type==="03"?`Boleta ${esc(pu.doc_serie)}-${esc(pu.doc_number)}`:"Ingreso rápido"}</td><td>${pu.units} unid.</td><td>${cash(pu.freight_cents)}</td><td><strong>${cash(pu.total_cents)}</strong></td><td>${pu.payment_status==="paid"?`<span class="badge stock-green">Pagado</span>`:`<span class="badge orange">Debe ${cash(pu.balance_due_cents)}</span>${pu.due_date?`<div class="date-small">Vence: ${esc(pu.due_date)}</div>`:""}${canPay?` <button type="button" class="button small" data-purchase-pay="${esc(pu.id)}">Abonar</button>`:""}`}</td><td><button type="button" class="button small" data-purchase-qr="${esc(pu.id)}">${icon("qr",13)} Imprimir QR</button></td></tr>`).join("")}</tbody></table></div>`:empty("Registra tu primer ingreso de mercadería","Al recibir prendas de tu proveedor, súmalas aquí en 1 paso para actualizar costos promedio e imprimir etiquetas QR.",canEdit ? (hasPlanFeature("purchases_kardex") ? btn("Recibir mercadería","purchase-new","small primary","plus") : `<button type="button" class="button small is-locked-btn" data-locked-feature="purchases_kardex">${icon("lock", 13)} Recibir mercadería (Plan Negocio)</button>`) : "")}</section>`;
}
function locationsView() {
  const canEdit=state.user.role==="owner";
  const maxLocs = state.subscription?.limits?.max_locations || 1;
  const activeLocs = state.locations.filter((l) => l.active).length;
  const addLocBtn = canEdit
    ? (canAddLocation() ? btn("Agregar sede","location-new","primary","plus") : `<button type="button" class="button is-locked-btn" data-locked-feature="extra_locations">${icon("lock", 14)} Agregar sede (+S/ 59.90/mes)</button>`)
    : "";
  const gpsLockBtn = !hasPlanFeature("gps_multisede")
    ? `<button type="button" class="button small is-locked-btn" data-locked-feature="gps_multisede">${icon("lock", 13)} Geocerca GPS Multi-Sede</button>`
    : "";
  return head("Sedes",`Existencias y ventas organizadas por ubicación · ${activeLocs} de ${maxLocs} activas en tu plan.`,gpsLockBtn + (gpsLockBtn && addLocBtn ? " " : "") + addLocBtn)+`<section class="card table-card"><div class="toolbar"><span class="count">${state.locations.length} sedes</span><span class="subtle">Sede seleccionada: ${esc(state.locations.find(l=>l.id===state.activeLocationId)?.name||"—")}</span></div>${state.locations.length?`<div class="table-wrap"><table><thead><tr><th>Sede</th><th>Dirección</th><th>Stock registrado</th><th>Estado</th><th>Web</th>${canEdit?"<th></th>":""}</tr></thead><tbody>${state.locations.map(l=>`<tr><td><strong>${esc(l.name)}</strong>${l.is_default?'<span class="badge blue">Principal</span>':''}</td><td>${esc(l.address||"—")}</td><td>${l.counted_products||0} productos contados</td><td><span class="badge ${l.active?"stock-green":"gray"}">${l.active?"Activa":"Inactiva"}</span></td><td>${l.is_default?"Stock del catálogo público":"Solo inventario local"}</td>${canEdit?`<td><button class="button small" data-location-edit="${esc(l.id)}">Editar</button></td>`:""}</tr>`).join("")}</tbody></table></div>`:""}<p class="subtle location-note">La sede principal controla disponibilidad en la web. Las demás sedes mantienen su stock y ventas por separado.</p></section>`;
}
function auditView() {
  const q = state.search.toLowerCase(),
    rows = state.audit.filter((r) =>
      [r.actor_email, r.action, r.target_id].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  const perPage = 25;
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  state.page = Math.min(state.page, pages);
  const pageRows = rows.slice((state.page - 1) * perPage, state.page * perPage);
  return (
    head(
      "Auditoría",
      "Quién cambió cada registro, cuándo y qué información guardó.",
    ) +
    `<section class="card"><div class="toolbar">${searchControl("Buscar usuario, acción o registro…")}<span class="count">Últimos ${state.audit.length} eventos</span></div>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Registro</th><th></th></tr></thead><tbody>${pageRows.map((r) => `<tr><td>${date(r.created_at)}</td><td>${esc(r.actor_email)}</td><td>${esc(r.action)}</td><td>${esc(r.target_id)}</td><td><button class="button small" data-audit-detail="${esc(r.id)}">Ver cambio</button></td></tr>`).join("")}</tbody></table></div>${rows.length > perPage ? `<div class="table-foot"><span>Mostrando ${(state.page - 1) * perPage + 1}–${Math.min(state.page * perPage, rows.length)} de ${rows.length}</span><div class="pagination"><button data-action="prev" ${state.page === 1 ? "disabled" : ""}>←</button><span class="current">${state.page} / ${pages}</span><button data-action="next" ${state.page === pages ? "disabled" : ""}>→</button></div></div>` : ""}` : empty("Sin eventos para esta búsqueda", "Prueba con otro usuario o registro.")}</section>`
  );
}
function positionPill() {
  document.querySelectorAll(".t-tabs").forEach((root) => {
    const tab = $('[aria-selected="true"]', root),
      pill = $(".t-tabs-pill", root);
    if (tab && pill) {
      pill.style.width = tab.offsetWidth + "px";
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    }
  });
}
function modal(title, body, submit = "Guardar", handler = null) {
  clearTimeout(closeTimer);
  modalCloseGuard = null;
  focusBefore = document.activeElement;
  const d = $("#dialog"),
    m = $("#modal");
  $("#btn-burst-cam", m)?._burstState?.stop?.();
  const submitLabel =
    typeof submit === "string"
      ? submit
      : submit && typeof submit === "object" && submit.label
        ? String(submit.label)
        : "Guardar";
  document.body.classList.add("has-open-dialog");
  m.classList.remove("is-open", "is-closing");
  m.innerHTML = `<div class="sheet-grabber"></div><form id="modal-form"><div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2><button type="button" class="icon-button" data-action="close" aria-label="Cerrar">${icon("close")}</button></div><div class="modal-body">${body}<p class="form-error" id="form-error" role="alert"></p></div><div class="modal-actions"><button type="button" class="button" data-action="close">${handler ? "Cancelar" : "Cerrar"}</button>${handler ? `<button class="button primary" type="submit">${esc(submitLabel)}</button>` : ""}</div></form>`;
  d.setAttribute("aria-labelledby", "dialog-title");
  if (!d.open) d.showModal();
  const liveToast = $("#yape-live-toast");
  if (liveToast && d && liveToast.parentElement !== d) {
    d.appendChild(liveToast);
  }
  requestAnimationFrame(() => {
    m.classList.add("is-open");
    const isNarrowMobile = typeof matchMedia === "function" && matchMedia("(max-width:640px)").matches;
    if (!isNarrowMobile) {
      ($("input:not([type=hidden]),select", m) || $("button", m))?.focus();
    }
  });
  $("#modal-form").onsubmit = async (e) => {
    e.preventDefault();
    if (!handler) return;
    const button = $("button[type=submit]", e.target);
    button.disabled = true;
    $("#form-error").textContent = "";
    try {
      await handler(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      $("#form-error").textContent = err.message;
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  };
}
let modalCloseGuard = null;
function closeModal(force = false) {
  if (!force && typeof modalCloseGuard === "function") {
    const allow = modalCloseGuard();
    if (!allow) return false;
  }
  modalCloseGuard = null;
  const m = $("#modal");
  const isClosingCheckout = Boolean($("#pay-method", m));
  if (isClosingCheckout) {
    state.selectedVerifiedPaymentId = "";
    state.selectedVerifiedPayment = null;
  }
  m.classList.remove("is-open");
  m.classList.add("is-closing");
  closeTimer = setTimeout(() => {
    const dlg = $("#dialog");
    const liveToast = $("#yape-live-toast");
    if (liveToast && dlg && liveToast.parentElement === dlg) {
      document.body.appendChild(liveToast);
    }
    dlg.close();
    document.body.classList.remove("has-open-dialog");
    m.classList.remove("is-closing");
    if (focusBefore?.isConnected) focusBefore.focus();
  }, 150);
  return true;
}
function bugReportModal() {
  const sectionLabel = routes[state.route]?.[0] || "Panel general";
  const companyName = state.company?.name || "Mi Negocio";
  const userName = state.user?.name || "Usuario";
  const userEmail = state.user?.email || "No registrado";
  const userRole = roleNames[state.user?.role] || state.user?.role || "Propietario";
  const screenSize = `${window.innerWidth}x${window.innerHeight}`;
  const isMobile = window.innerWidth <= 768 ? "Celular / Tablet" : "Computadora";
  const nowLima = new Date().toLocaleString("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "short",
    timeStyle: "short",
  });
  const currentUrl = location.href;

  const buildPayload = (vals) => {
    const category = String(vals.category || "Error o bug en el sistema").trim();
    const section = String(vals.section || sectionLabel).trim();
    const detail = String(vals.detail || "").trim();
    const expected = String(vals.expected || "").trim();
    const subject = `[FLEXQR Bug] ${category} · ${section} (${companyName})`;
    const bodyLines = [
      "Hola Fabrizzio,",
      "",
      "Quiero reportar un error o bug encontrado en FLEXQR Stock Manager:",
      "",
      `• Tipo de reporte: ${category}`,
      `• Sección afectada: ${section}`,
      `• Qué ocurrió: ${detail || "(Pendiente de describir)"}`,
      ...(expected ? [`• Qué esperaba que pasara: ${expected}`] : []),
      "",
      "--- Datos automáticos del sistema ---",
      `• Empresa: ${companyName}`,
      `• Usuario: ${userName} (${userRole} · ${userEmail})`,
      `• Dispositivo: ${isMobile} (${screenSize})`,
      `• Fecha/Hora Lima: ${nowLima}`,
      `• URL: ${currentUrl}`,
      `• Navegador: ${navigator.userAgent}`,
      "",
      "(Si tienes una captura de pantalla del error, adjúntala aquí antes de enviar.)",
    ];
    const body = bodyLines.join("\n");
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SOCIAL_LINKS.bugEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const mailtoUrl = `mailto:${SOCIAL_LINKS.bugEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const waUrl = `https://wa.me/${SOCIAL_LINKS.whatsappNumber}?text=${encodeURIComponent(`${subject}\n\n${body}`)}`;
    return { subject, body, gmailUrl, mailtoUrl, waUrl };
  };

  modal(
    "¿Encontraste un error o bug? Repórtalo",
    `<p class="subtle" style="margin-top:0;">Cuéntanos brevemente qué pasó. Al continuar se abrirá el <strong>Gmail de Fabrizzio Peláez (${esc(SOCIAL_LINKS.bugEmail)})</strong> con todos los datos técnicos prellenados para resolverlo rápido.</p>
    <div class="form-grid bug-modal-grid">
      <label class="field">
        <span>Tipo de problema *</span>
        <select name="category" id="bug-category" required>
          <option value="Error visual o pantalla cortada">Error visual o pantalla cortada</option>
          <option value="Botón no responde o no guarda">Botón no responde o no guarda</option>
          <option value="Error en inventario, stock o fotos">Error en inventario, stock o fotos</option>
          <option value="Error en ventas POS, caja o SUNAT">Error en ventas POS, caja o SUNAT</option>
          <option value="Error al ingresar con Google">Error al ingresar con Google</option>
          <option value="Sugerencia o mejora">Sugerencia o mejora</option>
        </select>
      </label>
      <label class="field">
        <span>¿En qué sección ocurrió? *</span>
        <input name="section" id="bug-section" type="text" required maxlength="100" value="${esc(sectionLabel)}" placeholder="Ej. Inventario · Nuevo producto">
      </label>
      <label class="field full">
        <span>Describe qué pasó *</span>
        <textarea name="detail" id="bug-detail" rows="3" required maxlength="1200" placeholder="Ej. Al presionar el botón X en Nuevo producto se cortó el formulario..."></textarea>
      </label>
      <label class="field full">
        <span>¿Qué esperabas que pasara? (opcional)</span>
        <input name="expected" id="bug-expected" type="text" maxlength="400" placeholder="Ej. Que se cierre el modal limpiamente sin errores">
      </label>
      <div class="field full bug-meta-preview">
        <strong class="inline-ico-text">${icon("info", 14)} Datos que se prellenarán automáticamente en el correo:</strong>
        <ul>
          <li><strong>Destinatario:</strong> Fabrizzio Peláez (${esc(SOCIAL_LINKS.bugEmail)})</li>
          <li><strong>Empresa / Usuario:</strong> ${esc(companyName)} · ${esc(userName)} (${esc(userRole)})</li>
          <li><strong>Sección y pantalla:</strong> ${esc(sectionLabel)} · ${esc(isMobile)} (${esc(screenSize)})</li>
          <li><strong>Fecha Lima:</strong> ${esc(nowLima)}</li>
        </ul>
      </div>
      <div class="field full bug-alt-actions">
        <button type="button" class="button small" id="btn-bug-mailto">${icon("mail", 14)} Abrir en app de correo</button>
        <button type="button" class="button small" id="btn-bug-whatsapp">${icon("whatsapp", 14)} Enviar por WhatsApp</button>
        <button type="button" class="button small text" id="btn-bug-copy">${icon("clipboard", 14)} Copiar reporte</button>
      </div>
    </div>`,
    "Abrir Gmail prellenado →",
    async (v) => {
      if (!String(v.detail || "").trim()) {
        throw Error("ALERTA: Por favor describe brevemente qué error o bug ocurrió.");
      }
      const p = buildPayload(v);
      window.open(p.gmailUrl, "_blank", "noopener,noreferrer");
      toast("Abriendo Gmail prellenado para Fabrizzio Peláez");
      closeModal(true);
    },
  );

  const readCurrentForm = () => ({
    category: $("#bug-category")?.value || "",
    section: $("#bug-section")?.value || sectionLabel,
    detail: $("#bug-detail")?.value || "",
    expected: $("#bug-expected")?.value || "",
  });

  $("#btn-bug-mailto")?.addEventListener("click", () => {
    const v = readCurrentForm();
    if (!v.detail.trim()) {
      $("#form-error").textContent = "ALERTA: Describe primero qué error o bug ocurrió.";
      $("#bug-detail")?.focus();
      return;
    }
    const p = buildPayload(v);
    location.href = p.mailtoUrl;
  });

  $("#btn-bug-whatsapp")?.addEventListener("click", () => {
    const v = readCurrentForm();
    if (!v.detail.trim()) {
      $("#form-error").textContent = "ALERTA: Describe primero qué error o bug ocurrió.";
      $("#bug-detail")?.focus();
      return;
    }
    const p = buildPayload(v);
    window.open(p.waUrl, "_blank", "noopener,noreferrer");
    toast("Abriendo WhatsApp con tu reporte prellenado");
  });

  $("#btn-bug-copy")?.addEventListener("click", async () => {
    const p = buildPayload(readCurrentForm());
    const fullText = `Para: ${SOCIAL_LINKS.bugEmail}\nAsunto: ${p.subject}\n\n${p.body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      toast("Texto del reporte copiado al portapapeles");
    } catch {
      toast("No se pudo copiar automáticamente; usa Abrir Gmail prellenado");
    }
  });
}
const field = (label, name, type = "text", value = "", extra = "") =>
  `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const cents = (v) => {
  if (!/^\d+(\.\d{1,2})?$/.test(String(v)))
    throw Error("Ingresa un importe en soles con hasta dos decimales.");
  return Math.round(Number(v) * 100);
};
async function saved(path, payload) {
  const result = await api(path, payload);
  await load();
  closeModal(true);
  shell();
  toast(result.message || "Operación registrada");
  return result;
}
function countModal(sku) {
  const p = state.products.find((p) => p.sku === sku);
  modal(
    "Contar inventario",
    `<div class="count-product">${photo(p)}<div><strong>${esc(p.name)}</strong><p>${esc(p.sku)} · ${esc(state.locations.find(l=>l.id===state.activeLocationId)?.name||"Sede principal")} · ${p.on_hand === null ? "Sin conteo previo" : p.on_hand + " unidades físicas"}</p></div></div><p>Registra la cantidad física de esta sede. Las reservas web se descuentan de la sede principal.</p><div class="form-grid">${field("Cantidad física", "quantity", "number", p.on_hand ?? "", 'required min="0" step="1"')}${field("Motivo", "note", "text", "Conteo físico", 'required maxlength="200"')}</div>`,
    "Confirmar conteo",
    (v) =>
      saved("inventory/count", {
        sku: p.sku,
        location_id: state.activeLocationId,
        quantity: Number(v.quantity),
        version: p.version,
        note: v.note,
      }),
  );
}

// ============================================================================
// Milestone 3: Stock Transfer Modal & Distribution Inspector
// ============================================================================
async function transferModal(sku) {
  const p = state.products.find((item) => item.sku === sku);
  if (!p) {
    toast("Producto no encontrado.");
    return;
  }

  // 1. Fetch live branch distribution from backend
  let distribution = [];
  let totalOnHand = p.aggregate_on_hand ?? p.on_hand ?? 0;
  try {
    const res = await api("inventory/distribution?sku=" + encodeURIComponent(sku));
    if (res && res.distribution) {
      distribution = res.distribution;
      totalOnHand = res.total_on_hand ?? totalOnHand;
    }
  } catch (_) {
    distribution = (state.locations || []).filter((l) => l.active).map((loc) => {
      const isCurrent = loc.id === state.activeLocationId;
      const onHand = isCurrent ? (p.on_hand ?? null) : null;
      return {
        location_id: loc.id,
        location_name: loc.name,
        on_hand: onHand,
        reserved: isCurrent && loc.is_default ? (p.reserved ?? 0) : 0,
        available: isCurrent ? (p.available ?? null) : null,
        is_default: loc.is_default ? 1 : 0,
        is_active: 1,
      };
    });
  }

  const activeBranches = distribution.filter((d) => d.is_active);

  const renderDistributionCard = (prod, totalQty) => `
    <div class="distribution-card">
      <div class="distribution-product-info">
        ${photo(prod)}
        <div>
          <strong>${esc(prod.name)}</strong>
          <p>${esc(prod.sku)} · ${esc(prod.category || "Sin categoría")}</p>
        </div>
      </div>
      <div class="distribution-total-badge">
        <span class="subtle">Stock total empresa</span>
        <strong>${totalQty} unid.</strong>
      </div>
    </div>`;

  // If fewer than 2 active branches exist, inform user
  if (activeBranches.length < 2) {
    modal(
      "Traslado de inventario",
      `<div class="transfer-modal-body">
        <div class="distribution-inspector">${renderDistributionCard(p, totalOnHand)}</div>
        <div class="notice">
          <strong>Se requieren al menos 2 sedes activas</strong>
          <p>Para trasladar stock entre sedes, registra o activa otra sede en el módulo de Sedes.</p>
        </div>
      </div>`,
      "Cerrar",
      null
    );
    return;
  }

  const inspectorHtml = `
    <div class="distribution-inspector">
      ${renderDistributionCard(p, totalOnHand)}
      <div class="distribution-table-wrap">
        <table class="distribution-table">
          <thead>
            <tr>
              <th>Sede</th>
              <th>Stock físico</th>
              <th>Reservas</th>
              <th>Disponible</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${distribution.map((d) => `
              <tr class="${d.location_id === state.activeLocationId ? "active-branch-row" : ""}">
                <td>
                  <strong>${esc(d.location_name)}</strong>
                  ${d.is_default ? '<span class="badge small-badge">Principal</span>' : ""}
                  ${d.location_id === state.activeLocationId ? '<span class="badge small-badge blue">Sede actual</span>' : ""}
                </td>
                <td>${d.on_hand === null ? "—" : d.on_hand}</td>
                <td>${d.reserved || 0}</td>
                <td><strong>${d.available === null ? "Por contar" : d.available}</strong></td>
                <td>${d.available === null ? '<span class="badge orange">Por contar</span>' : d.available === 0 ? '<span class="badge red">Agotado</span>' : `<span class="badge ${d.available <= (p.minimum_stock ?? 2) ? "stock-yellow" : "stock-green"}">${d.available} disp.</span>`}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  let initialOrigin = activeBranches.find((d) => d.location_id === state.activeLocationId && (d.available || 0) > 0);
  if (!initialOrigin) {
    initialOrigin = activeBranches.find((d) => (d.available || 0) > 0) || activeBranches[0];
  }

  const initialOriginId = initialOrigin.location_id;
  const initialDestBranches = activeBranches.filter((d) => d.location_id !== initialOriginId);
  const initialDestId = initialDestBranches[0]?.location_id || "";

  const initialOriginAvail = Math.max(0, initialOrigin.available ?? 0);

  const formHtml = `
    <div class="transfer-modal-body">
      ${inspectorHtml}
      <div class="transfer-form-section">
        <div class="form-grid">
          <label class="field">
            <span>Sede de origen</span>
            <select name="from_location_id" id="transfer-from-select" required>
              ${activeBranches.map((d) => `
                <option value="${esc(d.location_id)}" ${d.location_id === initialOriginId ? "selected" : ""}>
                  ${esc(d.location_name)} (${d.available === null ? "Por contar" : d.available + " disp."})
                </option>
              `).join("")}
            </select>
            <small id="origin-stock-helper" class="stock-helper ${initialOriginAvail <= 0 ? "text-danger" : ""}">
              ${initialOriginAvail <= 0 ? `La sede seleccionada no tiene stock disponible (${initialOriginAvail} unid.).` : `Disponible para trasladar: ${initialOriginAvail} unid.`}
            </small>
          </label>
          <label class="field">
            <span>Sede de destino</span>
            <select name="to_location_id" id="transfer-to-select" required>
              ${initialDestBranches.map((d) => `
                <option value="${esc(d.location_id)}" ${d.location_id === initialDestId ? "selected" : ""}>
                  ${esc(d.location_name)} (${d.available === null ? "Por contar" : d.available + " disp."})
                </option>
              `).join("")}
            </select>
            <small id="dest-stock-helper" class="stock-helper">Selecciona la sede receptora.</small>
          </label>
          <label class="field">
            <span>Cantidad a trasladar</span>
            <div class="qty-input-wrap">
              <input name="quantity" id="transfer-qty-input" type="number" min="1" max="${initialOriginAvail}" step="1" value="${initialOriginAvail > 0 ? "1" : ""}" ${initialOriginAvail <= 0 ? "disabled" : ""} required placeholder="0">
              <button type="button" class="button small text" id="transfer-max-btn">Máx</button>
            </div>
          </label>
          <label class="field">
            <span>Motivo o nota (opcional)</span>
            <input name="note" id="transfer-note-input" type="text" maxlength="240" placeholder="Ej. Reposición para fin de semana">
          </label>
        </div>
        <div class="transfer-preview-card" id="transfer-preview"></div>
      </div>
    </div>
  `;

  const handler = async (v) => {
    const fromId = v.from_location_id;
    const toId = v.to_location_id;
    const quantity = Number(v.quantity);
    const note = (v.note || "").trim();

    if (!fromId || !toId) throw Error("Selecciona sede de origen y sede de destino.");
    if (fromId === toId) throw Error("La sede de origen y destino deben ser distintas.");
    if (!quantity || quantity <= 0 || !Number.isInteger(quantity))
      throw Error("La cantidad a trasladar debe ser un número entero mayor a 0.");

    const originRow = distribution.find((d) => d.location_id === fromId);
    const originAvail = Math.max(0, originRow?.available ?? 0);
    if (quantity > originAvail)
      throw Error(`Stock insuficiente en origen. Disponible: ${originAvail}, solicitado: ${quantity}.`);

    const res = await api("inventory/transfer", {
      sku: p.sku,
      from_location_id: fromId,
      to_location_id: toId,
      quantity,
      note: note || undefined,
    });

    await load();
    closeModal();
    shell();

    const transferCode = res.transfer?.transfer_code || res.transfer_code || "";
    toast(`Traslado ${transferCode} completado exitosamente.`);
  };

  modal("Traslado de inventario entre sedes", formHtml, "Confirmar traslado", handler);

  requestAnimationFrame(() => {
    const fromSelect = $("#transfer-from-select");
    const toSelect = $("#transfer-to-select");
    const qtyInput = $("#transfer-qty-input");
    const maxBtn = $("#transfer-max-btn");
    const originHelper = $("#origin-stock-helper");
    const previewEl = $("#transfer-preview");
    const submitBtn = $("#modal-form button[type=submit]");

    if (!fromSelect || !toSelect || !qtyInput) return;

    function updatePreview() {
      if (!previewEl) return;
      const qty = Number(qtyInput.value) || 0;
      const origin = distribution.find((d) => d.location_id === fromSelect.value);
      const dest = distribution.find((d) => d.location_id === toSelect.value);
      if (!origin || !dest || qty <= 0) {
        previewEl.innerHTML = '<span class="subtle">Selecciona sedes y cantidad para ver la proyección del traslado.</span>';
        return;
      }
      const origBefore = origin.on_hand ?? 0;
      const origAfter = origBefore - qty;
      const destBefore = dest.on_hand ?? 0;
      const destAfter = destBefore + qty;
      previewEl.innerHTML = `
        <div class="preview-route">
          <span><strong>${esc(origin.location_name)}</strong> (${origBefore} → <strong>${origAfter}</strong>)</span>
          <span class="preview-arrow">⟶ ${qty} unid. ⟶</span>
          <span><strong>${esc(dest.location_name)}</strong> (${destBefore} → <strong>${destAfter}</strong>)</span>
        </div>
      `;
    }

    function syncDestinationOptions() {
      const selectedOriginId = fromSelect.value;
      const currentDestId = toSelect.value;
      const originRow = distribution.find((d) => d.location_id === selectedOriginId);
      const originAvail = Math.max(0, originRow?.available ?? 0);

      const destBranches = activeBranches.filter((d) => d.location_id !== selectedOriginId);
      toSelect.innerHTML = destBranches
        .map(
          (d) => `
        <option value="${esc(d.location_id)}" ${d.location_id === currentDestId ? "selected" : ""}>
          ${esc(d.location_name)} (${d.available === null ? "Por contar" : d.available + " disp."})
        </option>
      `,
        )
        .join("");

      if (!destBranches.some((d) => d.location_id === toSelect.value) && destBranches.length) {
        toSelect.value = destBranches[0].location_id;
      }

      qtyInput.max = String(originAvail);

      if (originAvail <= 0) {
        qtyInput.value = "";
        qtyInput.disabled = true;
        if (submitBtn) submitBtn.disabled = true;
        originHelper.classList.add("text-danger");
        originHelper.textContent = `La sede seleccionada no tiene stock disponible (${originAvail} unid.).`;
      } else {
        qtyInput.disabled = false;
        if (submitBtn) submitBtn.disabled = false;
        originHelper.classList.remove("text-danger");
        originHelper.textContent = `Disponible para trasladar: ${originAvail} unid.`;
        if (Number(qtyInput.value) > originAvail || !qtyInput.value) {
          qtyInput.value = originAvail > 0 ? "1" : "";
        }
      }
      updatePreview();
    }

    fromSelect.onchange = () => syncDestinationOptions();
    toSelect.onchange = () => updatePreview();

    qtyInput.oninput = () => {
      const val = Number(qtyInput.value);
      const max = Number(qtyInput.max);
      if (val > max) {
        qtyInput.setCustomValidity(`Máximo ${max} unidades disponibles en origen.`);
      } else if (val <= 0 || !Number.isInteger(val)) {
        qtyInput.setCustomValidity("Ingresa una cantidad entera mayor a 0.");
      } else {
        qtyInput.setCustomValidity("");
      }
      updatePreview();
    };

    if (maxBtn) {
      maxBtn.onclick = () => {
        const max = Number(qtyInput.max) || 0;
        if (max > 0) {
          qtyInput.value = String(max);
          qtyInput.setCustomValidity("");
          updatePreview();
        }
      };
    }

    updatePreview();
  });
}
function resolvePhotoMime(file) {
  const rawType = String(file?.type || "").trim().toLowerCase();
  if (rawType === "image/jpg") return "image/jpeg";
  if (["image/png", "image/jpeg", "image/webp"].includes(rawType)) return rawType;
  const name = String(file?.name || "").toLowerCase();
  if (/\.jpe?g$/.test(name)) return "image/jpeg";
  if (/\.png$/.test(name)) return "image/png";
  if (/\.webp$/.test(name)) return "image/webp";
  return "";
}
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error("No se pudo leer la fotografía"));
    reader.readAsDataURL(file);
  });
}
async function optimizePhotoToWebp(file) {
  const origMime = resolvePhotoMime(file);
  if (
    typeof createImageBitmap !== "function" ||
    typeof document === "undefined" ||
    !origMime
  ) {
    return null;
  }
  let bmp = null;
  try {
    bmp = await createImageBitmap(file);
    const maxDim = 1600;
    const longest = Math.max(bmp.width || 0, bmp.height || 0);
    if (!longest) return null;
    const scale = longest > maxDim ? maxDim / longest : 1;
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.84),
    );
    if (!blob || blob.type !== "image/webp" || (blob.size >= file.size && scale === 1)) {
      return null;
    }
    const dataUrl = await readPhoto(blob);
    return {
      data: String(dataUrl).split(",")[1],
      name: String(file.name || "foto").replace(/\.[^.]+$/, "") + ".webp",
      type: "image/webp",
    };
  } catch {
    return null;
  } finally {
    bmp?.close?.();
  }
}
function photoDraftModal(initialFiles = null) {
  return photoBatchStudioModal(initialFiles);
}

async function prepareStagedPhotoItem(file) {
  const mime = resolvePhotoMime(file);
  if (!mime) throw Error("Solo se permiten fotografías JPG, PNG o WebP.");
  if (file.size > 5 * 1024 * 1024) throw Error(`La foto "${file.name}" supera el límite de 5 MB.`);
  const optimized = await optimizePhotoToWebp(file);
  if (optimized) {
    return {
      kind: "staged",
      data: optimized.data,
      name: optimized.name,
      type: optimized.type,
      displayUrl: `data:${optimized.type};base64,${optimized.data}`,
    };
  }
  const dataUrl = await readPhoto(file);
  return {
    kind: "staged",
    data: dataUrl.split(",")[1],
    name: file.name || "foto.jpg",
    type: mime,
    displayUrl: dataUrl,
  };
}

function attachWhatsappDialogDrop(dialogEl, { onFiles, label = "Suelta aquí tus imágenes para cargarlas al instante" }) {
  if (!dialogEl) return () => {};
  const host = $("#modal") || dialogEl;
  let overlay = host.querySelector(".wa-drop-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "wa-drop-overlay";
    overlay.hidden = true;
    overlay.innerHTML = `<div class="wa-drop-box">${icon("camera", 34)}<strong>${esc(label)}</strong><span>También puedes copiar una foto y pegar con Ctrl + V</span></div>`;
    host.appendChild(overlay);
  }
  let depth = 0;
  const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");
  const onDragEnter = (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth++;
    overlay.hidden = false;
  };
  const onDragOver = (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    overlay.hidden = false;
  };
  const onDragLeave = (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay.hidden = true;
  };
  const onDrop = (e) => {
    depth = 0;
    overlay.hidden = true;
    if (e.target?.closest?.("[data-card-drop-idx]")) return;
    const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/") || resolvePhotoMime(f));
    if (!files.length) return;
    e.preventDefault();
    onFiles(files);
  };
  const onPaste = (e) => {
    if (!dialogEl.open) return;
    const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith("image/") || resolvePhotoMime(f));
    if (!files.length) return;
    e.preventDefault();
    onFiles(files);
  };
  dialogEl.addEventListener("dragenter", onDragEnter);
  dialogEl.addEventListener("dragover", onDragOver);
  dialogEl.addEventListener("dragleave", onDragLeave);
  dialogEl.addEventListener("drop", onDrop);
  document.addEventListener("paste", onPaste);
  return () => {
    dialogEl.removeEventListener("dragenter", onDragEnter);
    dialogEl.removeEventListener("dragover", onDragOver);
    dialogEl.removeEventListener("dragleave", onDragLeave);
    dialogEl.removeEventListener("drop", onDrop);
    document.removeEventListener("paste", onPaste);
  };
}

async function photoBatchStudioModal(initialFilesOrItems = null) {
  const usesFashionSpecs = industryUsesFashionSpecs();
  const orderedCategories = orderedAllCategories(state.products);
  const suppliersList = (state.suppliers || []).filter((s) => s.active);
  const defaultLocId = state.activeLocationId || (state.locations || []).find((l) => l.is_default)?.id || "location-main";

  const studioState = {
    groupingMode: "separate", // 'same' | 'separate'
    groups: [], // [{ id, photos: [stagedItem], name, category, price, cost, quantity, size, color, supplier_id }]
    busy: false,
  };

  const makeEmptyGroup = (photoItems = [], idxSeed = 0) => ({
    id: `grp-${Math.random().toString(36).slice(2, 9)}`,
    photos: photoItems.slice(0, 3),
    name: "",
    category: orderedCategories[0] || "General",
    price: "",
    cost: "",
    quantity: "3",
    size: usesFashionSpecs ? "Standard" : "",
    color: usesFashionSpecs ? "" : "",
    supplier_id: suppliersList[0]?.id || "",
    _num: idxSeed + 1,
  });

  const addIncoming = async (filesOrStaged) => {
    const arr = Array.from(filesOrStaged || []);
    if (!arr.length) return;
    const prepared = [];
    for (const item of arr) {
      if (item && item.kind === "staged" && item.data) {
        prepared.push(item);
      } else {
        prepared.push(await prepareStagedPhotoItem(item));
      }
    }
    if (!prepared.length) return;

    if (studioState.groupingMode === "same") {
      if (!studioState.groups.length) studioState.groups.push(makeEmptyGroup([], 0));
      const g = studioState.groups[0];
      for (const ph of prepared) {
        if (g.photos.length < 3) g.photos.push(ph);
      }
    } else {
      for (const ph of prepared) {
        if (studioState.groups.length >= 12) break;
        studioState.groups.push(makeEmptyGroup([ph], studioState.groups.length));
      }
    }
    renderBatchStudio();
  };

  function regroupMode(nextMode) {
    if (nextMode === studioState.groupingMode) return;
    const allPhotos = studioState.groups.flatMap((g) => g.photos);
    studioState.groupingMode = nextMode;
    if (!allPhotos.length) {
      studioState.groups = [];
    } else if (nextMode === "same") {
      const firstG = studioState.groups[0] || makeEmptyGroup([], 0);
      studioState.groups = [{ ...firstG, photos: allPhotos.slice(0, 3) }];
    } else {
      studioState.groups = allPhotos.slice(0, 12).map((ph, idx) => makeEmptyGroup([ph], idx));
    }
    renderBatchStudio();
  }

  function renderBatchStudio() {
    const root = $("#batch-studio-root");
    if (!root) return;
    const totalGroups = studioState.groups.length;
    const isSame = studioState.groupingMode === "same";

    root.innerHTML = `
      <div class="batch-wa-banner" id="batch-wa-dropzone">
        <div class="batch-wa-banner-left">
          ${icon("camera", 26)}
          <div>
            <strong>Arrastra tus fotos aquí como en WhatsApp (o pega con Ctrl + V)</strong>
            <small>Acepta varias imágenes a la vez (JPG, PNG, WebP). Sin pasos pesados ni esperar a cada archivo.</small>
          </div>
        </div>
        <label class="button primary small" style="cursor:pointer;margin:0;">
          ${icon("plus", 14)} Elegir fotos del dispositivo
          <input type="file" id="batch-pick-files" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden>
        </label>
      </div>

      <div class="batch-mode-selector" role="group" aria-label="¿Las fotos son del mismo producto o distintos?">
        <button type="button" class="batch-mode-btn ${isSame ? "is-active" : ""}" data-batch-mode="same">
          <strong>${icon("check", 15)} Son del MISMO ${usesFashionSpecs ? "vestido / producto" : "producto"}</strong>
          <small>Une las fotos (hasta 3) en 1 solo artículo con portada principal</small>
        </button>
        <button type="button" class="batch-mode-btn ${!isSame ? "is-active" : ""}" data-batch-mode="separate">
          <strong>${icon("grid", 15)} Son ${usesFashionSpecs ? "vestidos / productos" : "productos"} DISTINTOS (${totalGroups || "Varios"})</strong>
          <small>Cada foto crea su propio producto para subir varios a la vez</small>
        </button>
      </div>

      ${
        totalGroups > 0
          ? `${
              !isSame && totalGroups > 1
                ? `<div class="batch-copy-toolbar">
                    <span>Completar rápido: usa Categoría, Precio, Stock y Proveedor del #1 en los demás:</span>
                    <button type="button" class="button small secondary" id="batch-copy-all">Copiar datos del #1 a todos →</button>
                  </div>`
                : ""
            }
            <div class="batch-cards-list">
              ${studioState.groups
                .map(
                  (grp, gIdx) => `<article class="batch-item-card" data-card-drop-idx="${gIdx}">
                    <div class="batch-item-photos">
                      ${grp.photos
                        .map(
                          (ph, pIdx) => `<div class="batch-thumb-wrap">
                            <img src="${esc(ph.displayUrl)}" alt="Foto ${gIdx + 1}-${pIdx + 1}">
                            <button type="button" class="batch-thumb-del" data-del-grp="${gIdx}" data-del-ph="${pIdx}" aria-label="Quitar foto">×</button>
                          </div>`,
                        )
                        .join("")}
                      ${
                        grp.photos.length < 3
                          ? `<label class="batch-add-angle" title="Agregar otra foto al mismo producto">
                              <span>+ Foto</span>
                              <input type="file" data-add-angle="${gIdx}" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden>
                            </label>`
                          : ""
                      }
                    </div>
                    <div class="batch-item-fields">
                      <label><span>Nombre producto #${gIdx + 1} *</span><input type="text" data-bfield="name" data-gidx="${gIdx}" value="${esc(grp.name)}" placeholder="${usesFashionSpecs ? "Ej. Vestido Gala Rubí" : "Ej. Producto #"+(gIdx+1)}"></label>
                      <label><span>Categoría</span><select data-bfield="category" data-gidx="${gIdx}">${orderedCategories.map((c) => `<option value="${esc(c)}" ${grp.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
                      <label><span>Precio S/ *</span><input type="number" step="0.01" min="0" data-bfield="price" data-gidx="${gIdx}" value="${esc(grp.price)}" placeholder="149.00"></label>
                      <label><span>Costo S/</span><input type="number" step="0.01" min="0" data-bfield="cost" data-gidx="${gIdx}" value="${esc(grp.cost)}" placeholder="75.00"></label>
                      <label><span>Stock</span><input type="number" step="1" min="0" data-bfield="quantity" data-gidx="${gIdx}" value="${esc(grp.quantity)}" placeholder="3"></label>
                      ${
                        usesFashionSpecs
                          ? `<label><span>Talla</span><input type="text" data-bfield="size" data-gidx="${gIdx}" value="${esc(grp.size)}" placeholder="M / Standard"></label>
                             <div class="batch-color-cell">
                               <span>Color</span>
                               <input type="text" data-bfield="color" data-gidx="${gIdx}" value="${esc(grp.color)}" placeholder="Ej. Negro">
                               <div class="batch-mini-swatches">
                                 ${PRODUCT_COLOR_PALETTE.slice(0, 8)
                                   .map(
                                     (cp) => `<button type="button" class="batch-mini-dot ${String(grp.color || "").toLowerCase() === cp.name.toLowerCase() ? "is-picked" : ""}" style="background:${cp.hex};" data-bcolor="${esc(cp.name)}" data-gidx="${gIdx}" title="${esc(cp.name)}"></button>`,
                                   )
                                   .join("")}
                               </div>
                             </div>`
                          : ""
                      }
                      <button type="button" class="button small danger-outline" data-remove-grp="${gIdx}" style="align-self:end;">Quitar</button>
                    </div>
                  </article>`,
                )
                .join("")}
            </div>
            <div class="batch-footer-bar">
              ${
                state.remote
                  ? `<button type="button" class="button" id="batch-save-drafts" ${studioState.busy ? "disabled" : ""}>${icon("folder", 14)} Guardar solo fotos (${totalGroups} pendientes)</button>`
                  : ""
              }
              <button type="button" class="button primary" id="batch-create-now" ${studioState.busy ? "disabled" : ""}>${icon("check", 15)} Crear ${totalGroups === 1 ? "producto" : `los ${totalGroups} productos`} en Inventario →</button>
            </div>`
          : `<div class="batch-empty-hint">Suelta 1 o varias imágenes arriba para empezar. Si subes varias fotos, te dejaremos elegir en 1 clic si son del <strong>mismo producto</strong> o <strong>productos distintos</strong>.</div>`
      }
    `;

    $("#batch-pick-files").onchange = async (e) => {
      const files = Array.from(e.target?.files || []);
      e.target.value = "";
      try {
        await addIncoming(files);
      } catch (err) {
        toast(err.message);
      }
    };
    root.querySelectorAll("[data-batch-mode]").forEach((btn) => {
      btn.onclick = () => regroupMode(btn.dataset.batchMode);
    });
    const copyBtn = $("#batch-copy-all");
    if (copyBtn && studioState.groups.length > 1) {
      copyBtn.onclick = () => {
        const firstG = studioState.groups[0];
        for (let i = 1; i < studioState.groups.length; i++) {
          studioState.groups[i].category = firstG.category;
          studioState.groups[i].price = firstG.price;
          studioState.groups[i].cost = firstG.cost;
          studioState.groups[i].quantity = firstG.quantity;
          if (usesFashionSpecs && firstG.size) studioState.groups[i].size = firstG.size;
        }
        renderBatchStudio();
        toast("Categoría, precio, costo y stock copiados a todas las tarjetas");
      };
    }
    root.querySelectorAll("[data-bfield]").forEach((inp) => {
      inp.oninput = () => {
        const g = studioState.groups[Number(inp.dataset.gidx)];
        if (g) g[inp.dataset.bfield] = inp.value;
      };
      inp.onchange = () => {
        const g = studioState.groups[Number(inp.dataset.gidx)];
        if (g) g[inp.dataset.bfield] = inp.value;
      };
    });
    root.querySelectorAll("[data-bcolor]").forEach((dot) => {
      dot.onclick = () => {
        const idx = Number(dot.dataset.gidx);
        const g = studioState.groups[idx];
        if (!g) return;
        g.color = dot.dataset.bcolor;
        renderBatchStudio();
      };
    });
    root.querySelectorAll("[data-del-grp]").forEach((btn) => {
      btn.onclick = () => {
        const gIdx = Number(btn.dataset.delGrp);
        const pIdx = Number(btn.dataset.delPh);
        const g = studioState.groups[gIdx];
        if (!g) return;
        g.photos.splice(pIdx, 1);
        if (!g.photos.length) studioState.groups.splice(gIdx, 1);
        renderBatchStudio();
      };
    });
    root.querySelectorAll("[data-remove-grp]").forEach((btn) => {
      btn.onclick = () => {
        studioState.groups.splice(Number(btn.dataset.removeGrp), 1);
        renderBatchStudio();
      };
    });
    root.querySelectorAll("[data-add-angle]").forEach((inp) => {
      inp.onchange = async () => {
        const gIdx = Number(inp.dataset.addAngle);
        const file = inp.files?.[0];
        inp.value = "";
        if (!file || !studioState.groups[gIdx]) return;
        try {
          studioState.groups[gIdx].photos.push(await prepareStagedPhotoItem(file));
          renderBatchStudio();
        } catch (err) {
          toast(err.message);
        }
      };
    });
    root.querySelectorAll("[data-card-drop-idx]").forEach((card) => {
      card.ondragover = (e) => {
        e.preventDefault();
        card.classList.add("is-card-drop-over");
      };
      card.ondragleave = () => card.classList.remove("is-card-drop-over");
      card.ondrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        card.classList.remove("is-card-drop-over");
        const gIdx = Number(card.dataset.cardDropIdx);
        const grp = studioState.groups[gIdx];
        if (!grp) return;
        const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/") || resolvePhotoMime(f));
        for (const f of files) {
          if (grp.photos.length >= 3) break;
          try {
            grp.photos.push(await prepareStagedPhotoItem(f));
          } catch (err) {
            toast(err.message);
          }
        }
        renderBatchStudio();
      };
    });

    const draftsBtn = $("#batch-save-drafts");
    if (draftsBtn) {
      draftsBtn.onclick = async () => {
        if (!studioState.groups.length || studioState.busy) return;
        studioState.busy = true;
        draftsBtn.disabled = true;
        try {
          for (const g of studioState.groups) {
            await api("product-drafts", {
              images: g.photos.map((ph) => ({ data: ph.data, name: ph.name, type: ph.type })),
            });
          }
          cleanupDrop();
          await load();
          closeModal(true);
          shell();
          toast(`${studioState.groups.length} fichas guardadas en Datos pendientes`);
        } catch (err) {
          studioState.busy = false;
          draftsBtn.disabled = false;
          toast(err.message);
        }
      };
    }

    const createBtn = $("#batch-create-now");
    if (createBtn) {
      createBtn.onclick = async () => {
        if (!studioState.groups.length || studioState.busy) return;
        for (let i = 0; i < studioState.groups.length; i++) {
          const g = studioState.groups[i];
          if (!String(g.name || "").trim()) {
            toast(`ALERTA: Falta el nombre del producto #${i + 1}`);
            return;
          }
          const pr = Number(g.price);
          if (!Number.isFinite(pr) || pr <= 0) {
            toast(`ALERTA: Falta el precio S/ del producto #${i + 1} («${g.name}»)`);
            return;
          }
        }
        studioState.busy = true;
        createBtn.disabled = true;
        try {
          let createdCount = 0;
          for (const g of studioState.groups) {
            const sku = generateUniqueProductSku();
            const qty = Math.max(0, parseInt(g.quantity || "0", 10) || 0);
            const payload = {
              sku,
              name: g.name.trim(),
              category: g.category || orderedCategories[0] || "General",
              price_cents: cents(g.price),
              cost_cents: g.cost !== "" && Number(g.cost) >= 0 ? cents(g.cost) : null,
              size: usesFashionSpecs ? (String(g.size || "Standard").trim()) : "",
              color: usesFashionSpecs ? (String(g.color || "Variado").trim()) : "",
              supplier_id: g.supplier_id || null,
              location_id: defaultLocId,
              quantity: qty,
              minimum_stock: 2,
              note: `${g.name.trim()}${usesFashionSpecs && g.color ? ` · Color ${g.color}` : ""}`,
              web_published: WEB_CATEGORY_SET.has(canonicalCategory(g.category)),
              images: g.photos.map((ph) => ({ data: ph.data, name: ph.name, type: ph.type })),
            };
            if (state.remote) {
              await api("products", payload);
            } else {
              state.products.unshift({
                ...payload,
                catalog_id: `CUSTOM-${sku}`,
                available: qty,
                image: g.photos[0]?.displayUrl || "",
              });
            }
            createdCount++;
          }
          cleanupDrop();
          if (state.remote) await load();
          closeModal(true);
          shell();
          toast(`${createdCount} ${createdCount === 1 ? "producto creado" : "productos creados"} con éxito`);
        } catch (err) {
          studioState.busy = false;
          createBtn.disabled = false;
          toast(err.message);
        }
      };
    }
  }

  modal(
    "Subida Rápida por Fotos (Mismo Producto o Varios a la vez)",
    `<div id="batch-studio-root"></div>`,
    null,
  );
  const cleanupDrop = attachWhatsappDialogDrop($("#dialog"), {
    onFiles: async (files) => {
      try {
        await addIncoming(files);
      } catch (err) {
        toast(err.message);
      }
    },
  });
  $("#dialog")?.addEventListener("close", cleanupDrop, { once: true });

  if (initialFilesOrItems) {
    try {
      await addIncoming(initialFilesOrStagedNormalize(initialFilesOrItems));
    } catch (err) {
      toast(err.message);
    }
  } else {
    renderBatchStudio();
  }
}

function initialFilesOrStagedNormalize(input) {
  return Array.isArray(input) ? input : Array.from(input || []);
}
// ============================================================================
// Milestone 1: Unified Product Modal (Creation & Editing)
// ============================================================================
async function unifiedProductModal(productOrSku = null, draft = null) {
  const p = typeof productOrSku === "string" 
    ? state.products.find(item => item.sku === productOrSku) 
    : productOrSku;
  const isEdit = Boolean(p);
  const isDraft = Boolean(draft);
  const isSkuLocked = isEdit && Boolean(p?.sku_locked);
  const usesFashionSpecs = industryUsesFashionSpecs();
  const activeIndustryObj = COMPANY_INDUSTRIES.find((i) => i.id === currentCompanyIndustry()) || COMPANY_INDUSTRIES[0];
  let multiVariantMode = false;
  const multiSizes = new Set();
  const multiColors = new Set();
  const extraColorVariants = [];
  const hasExtraColorsStep = Boolean(usesFashionSpecs && !isDraft);
  const totalGuidedSteps = hasExtraColorsStep ? 6 : 5;
  let extraColorsChoice = isEdit ? "no" : null;
  const existingSiblings = isEdit && usesFashionSpecs
    ? (state.products || []).filter((sib) =>
        !sib.archived_at &&
        sib.sku !== p.sku &&
        normalizeDupName(sib.name) === normalizeDupName(p.name) &&
        canonicalCategory(sib.category) === canonicalCategory(p.category)
      )
    : [];

  // 1. Prepare Categories in official boutique order (exact 1..9 + any unexpected extra)
  const orderedCategories = orderedAllCategories(state.products);
  const defaultCategory = p ? canonicalCategory(p.category) : "";
  let userWebPreference = isEdit
    ? Boolean(p.web_published && WEB_CATEGORY_SET.has(defaultCategory))
    : true;
  const initialWebChecked = userWebPreference;

  // 2. Prepare Locations
  const activeLocations = (state.locations && state.locations.length)
    ? state.locations.filter(l => l.active || (p && l.id === p.location_id))
    : [{ id: "location-main", name: "Sede principal", is_default: 1, active: 1 }];
  const selectedLocationId = p?.location_id 
    || state.activeLocationId 
    || activeLocations.find(l => l.is_default)?.id 
    || activeLocations[0]?.id 
    || "";

  // 3. Prepare Suppliers
  const suppliersList = (state.suppliers || []).filter(s => s.active || (p && s.id === p.supplier_id));
  const selectedSupplierObj = p?.supplier_id ? (suppliersList.find(s => s.id === p.supplier_id) || null) : null;
  const initialSupplierTier = getSupplierTier(selectedSupplierObj?.rating);

  // 4. Staging Arrays for Photos
  const normalizePhotoSourcePath = (raw) => {
    const v = String(raw || "").trim();
    if (!v) return "";
    if (v.startsWith("https://xilianaboutique.comunidadfortaleza.com/")) {
      return v.slice("https://xilianaboutique.comunidadfortaleza.com/".length).replace(/^\/+/, "");
    }
    if (v.startsWith("http://xilianaboutique.comunidadfortaleza.com/")) {
      return v.slice("http://xilianaboutique.comunidadfortaleza.com/".length).replace(/^\/+/, "");
    }
    if (v.startsWith("/public/media/")) {
      return "uploads/" + v.slice("/public/media/".length);
    }
    if (v.startsWith("./images/")) {
      return v.slice(2);
    }
    return v.replace(/^\/+/, "");
  };

  let photoQueue = [];                 // [{ kind: 'existing', url, sourcePath, displayUrl, position, inDb } | { kind: 'staged', data, name, type, displayUrl }]
  let deletedExistingPositions = [];   // [number]

  // 5. Fetch branch stock distribution if editing
  let locationDistribution = [];
  if (isEdit) {
    try {
      const distRes = await api("inventory/distribution?sku=" + encodeURIComponent(p.sku));
      if (distRes && Array.isArray(distRes.distribution)) {
        locationDistribution = distRes.distribution;
      } else if (distRes && Array.isArray(distRes.locations)) {
        locationDistribution = distRes.locations;
      }
    } catch (e) {
      console.warn("No se pudo cargar la distribución de inventario", e);
    }
  }

  // 6. Autosave key and draft recovery
  const autosaveKey = isEdit
    ? `flexqr_autosave_edit_${p.sku}`
    : isDraft
      ? `flexqr_autosave_draft_${draft.id}`
      : `flexqr_autosave_new_product`;
  let savedDraft = null;
  try {
    const rawDraft = localStorage.getItem(autosaveKey);
    if (rawDraft) savedDraft = JSON.parse(rawDraft);
  } catch (e) {}

  // 7. Initial branch state calculation
  const initialBranchState = {};
  const hasAnyExplicitLoc =
    locationDistribution.some((d) => d.on_hand !== null && d.on_hand !== undefined) ||
    (p?.barcodes || []).some((b) => Boolean(b.location_id));
  for (const loc of activeLocations) {
    const distRow = locationDistribution.find(d => (d.location_id || d.id) === loc.id);
    const branchBarcode = (p?.barcodes || []).find(b => b.location_id === loc.id);
    const hasExplicitStock = Boolean(distRow && distRow.on_hand != null);
    const isChecked = isEdit
      ? Boolean(hasExplicitStock || branchBarcode || (!hasAnyExplicitLoc && loc.is_default))
      : false;
    const initialQty = hasExplicitStock
      ? distRow.on_hand
      : (loc.id === selectedLocationId && !isEdit && p && p.on_hand != null ? p.on_hand : "");
    const initialSku = branchBarcode ? branchBarcode.barcode : "";

    initialBranchState[loc.id] = {
      checked: isChecked,
      quantity: initialQty,
      sku: initialSku
    };
  }

  // Filter out barcodes already represented as branch SKUs
  const nonBranchBarcodes = (p?.barcodes || []).filter(b => !b.location_id || !activeLocations.some(l => l.id === b.location_id));

  // Helper for Barcode Row HTML
  function renderBarcodeRowHtml(b = {}, locations = []) {
    const code = b.barcode || "";
    const label = b.label || "";
    const locId = b.location_id || "";
    const idAttr = b.id ? `data-id="${esc(b.id)}"` : "";
    return `
      <div class="barcode-row" ${idAttr}>
        <input type="text" class="barcode-input-code" placeholder="Ej. 7751234567890" value="${esc(code)}" required maxlength="100">
        <input type="text" class="barcode-input-label" placeholder="Ej. Etiqueta Tienda" value="${esc(label)}" maxlength="60">
        <select class="barcode-input-location">
          <option value="" ${!locId ? "selected" : ""}>Todas las sedes (Universal)</option>
          ${locations.map(l => `
            <option value="${esc(l.id)}" ${locId === l.id ? "selected" : ""}>
              ${esc(l.name)}${l.is_default ? " (Principal)" : ""}
            </option>
          `).join("")}
        </select>
        <button type="button" class="icon-button danger barcode-del-btn" title="Eliminar código" aria-label="Eliminar código">
          ${icon("close", 16)}
        </button>
      </div>
    `;
  }

  // 8. Build Modal Form HTML
  const modalTitle = isEdit 
    ? `Editar producto · ${p.name}` 
    : isDraft 
      ? "Completar datos pendientes" 
      : "Nuevo producto";
  const submitLabel = isEdit 
    ? "Guardar cambios" 
    : isDraft 
      ? "Completar producto" 
      : "Crear producto";

  const formBody = `
    <div class="prod-guided-bar" id="prod-guided-bar" aria-live="polite">
      <div class="prod-guided-top">
        <div class="prod-guided-title-group">
          <strong class="prod-guided-status" id="prod-guided-status">Paso 1 de ${totalGuidedSteps} · Completa los datos obligatorios ${usesFashionSpecs ? "de la prenda" : "del producto"}</strong>
          <span class="prod-guided-counter" id="prod-guided-counter">0 de ${totalGuidedSteps} completados</span>
        </div>
        <div class="prod-guided-controls">
          <span class="badge ${usesFashionSpecs ? "stock-green" : "blue"}" title="Cambia el rubro en Configuración">${esc(activeIndustryObj.label)}</span>
          ${
            !isEdit && !isDraft && usesFashionSpecs
              ? `<button type="button" class="button small secondary" id="btn-toggle-multi-variant">Crear varios colores / tallas</button>`
              : ""
          }
          ${
            !isEdit && !isDraft
              ? `<button type="button" class="button small" id="btn-open-batch-photos">${icon("camera", 13)} Lote por fotos</button>`
              : ""
          }
          <button type="button" class="button small primary prod-guided-next-btn" id="btn-guided-next">Ir al paso →</button>
          <button type="button" class="guided-auto-toggle is-on" id="btn-guided-autoscroll" aria-pressed="true" title="Al completar un paso baja automáticamente al siguiente">Auto-bajar: SÍ</button>
        </div>
      </div>
      <div class="prod-guided-track" aria-hidden="true">
        <div class="prod-guided-fill" id="prod-guided-fill" style="width:0%"></div>
      </div>
      <div class="prod-guided-pills" role="tablist" aria-label="Pasos del producto">
        <button type="button" class="guided-pill is-current" data-guided-jump="name"><span class="guided-pill-num">1</span> Datos obligatorios</button>
        <button type="button" class="guided-pill" data-guided-jump="category"><span class="guided-pill-num">2</span> Categoría</button>
        <button type="button" class="guided-pill" data-guided-jump="price"><span class="guided-pill-num">3</span> Precio</button>
        <button type="button" class="guided-pill" data-guided-jump="stock"><span class="guided-pill-num">4</span> Stock</button>
        <button type="button" class="guided-pill" data-guided-jump="photo"><span class="guided-pill-num">5</span> Foto</button>
        ${hasExtraColorsStep ? `<button type="button" class="guided-pill" data-guided-jump="colors"><span class="guided-pill-num">6</span> Colores</button>` : ""}
      </div>
    </div>
    ${savedDraft ? `
      <div class="autosave-banner" id="autosave-banner">
        <span>Hay un borrador guardado automáticamente (${esc(savedDraft.savedAt || "reciente")}).</span>
        <div>
          <button type="button" class="button small secondary" id="btn-restore-autosave">Restaurar borrador</button>
          <button type="button" class="button small text" id="btn-discard-autosave">Descartar</button>
        </div>
      </div>
    ` : ""}
    <div class="form-grid prod-guided-flow">
      <section class="field full guided-step-card is-current" data-guided-step="name">
        <div class="guided-step-head">
          <span class="guided-step-badge" data-step-badge="name">Paso 1 de ${totalGuidedSteps}</span>
          <h3>${usesFashionSpecs ? "Datos obligatorios de la prenda" : `Datos obligatorios del producto (${esc(activeIndustryObj.label)})`}</h3>
          <span class="guided-step-state" data-step-state="name">Pendiente</span>
        </div>
        <div class="step1-mandatory-grid">
          <label class="field step1-full">
            <span>Nombre del producto *</span>
            <input name="name" type="text" value="${esc(p?.name || "")}" required maxlength="180" enterkeyhint="next" autocomplete="off" placeholder="${usesFashionSpecs ? "Ej. Vestido Gala Escote V" : "Ej. Producto / Presentación"}">
          </label>
          <div class="field step1-full dup-alert-slot" id="prod-duplicate-alert" style="display:none;" aria-live="polite"></div>

          <div class="step1-row-specs step1-full">
            <label class="field">
              <div class="field-label-row">
                <span>${usesFashionSpecs ? "Código de la prenda (SKU) *" : "Código / SKU *"}</span>
                ${!isEdit ? `<button type="button" class="button small secondary" id="btn-gen-sku" style="padding: 4px 10px; font-size: 12px;">Generar código</button>` : ""}
              </div>
              <input name="sku" id="prod-sku" type="text" value="${esc(p?.sku || "")}" required ${isSkuLocked ? "readonly class=\"input-readonly\"" : ""} placeholder="${isSkuLocked ? "" : (isEdit ? "Código principal del producto" : "Ej. 1636 o pulsa Generar código")}">
              <small class="subtle">${isSkuLocked ? "Bloqueado porque ya tiene ventas, movimientos o traslados registrados." : (isEdit ? "Código visible en inventario y en la web." : "Obligatorio. Escribe tu código o toca «Generar código».")}</small>
            </label>

            <label class="field">
              <span>Precio de costo (S/) *</span>
              <input name="cost" id="prod-cost" type="number" value="${p && p.cost_cents != null ? esc((p.cost_cents / 100).toFixed(2)) : ""}" required inputmode="decimal" min="0" step="0.01" placeholder="Ej. 95.00">
            </label>

            <label class="field" style="${usesFashionSpecs ? "" : "display:none;"}">
              <span>Talla ${usesFashionSpecs ? "*" : ""}</span>
              <input name="size" id="prod-size" type="text" value="${esc(p?.size || "")}" ${usesFashionSpecs ? "required" : ""} maxlength="30" placeholder="Ej. Standard, S, M, L">
              ${
                usesFashionSpecs
                  ? `<div class="quick-size-strip" id="quick-size-strip" aria-label="Tallas rápidas">${QUICK_SIZES.map((sz) => `<button type="button" class="quick-size-chip" data-quick-size="${esc(sz)}">${esc(sz)}</button>`).join("")}</div>`
                  : ""
              }
            </label>

            <label class="field" style="${usesFashionSpecs ? "" : "display:none;"}">
              <div class="field-label-row">
                <span>Color ${usesFashionSpecs ? "*" : ""}</span>
                <label class="custom-color-trigger" title="Elegir tono exacto">
                  <span>Tono</span>
                  <input type="color" id="prod-custom-color-picker" value="#167e70" aria-label="Elegir color personalizado">
                </label>
              </div>
              <input name="color" id="prod-color" type="text" value="${esc(p?.color || "")}" ${usesFashionSpecs ? "required" : ""} maxlength="40" placeholder="Ej. Azul Noche, Negro">
              ${
                usesFashionSpecs
                  ? `<div class="color-palette-strip" id="color-palette-strip" aria-label="Paleta visual de colores">${PRODUCT_COLOR_PALETTE.map((c) => `<button type="button" class="color-swatch-btn" data-quick-color="${esc(c.name)}" title="${esc(c.name)}" aria-label="${esc(c.name)}"><span class="color-swatch-dot" style="background:${c.hex};"></span><small>${esc(c.name)}</small></button>`).join("")}</div>`
                  : ""
              }
            </label>
          </div>
          <div class="multi-variant-summary step1-full" id="multi-variant-summary" hidden></div>

          <div class="step1-row-supplier step1-full">
            <label class="field">
              <div class="field-label-row">
                <span>Proveedor *</span>
                <button type="button" class="button small secondary" id="btn-quick-supplier" style="padding: 4px 10px; font-size: 12px;">
                  ${icon("plus", 13)} Agregar Proveedor
                </button>
              </div>
              <select name="supplier_id" id="prod-supplier" required>
                <option value="">Selecciona un proveedor</option>
                ${suppliersList.map(s => `
                  <option value="${esc(s.id)}" ${p && p.supplier_id === s.id ? "selected" : ""}>
                    ${esc(formatSupplierOptionLabel(s))}
                  </option>
                `).join("")}
              </select>
              <div id="quick-supplier-box" style="display:none; margin-top: 6px; padding: 8px; background: #f8faf9; border: 1px solid #dbe6e0; border-radius: 6px;">
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <input type="text" id="quick-supplier-input" placeholder="Nombre del nuevo proveedor" style="flex:1; min-width:140px; padding:6px 10px; font-size:14px;">
                  <select id="quick-supplier-rating" aria-label="Calificación del nuevo proveedor" style="padding:6px 10px; font-size:14px;">${supplierRatingOptionsHtml(null)}</select>
                  <button type="button" class="button small primary" id="btn-save-quick-supplier">Guardar</button>
                  <button type="button" class="button small" id="btn-cancel-quick-supplier">Cancelar</button>
                </div>
              </div>
            </label>

            <div class="field supplier-rating-box" id="prod-supplier-rating-box">
              <div class="field-label-row">
                <label for="prod-supplier-rating" class="supplier-rating-title">Calificación del proveedor (1 al 3) *</label>
                <span class="badge ${initialSupplierTier.badgeClass}" id="prod-supplier-tier-badge">${esc(initialSupplierTier.scoreText !== "—" ? `${initialSupplierTier.scoreText} · ${initialSupplierTier.label}` : initialSupplierTier.label)}</span>
              </div>
              <div class="supplier-rating-controls">
                <select id="prod-supplier-rating" required aria-label="Calificación del proveedor (1 Mala, 2 Bueno, 3 Excelente)">
                  ${supplierRatingOptionsHtml(selectedSupplierObj?.rating)}
                </select>
                <span class="supplier-rating-order-note">3 · Excelente · 2 · Bueno · 1 · Mala</span>
              </div>
              <small class="subtle" id="prod-supplier-rating-hint">${selectedSupplierObj ? `Proveedor: ${esc(selectedSupplierObj.name)} · Editable aquí mismo.` : "Selecciona o agrega un proveedor y califícalo: 1 Mala, 2 Bueno o 3 Excelente."}</small>
            </div>
          </div>

          <label class="field step1-full">
            <span>Descripción detallada para la tienda web (opcional)</span>
            <textarea name="note" id="prod-note" rows="3" maxlength="1000" placeholder="Describe el corte, la tela, ocasión de uso y detalles clave para los compradores web…">${esc(p?.note || "")}</textarea>
            <small class="subtle">Opcional: si la completas, se sincroniza con el catálogo público y la ficha del producto.</small>
          </label>
        </div>
        <div class="guided-step-foot">
          <span class="guided-step-tip">Completa todos los datos obligatorios de arriba. Al terminar, pasa a Categoría.</span>
          <button type="button" class="button small secondary guided-advance-btn" data-guided-advance="name">Listo, ir a Categoría →</button>
        </div>
      </section>

      <section class="field full guided-step-card" data-guided-step="category">
        <div class="guided-step-head">
          <span class="guided-step-badge" data-step-badge="category">Paso 2 de ${totalGuidedSteps}</span>
          <h3>¿En qué categoría va?</h3>
          <span class="guided-step-state" data-step-state="category">Pendiente</span>
        </div>
        <div class="guided-cat-grid" id="guided-cat-grid" role="group" aria-label="Elegir categoría con un toque">
          ${orderedCategories.map((c) => {
            const isSel = defaultCategory === c;
            const isWeb = WEB_CATEGORY_SET.has(c);
            return `<button type="button" class="guided-cat-chip ${isSel ? "is-selected" : ""}" data-pick-category="${esc(c)}" aria-pressed="${isSel ? "true" : "false"}">${esc(c)}${isWeb ? "" : " · Tienda"}</button>`;
          }).join("")}
        </div>
        <label class="field guided-cat-select-wrap">
          <span>O elige de la lista desplegable</span>
          <select name="category" id="prod-category" required>
            <option value="">Selecciona categoría</option>
            ${orderedCategories.map((c) => {
              const label = WEB_CATEGORY_SET.has(c) ? c : `${c} (solo en tienda)`;
              return `<option value="${esc(c)}" ${defaultCategory === c ? "selected" : ""}>${esc(label)}</option>`;
            }).join("")}
          </select>
        </label>
      </section>

      <section class="field full guided-step-card" data-guided-step="price">
        <div class="guided-step-head">
          <span class="guided-step-badge" data-step-badge="price">Paso 3 de ${totalGuidedSteps}</span>
          <h3>¿Cuál es el precio de venta?</h3>
          <span class="guided-step-state" data-step-state="price">Pendiente</span>
        </div>
        <label class="field guided-price-field">
          <span id="prod-price-label">${canonicalCategory(defaultCategory) === "Liquidación" ? "Precio en liquidación (S/)" : "Precio de venta (S/)"}</span>
          <div class="guided-currency-input">
            <span class="guided-currency-prefix">S/</span>
            <input name="price" id="prod-price" type="number" inputmode="decimal" enterkeyhint="next" value="${p ? esc((p.price_cents / 100).toFixed(2)) : ""}" required min="0" step="0.01" placeholder="Ej. 199.00">
          </div>
        </label>
        <div class="field full liquidation-price-box" id="prod-liquidation-box" style="${canonicalCategory(defaultCategory) === "Liquidación" ? "" : "display:none;"}">
          <div class="field-label-row">
            <label for="prod-original-price" style="font-weight:700;color:#8b131d;">Apartado de Liquidación · Precio real vs. Liquidación</label>
            <span class="badge red" id="prod-liq-discount-badge">En rojo en la web</span>
          </div>
          <div class="liquidation-price-controls">
            <label class="field" style="margin:0;">
              <span>Precio real / antes (S/)</span>
              <input name="original_price" id="prod-original-price" type="number" inputmode="decimal" min="0" step="0.01" value="${p && p.original_price_cents != null ? esc((p.original_price_cents / 100).toFixed(2)) : ""}" placeholder="Ej. 289.00">
            </label>
            <button type="button" class="button small secondary" id="btn-copy-orig-price" style="align-self:end;height:44px;">
              Usar precio actual como real
            </button>
          </div>
          <small class="subtle" id="prod-liq-hint">
            En la categoría <strong>Liquidación</strong> el precio de oferta siempre aparecerá en <strong>rojo</strong> en la web; si indicas un <strong>Precio real</strong> mayor, también se mostrará tachado junto al % de descuento.
          </small>
        </div>
        <div class="guided-step-foot">
          <span class="guided-step-tip">Solo escribe el precio en soles (por ejemplo: 180).</span>
          <button type="button" class="button small secondary guided-advance-btn" data-guided-advance="price">Listo, ir a Stock →</button>
        </div>
      </section>

      <section class="field full guided-step-card" data-guided-step="stock">
        <div class="guided-step-head">
          <span class="guided-step-badge" data-step-badge="stock">Paso 4 de ${totalGuidedSteps}</span>
          <h3>¿Cuántas unidades tienes en tienda?</h3>
          <span class="guided-step-state" data-step-state="stock">Pendiente</span>
        </div>
        <div class="field full branch-stock-section">
          <label>
            <span>Distribución de inventario por sede</span>
          </label>
          <small class="subtle" style="display:block; margin-bottom:10px;">
            Marca la sede y toca el botón <strong>+</strong> o escribe cuántas unidades tienes disponibles.
          </small>
          <div class="branch-stock-cards">
            ${activeLocations.map(l => {
              const bState = initialBranchState[l.id] || {};
              const isChecked = Boolean(bState.checked);
              const initialQty = bState.quantity;
              const initialSku = bState.sku || "";
              const hasAltCode = Boolean(initialSku);
              return `
                <div class="branch-stock-card ${isChecked ? 'active' : ''}" data-location-id="${esc(l.id)}">
                  <div class="branch-card-header">
                    <label class="check-field" style="margin:0; font-weight:600; cursor:pointer;">
                      <input type="checkbox" class="branch-check" ${isChecked ? "checked" : ""}>
                      <span>${esc(l.name)}${l.is_default ? " (Principal / Web)" : ""}</span>
                    </label>
                    <span class="branch-status-badge ${isChecked ? 'badge-on' : 'badge-off'}">
                      ${isChecked ? 'Activa en esta sede' : 'Sin presencia'}
                    </span>
                  </div>
                  <div class="branch-card-inputs" style="${isChecked ? '' : 'display:none;'}">
                    <div class="branch-input-group branch-input-group--single">
                      <label>
                        <span>Cantidad física de stock</span>
                        <div class="qty-stepper-wrap">
                          <button type="button" class="qty-stepper-btn" data-qty-step="-1" aria-label="Restar 1 unidad">−</button>
                          <input type="number" class="branch-qty-input" inputmode="numeric" enterkeyhint="next" min="0" step="1" placeholder="Ej. 3" value="${initialQty != null ? esc(initialQty) : ''}">
                          <button type="button" class="qty-stepper-btn" data-qty-step="1" aria-label="Sumar 1 unidad">+</button>
                        </div>
                      </label>
                      <div class="branch-alt-code-toggle-row">
                        <button type="button" class="button text small branch-alt-toggle" aria-expanded="${hasAltCode ? 'true' : 'false'}">
                          ${hasAltCode ? 'Ocultar código distinto en esta sede' : '+ Usar código de barras distinto en esta sede'}
                        </button>
                      </div>
                    </div>
                    <div class="branch-alt-code-wrap" style="${hasAltCode ? '' : 'display:none;'}">
                      <label>
                        <span>Código de barras distinto en esta sede (opcional)</span>
                        <input type="text" class="branch-code-input" maxlength="80" placeholder="Solo si usa otro escáner distinto en ${esc(l.name)}" value="${esc(initialSku)}">
                        <small class="subtle">Déjalo vacío si usas el mismo código de la prenda de arriba.</small>
                      </label>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        <label class="field guided-min-stock-field">
          <span>Stock mínimo para alerta</span>
          <div class="qty-stepper-wrap qty-stepper-wrap--compact">
            <button type="button" class="qty-stepper-btn" data-qty-step="-1" aria-label="Restar stock mínimo">−</button>
            <input name="minimum_stock" type="number" inputmode="numeric" enterkeyhint="next" min="0" step="1" value="${p?.minimum_stock != null ? p.minimum_stock : 2}" required placeholder="Ej. 2">
            <button type="button" class="qty-stepper-btn" data-qty-step="1" aria-label="Sumar stock mínimo">+</button>
          </div>
          <small class="subtle" style="font-size:12px; margin-top:4px;">El sistema te avisará en amarillo cuando queden estas unidades o menos (por defecto 2).</small>
        </label>
        <div class="guided-step-foot">
          <span class="guided-step-tip">Con stock mayor a 0 la prenda podrá verse en tu página web.</span>
          <button type="button" class="button small secondary guided-advance-btn" data-guided-advance="stock">Listo, ir a Subir Foto →</button>
        </div>
      </section>

      <section class="field full guided-step-card" data-guided-step="photo">
        <div class="guided-step-head">
          <span class="guided-step-badge" data-step-badge="photo">Paso 5 de ${totalGuidedSteps}</span>
          <h3>Sube la foto de la prenda</h3>
          <span class="guided-step-state" data-step-state="photo">Pendiente</span>
        </div>
        <div class="field full upload-field" id="photo-upload-label">
          <label style="display:block; margin-bottom:8px;"><span>Fotografías del producto</span></label>
          <div class="guided-photo-actions">
            <label class="button secondary guided-photo-btn" id="btn-camera-trigger" style="position:relative; cursor:pointer;">
              ${icon("camera", 18)} Tomar foto con cámara
              <input id="camera-images" type="file" accept="image/*" capture="environment" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;">
            </label>
            <label class="button primary guided-photo-btn" id="btn-gallery-trigger" style="position:relative; cursor:pointer;">
              ${icon("folder", 18)} Elegir foto de galería
              <input id="new-images" name="images" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;">
            </label>
          </div>
          <small id="photo-upload-hint">Arrastra aquí o pega con Ctrl+V como en WhatsApp · Hasta 3 fotos · Máx. 5 MB c/u.</small>
        </div>
        ${
          !isEdit && !isDraft
            ? `<div class="field full photo-grouping-prompt" id="photo-grouping-prompt" hidden>
                <div>
                  <strong>Cargaste varias fotos: ¿son del MISMO ${usesFashionSpecs ? "vestido" : "producto"} o de PRODUCTOS DISTINTOS?</strong>
                  <small>Si subiste fotos de varios modelos diferentes, pásalos al modo lote para crear todos a la vez.</small>
                </div>
                <div class="photo-grouping-btns">
                  <button type="button" class="button small primary" id="btn-photos-same-prod">${icon("check", 13)} Son del mismo producto</button>
                  <button type="button" class="button small secondary" id="btn-photos-split-batch">${icon("grid", 13)} Son productos distintos (Crear varios a la vez)</button>
                </div>
              </div>`
            : ""
        }
        <div class="field full">
          <label><span>Fotografías seleccionadas / activas</span></label>
          <div class="photo-preview" id="photo-preview"></div>
        </div>
        ${
          hasExtraColorsStep
            ? `<div class="guided-step-foot">
                <span class="guided-step-tip">Al subir la foto principal, pasa al Paso 6 para indicar si hay colores adicionales.</span>
                <button type="button" class="button small secondary guided-advance-btn" data-guided-advance="photo">Listo, ir a Colores →</button>
              </div>`
            : ""
        }
      </section>

      ${
        hasExtraColorsStep
          ? `<section class="field full guided-step-card extra-colors-step-card" data-guided-step="colors" id="extra-colors-panel">
              <div class="guided-step-head">
                <span class="guided-step-badge" data-step-badge="colors">Paso 6 de ${totalGuidedSteps}</span>
                <h3>Colores adicionales</h3>
                <span class="badge blue" style="margin-right:auto;">Obligatorio</span>
                <span class="guided-step-state" data-step-state="colors">Pendiente</span>
              </div>
              <div class="extra-colors-box">
                <div class="extra-colors-question-box" id="extra-colors-question-box">
                  <div class="extra-colors-title-row">
                    <strong>1. ¿El producto tiene colores adicionales? *</strong>
                  </div>
                  <small>Si eliges <strong>No</strong>, terminamos y bajamos directo a guardar. Si eliges <strong>Sí</strong>, podrás seleccionar los colores y subir sus fotos, sede, stock y SKU.</small>
                  <div class="extra-choice-row" role="group" aria-label="¿El producto tiene colores adicionales?">
                    <button type="button" class="extra-choice-btn ${extraColorsChoice === "yes" ? "is-selected" : ""}" id="btn-ec-choice-yes" data-ec-choice="yes" aria-pressed="${extraColorsChoice === "yes" ? "true" : "false"}">
                      <span class="extra-choice-title">${icon("plus", 16)} Sí, tiene colores adicionales</span>
                      <small>Elegir qué colores son y llenar fotos, sede, stock y SKU</small>
                    </button>
                    <button type="button" class="extra-choice-btn ${extraColorsChoice === "no" ? "is-selected" : ""}" id="btn-ec-choice-no" data-ec-choice="no" aria-pressed="${extraColorsChoice === "no" ? "true" : "false"}">
                      <span class="extra-choice-title">${icon("check", 16)} No, solo el color principal</span>
                      <small>Finalizar este paso y bajar automáticamente a guardar</small>
                    </button>
                  </div>
                </div>
                ${
                  existingSiblings.length
                    ? `<div class="extra-colors-siblings">
                        <span class="extra-colors-siblings-label">Tonos ya registrados de este modelo (${existingSiblings.length}):</span>
                        <div class="extra-colors-siblings-list">
                          ${existingSiblings
                            .map((sib) => `<button type="button" class="extra-sibling-chip" data-open-sibling-sku="${esc(sib.sku)}" title="Editar ${esc(sib.color || sib.sku)}">
                              <span class="color-swatch-dot" style="background:${esc(resolveColorHex(sib.color))};"></span>
                              <span>${esc(sib.color || "Tono")}${sib.size ? " · " + esc(sib.size) : ""}</span>
                              <small>Editar</small>
                            </button>`)
                            .join("")}
                        </div>
                      </div>`
                    : ""
                }
                <div class="extra-colors-details" id="extra-colors-details" ${extraColorsChoice === "yes" ? "" : "hidden"}>
                  <div class="extra-colors-picker-stage" id="extra-colors-picker-stage">
                    <div class="extra-colors-head">
                      <div>
                        <div class="extra-colors-title-row">
                          <strong>2. ¿Cuáles colores adicionales tiene?</strong>
                        </div>
                        <small>Toca uno o varios colores de la paleta, o escribe otros tonos personalizados. Al elegir un color, bajará automáticamente a su tarjeta para cargar fotos, sede, stock y SKU.</small>
                      </div>
                      <button type="button" class="button secondary extra-color-add-btn" id="btn-add-extra-color">
                        ${icon("plus", 16)} Agregar otro color / tono
                      </button>
                    </div>
                    <div class="extra-color-picker-palette" id="extra-color-picker-palette" aria-label="Seleccionar colores adicionales">
                      ${PRODUCT_COLOR_PALETTE.map((c) => `<button type="button" class="color-swatch-btn extra-palette-pick-btn" data-ec-pick-palette="${esc(c.name)}" data-ec-pick-hex="${esc(c.hex)}" title="Agregar ${esc(c.name)}">
                        <span class="color-swatch-dot" style="background:${c.hex};"></span><small>${esc(c.name)}</small>
                      </button>`).join("")}
                    </div>
                    <div class="extra-color-custom-row">
                      <input type="text" id="extra-color-custom-input" maxlength="80" placeholder="¿Otro color? Escríbelo aquí (ej. Champagne, Palo Rosa, Verde Botella…)">
                      <input type="color" id="extra-color-custom-hex" value="#6b3e26" title="Elegir tono exacto" aria-label="Tono del color personalizado">
                      <button type="button" class="button primary" id="btn-add-custom-extra-color">
                        ${icon("plus", 15)} Agregar este color
                      </button>
                    </div>
                  </div>
                  <div class="extra-colors-list" id="extra-colors-list"></div>
                  <div class="guided-step-foot">
                    <span class="guided-step-tip">Completa color, sede, stock, SKU y al menos 1 foto en cada tarjeta de color adicional.</span>
                    <button type="button" class="button small secondary guided-advance-btn" data-guided-advance="colors">Listo, ir a Guardar →</button>
                  </div>
                </div>
              </div>
            </section>`
          : ""
      }

      <div class="field full web-visibility-box">
        <div class="web-visibility-head">
          <label class="web-visibility-toggle">
            <input type="checkbox" name="web_published" id="prod-web-published" ${initialWebChecked ? "checked" : ""}>
            <span>Mostrar en la página web (${esc(state.company?.name || "Catálogo en vivo")})</span>
          </label>
          <span class="badge" id="prod-web-badge">Calculando…</span>
        </div>
        <small class="subtle" id="prod-web-help">
          Si esta prenda tiene unidades disponibles, aparecerá automáticamente en su colección web. Al agotarse (0 unidades) se ocultará en la página web, pero seguirá aquí en tu panel.
        </small>
        <div class="web-desc-inline">
          <div class="web-desc-inline-head">
            <label for="web-note-inline"><span>Descripción visible en la página web (sincronizada con Paso 1)</span></label>
            <button type="button" class="button small primary" id="btn-full-web-preview">
              ${icon("arrow", 14)} Ver vista previa completa
            </button>
          </div>
          <textarea id="web-note-inline" rows="2" maxlength="2000" placeholder="Describe tela, entalle u ocasión para tu clienta… (Usa **negrita** o viñetas «• » si deseas)">${esc(p?.note || "")}</textarea>
        </div>
        <div class="web-preview-box" id="prod-live-preview"></div>
      </div>

      <details class="field full guided-optional-section" id="prod-optional-details">
        <summary class="guided-optional-summary">
          <span class="inline-ico-text">${icon("tag", 15)} Códigos de barras adicionales (opcional)</span>
          <small>Toca aquí solo si esta prenda usa códigos de barras extra además del SKU del Paso 1</small>
        </summary>
        <div class="form-grid guided-optional-grid">
          <div class="field full barcode-section">
            <div class="barcode-section-head">
              <div>
                <label><span>Códigos de barras adicionales</span></label>
                <small>Agrega códigos para leer con escáner o cámara. Los códigos por sede van arriba.</small>
              </div>
              <button type="button" class="button small" id="btn-add-barcode">
                ${icon("plus", 14)} Agregar código
              </button>
            </div>
            <div class="barcode-table-header" id="barcode-table-header" style="${(nonBranchBarcodes.length ? '' : 'display:none;')}">
              <span>Código de barras</span>
              <span>Etiqueta (opcional)</span>
              <span>Tienda</span>
              <span></span>
            </div>
            <div id="barcode-list" class="barcode-list">
              ${nonBranchBarcodes.map(b => renderBarcodeRowHtml(b, activeLocations)).join("")}
            </div>
            <p class="barcode-empty-msg" id="barcode-empty-msg" style="${(nonBranchBarcodes.length ? 'display:none;' : '')}">
              Sin códigos adicionales. Pulsa "+ Agregar código" si quieres asociar uno.
            </p>
          </div>
        </div>
      </details>
    </div>
  `;

  // 6. Launch Modal with Submission Handler
  modal(modalTitle, formBody, submitLabel, async (v) => {
    // Validate required fields
    if (!v.name || !v.name.trim()) throw Error("ALERTA: Te falta ingresar el nombre del producto.");
    const skuCheckVal = isSkuLocked ? p.sku : String(v.sku || "").trim();
    if (!skuCheckVal) throw Error("ALERTA: Te falta ingresar el código de la prenda (SKU).");
    if (v.cost === "" || v.cost === undefined || isNaN(Number(v.cost))) throw Error("ALERTA: Te falta ingresar el precio de costo (S/).");
    if (usesFashionSpecs && (!v.size || !v.size.trim())) throw Error("ALERTA: Te falta ingresar la talla.");
    if (usesFashionSpecs && (!v.color || !v.color.trim())) throw Error("ALERTA: Te falta ingresar el color.");
    if (!v.supplier_id || !String(v.supplier_id).trim()) throw Error("ALERTA: Te falta seleccionar un proveedor.");
    const chosenRatingVal = Number($("#prod-supplier-rating", modalForm)?.value || 0);
    if (!Number.isInteger(chosenRatingVal) || chosenRatingVal < 1 || chosenRatingVal > 3) {
      throw Error("ALERTA: Te falta calificar al proveedor (1 Mala, 2 Bueno o 3 Excelente).");
    }
    if (!v.category) throw Error("ALERTA: Te falta seleccionar una categoría.");
    if (v.price === "" || isNaN(Number(v.price))) throw Error("ALERTA: Te falta ingresar un precio de venta válido.");

    const priceCents = cents(v.price);
    const costCents = v.cost === "" || v.cost === undefined ? null : cents(v.cost);
    const isLiqCat = canonicalCategory(v.category) === "Liquidación";
    const origPriceRaw = v.original_price === undefined ? "" : String(v.original_price).trim();
    const originalPriceCents = isLiqCat
      ? (origPriceRaw === "" ? null : cents(origPriceRaw))
      : null;
    if (isLiqCat && originalPriceCents !== null && originalPriceCents > 0 && originalPriceCents <= priceCents) {
      throw Error("El precio real (antes) debe ser mayor al precio en liquidación, o déjalo vacío.");
    }
    const minimumStock = v.minimum_stock === "" || v.minimum_stock === undefined ? 2 : Math.max(0, parseInt(v.minimum_stock, 10) || 0);

    // Collect branch stocks and branch-specific barcodes
    const branchCards = document.querySelectorAll(".branch-stock-card");
    const branchStocks = [];
    const checkedBranchStocks = [];
    const branchBarcodes = [];
    let firstCheckedLocId = null;

    for (const card of branchCards) {
      const locId = card.dataset.locationId;
      const isChecked = card.querySelector(".branch-check")?.checked;
      const qtyVal = card.querySelector(".branch-qty-input")?.value.trim();
      const branchSku = card.querySelector(".branch-code-input")?.value.trim();
      const locName = activeLocations.find(l => l.id === locId)?.name || locId;

      if (isChecked) {
        if (!firstCheckedLocId) firstCheckedLocId = locId;
        const qty = (qtyVal === "" || qtyVal === undefined) ? null : Number(qtyVal);
        const entry = {
          location_id: locId,
          enabled: true,
          quantity: qty
        };
        branchStocks.push(entry);
        checkedBranchStocks.push(entry);
        if (branchSku) {
          branchBarcodes.push({
            barcode: branchSku,
            label: "Sede " + locName,
            location_id: locId
          });
        }
      } else if (locId) {
        branchStocks.push({
          location_id: locId,
          enabled: false,
          quantity: null
        });
      }
    }

    if (checkedBranchStocks.length === 0) {
      throw Error("Selecciona al menos una sede en la lista para asignar el producto.");
    }

    const defaultLoc = activeLocations.find(l => l.is_default);
    const primaryLocationId = (defaultLoc && checkedBranchStocks.some(bs => bs.location_id === defaultLoc.id))
      ? defaultLoc.id
      : firstCheckedLocId;
    const defaultBranchStock = checkedBranchStocks.find(bs => bs.location_id === primaryLocationId);
    const quantity = defaultBranchStock ? defaultBranchStock.quantity : (checkedBranchStocks[0]?.quantity ?? null);

    // Collect & validate barcodes (merging branch-specific barcodes and universal barcode rows)
    const barcodeRows = document.querySelectorAll("#barcode-list .barcode-row");
    const collectedBarcodes = [];
    const seenUniversal = new Set();
    const seenBranch = new Set();
    const seenBranchCodes = new Set();
    const rawMainSkuInput = isSkuLocked ? p.sku : (v.sku ? v.sku.trim() : "");
    let finalMainSku = rawMainSkuInput;
    let promotedBranchCodeKey = "";
    if (!isEdit && !finalMainSku && branchBarcodes.length > 0) {
      const candidateFromBranch = branchBarcodes[0].barcode.trim();
      if (candidateFromBranch) {
        finalMainSku = candidateFromBranch;
        promotedBranchCodeKey = candidateFromBranch.toLowerCase();
      }
    }
    if (isEdit && !finalMainSku) {
      throw Error("El código de la prenda no puede quedar vacío.");
    }
    const generatedNewSku = isEdit
      ? finalMainSku
      : (finalMainSku || generateUniqueProductSku());
    if (!isEdit) {
      const skuInputEl = $("#prod-sku", modalForm);
      if (skuInputEl && skuInputEl.value.trim() !== generatedNewSku) {
        skuInputEl.value = generatedNewSku;
      }
    }
    const targetSku = String(generatedNewSku || "").trim().toLowerCase();
    const excludeDupSku = isEdit ? p.sku : "";
    const dupCheckOnSubmit = findLocalDuplicates(
      {
        sku: generatedNewSku,
        branchCodes: branchBarcodes.map((b) => b.barcode),
        excludeSku: excludeDupSku,
      },
      state.products || [],
    );
    if (dupCheckOnSubmit.code_conflicts.length > 0) {
      const firstC = dupCheckOnSubmit.code_conflicts[0];
      throw Error(`Código duplicado: "${firstC.code}" ya pertenece a "${firstC.name}" (${firstC.sku}).`);
    }

    // A. Add branch barcodes first (skipping redundant match when promoting a branch code to main SKU)
    for (const b of branchBarcodes) {
      const code = b.barcode.trim();
      const lowerCode = code.toLowerCase();
      if (lowerCode === promotedBranchCodeKey || (isEdit && finalMainSku !== p.sku && targetSku && lowerCode === targetSku)) {
        continue;
      }
      if (targetSku && lowerCode === targetSku) {
        throw Error(`El código "${code}" de la sede es idéntico al SKU principal del producto.`);
      }
      const branchKey = `${lowerCode}::${b.location_id}`;
      if (seenBranch.has(branchKey)) {
        throw Error(`El código "${code}" está repetido para la misma sede.`);
      }
      seenBranch.add(branchKey);
      seenBranchCodes.add(lowerCode);
      collectedBarcodes.push(b);
    }

    // B. Add additional / universal barcodes
    for (const row of barcodeRows) {
      const code = row.querySelector(".barcode-input-code")?.value.trim() || "";
      const label = row.querySelector(".barcode-input-label")?.value.trim() || "";
      const locId = row.querySelector(".barcode-input-location")?.value || null;

      if (!code) {
        throw Error("Hay filas de códigos de barra vacías. Ingresa el código o elimina la fila.");
      }

      const lowerCode = code.toLowerCase();
      if (targetSku && lowerCode === targetSku) {
        throw Error(`El código "${code}" es idéntico al SKU principal del producto.`);
      }

      if (!locId) {
        if (seenUniversal.has(lowerCode)) {
          throw Error(`El código universal "${code}" está duplicado en este producto.`);
        }
        if (seenBranchCodes.has(lowerCode)) {
          throw Error(`El código "${code}" ya está asignado como código específico de sede.`);
        }
        seenUniversal.add(lowerCode);
      } else {
        if (seenUniversal.has(lowerCode)) {
          throw Error(`El código "${code}" ya está definido como Universal en este producto.`);
        }
        const branchKey = `${lowerCode}::${locId}`;
        if (seenBranch.has(branchKey)) {
          const branchName = activeLocations.find(l => l.id === locId)?.name || locId;
          throw Error(`El código "${code}" ya está asignado a la sede "${branchName}".`);
        }
        seenBranch.add(branchKey);
        seenBranchCodes.add(lowerCode);
      }

      collectedBarcodes.push({
        id: row.dataset.id || undefined,
        barcode: code,
        label: label,
        location_id: locId
      });
    }

    const stagedEntries = photoQueue.filter((item) => item.kind === "staged");
    const stagedIndexMap = new Map(stagedEntries.map((item, idx) => [item, idx]));

    const isWebPublishChecked =
      WEB_CATEGORY_SET.has(canonicalCategory(v.category)) && Boolean($("#prod-web-published")?.checked);
    const buildProductBasePayload = ({
      skuVal,
      qtyVal,
      branchesVal,
      sizeVal,
      colorVal,
      locationIdVal = primaryLocationId,
      barcodesVal = collectedBarcodes,
    }) => ({
      name: v.name.trim(),
      sku: skuVal,
      category: v.category.trim(),
      price_cents: priceCents,
      cost_cents: costCents,
      original_price_cents: originalPriceCents,
      supplier_id: v.supplier_id || null,
      location_id: locationIdVal,
      quantity: qtyVal,
      branch_stocks: branchesVal,
      size: sizeVal,
      color: colorVal,
      note: v.note ? v.note.trim() : "",
      minimum_stock: minimumStock,
      barcodes: barcodesVal,
      web_published: isWebPublishChecked,
    });
    const syncSelectedSupplierRating = async () => {
      const ratingSelectEl = $("#prod-supplier-rating", modalForm);
      if (!v.supplier_id || !ratingSelectEl || !state.remote) return;
      const chosenRating = ratingSelectEl.value ? Number(ratingSelectEl.value) : null;
      const currentSup = (state.suppliers || []).find((s) => s.id === v.supplier_id);
      if (currentSup && (currentSup.rating ?? null) !== chosenRating) {
        await api("suppliers/rating", { id: v.supplier_id, rating: chosenRating });
        currentSup.rating = chosenRating;
      }
    };

    // Validate mandatory extra colors step (Paso 6)
    const preparedExtraPayloads = [];
    if (hasExtraColorsStep) {
      if (extraColorsChoice !== "yes" && extraColorsChoice !== "no") {
        throw Error("ALERTA: Responde en el Paso 6 si el producto tiene colores adicionales (Sí o No).");
      }
      if (extraColorsChoice === "yes" && extraColorVariants.length === 0) {
        throw Error("ALERTA: Elegiste «Sí» en colores adicionales. Selecciona al menos 1 color o cambia a «No».");
      }
    }
    if (hasExtraColorsStep && extraColorsChoice === "yes" && extraColorVariants.length > 0) {
      const takenSkus = new Set(
        (state.products || []).map((item) => String(item?.sku || "").trim().toLowerCase()).filter(Boolean),
      );
      if (generatedNewSku) takenSkus.add(String(generatedNewSku).trim().toLowerCase());
      for (let i = 0; i < extraColorVariants.length; i++) {
        const ev = extraColorVariants[i];
        const colName = String(ev.color || "").trim();
        if (!colName) {
          throw Error(`ALERTA: Escribe el nombre del color o tono en la variante adicional #${i + 1} (ej. Marrón), o quita esa tarjeta.`);
        }
        const evLocId = activeLocations.some((l) => l.id === ev.location_id)
          ? ev.location_id
          : "";
        if (!evLocId) {
          throw Error(`ALERTA: Selecciona en qué sede está el color «${colName}».`);
        }
        if (!Array.isArray(ev.photos) || ev.photos.length === 0) {
          throw Error(`ALERTA: Sube al menos 1 foto para el tono «${colName}» o quita esa tarjeta de color.`);
        }
        let evSku = String(ev.sku || "").trim();
        if (!evSku) {
          throw Error(`ALERTA: Falta el código SKU para el color «${colName}».`);
        }
        const evSkuKey = evSku.toLowerCase();
        if (takenSkus.has(evSkuKey)) {
          throw Error(`Código duplicado: el SKU "${evSku}" del tono «${colName}» ya está usado en otro producto o tono.`);
        }
        takenSkus.add(evSkuKey);
        const evQty = Math.max(0, parseInt(ev.quantity ?? "1", 10) || 0);
        const evSize = String(ev.size || v.size || "Standard").trim() || "Standard";
        const evBranchStocks = activeLocations.map((loc) =>
          loc.id === evLocId
            ? { location_id: loc.id, enabled: true, quantity: evQty }
            : { location_id: loc.id, enabled: false, quantity: null },
        );
        preparedExtraPayloads.push({
          ...buildProductBasePayload({
            skuVal: evSku,
            qtyVal: evQty,
            branchesVal: evBranchStocks,
            sizeVal: evSize,
            colorVal: colName,
            locationIdVal: evLocId,
            barcodesVal: [],
          }),
          images: ev.photos.map((f) => ({
            data: f.data,
            name: f.name,
            type: f.type,
            displayUrl: f.displayUrl,
          })),
        });
      }
    }

    const persistExtraColorSiblings = async () => {
      if (!preparedExtraPayloads.length) return 0;
      for (const extra of preparedExtraPayloads) {
        if (state.remote) {
          await api("products", {
            ...extra,
            images: extra.images.map(({ data, name, type }) => ({ data, name, type })),
          });
        } else {
          state.products.unshift({
            ...extra,
            catalog_id: `CUSTOM-${extra.sku}`,
            on_hand: extra.quantity,
            reserved: 0,
            available: extra.quantity,
            image: extra.images[0]?.displayUrl || "",
            images: extra.images.map((im) => ({ url: im.displayUrl })),
          });
        }
      }
      return preparedExtraPayloads.length;
    };

    if (isEdit) {
      let currentVersion = p ? p.version : 0;

      // 6.A Execute pending image deletions
      if (deletedExistingPositions.length > 0) {
        const sortedPositions = [...deletedExistingPositions].sort((a, b) => b - a);
        for (const pos of sortedPositions) {
          try {
            await api("products/images/delete", {
              sku: p.sku,
              position: pos,
              version: currentVersion
            });
            currentVersion++;
          } catch (delErr) {
            console.warn("No se pudo eliminar la imagen en posición", pos, delErr);
          }
        }
      }

      // 6.B Update existing product details
      const photoOrder = photoQueue.map((item) =>
        item.kind === "staged"
          ? { type: "staged", index: stagedIndexMap.get(item) }
          : { type: "existing", source_path: item.sourcePath, url: item.url },
      );
      const coverItem = photoQueue[0] || null;
      const updatePayload = {
        ...buildProductBasePayload({
          skuVal: p.sku,
          qtyVal: quantity,
          branchesVal: branchStocks,
          sizeVal: v.size ? v.size.trim() : "",
          colorVal: v.color ? v.color.trim() : "",
        }),
        ...(finalMainSku !== p.sku ? { new_sku: finalMainSku } : {}),
        version: currentVersion,
        photo_order: photoOrder,
      };

      if (!coverItem) {
        updatePayload.clear_images = true;
        updatePayload.cover_image = null;
      } else if (coverItem.kind === "staged") {
        updatePayload.cover_staged_index = stagedIndexMap.get(coverItem);
      } else {
        updatePayload.cover_image = coverItem.sourcePath;
      }

      if (stagedEntries.length > 0) {
        updatePayload.images = stagedEntries.map((f) => ({
          data: f.data,
          name: f.name,
          type: f.type
        }));
      } else {
        updatePayload.images_retained = true;
      }

      await syncSelectedSupplierRating();

      if (preparedExtraPayloads.length > 0) {
        await api(state.remote ? "products/details" : "products/update", updatePayload);
        const addedCount = await persistExtraColorSiblings();
        if (state.remote) await load();
        closeModal(true);
        shell();
        toast(`Producto actualizado + ${addedCount} ${addedCount === 1 ? "tono nuevo agregado" : "tonos nuevos agregados"} con sus fotos`);
      } else {
        await saved(state.remote ? "products/details" : "products/update", updatePayload);
      }
      try {
        localStorage.removeItem(autosaveKey);
        if (finalMainSku !== p.sku) localStorage.removeItem(`flexqr_autosave_edit_${finalMainSku}`);
      } catch(e) {}
      modalCloseGuard = null;
      return;
    }

    // 6.C Create New Product or Complete Photo Draft
    const createPayload = {
      ...(isDraft ? { draft_id: draft.id } : {}),
      ...buildProductBasePayload({
        skuVal: generatedNewSku,
        qtyVal: quantity,
        branchesVal: branchStocks,
        sizeVal: v.size ? v.size.trim() : "",
        colorVal: v.color ? v.color.trim() : "",
      }),
      images: stagedEntries.map((f) => ({
        data: f.data,
        name: f.name,
        type: f.type
      }))
    };

    await syncSelectedSupplierRating();

    const endpoint = isDraft ? "product-drafts/complete" : "products";
    if (!isDraft && !isEdit && multiVariantMode && usesFashionSpecs) {
      const sizesCombo = multiSizes.size ? [...multiSizes] : [String(v.size || "Standard").trim()];
      const colorsCombo = multiColors.size ? [...multiColors] : [String(v.color || "Variado").trim()];
      const combos = [];
      for (const sz of sizesCombo) {
        for (const cl of colorsCombo) combos.push({ sz, cl });
      }
      if (combos.length > 1) {
        let okCnt = 0;
        for (let idx = 0; idx < combos.length; idx++) {
          const { sz, cl } = combos[idx];
          const suffix = `${sz.replace(/[^A-Z0-9]/gi, "").slice(0, 3)}-${cl.replace(/[^A-Z0-9]/gi, "").slice(0, 3)}`.toUpperCase();
          const varSku = idx === 0 ? generatedNewSku : `${generatedNewSku}-${suffix || idx + 1}`;
          await api("products", {
            ...createPayload,
            sku: varSku,
            size: sz,
            color: cl,
          });
          okCnt++;
        }
        await load();
        closeModal(true);
        shell();
        try { localStorage.removeItem(autosaveKey); } catch(e) {}
        modalCloseGuard = null;
        toast(`${okCnt} variantes creadas con éxito`);
        return;
      }
    }
    if (preparedExtraPayloads.length > 0) {
      await api(endpoint, createPayload);
      const addedCount = await persistExtraColorSiblings();
      if (state.remote) await load();
      closeModal(true);
      shell();
      try { localStorage.removeItem(autosaveKey); } catch(e) {}
      modalCloseGuard = null;
      toast(`Producto guardado + ${addedCount} ${addedCount === 1 ? "tono nuevo" : "tonos nuevos"} con sus fotos`);
      return;
    }
    await saved(endpoint, createPayload);
    try { localStorage.removeItem(autosaveKey); } catch(e) {}
    modalCloseGuard = null;
  });

  // Event Handlers, Guards, & Autosave
  const modalForm = $("#modal-form");
  let modalValidationShown = false;
  let readinessBar = null;

  if (modalForm) {
    modalForm.noValidate = true;
    const formErrEl = $("#form-error", modalForm);
    if (formErrEl && formErrEl.parentNode) {
      readinessBar = document.createElement("div");
      readinessBar.id = "prod-readiness-bar";
      readinessBar.className = "prod-readiness-bar";
      readinessBar.setAttribute("aria-live", "polite");
      formErrEl.parentNode.insertBefore(readinessBar, formErrEl);
    }
  }

  let closeAlertArmed = false;
  let guidedAutoScroll = localStorage.getItem("flexqr-guided-autoscroll") !== "0";
  let guidedReady = false;
  let categoryConfirmed = Boolean(isEdit);
  let lastManualScrollAt = 0;
  let prevGuidedDone = { name: false, category: false, price: false, stock: false, photo: false, colors: false };
  let guidedScrollTimer = null;

  function pulseGuidedStepCard(cardEl) {
    if (!cardEl) return;
    cardEl.classList.remove("is-step-pulse");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-step-pulse");
    clearTimeout(cardEl._pulseTimer);
    cardEl._pulseTimer = setTimeout(() => cardEl.classList.remove("is-step-pulse"), 1600);
  }

  function scrollModalToElement(el) {
    if (!el || !modalForm) return;
    const modalBody = modalForm.querySelector(".modal-body");
    const tModal = modalForm.closest(".t-modal");
    const scrollHost =
      modalBody && modalBody.scrollHeight > modalBody.clientHeight + 2
        ? modalBody
        : tModal && tModal.scrollHeight > tModal.clientHeight + 2
          ? tModal
          : null;
    if (scrollHost && typeof scrollHost.scrollTo === "function") {
      const guidedBar = $("#prod-guided-bar", modalForm);
      const stickyOffset = guidedBar ? guidedBar.offsetHeight + 12 : 16;
      const hostRect = scrollHost.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const targetTop = Math.max(0, scrollHost.scrollTop + (elRect.top - hostRect.top) - stickyOffset);
      scrollHost.scrollTo({ top: targetTop, behavior: "smooth" });
      return;
    }
    el.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }

  function scrollToGuidedTarget(key, shouldFocus = true) {
    if (!modalForm) return;
    const submitBtn = modalForm.querySelector('button[type="submit"]');
    if (key === "submit") {
      if (submitBtn) {
        const modalBody = modalForm.querySelector(".modal-body");
        if (modalBody && modalBody.scrollHeight > modalBody.clientHeight + 2) {
          modalBody.scrollTo({ top: modalBody.scrollHeight, behavior: "smooth" });
        } else {
          submitBtn.scrollIntoView?.({ behavior: "smooth", block: "center" });
        }
        submitBtn.classList.remove("is-guided-ready-pulse");
        void submitBtn.offsetWidth;
        submitBtn.classList.add("is-guided-ready-pulse");
        clearTimeout(submitBtn._readyPulseTimer);
        submitBtn._readyPulseTimer = setTimeout(() => submitBtn.classList.remove("is-guided-ready-pulse"), 2400);
      }
      return;
    }
    const card = modalForm.querySelector(`.guided-step-card[data-guided-step="${key}"]`);
    if (card) {
      scrollModalToElement(card);
      pulseGuidedStepCard(card);
    }
    if (!shouldFocus) return;
    if (key === "name") {
      const inp = modalForm.querySelector("input[name=name]");
      inp?.focus?.({ preventScroll: true });
    } else if (key === "category") {
      const firstChip = modalForm.querySelector(".guided-cat-chip.is-selected, .guided-cat-chip");
      firstChip?.focus?.({ preventScroll: true });
    } else if (key === "price") {
      const inp = $("#prod-price", modalForm);
      inp?.focus?.({ preventScroll: true });
    } else if (key === "stock") {
      const sec = modalForm.querySelector(".branch-stock-section");
      const activeCard = sec?.querySelector(".branch-stock-card.active");
      const focusEl = activeCard?.querySelector(".branch-qty-input") || sec?.querySelector(".branch-check");
      focusEl?.focus?.({ preventScroll: true });
    } else if (key === "photo") {
      const dz = $("#photo-upload-label", modalForm);
      if (dz && !dz.hasAttribute("tabindex")) dz.setAttribute("tabindex", "-1");
      dz?.focus?.({ preventScroll: true });
    } else if (key === "colors") {
      const targetEl = !extraColorsChoice
        ? $("#btn-ec-choice-yes", modalForm)
        : extraColorsChoice === "yes" && extraColorVariants.length === 0
          ? $("#extra-color-custom-input", modalForm)
          : $("#extra-colors-panel", modalForm);
      if (targetEl && !targetEl.hasAttribute("tabindex") && targetEl.tagName === "SECTION") {
        targetEl.setAttribute("tabindex", "-1");
      }
      targetEl?.focus?.({ preventScroll: true });
    }
  }

  function scheduleGuidedAdvance(curSnap, fromStepKey = null, isExplicit = false) {
    if ((!guidedAutoScroll && !isExplicit) || !guidedReady || !modalForm) return;
    if (!isExplicit && Date.now() - lastManualScrollAt < 650) return;
    const prog = computeGuidedProductProgress(curSnap);
    let target = prog.nextStep ? prog.nextStep.key : "submit";
    if (fromStepKey === "name" && !categoryConfirmed) {
      target = "category";
    }
    if (fromStepKey && target === fromStepKey) return;
    clearTimeout(guidedScrollTimer);
    guidedScrollTimer = setTimeout(() => {
      if (!modalForm.isConnected) return;
      if (!isExplicit && Date.now() - lastManualScrollAt < 650) return;
      scrollToGuidedTarget(target, target !== "photo" && target !== "submit" && target !== "category");
    }, isExplicit ? 40 : 180);
  }

  function syncGuidedProgress(curSnap) {
    if (!modalForm) return;
    const prog = computeGuidedProductProgress(curSnap);
    const statusEl = $("#prod-guided-status", modalForm);
    const counterEl = $("#prod-guided-counter", modalForm);
    const fillEl = $("#prod-guided-fill", modalForm);
    const nextBtn = $("#btn-guided-next", modalForm);
    const submitBtn = modalForm.querySelector('button[type="submit"]');

    if (fillEl) fillEl.style.width = `${prog.percent}%`;
    if (counterEl) counterEl.textContent = `${prog.completedCount} de ${prog.totalSteps} pasos`;
    if (statusEl) {
      if (prog.allComplete) {
        setIconText(statusEl, "check", `¡Listo! Completa pulsando «${submitLabel}»`, 15);
      } else {
        statusEl.textContent = `Paso ${prog.nextStep.num} de ${prog.totalSteps} · ${prog.nextStep.prompt}`;
      }
    }
    if (nextBtn) {
      if (prog.allComplete) {
        setIconText(nextBtn, "check", `Ir a ${submitLabel}`, 14);
      } else {
        nextBtn.textContent = `Ir al Paso ${prog.nextStep.num}: ${prog.nextStep.short} →`;
      }
      nextBtn.dataset.nextKey = prog.allComplete ? "submit" : prog.nextStep.key;
    }
    if (submitBtn) {
      submitBtn.classList.toggle("is-guided-complete", prog.allComplete);
    }

    const currentCat = canonicalCategory(curSnap.category || "");
    modalForm.querySelectorAll(".guided-cat-chip").forEach((chip) => {
      const picked = canonicalCategory(chip.dataset.pickCategory || "") === currentCat && Boolean(curSnap.category);
      chip.classList.toggle("is-selected", picked);
      chip.setAttribute("aria-pressed", String(picked));
    });

    prog.steps.forEach((step) => {
      const isCurrent = Boolean(prog.nextStep && prog.nextStep.key === step.key);
      const pill = modalForm.querySelector(`.guided-pill[data-guided-jump="${step.key}"]`);
      if (pill) {
        pill.classList.toggle("is-done", step.done);
        pill.classList.toggle("is-current", isCurrent);
        const numSpan = pill.querySelector(".guided-pill-num");
        if (numSpan) {
          if (step.done) numSpan.innerHTML = icon("check", 12);
          else numSpan.textContent = String(step.num);
        }
      }
      const card = modalForm.querySelector(`.guided-step-card[data-guided-step="${step.key}"]`);
      if (card) {
        card.classList.toggle("is-done", step.done);
        card.classList.toggle("is-current", isCurrent);
      }
      const stateEl = modalForm.querySelector(`[data-step-state="${step.key}"]`);
      if (stateEl) {
        if (step.done) setIconText(stateEl, "check", "Listo", 12);
        else stateEl.textContent = isCurrent ? "Ahora aquí" : "Pendiente";
        stateEl.classList.toggle("is-done", step.done);
        stateEl.classList.toggle("is-current", isCurrent);
      }
    });

    return prog;
  }

  function focusProductTarget(key) {
    if (!modalForm) return;
    if (key === "name") {
      const inp = modalForm.querySelector("input[name=name]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "sku") {
      const inp = $("#prod-sku", modalForm);
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "cost") {
      const inp = modalForm.querySelector("input[name=cost]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "size") {
      const inp = modalForm.querySelector("input[name=size]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "color") {
      const inp = modalForm.querySelector("input[name=color]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "supplier") {
      const sel = $("#prod-supplier", modalForm);
      return flashFieldAttention(sel?.closest(".field") || sel, sel);
    }
    if (key === "supplier_rating") {
      const box = $("#prod-supplier-rating-box", modalForm);
      const sel = $("#prod-supplier-rating", modalForm);
      return flashFieldAttention(box || sel, sel || box);
    }
    if (key === "category") {
      const sel = $("#prod-category", modalForm);
      const card = modalForm.querySelector('.guided-step-card[data-guided-step="category"]');
      return flashFieldAttention(card || sel?.closest(".field") || sel, sel);
    }
    if (key === "price") {
      const inp = modalForm.querySelector("input[name=price]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "minimum_stock") {
      const inp = modalForm.querySelector("input[name=minimum_stock]");
      return flashFieldAttention(inp?.closest(".field") || inp, inp);
    }
    if (key === "photo") {
      const dz = $("#photo-upload-label", modalForm) || $("#photo-preview", modalForm);
      if (dz && !dz.hasAttribute("tabindex")) dz.setAttribute("tabindex", "-1");
      return flashFieldAttention(dz, dz);
    }
    if (key === "stock" || key === "stock_zero") {
      const sec = modalForm.querySelector(".branch-stock-section");
      const activeCard = sec?.querySelector(".branch-stock-card.active");
      if (activeCard) {
        const qtyInp = activeCard.querySelector(".branch-qty-input");
        return flashFieldAttention(activeCard, qtyInp || activeCard);
      }
      const firstCard = sec?.querySelector(".branch-stock-card");
      const firstCheck = firstCard?.querySelector(".branch-check");
      return flashFieldAttention(sec || firstCard, firstCheck || sec);
    }
    if (key === "note") {
      const noteEl = $("#prod-note", modalForm) || $("#web-note-inline", modalForm);
      return flashFieldAttention(noteEl?.closest(".field") || noteEl, noteEl);
    }
    if (key === "extra_colors" || key === "colors") {
      const panel = $("#extra-colors-panel", modalForm);
      if (!extraColorsChoice) {
        const qBox = $("#extra-colors-question-box", modalForm) || panel;
        const yesBtn = $("#btn-ec-choice-yes", modalForm);
        return flashFieldAttention(qBox, yesBtn || qBox);
      }
      if (extraColorsChoice === "yes" && extraColorVariants.length === 0) {
        const picker = $("#extra-colors-picker-stage", modalForm) || panel;
        const customInp = $("#extra-color-custom-input", modalForm);
        return flashFieldAttention(picker, customInp || picker);
      }
      for (let i = 0; i < extraColorVariants.length; i++) {
        const ev = extraColorVariants[i];
        const card = modalForm.querySelector(`.extra-color-card[data-ec-idx="${i}"]`);
        if (!String(ev.color || "").trim()) {
          return flashFieldAttention(card || panel, card?.querySelector('[data-ec-field="color"]') || card || panel);
        }
        if (!String(ev.location_id || "").trim()) {
          return flashFieldAttention(card || panel, card?.querySelector('[data-ec-field="location_id"]') || card || panel);
        }
        if (!String(ev.sku || "").trim()) {
          return flashFieldAttention(card || panel, card?.querySelector('[data-ec-field="sku"]') || card || panel);
        }
        if (!Array.isArray(ev.photos) || ev.photos.length === 0) {
          return flashFieldAttention(card || panel, card?.querySelector(".extra-color-photo-zone") || card || panel);
        }
      }
      return flashFieldAttention(panel, panel);
    }
  }

  function renderMissingAlertNotification(r, curSnap, reasonText = "") {
    const errEl = $("#form-error", modalForm);
    if (!errEl) return;
    const allMissing = [...r.requiredMissing, ...r.webMissing];
    if (!allMissing.length) {
      errEl.className = "form-error";
      errEl.textContent = "";
      return;
    }
    errEl.className = "form-error is-alert";
    errEl.textContent = "";

    const title = document.createElement("div");
    title.className = "form-alert-title";
    setIconText(
      title,
      "alert",
      reasonText ||
        (!r.canSave
          ? "ALERTA: Faltan datos obligatorios para guardar el producto."
          : "ALERTA: Faltan campos obligatorios para aparecer en la página web."),
      15,
    );

    const actions = document.createElement("div");
    actions.className = "prod-readiness-chips";
    actions.style.marginTop = "8px";
    allMissing.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "readiness-chip is-required";
      btn.textContent = `${m.chipLabel} · Ir →`;
      btn.onclick = () => focusProductTarget(m.key);
      actions.appendChild(btn);
    });

    errEl.append(title, actions);

    if (r.canSave && curSnap.wantWeb && curSnap.inWebCat && r.webMissing.length > 0) {
      const helper = document.createElement("div");
      helper.className = "form-alert-sub";
      helper.textContent = "Si por ahora deseas guardarlo solo en tu panel interno sin publicarlo en la web, puedes ";
      const uncheckBtn = document.createElement("button");
      uncheckBtn.type = "button";
      uncheckBtn.className = "form-alert-link";
      uncheckBtn.textContent = "desmarcar «Mostrar en la página web»";
      uncheckBtn.onclick = () => {
        const chk = $("#prod-web-published", modalForm);
        if (chk) {
          chk.checked = false;
          chk.dispatchEvent(new Event("change", { bubbles: true }));
        }
      };
      helper.appendChild(uncheckBtn);
      errEl.appendChild(helper);
    }
  }

  function syncModalReadiness(snapOverride = null) {
    if (!modalForm || !readinessBar) return;
    const curSnap = snapOverride || collectWebPreviewSnapshot();
    const r = analyzeProductReadiness(curSnap);

    const nameField = modalForm.querySelector("input[name=name]")?.closest(".field");
    const skuField = $("#prod-sku", modalForm)?.closest(".field");
    const costField = modalForm.querySelector("input[name=cost]")?.closest(".field");
    const sizeField = modalForm.querySelector("input[name=size]")?.closest(".field");
    const colorField = modalForm.querySelector("input[name=color]")?.closest(".field");
    const supplierField = $("#prod-supplier", modalForm)?.closest(".field");
    const supplierRatingBox = $("#prod-supplier-rating-box", modalForm);
    const noteField = $("#prod-note", modalForm)?.closest(".field");
    const catField = $("#prod-category", modalForm)?.closest(".field");
    const priceField = modalForm.querySelector("input[name=price]")?.closest(".field");
    const minStockField = modalForm.querySelector("input[name=minimum_stock]")?.closest(".field");
    const branchSectionEl = modalForm.querySelector(".branch-stock-section");
    const photoField = $("#photo-upload-label", modalForm);
    const extraColorsQuestionEl = $("#extra-colors-question-box", modalForm);

    if (modalValidationShown) {
      const allMap = Object.fromEntries([...r.requiredMissing, ...r.webMissing].map((x) => [x.key, x]));
      syncAdjacentFieldHint(nameField, allMap.name?.hint || "");
      syncAdjacentFieldHint(skuField, allMap.sku?.hint || "");
      syncAdjacentFieldHint(costField, allMap.cost?.hint || "");
      syncAdjacentFieldHint(sizeField, allMap.size?.hint || "");
      syncAdjacentFieldHint(colorField, allMap.color?.hint || "");
      syncAdjacentFieldHint(supplierField, allMap.supplier?.hint || "");
      syncAdjacentFieldHint(supplierRatingBox, allMap.supplier_rating?.hint || "");
      syncAdjacentFieldHint(noteField, allMap.note?.hint || "");
      syncAdjacentFieldHint(catField, allMap.category?.hint || "");
      syncAdjacentFieldHint(priceField, allMap.price?.hint || "");
      syncAdjacentFieldHint(minStockField, allMap.minimum_stock?.hint || "");
      syncAdjacentFieldHint(branchSectionEl, (allMap.stock || allMap.stock_zero)?.hint || "");
      syncAdjacentFieldHint(photoField, allMap.photo?.hint || (curSnap.photos.length === 0 ? "ALERTA: Falta ingresar la foto" : ""));
      syncAdjacentFieldHint(extraColorsQuestionEl, allMap.extra_colors?.hint || "");
      if (r.canSave && r.webMissing.length === 0) {
        const errEl = $("#form-error", modalForm);
        if (errEl && errEl.classList.contains("is-alert")) {
          errEl.className = "form-error";
          errEl.textContent = "";
        }
      }
    } else {
      syncAdjacentFieldHint(nameField, "");
      syncAdjacentFieldHint(skuField, "");
      syncAdjacentFieldHint(costField, "");
      syncAdjacentFieldHint(sizeField, "");
      syncAdjacentFieldHint(colorField, "");
      syncAdjacentFieldHint(supplierField, "");
      syncAdjacentFieldHint(supplierRatingBox, "");
      syncAdjacentFieldHint(noteField, "");
      syncAdjacentFieldHint(catField, "");
      syncAdjacentFieldHint(priceField, "");
      syncAdjacentFieldHint(minStockField, "");
      syncAdjacentFieldHint(branchSectionEl, "");
      syncAdjacentFieldHint(photoField, curSnap.photos.length === 0 ? "ALERTA: Falta ingresar la foto" : "");
      syncAdjacentFieldHint(extraColorsQuestionEl, "");
    }

    readinessBar.textContent = "";
    const makeChip = (label, key, isRequiredChip = false, iconName = "") => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "readiness-chip" + (isRequiredChip ? " is-required" : "");
      setIconText(b, iconName, label, 13);
      b.onclick = () => focusProductTarget(key);
      return b;
    };

    const hasWebAlert = curSnap.inWebCat && curSnap.wantWeb && r.webMissing.length > 0;
    if (!r.canSave || hasWebAlert) {
      readinessBar.className = "prod-readiness-bar is-alert";
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      setIconText(
        head,
        "alert",
        !r.canSave
          ? "ALERTA: Completa estos datos obligatorios antes de guardar:"
          : "ALERTA: Faltan estos campos obligatorios para aparecer en la página web (clic para ir al campo):",
        14,
      );
      const chips = document.createElement("div");
      chips.className = "prod-readiness-chips";
      r.requiredMissing.forEach((m) => chips.appendChild(makeChip(`${m.chipLabel} →`, m.key, true, "alert")));
      r.webMissing.forEach((m) => chips.appendChild(makeChip(`${m.chipLabel} →`, m.key, true, "alert")));
      readinessBar.append(head, chips);
    } else {
      readinessBar.className = "prod-readiness-bar is-ok";
      const head = document.createElement("div");
      head.className = "prod-readiness-head";
      setIconText(
        head,
        "check",
        r.canPublishNow
          ? "Completo: listo para guardar y mostrarse automáticamente en la web"
          : "Datos completos · Listo para guardar en tu panel",
        14,
      );
      readinessBar.appendChild(head);
    }
    syncGuidedProgress(curSnap);
  }

  if (modalForm) {
    modalForm.setAttribute("novalidate", "novalidate");
    modalForm.addEventListener("input", () => {
      closeAlertArmed = false;
      lastManualScrollAt = 0;
    });
    modalForm.addEventListener("change", () => { closeAlertArmed = false; });

    const modalBodyEl = modalForm.querySelector(".modal-body");
    const markManualScroll = () => {
      lastManualScrollAt = Date.now();
      clearTimeout(guidedScrollTimer);
    };
    if (modalBodyEl) {
      modalBodyEl.addEventListener("touchmove", markManualScroll, { passive: true });
      modalBodyEl.addEventListener("wheel", markManualScroll, { passive: true });
    }
    if (typeof window !== "undefined" && window.visualViewport) {
      if (typeof window._activeDialogViewportCleanup === "function") {
        window._activeDialogViewportCleanup();
        window._activeDialogViewportCleanup = null;
      }
      const dialogEl = $("#dialog");
      const syncViewportHeight = () => {
        if (!dialogEl || !dialogEl.open) return;
        if (typeof matchMedia === "function" && matchMedia("(max-width:640px)").matches) {
          const vh = Math.round(window.visualViewport.height);
          if (vh > 180) {
            dialogEl.style.height = `${vh - 6}px`;
            dialogEl.style.maxHeight = `${vh - 6}px`;
          }
        } else {
          dialogEl.style.height = "";
          dialogEl.style.maxHeight = "";
        }
      };
      const cleanupViewport = () => {
        window.visualViewport.removeEventListener("resize", syncViewportHeight);
        if (dialogEl) dialogEl.removeEventListener("close", cleanupViewport);
        if (window._activeDialogViewportCleanup === cleanupViewport) {
          window._activeDialogViewportCleanup = null;
        }
      };
      window._activeDialogViewportCleanup = cleanupViewport;
      window.visualViewport.addEventListener("resize", syncViewportHeight);
      if (dialogEl) dialogEl.addEventListener("close", cleanupViewport, { once: true });
      syncViewportHeight();
    }

    // Guided bar controls: auto-scroll toggle, jump pills, next button, quick-tap categories, +/- steppers, Enter glide
    const autoToggleBtn = $("#btn-guided-autoscroll", modalForm);
    const syncAutoToggleUi = () => {
      if (!autoToggleBtn) return;
      autoToggleBtn.classList.toggle("is-on", guidedAutoScroll);
      autoToggleBtn.setAttribute("aria-pressed", String(guidedAutoScroll));
      autoToggleBtn.textContent = guidedAutoScroll ? "Auto-bajar: SÍ" : "Auto-bajar: NO";
    };
    syncAutoToggleUi();
    if (autoToggleBtn) {
      autoToggleBtn.onclick = () => {
        guidedAutoScroll = !guidedAutoScroll;
        try { localStorage.setItem("flexqr-guided-autoscroll", guidedAutoScroll ? "1" : "0"); } catch {}
        syncAutoToggleUi();
      };
    }

    const guidedNextBtn = $("#btn-guided-next", modalForm);
    if (guidedNextBtn) {
      guidedNextBtn.onclick = () => {
        const key = guidedNextBtn.dataset.nextKey || "name";
        scrollToGuidedTarget(key, key !== "photo" && key !== "submit");
      };
    }

    modalForm.querySelectorAll("[data-guided-jump]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.guidedJump;
        scrollToGuidedTarget(key, key !== "photo");
      };
    });

    modalForm.querySelectorAll("[data-guided-advance]").forEach((btn) => {
      btn.onclick = () => {
        const fromKey = btn.dataset.guidedAdvance;
        if (fromKey === "name" && !categoryConfirmed) {
          scrollToGuidedTarget("category", false);
          return;
        }
        const curSnap = collectWebPreviewSnapshot();
        const prog = computeGuidedProductProgress(curSnap);
        const stepOrder = hasExtraColorsStep
          ? ["name", "category", "price", "stock", "photo", "colors"]
          : ["name", "category", "price", "stock", "photo"];
        const curIdx = stepOrder.indexOf(fromKey);
        const nextAfter = stepOrder.slice(curIdx + 1).find((k) => !prog.steps.find((s) => s.key === k)?.done);
        const target = nextAfter || (prog.nextStep && prog.nextStep.key !== fromKey ? prog.nextStep.key : (prog.allComplete ? "submit" : stepOrder[curIdx + 1] || "submit"));
        scrollToGuidedTarget(target, target !== "photo" && target !== "submit");
      };
    });

    const catGridEl = $("#guided-cat-grid", modalForm);
    if (catGridEl) {
      catGridEl.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-pick-category]");
        if (!chip) return;
        categoryConfirmed = true;
        const val = chip.dataset.pickCategory || "";
        const sel = $("#prod-category", modalForm);
        if (sel) {
          sel.value = val;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    }

    modalForm.addEventListener("click", (e) => {
      const stepBtn = e.target.closest("[data-qty-step]");
      if (!stepBtn) return;
      const wrap = stepBtn.closest(".qty-stepper-wrap");
      const inp = wrap?.querySelector('input[type="number"]');
      if (!inp) return;
      const delta = Number(stepBtn.dataset.qtyStep || 0);
      const curVal = inp.value === "" ? 0 : Math.max(0, parseInt(inp.value, 10) || 0);
      const nextVal = Math.max(0, curVal + delta);
      inp.value = String(nextVal);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      const card = stepBtn.closest(".branch-stock-card");
      const chk = card?.querySelector(".branch-check");
      if (chk && !chk.checked && nextVal > 0) {
        chk.checked = true;
        chk.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    const handleStepCommit = (stepKey, isExplicit = false) => {
      if (stepKey === "category") categoryConfirmed = true;
      const curSnap = collectWebPreviewSnapshot();
      const prog = syncGuidedProgress(curSnap);
      const stepObj = prog?.steps?.find((s) => s.key === stepKey);
      const nowDone = Boolean(stepObj?.done);
      const wasDone = Boolean(prevGuidedDone[stepKey]);
      prevGuidedDone[stepKey] = nowDone;
      if (nowDone && (!wasDone || stepKey === "category" || isExplicit)) {
        scheduleGuidedAdvance(curSnap, stepKey, isExplicit);
      }
    };

    const step1Inputs = [
      modalForm.querySelector("input[name=name]"),
      $("#prod-sku", modalForm),
      modalForm.querySelector("input[name=cost]"),
      modalForm.querySelector("input[name=size]"),
      modalForm.querySelector("input[name=color]"),
      $("#prod-supplier", modalForm),
      $("#prod-supplier-rating", modalForm),
      $("#prod-note", modalForm),
    ].filter(Boolean);
    step1Inputs.forEach((inp) => {
      inp.addEventListener("change", () => handleStepCommit("name", false));
    });
    const guidedCatSel = $("#prod-category", modalForm);
    if (guidedCatSel) {
      guidedCatSel.addEventListener("change", () => handleStepCommit("category", true));
    }
    const guidedPriceInp = $("#prod-price", modalForm);
    if (guidedPriceInp) {
      guidedPriceInp.addEventListener("change", () => handleStepCommit("price", false));
    }
    modalForm.addEventListener("change", (e) => {
      if (e.target.classList?.contains("branch-qty-input") || e.target.name === "minimum_stock") {
        handleStepCommit("stock", false);
      }
    });

    modalForm.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const t = e.target;
      if (!t || t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
      let stepKey = null;
      if (t.name === "name") stepKey = "name";
      else if (t.id === "prod-price") stepKey = "price";
      else if (t.classList?.contains("branch-qty-input") || t.name === "minimum_stock") stepKey = "stock";
      if (!stepKey) return;
      const curSnap = collectWebPreviewSnapshot();
      const prog = computeGuidedProductProgress(curSnap);
      const stepDone = Boolean(prog.steps.find((s) => s.key === stepKey)?.done);
      if (stepDone && !prog.allComplete) {
        e.preventDefault();
        prevGuidedDone[stepKey] = true;
        scheduleGuidedAdvance(curSnap, stepKey, true);
      }
    });

    modalForm.addEventListener(
      "submit",
      (e) => {
        closeAlertArmed = false;
        modalValidationShown = true;
        const curSnap = collectWebPreviewSnapshot();
        const r = analyzeProductReadiness(curSnap);
        const blockingMissing = !r.canSave
          ? r.requiredMissing
          : (curSnap.wantWeb && curSnap.inWebCat && r.webMissing.length > 0 ? r.webMissing : []);
        if (blockingMissing.length > 0) {
          e.preventDefault();
          e.stopImmediatePropagation();
          syncModalReadiness(curSnap);
          renderMissingAlertNotification(r, curSnap);
          focusProductTarget(blockingMissing[0].key);
          return;
        }
        syncModalReadiness(curSnap);
      },
      true,
    );
  }

  // A. Branch Card Checkbox & Alternate Barcode Toggle
  const branchSection = document.querySelector(".branch-stock-section");
  if (branchSection) {
    branchSection.addEventListener("change", (e) => {
      const check = e.target.closest(".branch-check");
      if (!check) return;
      const card = check.closest(".branch-stock-card");
      if (!card) return;
      const isChecked = check.checked;
      card.classList.toggle("active", isChecked);
      const inputs = card.querySelector(".branch-card-inputs");
      if (inputs) inputs.style.display = isChecked ? "block" : "none";
      const badge = card.querySelector(".branch-status-badge");
      if (badge) {
        badge.textContent = isChecked ? "Activa en esta sede" : "Sin presencia";
        badge.className = `branch-status-badge ${isChecked ? "badge-on" : "badge-off"}`;
      }
      if (isChecked) {
        const qtyInp = card.querySelector(".branch-qty-input");
        qtyInp?.focus?.({ preventScroll: true });
      }
    });
    branchSection.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest(".branch-alt-toggle");
      if (!toggleBtn) return;
      const card = toggleBtn.closest(".branch-stock-card");
      const wrap = card?.querySelector(".branch-alt-code-wrap");
      if (!wrap) return;
      const opening = wrap.style.display === "none";
      wrap.style.display = opening ? "block" : "none";
      toggleBtn.setAttribute("aria-expanded", opening ? "true" : "false");
      toggleBtn.textContent = opening
        ? "Ocultar código distinto en esta sede"
        : "+ Usar código de barras distinto en esta sede";
      if (opening) wrap.querySelector(".branch-code-input")?.focus();
    });
  }

  // Live Anti-Duplicate Consultation (Name, Main Code & Branch Alternate Codes)
  const dupAlertEl = $("#prod-duplicate-alert", modalForm);
  const nameInputEl = modalForm ? modalForm.querySelector("input[name=name]") : null;
  let dupCheckTimer = null;
  let dupCheckSeq = 0;

  function renderDuplicateAlert(res) {
    if (!dupAlertEl) return;
    const conflicts = res?.code_conflicts || [];
    const nameMatches = res?.name_matches || [];
    if (!conflicts.length && !nameMatches.length) {
      dupAlertEl.style.display = "none";
      dupAlertEl.innerHTML = "";
      return;
    }
    const isErr = conflicts.length > 0;
    dupAlertEl.style.display = "block";
    dupAlertEl.className = `field full dup-alert-slot dup-alert ${isErr ? "is-error" : "is-warn"}`;
    const conflictHtml = conflicts.map((c) => {
      const where = c.match_kind === "barcode"
        ? `como código alternativo${c.location_name ? ` en ${esc(c.location_name)}` : ""} de`
        : "como código principal de";
      return `
        <div class="dup-match-item">
          <div>
            <strong>Código ya registrado: "${esc(c.code)}"</strong>
            <span>Ya existe ${where} <strong>${esc(c.name)}</strong> (Cód. ${esc(c.sku)}${c.archived_at ? " · Archivado" : ""}).</span>
          </div>
          <button type="button" class="button small secondary dup-open-btn" data-dup-target="${esc(c.sku)}">Abrir prenda</button>
        </div>
      `;
    }).join("");
    const nameHtml = nameMatches.slice(0, 3).map((m) => `
      <div class="dup-match-item">
        <div>
          <strong>${m.match_type === "exact" ? "Nombre duplicado" : "Nombre muy parecido"}: "${esc(m.name)}"</strong>
          <span>Cód. ${esc(m.sku)} · ${esc(m.category || "")} · ${cash(m.price_cents || 0)}${m.archived_at ? " · Archivado" : ""}</span>
        </div>
        <button type="button" class="button small secondary dup-open-btn" data-dup-target="${esc(m.sku)}">Ver / Editar</button>
      </div>
    `).join("");
    dupAlertEl.innerHTML = `${conflictHtml}${nameHtml}`;
    dupAlertEl.querySelectorAll(".dup-open-btn").forEach((btn) => {
      btn.onclick = () => {
        const targetSku = btn.dataset.dupTarget;
        if (!targetSku) return;
        if (typeof isFormDirty === "function" && isFormDirty()) {
          if (!window.confirm("¿Deseas abrir la prenda encontrada? Se descartarán los cambios sin guardar de este formulario.")) {
            return;
          }
        }
        unifiedProductModal(targetSku);
      };
    });
  }

  async function runDuplicateCheck(checkRemoteCode = false) {
    if (!modalForm || !dupAlertEl) return;
    const seq = ++dupCheckSeq;
    const skuVal = $("#prod-sku", modalForm)?.value.trim() || "";
    const nameVal = nameInputEl?.value.trim() || "";
    const branchCodes = [...modalForm.querySelectorAll(".branch-code-input")]
      .map((i) => i.value.trim())
      .filter(Boolean);
    const excludeSku = isEdit ? p.sku : "";
    const localRes = findLocalDuplicates({ sku: skuVal, name: nameVal, branchCodes, excludeSku }, state.products || []);
    renderDuplicateAlert(localRes);
    if (!checkRemoteCode || !state.remote || (!skuVal && !branchCodes.length)) return;
    try {
      const qs = new URLSearchParams();
      if (skuVal) qs.set("sku", skuVal);
      if (excludeSku) qs.set("exclude_sku", excludeSku);
      for (const bc of branchCodes) qs.append("branch_code", bc);
      qs.set("code_only", "1");
      const remoteRes = await api(`products/check-duplicate?${qs.toString()}`);
      if (seq === dupCheckSeq && remoteRes) {
        renderDuplicateAlert({
          code_conflicts: remoteRes.code_conflicts || [],
          name_matches: localRes.name_matches || [],
        });
      }
    } catch {}
  }

  function scheduleDuplicateCheck(checkRemoteCode = false) {
    clearTimeout(dupCheckTimer);
    dupCheckTimer = setTimeout(() => runDuplicateCheck(checkRemoteCode), 180);
  }
  if (nameInputEl) nameInputEl.addEventListener("input", () => scheduleDuplicateCheck(false));
  if (branchSection) {
    branchSection.addEventListener("input", (e) => {
      if (e.target.classList?.contains("branch-code-input")) scheduleDuplicateCheck(false);
    });
    branchSection.addEventListener("change", (e) => {
      if (e.target.classList?.contains("branch-code-input")) runDuplicateCheck(true);
    });
  }

  // B. Quick SKU Generator, Quick Supplier Add Button & Editable Rating Box
  const btnGenSku = $("#btn-gen-sku", modalForm);
  const prodSkuInput = $("#prod-sku", modalForm);
  if (prodSkuInput && !isSkuLocked) {
    prodSkuInput.addEventListener("input", () => scheduleDuplicateCheck(false));
    prodSkuInput.addEventListener("change", () => runDuplicateCheck(true));
  }
  if (btnGenSku && prodSkuInput && !isEdit) {
    btnGenSku.onclick = () => {
      prodSkuInput.value = generateUniqueProductSku();
      prodSkuInput.dispatchEvent(new Event("input", { bubbles: true }));
      prodSkuInput.focus();
    };
  }
  const btnQuickSupplier = $("#btn-quick-supplier");
  const quickSupplierBox = $("#quick-supplier-box");
  const quickSupplierInput = $("#quick-supplier-input");
  const quickSupplierRating = $("#quick-supplier-rating");
  const btnSaveQuickSupplier = $("#btn-save-quick-supplier");
  const btnCancelQuickSupplier = $("#btn-cancel-quick-supplier");
  const prodSupplierSelect = $("#prod-supplier", modalForm);
  const prodSupplierRatingSelect = $("#prod-supplier-rating", modalForm);
  const prodSupplierTierBadge = $("#prod-supplier-tier-badge", modalForm);
  const prodSupplierRatingHint = $("#prod-supplier-rating-hint", modalForm);
  let pendingUnassignedRating = null;

  const renderProdSupplierOptions = (selectedId) => {
    if (!prodSupplierSelect) return;
    const sortedSuppliers = [...(state.suppliers || [])]
      .filter((s) => s.active || s.id === selectedId)
      .sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || (b.rating ?? 0) - (a.rating ?? 0) || String(a.name || "").localeCompare(String(b.name || ""), "es"));
    prodSupplierSelect.innerHTML = `<option value="">Sin proveedor asignado</option>` +
      sortedSuppliers.map((s) => `<option value="${esc(s.id)}">${esc(formatSupplierOptionLabel(s))}</option>`).join("");
    if (selectedId) prodSupplierSelect.value = selectedId;
  };

  const syncSupplierRatingUI = (ratingVal, supObj) => {
    const tier = getSupplierTier(ratingVal);
    if (prodSupplierTierBadge) {
      prodSupplierTierBadge.className = `badge ${tier.badgeClass}`;
      prodSupplierTierBadge.textContent = tier.scoreText !== "—" ? `${tier.scoreText} · ${tier.label}` : tier.label;
    }
    if (prodSupplierRatingHint) {
      prodSupplierRatingHint.textContent = supObj
        ? `Proveedor: ${supObj.name} · Editable aquí mismo.`
        : ratingVal
          ? `Calificación ${ratingVal}/3 lista: presiona "+ Agregar Proveedor" para guardarla en el nuevo proveedor.`
          : "Selecciona o agrega un proveedor arriba para guardar su calificación: 1 Mala, 2 Bueno o 3 Excelente.";
    }
  };

  if (prodSupplierSelect && prodSupplierRatingSelect) {
    prodSupplierSelect.addEventListener("change", () => {
      const sid = prodSupplierSelect.value;
      const supObj = sid ? (state.suppliers || []).find((s) => s.id === sid) || null : null;
      if (supObj) {
        pendingUnassignedRating = null;
        prodSupplierRatingSelect.value = supObj.rating != null ? String(supObj.rating) : "";
        syncSupplierRatingUI(supObj.rating ?? null, supObj);
      } else {
        prodSupplierRatingSelect.value = pendingUnassignedRating != null ? String(pendingUnassignedRating) : "";
        syncSupplierRatingUI(pendingUnassignedRating, null);
      }
    });

    prodSupplierRatingSelect.addEventListener("change", async () => {
      const newRating = prodSupplierRatingSelect.value ? Number(prodSupplierRatingSelect.value) : null;
      const sid = prodSupplierSelect.value || "";
      const supObj = sid ? (state.suppliers || []).find((s) => s.id === sid) || null : null;
      if (!supObj) {
        pendingUnassignedRating = newRating;
        syncSupplierRatingUI(newRating, null);
        return;
      }
      const prevRating = supObj.rating ?? null;
      syncSupplierRatingUI(newRating, supObj);
      if (!state.remote) {
        supObj.rating = newRating;
        renderProdSupplierOptions(sid);
        toast(newRating ? `Calificación actualizada (${newRating}/3)` : "Calificación quitada");
        return;
      }
      prodSupplierRatingSelect.disabled = true;
      try {
        const res = await api("suppliers/rating", { id: sid, rating: newRating });
        const updated = await api("suppliers").catch(() => null);
        if (Array.isArray(updated)) {
          state.suppliers = updated;
        } else {
          supObj.rating = res.rating ?? null;
        }
        const refreshed = (state.suppliers || []).find((s) => s.id === sid) || supObj;
        renderProdSupplierOptions(sid);
        syncSupplierRatingUI(refreshed.rating ?? null, refreshed);
        toast(res.message || "Calificación actualizada");
      } catch (err) {
        prodSupplierRatingSelect.value = prevRating != null ? String(prevRating) : "";
        syncSupplierRatingUI(prevRating, supObj);
        toast(err.message || "No se pudo actualizar la calificación");
      } finally {
        prodSupplierRatingSelect.disabled = false;
      }
    });
  }

  if (btnQuickSupplier && quickSupplierBox) {
    btnQuickSupplier.onclick = () => {
      const isHidden = quickSupplierBox.style.display === "none";
      quickSupplierBox.style.display = isHidden ? "block" : "none";
      if (isHidden) {
        if (quickSupplierRating) {
          quickSupplierRating.value = pendingUnassignedRating != null ? String(pendingUnassignedRating) : "";
        }
        if (quickSupplierInput) {
          quickSupplierInput.value = "";
          quickSupplierInput.focus();
        }
      }
    };

    if (btnCancelQuickSupplier) {
      btnCancelQuickSupplier.onclick = () => {
        quickSupplierBox.style.display = "none";
      };
    }

    const doSaveSupplier = async () => {
      const supName = quickSupplierInput?.value.trim();
      if (!supName) {
        quickSupplierInput?.focus();
        return;
      }
      const rawRating = quickSupplierRating?.value ? Number(quickSupplierRating.value) : null;
      btnSaveQuickSupplier.disabled = true;
      try {
        await api("suppliers", { name: supName, active: true, rating: rawRating });
        const updated = await api("suppliers").catch(() => []);
        if (updated.length) state.suppliers = updated;
        const created = state.suppliers.find(s => s.name.toLowerCase() === supName.toLowerCase()) || state.suppliers[state.suppliers.length - 1];
        renderProdSupplierOptions(created?.id || "");
        pendingUnassignedRating = null;
        if (prodSupplierRatingSelect) {
          prodSupplierRatingSelect.value = created?.rating != null ? String(created.rating) : "";
        }
        syncSupplierRatingUI(created?.rating ?? null, created || null);
        quickSupplierBox.style.display = "none";
        toast(rawRating ? `Proveedor "${supName}" (${rawRating}/3) agregado` : `Proveedor "${supName}" agregado`);
      } catch (err) {
        alert("No se pudo agregar el proveedor: " + err.message);
      } finally {
        btnSaveQuickSupplier.disabled = false;
      }
    };

    if (btnSaveQuickSupplier) btnSaveQuickSupplier.onclick = doSaveSupplier;
    if (quickSupplierInput) {
      quickSupplierInput.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doSaveSupplier();
        }
      };
    }
  }

  // B2. Liquidation Real Price Toggle, Auto-copy & Live Discount Badge
  const prodCatSelect = $("#prod-category", modalForm);
  const prodPriceInput = $("#prod-price", modalForm);
  const prodPriceLabelEl = $("#prod-price-label", modalForm);
  const prodOrigPriceInput = $("#prod-original-price", modalForm);
  const prodLiqBox = $("#prod-liquidation-box", modalForm);
  const prodLiqBadge = $("#prod-liq-discount-badge", modalForm);
  const btnCopyOrigPrice = $("#btn-copy-orig-price", modalForm);
  let lastModalCategory = canonicalCategory(prodCatSelect?.value || defaultCategory || "");

  const syncLiquidationBox = (categoryChanged = false) => {
    if (!prodCatSelect) return;
    const curCat = canonicalCategory(prodCatSelect.value);
    const isLiq = curCat === "Liquidación";
    if (prodPriceLabelEl) {
      prodPriceLabelEl.textContent = isLiq ? "Precio en liquidación (S/)" : "Precio de venta (S/)";
    }
    if (prodLiqBox) {
      prodLiqBox.style.display = isLiq ? "" : "none";
    }
    if (
      categoryChanged &&
      isLiq &&
      lastModalCategory !== "Liquidación" &&
      prodOrigPriceInput &&
      prodOrigPriceInput.value.trim() === ""
    ) {
      const curP = Number(prodPriceInput?.value);
      if (!isNaN(curP) && curP > 0) {
        prodOrigPriceInput.value = curP.toFixed(2);
      }
    }
    lastModalCategory = curCat;
    if (prodLiqBadge && isLiq) {
      const pNum = Number(prodPriceInput?.value);
      const oNum = Number(prodOrigPriceInput?.value);
      const pC = !isNaN(pNum) && prodPriceInput?.value !== "" ? Math.round(pNum * 100) : 0;
      const oC = !isNaN(oNum) && prodOrigPriceInput?.value !== "" ? Math.round(oNum * 100) : 0;
      const dInfo = formatLiquidationDiscountInfo(pC, oC);
      prodLiqBadge.textContent = dInfo
        ? `-${dInfo.pct}% · Ahorro ${cash(dInfo.savedCents)}`
        : "Precio en rojo en la web";
    }
  };
  if (prodCatSelect) prodCatSelect.addEventListener("change", () => syncLiquidationBox(true));
  if (prodPriceInput) prodPriceInput.addEventListener("input", () => syncLiquidationBox(false));
  if (prodOrigPriceInput) prodOrigPriceInput.addEventListener("input", () => syncLiquidationBox(false));
  if (btnCopyOrigPrice && prodOrigPriceInput && prodPriceInput) {
    btnCopyOrigPrice.onclick = () => {
      const curP = Number(prodPriceInput.value);
      if (isNaN(curP) || curP <= 0) {
        toast("Ingresa primero el precio actual en S/");
        return;
      }
      prodOrigPriceInput.value = curP.toFixed(2);
      prodOrigPriceInput.dispatchEvent(new Event("input", { bubbles: true }));
      prodPriceInput.focus();
      toast("Precio real copiado. Ahora puedes escribir el precio rebajado.");
    };
  }
  syncLiquidationBox(false);

  // C. Restore or Discard Autosaved Draft Banner
  const btnRestoreAutosave = $("#btn-restore-autosave");
  const btnDiscardAutosave = $("#btn-discard-autosave");
  const autosaveBanner = $("#autosave-banner");

  if (btnRestoreAutosave && savedDraft) {
    btnRestoreAutosave.onclick = () => {
      if (savedDraft.name !== undefined) {
        const el = modalForm.querySelector("input[name=name]");
        if (el) el.value = savedDraft.name;
      }
      if (savedDraft.sku !== undefined && !isEdit) {
        const el = modalForm.querySelector("input[name=sku]");
        if (el) el.value = savedDraft.sku;
      }
      if (savedDraft.category) {
        const el = $("#prod-category");
        if (el) el.value = savedDraft.category;
      }
      if (savedDraft.price !== undefined) {
        const el = modalForm.querySelector("input[name=price]");
        if (el) el.value = savedDraft.price;
      }
      if (savedDraft.original_price !== undefined) {
        const el = modalForm.querySelector("input[name=original_price]");
        if (el) el.value = savedDraft.original_price;
      }
      if (savedDraft.cost !== undefined) {
        const el = modalForm.querySelector("input[name=cost]");
        if (el) el.value = savedDraft.cost;
      }
      if (savedDraft.minimum_stock !== undefined) {
        const el = modalForm.querySelector("input[name=minimum_stock]");
        if (el) el.value = savedDraft.minimum_stock;
      }
      if (savedDraft.supplier_id !== undefined) {
        const el = $("#prod-supplier");
        if (el) el.value = savedDraft.supplier_id;
      }
      if (savedDraft.size !== undefined) {
        const el = modalForm.querySelector("input[name=size]");
        if (el) el.value = savedDraft.size;
      }
      if (savedDraft.color !== undefined) {
        const el = modalForm.querySelector("input[name=color]");
        if (el) el.value = savedDraft.color;
      }
      if (savedDraft.note !== undefined) {
        const el = $("#prod-note");
        if (el) el.value = savedDraft.note;
      }
      syncLiquidationBox(false);
      if (Array.isArray(savedDraft.branches)) {
        savedDraft.branches.forEach(sb => {
          const card = document.querySelector(`.branch-stock-card[data-location-id="${sb.location_id}"]`);
          if (card) {
            const check = card.querySelector(".branch-check");
            if (check) {
              check.checked = Boolean(sb.checked);
              card.classList.toggle("active", check.checked);
              const inputs = card.querySelector(".branch-card-inputs");
              if (inputs) inputs.style.display = check.checked ? "block" : "none";
              const badge = card.querySelector(".branch-status-badge");
              if (badge) {
                badge.textContent = check.checked ? "Activa en esta sede" : "Sin presencia";
                badge.className = `branch-status-badge ${check.checked ? "badge-on" : "badge-off"}`;
              }
            }
            const qtyInp = card.querySelector(".branch-qty-input");
            if (qtyInp && sb.quantity !== undefined) qtyInp.value = sb.quantity;
            const skuInp = card.querySelector(".branch-code-input");
            if (skuInp && sb.sku !== undefined) skuInp.value = sb.sku;
          }
        });
      }
      autosaveBanner?.remove();
      renderWebPreview();
      toast("Borrador restaurado con éxito");
    };
  }

  if (btnDiscardAutosave) {
    btnDiscardAutosave.onclick = () => {
      try { localStorage.removeItem(autosaveKey); } catch(e) {}
      autosaveBanner?.remove();
    };
  }

  function collectWebPreviewSnapshot() {
    const curName = modalForm.querySelector("input[name=name]")?.value.trim() || "Nuevo modelo en catálogo";
    const rawCat = modalForm.querySelector("#prod-category")?.value.trim() || "";
    const curCat = rawCat ? canonicalCategory(rawCat) : "";
    const priceRaw = modalForm.querySelector("input[name=price]")?.value ?? "";
    const priceNum = Number(priceRaw);
    const curPriceCents = priceRaw === "" || isNaN(priceNum) ? (p?.price_cents || 0) : Math.round(priceNum * 100);
    const origPriceRaw = modalForm.querySelector("input[name=original_price]")?.value ?? "";
    const origPriceNum = Number(origPriceRaw);
    const curOrigPriceCents = curCat === "Liquidación" && origPriceRaw !== "" && !isNaN(origPriceNum) && origPriceNum > 0
      ? Math.round(origPriceNum * 100)
      : (curCat === "Liquidación" && origPriceRaw === "" ? null : null);
    const curSize = modalForm.querySelector("input[name=size]")?.value.trim() || "";
    const curColor = modalForm.querySelector("input[name=color]")?.value.trim() || "";
    const curNote = modalForm.querySelector("#prod-note")?.value || "";

    let countedBranches = 0;
    let totalStock = 0;
    const branches = Array.from(document.querySelectorAll(".branch-stock-card")).map((card) => {
      const locId = card.dataset.locationId || "";
      const locMeta = (state.locations || []).find((l) => l.id === locId);
      const checked = Boolean(card.querySelector(".branch-check")?.checked);
      const qRaw = card.querySelector(".branch-qty-input")?.value.trim();
      const hasQtyValue = checked && qRaw !== "" && qRaw !== undefined;
      const qty = hasQtyValue ? Math.max(0, Number(qRaw) || 0) : 0;
      if (hasQtyValue) {
        countedBranches++;
        totalStock += qty;
      }
      return {
        id: locId,
        name: locMeta?.name || "Tienda",
        address: locMeta?.address || "",
        is_default: Boolean(locMeta?.is_default),
        has_qty: hasQtyValue && qty > 0,
      };
    });

    const inWebCat = WEB_CATEGORY_SET.has(curCat);
    const webCheck = $("#prod-web-published");
    const wantWeb = inWebCat && Boolean(webCheck?.checked);
    const isSoldOut = countedBranches > 0 && totalStock <= 0;
    const hasAnyStock = !isSoldOut && countedBranches > 0;
    const activeInCatCount = (state.products || []).filter((item) =>
      !item.archived_at &&
      item.sku !== p?.sku &&
      item.category === curCat &&
      item.web_published &&
      (item.available === null ? item.on_hand > 0 : item.available > 0),
    ).length;

    const photos = photoQueue.map((x) => x.displayUrl).filter(Boolean);
    const extraVariants = extraColorsChoice === "yes"
      ? extraColorVariants.map((ev) => ({
          color: String(ev.color || "").trim(),
          size: String(ev.size || "").trim(),
          location_id: String(ev.location_id || "").trim(),
          quantity: String(ev.quantity ?? "").trim(),
          sku: String(ev.sku || "").trim(),
          photos: (ev.photos || []).map((ph) => ph.displayUrl).filter(Boolean),
        }))
      : [];

    return {
      enforceStep1Details: true,
      requireFashionSpecs: usesFashionSpecs,
      hasExtraColorsStep,
      requireExtraColorsChoice: hasExtraColorsStep,
      extraColorsChoice,
      name: modalForm.querySelector("input[name=name]")?.value || "",
      sku: String($("#prod-sku", modalForm)?.value ?? (isSkuLocked ? p?.sku : "") ?? ""),
      costRaw: String(modalForm.querySelector("input[name=cost]")?.value ?? ""),
      supplierId: String($("#prod-supplier", modalForm)?.value ?? ""),
      supplierRating: String($("#prod-supplier-rating", modalForm)?.value ?? ""),
      displayName: curName,
      category: curCat,
      priceRaw: String(priceRaw),
      priceCents: curPriceCents,
      originalPriceRaw: String(origPriceRaw),
      originalPriceCents: curOrigPriceCents,
      minimumStockRaw: String(modalForm.querySelector("input[name=minimum_stock]")?.value ?? ""),
      size: curSize,
      color: curColor,
      note: curNote,
      countedBranches,
      totalStock,
      isSoldOut,
      hasAnyStock,
      inWebCat,
      wantWeb,
      activeInCatCount,
      photos,
      extraVariants,
      branches,
    };
  }

  function renderWebPreview() {
    const previewRoot = $("#prod-live-preview");
    const webCheck = $("#prod-web-published");
    const webBadge = $("#prod-web-badge");
    const webHelp = $("#prod-web-help");
    const noteMain = modalForm?.querySelector("#prod-note");
    const noteInline = $("#web-note-inline");
    const fullPreviewBtn = $("#btn-full-web-preview");
    if (!previewRoot || !modalForm) return;

    if (noteInline && noteMain && document.activeElement !== noteInline && noteInline.value !== noteMain.value) {
      noteInline.value = noteMain.value;
    }

    if (noteInline && !noteInline.dataset.bound) {
      noteInline.dataset.bound = "1";
      noteInline.addEventListener("input", () => {
        if (!noteMain) return;
        noteMain.value = noteInline.value;
        noteMain.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }

    if (fullPreviewBtn && !fullPreviewBtn.dataset.bound) {
      fullPreviewBtn.dataset.bound = "1";
      fullPreviewBtn.addEventListener("click", () => {
        const catSelect = modalForm.querySelector("#prod-category");
        const categoryOptions = Array.from(catSelect?.options || []).map((o) => ({
          value: o.value,
          label: o.textContent || o.value,
        }));
        openFullWebPreviewStudio({
          categoryOptions,
          getSnapshot: collectWebPreviewSnapshot,
          onSaveRequest: (req) => {
            if (req?.action === "jump" && req.targetKey) {
              focusProductTarget(req.targetKey);
              return;
            }
            if (req?.action === "save") {
              modalForm.requestSubmit();
            }
          },
          applyToForm: (patch) => {
            const setField = (sel, val, ev = "input") => {
              const el = modalForm.querySelector(sel);
              if (el && el.value !== val) {
                el.value = val;
                el.dispatchEvent(new Event(ev, { bubbles: true }));
              }
            };
            setField("input[name=name]", patch.name);
            setField("#prod-category", patch.category, "change");
            setField("input[name=price]", patch.price);
            if (patch.original_price !== undefined) {
              setField("input[name=original_price]", patch.original_price);
            }
            setField("input[name=size]", patch.size);
            setField("input[name=color]", patch.color);
            setField("#prod-note", patch.note);
            if (noteInline && noteInline.value !== patch.note) noteInline.value = patch.note;
          },
        });
      });
    }

    if (webCheck && !webCheck.dataset.boundPref) {
      webCheck.dataset.boundPref = "1";
      webCheck.addEventListener("change", () => {
        userWebPreference = Boolean(webCheck.checked);
      });
    }

    const rawCatNow = modalForm.querySelector("#prod-category")?.value.trim() || "";
    const curCatNow = rawCatNow ? canonicalCategory(rawCatNow) : "";
    const inWebCatNow = Boolean(curCatNow && WEB_CATEGORY_SET.has(curCatNow));
    if (webCheck) {
      if (!curCatNow) {
        webCheck.checked = userWebPreference;
        webCheck.disabled = false;
      } else if (!inWebCatNow) {
        webCheck.checked = false;
        webCheck.disabled = true;
      } else {
        webCheck.disabled = false;
        webCheck.checked = userWebPreference;
      }
    }

    const snap = collectWebPreviewSnapshot();
    const curCat = snap.category;
    const inWebCat = snap.inWebCat;
    const wantWeb = inWebCat && Boolean(webCheck?.checked);
    const isSoldOut = snap.isSoldOut;
    const isVisibleOnWeb = inWebCat && wantWeb && snap.hasAnyStock;
    const coverUrl = snap.photos[0] || "";

    if (webBadge && webHelp) {
      if (!curCat) {
        webBadge.className = "badge gray";
        webBadge.textContent = "Elige categoría en el Paso 2";
        webHelp.textContent = "Selecciona primero la categoría arriba para ver en qué colección de la web aparecerá.";
      } else if (!inWebCat) {
        webBadge.className = "badge gray";
        webBadge.textContent = "Solo en tienda";
        webHelp.textContent = "Esta categoría aún no tiene sección en la página web. Solo se verá aquí en tu panel.";
      } else if (!wantWeb) {
        webBadge.className = "badge gray";
        webBadge.textContent = "Oculto en la web";
        webHelp.textContent = "Puedes activarlo cuando quieras que aparezca automáticamente en la web.";
      } else if (isSoldOut) {
        webBadge.className = "badge red";
        webBadge.textContent = "Agotado · Oculto en la web";
        webHelp.textContent = "Con stock en 0 desaparecerá de la página web, pero seguirá visible aquí en tu panel.";
      } else if (snap.countedBranches === 0) {
        webBadge.className = "badge orange";
        webBadge.textContent = "Falta contar stock";
        webHelp.textContent = "Ingresa la cantidad disponible arriba para que se publique automáticamente en la web.";
      } else {
        webBadge.className = "badge stock-green";
        webBadge.textContent = "Visible en la web";
        webHelp.textContent = "Aparecerá automáticamente en la colección «" + curCat + "». Si se agota, se ocultará solo.";
      }
    }

    const projectedCount = inWebCat
      ? snap.activeInCatCount + (isVisibleOnWeb ? 1 : 0)
      : 0;

    const inlineVariantSummary = collectPreviewVariantSummary(snap.displayName, curCat, snap.size, snap.color, snap.extraVariants || []);
    const metaBits = [
      inlineVariantSummary.sizes.length ? "Tallas: " + inlineVariantSummary.sizes.join(", ") : "",
      inlineVariantSummary.colors.length ? "Colores: " + inlineVariantSummary.colors.join(", ") : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const inlineSwatchesHtml =
      inlineVariantSummary.colors.length || inlineVariantSummary.sizes.length
        ? `<div class="web-preview-variant-strip">
            ${inlineVariantSummary.colors
              .map(
                (col) => `<span class="web-preview-color-pill"><i style="background:${resolveColorHex(col)};"></i>${esc(col)}</span>`,
              )
              .join("")}
            ${inlineVariantSummary.sizes
              .map((sz) => `<span class="web-preview-size-pill">${esc(sz)}</span>`)
              .join("")}
          </div>`
        : "";
    const branchPillsHtml = snap.branches
      .map(
        (b) => `<span class="web-preview-branch-pill ${b.has_qty ? "" : "is-out"}"><span class="web-preview-branch-dot"></span>${esc(b.name)}: ${b.has_qty ? "Con stock" : "Sin stock"}</span>`,
      )
      .join("");

    previewRoot.innerHTML = `
      <div class="web-preview-eyebrow">
        <span>Vista previa en la página web</span>
        <strong>${!curCat ? "Pendiente de elegir categoría" : inWebCat ? `Colección ${esc(curCat)}` : "Solo inventario interno"}</strong>
      </div>
      <div class="web-preview-card ${isVisibleOnWeb ? "" : "is-hidden-web"}">
        <div class="web-preview-thumb">
          ${coverUrl ? `<img src="${esc(coverUrl)}" alt="Vista previa web">` : `<span>Sin foto<br>aún</span>`}
        </div>
        <div class="web-preview-meta">
          <span class="web-preview-cat">${esc(curCat || "Elige categoría en el Paso 2")}</span>
          <strong>${esc(snap.displayName)}</strong>
          <span class="web-preview-price" id="prod-web-preview-price"></span>
          <span class="web-preview-sub">${esc(metaBits || "Disponible para consultar en boutique")}</span>
          ${inlineSwatchesHtml}
          <div class="web-preview-rich-snippet" id="web-preview-rich-snippet"></div>
          ${branchPillsHtml ? `<div class="web-preview-branches">${branchPillsHtml}</div>` : ""}
        </div>
      </div>
      <p class="web-preview-collection-note">
        ${
          !curCat
            ? "Elige una categoría en el Paso 2 para ver en qué colección de la página web se publicará."
            : inWebCat
              ? isVisibleOnWeb
                ? `${icon("check", 13)} Al guardar se mostrará automáticamente en <strong>${esc(curCat)}</strong> (${projectedCount} modelos disponibles en esa tarjeta).`
                : isSoldOut
                  ? `${icon("close", 13)} Al tener 0 unidades se ocultará en <strong>${esc(curCat)}</strong>, pero seguirá guardado en Stock Manager (${snap.activeInCatCount} visibles en la web).`
                  : `Solo quedará en tu panel interno (${snap.activeInCatCount} modelos visibles actualmente en ${esc(curCat)}).`
              : `La categoría «${esc(curCat)}» no tiene tarjeta en la web, así que no se mezclará con otras colecciones.`
        }
      </p>
    `;
    renderWebPreviewPrice(
      $("#prod-web-preview-price", previewRoot),
      snap.priceCents,
      snap.originalPriceCents,
      curCat,
      false,
    );
    const snippetEl = $("#web-preview-rich-snippet", previewRoot);
    if (snippetEl) {
      appendFormattedWebDescription(
        snippetEl,
        snap.note,
        "Sin descripción web aún (puedes escribirla arriba o abrir la vista previa completa).",
      );
    }
    syncModalReadiness(snap);
  }

  // D. Live Autosave on input/change + live preview sync
  if (modalForm) {
    const saveSnapshot = () => {
      renderWebPreview();
      try {
        const branchesData = Array.from(document.querySelectorAll(".branch-stock-card")).map(c => ({
          location_id: c.dataset.locationId,
          checked: c.querySelector(".branch-check")?.checked || false,
          quantity: c.querySelector(".branch-qty-input")?.value || "",
          sku: c.querySelector(".branch-code-input")?.value || ""
        }));
        const snapshot = {
          name: modalForm.querySelector("input[name=name]")?.value || "",
          sku: modalForm.querySelector("input[name=sku]")?.value || "",
          category: modalForm.querySelector("#prod-category")?.value || "",
          price: modalForm.querySelector("input[name=price]")?.value || "",
          original_price: modalForm.querySelector("input[name=original_price]")?.value || "",
          cost: modalForm.querySelector("input[name=cost]")?.value || "",
          minimum_stock: modalForm.querySelector("input[name=minimum_stock]")?.value || "2",
          supplier_id: modalForm.querySelector("#prod-supplier")?.value || "",
          size: modalForm.querySelector("input[name=size]")?.value || "",
          color: modalForm.querySelector("input[name=color]")?.value || "",
          note: modalForm.querySelector("#prod-note")?.value || "",
          branches: branchesData,
          savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        localStorage.setItem(autosaveKey, JSON.stringify(snapshot));
      } catch(e) {}
    };

    modalForm.addEventListener("input", saveSnapshot);
    modalForm.addEventListener("change", saveSnapshot);
  }

  // E. Dirty Check & Exit Confirmation Guard
  const initialValues = {
    name: p?.name || "",
    sku: p?.sku || "",
    category: defaultCategory,
    price: p ? (p.price_cents / 100).toFixed(2) : "",
    original_price: p && p.original_price_cents != null ? (p.original_price_cents / 100).toFixed(2) : "",
    cost: p && p.cost_cents != null ? (p.cost_cents / 100).toFixed(2) : "",
    minimum_stock: String(p?.minimum_stock ?? 2),
    supplier_id: p?.supplier_id || "",
    size: p?.size || "",
    color: p?.color || "",
    note: p?.note || ""
  };

  let initialPhotoSignature = "";
  const isFormDirty = () => {
    const curPhotoSignature = photoQueue.map((x) => x.sourcePath || x.displayUrl).join("|");
    if (
      photoQueue.some((x) => x.kind === "staged") ||
      deletedExistingPositions.length > 0 ||
      curPhotoSignature !== initialPhotoSignature
    ) {
      return true;
    }
    if (!modalForm) return false;

    const curName = modalForm.querySelector("input[name=name]")?.value || "";
    const curSku = modalForm.querySelector("input[name=sku]")?.value || "";
    const curCategory = modalForm.querySelector("#prod-category")?.value || "";
    const curPrice = modalForm.querySelector("input[name=price]")?.value || "";
    const curOrigPrice = modalForm.querySelector("input[name=original_price]")?.value || "";
    const curCost = modalForm.querySelector("input[name=cost]")?.value || "";
    const curMinStock = modalForm.querySelector("input[name=minimum_stock]")?.value || "2";
    const curSupplier = modalForm.querySelector("#prod-supplier")?.value || "";
    const curSize = modalForm.querySelector("input[name=size]")?.value || "";
    const curColor = modalForm.querySelector("input[name=color]")?.value || "";
    const curNote = modalForm.querySelector("#prod-note")?.value || "";

    if (curName !== initialValues.name) return true;
    if (curSku !== initialValues.sku) return true;
    if (curCategory !== initialValues.category) return true;
    if (curPrice !== initialValues.price) return true;
    if (curOrigPrice !== initialValues.original_price) return true;
    if (curCost !== initialValues.cost) return true;
    if (curMinStock !== initialValues.minimum_stock) return true;
    if (curSupplier !== initialValues.supplier_id) return true;
    if (curSize !== initialValues.size) return true;
    if (curColor !== initialValues.color) return true;
    if (curNote !== initialValues.note) return true;

    for (const card of document.querySelectorAll(".branch-stock-card")) {
      const locId = card.dataset.locationId;
      const initB = initialBranchState[locId] || {};
      const curCheck = card.querySelector(".branch-check")?.checked || false;
      const curQty = card.querySelector(".branch-qty-input")?.value || "";
      const curCode = card.querySelector(".branch-code-input")?.value || "";

      if (curCheck !== Boolean(initB.checked)) return true;
      if (curQty !== String(initB.quantity ?? "")) return true;
      if (curCode !== String(initB.sku ?? "")) return true;
    }

    const curBarcodeRows = document.querySelectorAll("#barcode-list .barcode-row");
    if (curBarcodeRows.length !== nonBranchBarcodes.length) return true;
    if (hasExtraColorsStep && (extraColorVariants.length > 0 || (!isEdit && extraColorsChoice !== null))) return true;

    return false;
  };

  modalCloseGuard = () => {
    if (!isFormDirty()) {
      return true;
    }
    return window.confirm(
      "Tienes datos sin guardar en este producto. ¿Estás seguro de que deseas salir sin guardar?",
    );
  };

  // Barcode Rows DOM Management
  const btnAddBarcode = $("#btn-add-barcode");
  const barcodeList = $("#barcode-list");
  const barcodeEmptyMsg = $("#barcode-empty-msg");
  const barcodeHeader = $("#barcode-table-header");

  if (btnAddBarcode && barcodeList) {
    btnAddBarcode.onclick = () => {
      const rowHtml = renderBarcodeRowHtml({}, activeLocations);
      barcodeList.insertAdjacentHTML("beforeend", rowHtml);
      if (barcodeEmptyMsg) barcodeEmptyMsg.style.display = "none";
      if (barcodeHeader) barcodeHeader.style.display = "grid";
      const lastRow = barcodeList.lastElementChild;
      lastRow?.querySelector(".barcode-input-code")?.focus();
    };

    barcodeList.onclick = (e) => {
      const delBtn = e.target.closest(".barcode-del-btn");
      if (!delBtn) return;
      e.preventDefault();
      const row = delBtn.closest(".barcode-row");
      if (row) {
        row.remove();
        if (barcodeList.children.length === 0) {
          if (barcodeEmptyMsg) barcodeEmptyMsg.style.display = "block";
          if (barcodeHeader) barcodeHeader.style.display = "none";
        }
      }
    };
  }

  // 7. Helper: Render Unified Photo Previews (Portada first)
  function renderPhotoPreviews() {
    const previewEl = $("#photo-preview");
    if (!previewEl) return;

    const totalPhotos = photoQueue.length;
    const cardsHtml = photoQueue
      .map((item, idx) => {
        const isCover = idx === 0;
        const roleLabel = isCover ? "Foto principal (Portada)" : `Foto secundaria ${idx}`;
        const canMakeCover = idx > 0;
        const isStaged = item.kind === "staged";
        const dataAttrs = isStaged
          ? `data-photo-type="staged" data-idx="${idx}"`
          : `data-photo-type="existing" data-pos="${item.position}"`;
        const badgeHtml = isStaged
          ? '<span class="photo-badge staged">Nueva</span>'
          : '<span class="photo-badge">Guardada</span>';

        return `
          <div class="photo-card ${isCover ? "is-cover-card" : ""}" ${dataAttrs}>
            <img src="${esc(item.displayUrl)}" alt="Foto ${idx + 1}">
            ${badgeHtml}
            <div class="photo-role-bar ${isCover ? "is-cover" : "is-secondary"}" title="${isCover ? "Esta foto aparecerá en la portada y catálogo público" : ""}">
              ${isCover ? `${icon("star", 12)} ` : ""}${esc(roleLabel)}
            </div>
            ${canMakeCover ? `
              <button type="button" class="photo-make-cover-btn" data-make-cover="${idx}">
                Hacer portada
              </button>
            ` : ""}
            <button type="button" class="button small danger-outline photo-del-btn" data-remove-photo="${idx}" aria-label="Borrar fotografía ${idx + 1}">
              BORRAR
            </button>
          </div>
        `;
      })
      .join("");

    previewEl.innerHTML = cardsHtml || `
      <div class="photo-empty-alert" role="alert">
        <strong class="inline-ico-text">${icon("alert", 15)} ALERTA: Falta ingresar la foto</strong>
        <span>Sube al menos 1 fotografía para este producto (necesaria para mostrarse en la tienda web).</span>
        <button type="button" class="button small photo-empty-cta" data-action="trigger-photo-upload">${icon("folder", 14)} Ingresar foto ahora</button>
      </div>
    `;
    const emptyUploadBtn = previewEl.querySelector('[data-action="trigger-photo-upload"]');
    if (emptyUploadBtn) {
      emptyUploadBtn.onclick = () => {
        const inp = $("#new-images", modalForm);
        if (inp) inp.click();
      };
    }

    // Manage upload input state (max 3 photos)
    const fileInput = $("#new-images");
    const cameraInput = $("#camera-images");
    const hint = $("#photo-upload-hint");
    const isFull = totalPhotos >= 3;
    if (fileInput) fileInput.disabled = isFull;
    if (cameraInput) cameraInput.disabled = isFull;
    if (hint) {
      hint.textContent = isFull
        ? "Límite alcanzado (máximo 3 fotos). Pulsa BORRAR en una foto para agregar otra."
        : `${totalPhotos} de 3 fotos · JPG, PNG o WebP · Máximo 5 MB por foto.`;
    }
    if (typeof renderWebPreview === "function") renderWebPreview();
  }

  // 8. Event Delegation for Unified Photo Deletion ("BORRAR") and Cover Selection ("Hacer portada")
  const previewContainer = $("#photo-preview");
  if (previewContainer) {
    previewContainer.onclick = (e) => {
      const makeCoverBtn = e.target.closest("[data-make-cover]");
      if (makeCoverBtn) {
        e.preventDefault();
        const idx = Number(makeCoverBtn.dataset.makeCover);
        if (Number.isInteger(idx) && idx > 0 && idx < photoQueue.length) {
          const [chosen] = photoQueue.splice(idx, 1);
          photoQueue.unshift(chosen);
          renderPhotoPreviews();
          toast("Foto establecida como portada principal");
        }
        return;
      }

      const delBtn = e.target.closest("[data-remove-photo]");
      if (delBtn) {
        e.preventDefault();
        const idx = Number(delBtn.dataset.removePhoto);
        if (Number.isInteger(idx) && idx >= 0 && idx < photoQueue.length) {
          const [removed] = photoQueue.splice(idx, 1);
          if (removed && removed.kind === "existing" && removed.inDb !== false) {
            deletedExistingPositions.push(removed.position);
          }
          renderPhotoPreviews();
        }
        return;
      }
    };
  }

  // 9. Handle New Image Selection (Gallery, Camera & Drag-Drop)
  const processImageFiles = async (filesList) => {
    const files = Array.from(filesList || []);
    if (!files.length) return;
    const currentTotal = photoQueue.length;
    const slotsAvailable = 3 - currentTotal;

    if (slotsAvailable <= 0) {
      $("#form-error").textContent = "Límite alcanzado (máximo 3 fotos). Pulsa BORRAR en una foto para agregar otra.";
      return;
    }
    if (files.length > slotsAvailable) {
      $("#form-error").textContent = `Solo puedes agregar hasta ${slotsAvailable} foto(s) más. Máximo 3 en total.`;
      return;
    }

    $("#form-error").textContent = "";
    try {
      for (const file of files) {
        const mime = resolvePhotoMime(file);
        if (!mime) {
          throw Error("Solo se permiten fotografías JPG, PNG o WebP.");
        }
        if (file.size > 5 * 1024 * 1024) {
          throw Error(`La foto "${file.name}" supera el límite de 5 MB.`);
        }
        const optimized = await optimizePhotoToWebp(file);
        if (optimized) {
          photoQueue.push({
            kind: "staged",
            data: optimized.data,
            name: optimized.name,
            type: optimized.type,
            displayUrl: `data:${optimized.type};base64,${optimized.data}`,
          });
        } else {
          const dataUrl = await readPhoto(file);
          const base64Data = dataUrl.split(",")[1];
          photoQueue.push({
            kind: "staged",
            data: base64Data,
            name: file.name,
            type: mime,
            displayUrl: dataUrl
          });
        }
      }
      renderPhotoPreviews();
      const afterPhotoSnap = collectWebPreviewSnapshot();
      const afterPhotoProg = computeGuidedProductProgress(afterPhotoSnap);
      const photoNowDone = Boolean(afterPhotoProg.steps.find((s) => s.key === "photo")?.done);
      const photoWasDone = Boolean(prevGuidedDone.photo);
      prevGuidedDone.photo = photoNowDone;
      if (photoNowDone && !photoWasDone) {
        scheduleGuidedAdvance(afterPhotoSnap, "photo");
      }
    } catch (err) {
      $("#form-error").textContent = err.message;
    }
  };

  // Clonar FileList antes de limpiar e.target.value; de otro modo la FileList viva queda vacía.
  const handlePhotoInputChange = async (e) => {
    const picked = Array.from(e.target?.files || []);
    try {
      if (picked.length) await processImageFiles(picked);
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  const fileInput = $("#new-images");
  if (fileInput) fileInput.onchange = handlePhotoInputChange;

  const cameraInput = $("#camera-images");
  if (cameraInput) cameraInput.onchange = handlePhotoInputChange;

  const uploadZone = $("#photo-upload-label");
  if (uploadZone) {
    uploadZone.ondragover = (e) => {
      e.preventDefault();
    };
    uploadZone.ondrop = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const dropped = Array.from(e.dataTransfer?.files || []);
      if (dropped.length) await processImageFiles(dropped);
    };
  }

  // 9.B Colores visuales, Tallas rápidas, Multi-Variante y Modo WhatsApp Drag-Drop/Ctrl+V
  const sizeInput = $("#prod-size", modalForm);
  const colorInput = $("#prod-color", modalForm);
  const customPicker = $("#prod-custom-color-picker", modalForm);
  const multiToggleBtn = $("#btn-toggle-multi-variant", modalForm);
  const multiSummaryEl = $("#multi-variant-summary", modalForm);
  const openBatchBtn = $("#btn-open-batch-photos", modalForm);
  const groupingPrompt = $("#photo-grouping-prompt", modalForm);
  const btnPhotosSame = $("#btn-photos-same-prod", modalForm);
  const btnPhotosSplit = $("#btn-photos-split-batch", modalForm);

  const syncFashionChipStates = () => {
    const curSize = String(sizeInput?.value || "").trim().toLowerCase();
    const curColor = String(colorInput?.value || "").trim().toLowerCase();
    modalForm?.querySelectorAll("[data-quick-size]").forEach((btn) => {
      const sVal = btn.dataset.quickSize;
      const isAct = multiVariantMode
        ? multiSizes.has(sVal)
        : curSize === sVal.toLowerCase();
      btn.classList.toggle("is-selected", isAct);
    });
    modalForm?.querySelectorAll("[data-quick-color]").forEach((btn) => {
      const cVal = btn.dataset.quickColor;
      const isAct = multiVariantMode
        ? multiColors.has(cVal)
        : curColor === cVal.toLowerCase();
      btn.classList.toggle("is-selected", isAct);
    });
    if (multiSummaryEl) {
      if (!multiVariantMode) {
        multiSummaryEl.hidden = true;
      } else {
        const sArr = multiSizes.size ? [...multiSizes] : [sizeInput?.value.trim() || "Standard"];
        const cArr = multiColors.size ? [...multiColors] : [colorInput?.value.trim() || "Variado"];
        const totalCombos = sArr.length * cArr.length;
        multiSummaryEl.hidden = false;
        multiSummaryEl.innerHTML = `<strong>Modo Multi-Variante activo (${totalCombos} ${totalCombos === 1 ? "producto" : "productos a crear"}):</strong> Se generarán con SKU correlativo automático (${esc(sArr.join(", "))} × ${esc(cArr.join(", "))}) y las mismas fotos.`;
      }
    }
  };

  modalForm?.querySelectorAll("[data-quick-size]").forEach((btn) => {
    btn.onclick = () => {
      const val = btn.dataset.quickSize;
      if (multiVariantMode) {
        if (multiSizes.has(val)) multiSizes.delete(val);
        else multiSizes.add(val);
        if (sizeInput) sizeInput.value = [...multiSizes].join(", ") || val;
      } else if (sizeInput) {
        sizeInput.value = val;
      }
      sizeInput?.dispatchEvent(new Event("input", { bubbles: true }));
      sizeInput?.dispatchEvent(new Event("change", { bubbles: true }));
      syncFashionChipStates();
    };
  });

  modalForm?.querySelectorAll("[data-quick-color]").forEach((btn) => {
    btn.onclick = () => {
      const val = btn.dataset.quickColor;
      if (multiVariantMode) {
        if (multiColors.has(val)) multiColors.delete(val);
        else multiColors.add(val);
        if (colorInput) colorInput.value = [...multiColors].join(", ") || val;
      } else if (colorInput) {
        colorInput.value = val;
      }
      colorInput?.dispatchEvent(new Event("input", { bubbles: true }));
      colorInput?.dispatchEvent(new Event("change", { bubbles: true }));
      syncFashionChipStates();
    };
  });

  if (customPicker && colorInput) {
    customPicker.oninput = () => {
      colorInput.value = customPicker.value.toUpperCase();
      colorInput.dispatchEvent(new Event("input", { bubbles: true }));
      syncFashionChipStates();
    };
  }
  if (sizeInput) sizeInput.addEventListener("input", syncFashionChipStates);
  if (colorInput) colorInput.addEventListener("input", syncFashionChipStates);

  if (multiToggleBtn) {
    multiToggleBtn.onclick = () => {
      multiVariantMode = !multiVariantMode;
      multiToggleBtn.textContent = multiVariantMode
        ? "Modo normal: 1 producto"
        : "Crear varios colores / tallas";
      multiToggleBtn.classList.toggle("primary", multiVariantMode);
      syncFashionChipStates();
    };
  }

  if (openBatchBtn) {
    openBatchBtn.onclick = () => {
      const staged = photoQueue.filter((x) => x.kind === "staged");
      closeModal(true);
      photoBatchStudioModal(staged.length ? staged : null);
    };
  }

  let dismissedGrouping = false;
  const syncGroupingBanner = () => {
    if (!groupingPrompt || isEdit || isDraft) return;
    groupingPrompt.hidden = !(photoQueue.length >= 2 && !dismissedGrouping);
  };
  if (btnPhotosSame) {
    btnPhotosSame.onclick = () => {
      dismissedGrouping = true;
      syncGroupingBanner();
      toast("Las fotos se guardarán juntas para este mismo producto");
    };
  }
  if (btnPhotosSplit) {
    btnPhotosSplit.onclick = () => {
      const staged = photoQueue.filter((x) => x.kind === "staged");
      closeModal(true);
      photoBatchStudioModal(staged.length ? staged : null);
    };
  }

  const origProcessFilesRef = processImageFiles;
  const processImageFilesAndPrompt = async (filesList) => {
    await origProcessFilesRef(filesList);
    syncGroupingBanner();
  };
  if (fileInput) {
    fileInput.onchange = async (e) => {
      const picked = Array.from(e.target?.files || []);
      try { if (picked.length) await processImageFilesAndPrompt(picked); } finally { if (e.target) e.target.value = ""; }
    };
  }
  if (cameraInput) {
    cameraInput.onchange = async (e) => {
      const picked = Array.from(e.target?.files || []);
      try { if (picked.length) await processImageFilesAndPrompt(picked); } finally { if (e.target) e.target.value = ""; }
    };
  }
  if (uploadZone) {
    uploadZone.ondrop = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const dropped = Array.from(e.dataTransfer?.files || []);
      if (dropped.length) await processImageFilesAndPrompt(dropped);
    };
  }

  const cleanupProdDrop = attachWhatsappDialogDrop($("#dialog"), {
    onFiles: async (files) => {
      if (!isEdit && !isDraft && files.length > 3) {
        const preparedAll = [];
        for (const f of files.slice(0, 12)) {
          preparedAll.push(await prepareStagedPhotoItem(f));
        }
        closeModal(true);
        photoBatchStudioModal(preparedAll);
        toast(`Cargaste ${preparedAll.length} fotos: elige si son del mismo producto o distintos`);
        return;
      }
      await processImageFilesAndPrompt(files);
    },
  });
  $("#dialog")?.addEventListener("close", cleanupProdDrop, { once: true });
  syncFashionChipStates();

  // 9.C Paso 6 Obligatorio: Colores adicionales (Sí/No -> Cuáles -> Detalle por color con sede, stock, SKU y fotos)
  const extraColorsListEl = $("#extra-colors-list", modalForm);
  const extraColorsDetailsEl = $("#extra-colors-details", modalForm);
  const extraColorsPickerStageEl = $("#extra-colors-picker-stage", modalForm);
  const extraColorsPaletteEl = $("#extra-color-picker-palette", modalForm);
  const extraCustomInputEl = $("#extra-color-custom-input", modalForm);
  const extraCustomHexEl = $("#extra-color-custom-hex", modalForm);
  const addCustomExtraColorBtn = $("#btn-add-custom-extra-color", modalForm);
  const addExtraColorBtn = $("#btn-add-extra-color", modalForm);
  const choiceYesBtn = $("#btn-ec-choice-yes", modalForm);
  const choiceNoBtn = $("#btn-ec-choice-no", modalForm);

  const resolveDefaultExtraLocationId = () => {
    const firstCheckedCard = modalForm?.querySelector(".branch-stock-card .branch-check:checked")?.closest(".branch-stock-card");
    const firstCheckedLoc = firstCheckedCard?.dataset?.locationId;
    if (firstCheckedLoc && activeLocations.some((l) => l.id === firstCheckedLoc)) return firstCheckedLoc;
    if (selectedLocationId && activeLocations.some((l) => l.id === selectedLocationId)) return selectedLocationId;
    return activeLocations.find((l) => l.is_default)?.id || activeLocations[0]?.id || "location-main";
  };

  const generateExtraVariantSku = () => {
    const taken = new Set(
      (state.products || []).map((item) => String(item?.sku || "").trim().toUpperCase()).filter(Boolean),
    );
    const mainSkuNow = String($("#prod-sku", modalForm)?.value || "").trim().toUpperCase();
    if (mainSkuNow) taken.add(mainSkuNow);
    for (const ev of extraColorVariants) {
      if (ev.sku) taken.add(String(ev.sku).trim().toUpperCase());
    }
    return generateRandom4DigitSku(taken);
  };

  const syncExtraColorsPaletteChips = () => {
    if (!extraColorsPaletteEl) return;
    const activeNames = new Set(
      extraColorVariants.map((ev) => String(ev.color || "").trim().toLowerCase()).filter(Boolean),
    );
    extraColorsPaletteEl.querySelectorAll("[data-ec-pick-palette]").forEach((btn) => {
      const picked = activeNames.has(String(btn.dataset.ecPickPalette || "").trim().toLowerCase());
      btn.classList.toggle("is-selected", picked);
      btn.setAttribute("aria-pressed", String(picked));
    });
  };

  const isExtraVariantComplete = (ev) =>
    Boolean(
      ev &&
      String(ev.color || "").trim() &&
      String(ev.location_id || "").trim() &&
      String(ev.sku || "").trim() &&
      Array.isArray(ev.photos) &&
      ev.photos.length > 0,
    );

  const maybeAutoAdvanceFromExtraColors = () => {
    if (!guidedAutoScroll || !guidedReady || extraColorsChoice !== "yes") return;
    const firstIncompleteIdx = extraColorVariants.findIndex((ev) => !isExtraVariantComplete(ev));
    if (firstIncompleteIdx >= 0) {
      const card = extraColorsListEl?.querySelector(`.extra-color-card[data-ec-idx="${firstIncompleteIdx}"]`);
      if (card) {
        scrollModalToElement(card);
        pulseGuidedStepCard(card);
      }
      return;
    }
    if (extraColorVariants.length > 0) {
      const snapNow = collectWebPreviewSnapshot();
      prevGuidedDone.colors = true;
      scheduleGuidedAdvance(snapNow, "colors");
    }
  };

  const addFilesToExtraVariant = async (ecIdx, filesList) => {
    const target = extraColorVariants[ecIdx];
    if (!target) return;
    const files = Array.from(filesList || []);
    if (!files.length) return;
    const slots = 3 - target.photos.length;
    if (slots <= 0) {
      toast("Máximo 3 fotos por tono. Quita una para subir otra.");
      return;
    }
    const errEl = $("#form-error");
    if (errEl) errEl.textContent = "";
    try {
      for (const f of files.slice(0, slots)) {
        target.photos.push(await prepareStagedPhotoItem(f));
      }
      renderExtraColorVariants();
      renderWebPreview();
      if (isExtraVariantComplete(target)) {
        requestAnimationFrame(() => maybeAutoAdvanceFromExtraColors());
      }
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
      else toast(err.message);
    }
  };

  function renderExtraColorVariants() {
    syncExtraColorsPaletteChips();
    if (!extraColorsListEl) return;
    if (!extraColorVariants.length) {
      extraColorsListEl.innerHTML = `<div class="extra-colors-empty-hint">Selecciona uno o varios colores arriba (o escribe uno personalizado) para llenar su sede, stock, SKU y fotos.</div>`;
      return;
    }
    extraColorsListEl.innerHTML = extraColorVariants
      .map((ev, idx) => {
        const dotHex = ev.color ? resolveColorHex(ev.color) : ev.hex || "#6b3e26";
        const curLocId = activeLocations.some((l) => l.id === ev.location_id)
          ? ev.location_id
          : resolveDefaultExtraLocationId();
        if (ev.location_id !== curLocId) ev.location_id = curLocId;
        const cardReady = isExtraVariantComplete(ev);
        return `<article class="extra-color-card ${cardReady ? "is-complete" : ""}" data-ec-idx="${idx}" data-card-drop-idx="ec-${idx}">
          <div class="extra-color-card-head">
            <div class="extra-color-card-title">
              <span class="color-swatch-dot" style="background:${esc(dotHex)};"></span>
              <strong>Color adicional #${idx + 1}${ev.color ? " · " + esc(ev.color) : ""}</strong>
              <span class="badge ${cardReady ? "stock-green" : "orange"}">${cardReady ? "Listo" : "Completa datos y foto"}</span>
            </div>
            <button type="button" class="button small danger" data-ec-remove="${idx}">${icon("close", 13)} Quitar color</button>
          </div>
          <div class="extra-color-palette-mini" aria-label="Cambiar tono rápido">
            ${PRODUCT_COLOR_PALETTE.slice(0, 12)
              .map((c) => {
                const isPicked = String(ev.color || "").trim().toLowerCase() === c.name.toLowerCase();
                return `<button type="button" class="color-swatch-btn ${isPicked ? "is-selected" : ""}" data-ec-quick-color="${esc(c.name)}" data-ec-idx="${idx}" title="${esc(c.name)}">
                  <span class="color-swatch-dot" style="background:${c.hex};"></span><small>${esc(c.name)}</small>
                </button>`;
              })
              .join("")}
          </div>
          <div class="extra-color-fields extra-color-fields--row1">
            <label class="field">
              <span>Nombre del color o tono *</span>
              <div class="color-input-with-picker">
                <input type="text" data-ec-field="color" data-ec-idx="${idx}" value="${esc(ev.color)}" maxlength="80" placeholder="Ej. Marrón chocolate, Camel, Rosado…">
                <input type="color" data-ec-field="hex" data-ec-idx="${idx}" value="${esc(ev.hex || "#6b3e26")}" title="Elegir tono exacto">
              </div>
            </label>
            <label class="field">
              <span>Talla</span>
              <input type="text" data-ec-field="size" data-ec-idx="${idx}" value="${esc(ev.size)}" maxlength="60" placeholder="Ej. Standard, S, M…">
            </label>
          </div>
          <div class="extra-color-fields extra-color-fields--row2">
            <label class="field">
              <span>¿En qué sede está? *</span>
              <select data-ec-field="location_id" data-ec-idx="${idx}" aria-label="Sede para este color">
                ${activeLocations
                  .map((loc) => `<option value="${esc(loc.id)}" ${loc.id === curLocId ? "selected" : ""}>${esc(loc.name)}${loc.is_default ? " (Principal)" : ""}</option>`)
                  .join("")}
              </select>
            </label>
            <label class="field">
              <span>Stock en esta sede *</span>
              <div class="qty-stepper-wrap qty-stepper-wrap--compact">
                <button type="button" class="qty-stepper-btn" data-ec-qty-step="-1" data-ec-idx="${idx}" aria-label="Restar 1 unidad">−</button>
                <input type="number" data-ec-field="quantity" data-ec-idx="${idx}" min="0" step="1" value="${esc(ev.quantity)}">
                <button type="button" class="qty-stepper-btn" data-ec-qty-step="1" data-ec-idx="${idx}" aria-label="Sumar 1 unidad">+</button>
              </div>
            </label>
            <label class="field">
              <span>Código SKU *</span>
              <input type="text" data-ec-field="sku" data-ec-idx="${idx}" value="${esc(ev.sku)}" maxlength="80" placeholder="Ej. 4582">
            </label>
          </div>
          <div class="extra-color-photo-zone">
            <div class="extra-color-photo-actions">
              <label class="button small secondary" style="cursor:pointer;position:relative;">
                ${icon("camera", 14)} Cámara
                <input type="file" accept="image/*" capture="environment" data-ec-file="${idx}" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;">
              </label>
              <label class="button small primary" style="cursor:pointer;position:relative;">
                ${icon("folder", 14)} Subir fotos de este color (${ev.photos.length}/3)
                <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple data-ec-file="${idx}" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;">
              </label>
              <small class="subtle">También puedes arrastrar las fotos directo sobre esta tarjeta.</small>
            </div>
            ${
              ev.photos.length
                ? `<div class="extra-color-thumbs">
                    ${ev.photos
                      .map((ph, pIdx) => `<div class="extra-color-thumb">
                        <img src="${esc(ph.displayUrl)}" alt="${esc(ev.color || "Tono")}">
                        <button type="button" class="btn-del-photo" data-ec-del-photo="${pIdx}" data-ec-idx="${idx}">Quitar</button>
                      </div>`)
                      .join("")}
                  </div>`
                : `<div class="extra-color-empty-photo">Sube al menos 1 foto de este color para diferenciarlo del color principal.</div>`
            }
          </div>
        </article>`;
      })
      .join("");
  }

  const createExtraColorVariant = ({ color = "", hex = "" } = {}) => {
    const firstCheckedQty = document.querySelector(".branch-stock-card .branch-check:checked")
      ?.closest(".branch-stock-card")
      ?.querySelector(".branch-qty-input")?.value?.trim();
    const mainSizeVal = String(sizeInput?.value || "Standard").trim() || "Standard";
    const resolvedHex = hex || (color ? resolveColorHex(color) : "#6b3e26");
    extraColorVariants.push({
      id: `ec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: String(color || "").trim(),
      hex: resolvedHex.startsWith("#") ? resolvedHex : "#6b3e26",
      size: mainSizeVal,
      location_id: resolveDefaultExtraLocationId(),
      quantity: firstCheckedQty && firstCheckedQty !== "" ? firstCheckedQty : "1",
      sku: generateExtraVariantSku(),
      photos: [],
    });
    renderExtraColorVariants();
    renderWebPreview();
    requestAnimationFrame(() => {
      const idx = extraColorVariants.length - 1;
      const lastCard = extraColorsListEl?.querySelector(`.extra-color-card[data-ec-idx="${idx}"]`);
      if (lastCard) {
        scrollModalToElement(lastCard);
        pulseGuidedStepCard(lastCard);
      }
      const focusTarget = color
        ? lastCard?.querySelector('select[data-ec-field="location_id"]')
        : lastCard?.querySelector('input[data-ec-field="color"]');
      focusTarget?.focus?.({ preventScroll: true });
    });
  };

  const applyExtraColorsChoice = (choice) => {
    extraColorsChoice = choice;
    if (choiceYesBtn) {
      choiceYesBtn.classList.toggle("is-selected", choice === "yes");
      choiceYesBtn.setAttribute("aria-pressed", String(choice === "yes"));
    }
    if (choiceNoBtn) {
      choiceNoBtn.classList.toggle("is-selected", choice === "no");
      choiceNoBtn.setAttribute("aria-pressed", String(choice === "no"));
    }
    if (extraColorsDetailsEl) {
      extraColorsDetailsEl.hidden = choice !== "yes";
    }
    if (choice === "yes") {
      renderExtraColorVariants();
      renderWebPreview();
      requestAnimationFrame(() => {
        if (extraColorsPickerStageEl) {
          scrollModalToElement(extraColorsPickerStageEl);
          pulseGuidedStepCard(extraColorsPickerStageEl);
        }
      });
      return;
    }
    // choice === "no": termina el proceso de colores y auto-baja a guardar
    renderWebPreview();
    const afterNoSnap = collectWebPreviewSnapshot();
    const afterNoProg = computeGuidedProductProgress(afterNoSnap);
    prevGuidedDone.colors = true;
    const nextTarget = afterNoProg.allComplete ? "submit" : (afterNoProg.nextStep?.key || "submit");
    clearTimeout(guidedScrollTimer);
    guidedScrollTimer = setTimeout(() => {
      if (!modalForm?.isConnected) return;
      scrollToGuidedTarget(nextTarget, nextTarget !== "submit" && nextTarget !== "photo");
    }, 90);
  };

  if (choiceYesBtn) choiceYesBtn.onclick = () => applyExtraColorsChoice("yes");
  if (choiceNoBtn) choiceNoBtn.onclick = () => applyExtraColorsChoice("no");

  if (extraColorsPaletteEl) {
    extraColorsPaletteEl.onclick = (e) => {
      const btn = e.target.closest("[data-ec-pick-palette]");
      if (!btn) return;
      const colName = String(btn.dataset.ecPickPalette || "").trim();
      const colHex = String(btn.dataset.ecPickHex || "").trim();
      if (!colName) return;
      const existingIdx = extraColorVariants.findIndex(
        (ev) => String(ev.color || "").trim().toLowerCase() === colName.toLowerCase(),
      );
      if (existingIdx >= 0) {
        const card = extraColorsListEl?.querySelector(`.extra-color-card[data-ec-idx="${existingIdx}"]`);
        if (card) {
          scrollModalToElement(card);
          pulseGuidedStepCard(card);
        }
        return;
      }
      createExtraColorVariant({ color: colName, hex: colHex });
    };
  }

  const addCustomColorFromInput = () => {
    const rawName = String(extraCustomInputEl?.value || "").trim();
    if (!rawName) {
      toast("Escribe el nombre del color personalizado antes de agregarlo");
      extraCustomInputEl?.focus?.();
      return;
    }
    const rawHex = String(extraCustomHexEl?.value || "").trim();
    if (extraCustomInputEl) extraCustomInputEl.value = "";
    createExtraColorVariant({ color: rawName, hex: rawHex });
  };
  if (addCustomExtraColorBtn) addCustomExtraColorBtn.onclick = addCustomColorFromInput;
  if (extraCustomInputEl) {
    extraCustomInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addCustomColorFromInput();
      }
    });
  }
  if (addExtraColorBtn) {
    addExtraColorBtn.onclick = () => createExtraColorVariant({});
  }
  if (hasExtraColorsStep && extraColorsChoice === "yes") {
    renderExtraColorVariants();
  }

  modalForm?.querySelectorAll("[data-open-sibling-sku]").forEach((btn) => {
    btn.onclick = () => {
      const targetSku = btn.dataset.openSiblingSku;
      if (!targetSku) return;
      closeModal(true);
      unifiedProductModal(targetSku);
    };
  });

  if (extraColorsListEl) {
    extraColorsListEl.onclick = (e) => {
      const removeBtn = e.target.closest("[data-ec-remove]");
      if (removeBtn) {
        const idx = Number(removeBtn.dataset.ecRemove);
        if (Number.isInteger(idx)) {
          extraColorVariants.splice(idx, 1);
          renderExtraColorVariants();
          renderWebPreview();
        }
        return;
      }
      const delPhBtn = e.target.closest("[data-ec-del-photo]");
      if (delPhBtn) {
        const ecIdx = Number(delPhBtn.dataset.ecIdx);
        const pIdx = Number(delPhBtn.dataset.ecDelPhoto);
        if (extraColorVariants[ecIdx]?.photos) {
          extraColorVariants[ecIdx].photos.splice(pIdx, 1);
          renderExtraColorVariants();
          renderWebPreview();
        }
        return;
      }
      const quickColorBtn = e.target.closest("[data-ec-quick-color]");
      if (quickColorBtn) {
        const ecIdx = Number(quickColorBtn.dataset.ecIdx);
        const val = quickColorBtn.dataset.ecQuickColor;
        if (extraColorVariants[ecIdx]) {
          extraColorVariants[ecIdx].color = val;
          extraColorVariants[ecIdx].hex = resolveColorHex(val).startsWith("#") ? resolveColorHex(val) : "#6b3e26";
          renderExtraColorVariants();
          renderWebPreview();
        }
        return;
      }
      const stepBtn = e.target.closest("[data-ec-qty-step]");
      if (stepBtn) {
        const ecIdx = Number(stepBtn.dataset.ecIdx);
        const delta = Number(stepBtn.dataset.ecQtyStep || 0);
        if (extraColorVariants[ecIdx]) {
          const cur = Math.max(0, parseInt(extraColorVariants[ecIdx].quantity || "0", 10) || 0);
          extraColorVariants[ecIdx].quantity = String(Math.max(0, cur + delta));
          renderExtraColorVariants();
          renderWebPreview();
        }
      }
    };
    extraColorsListEl.oninput = (e) => {
      const inp = e.target.closest("[data-ec-field]");
      if (!inp) return;
      const ecIdx = Number(inp.dataset.ecIdx);
      const fieldKey = inp.dataset.ecField;
      if (!extraColorVariants[ecIdx] || !fieldKey) return;
      if (fieldKey === "hex") {
        extraColorVariants[ecIdx].hex = inp.value;
        if (!extraColorVariants[ecIdx].color.trim()) {
          extraColorVariants[ecIdx].color = inp.value.toUpperCase();
        }
      } else {
        extraColorVariants[ecIdx][fieldKey] = inp.value;
      }
      syncExtraColorsPaletteChips();
      renderWebPreview();
    };
    extraColorsListEl.onchange = async (e) => {
      const fieldEl = e.target.closest("[data-ec-field]");
      if (fieldEl) {
        const ecIdx = Number(fieldEl.dataset.ecIdx);
        const fieldKey = fieldEl.dataset.ecField;
        if (extraColorVariants[ecIdx] && fieldKey) {
          extraColorVariants[ecIdx][fieldKey] = fieldEl.value;
          renderExtraColorVariants();
          renderWebPreview();
        }
        return;
      }
      const fileEl = e.target.closest("[data-ec-file]");
      if (!fileEl) return;
      const ecIdx = Number(fileEl.dataset.ecFile);
      const picked = Array.from(fileEl.files || []);
      try {
        if (picked.length) await addFilesToExtraVariant(ecIdx, picked);
      } finally {
        fileEl.value = "";
      }
    };
    extraColorsListEl.ondragover = (e) => {
      if (e.target.closest("[data-card-drop-idx]")) e.preventDefault();
    };
    extraColorsListEl.ondrop = async (e) => {
      const card = e.target.closest(".extra-color-card");
      if (!card) return;
      e.preventDefault();
      e.stopPropagation();
      const ecIdx = Number(card.dataset.ecIdx);
      const dropped = Array.from(e.dataTransfer?.files || []);
      if (dropped.length) await addFilesToExtraVariant(ecIdx, dropped);
    };
  }

  // 10. Pre-load Photos
  const toExistingQueueItem = (url, position, inDb = true) => {
    const cleanUrl = String(url || "").trim();
    const sourcePath = normalizePhotoSourcePath(cleanUrl);
    const displayUrl = state.remote
      ? galleryImageUrl(cleanUrl)
      : cleanUrl.startsWith("uploads/")
        ? "/" + cleanUrl
        : cleanUrl.startsWith("https://") || cleanUrl.startsWith("/")
          ? cleanUrl
          : "/" + cleanUrl;
    return {
      kind: "existing",
      url: cleanUrl,
      sourcePath,
      displayUrl,
      position,
      inDb,
    };
  };

  if (isEdit) {
    let loadedPhotos = [];
    try {
      const apiImages = await api("products/images?sku=" + encodeURIComponent(p.sku));
      if (Array.isArray(apiImages) && apiImages.length) {
        loadedPhotos = apiImages.map((img, i) =>
          toExistingQueueItem(img.url, img.position ?? i, true),
        );
      }
    } catch (err) {
      // fallback below
    }
    if (!loadedPhotos.length && p.image) {
      loadedPhotos = [toExistingQueueItem(p.image, 0, false)];
    }
    const dedupedPhotos = [];
    const seenSourcePaths = new Set();
    for (const item of loadedPhotos) {
      const key = item.sourcePath || item.url;
      if (!key || seenSourcePaths.has(key)) continue;
      seenSourcePaths.add(key);
      dedupedPhotos.push(item);
    }
    if (p.image && dedupedPhotos.length > 1) {
      const coverKey = normalizePhotoSourcePath(p.image);
      const coverIdx = dedupedPhotos.findIndex((item) => item.sourcePath === coverKey);
      if (coverIdx > 0) {
        const [coverItem] = dedupedPhotos.splice(coverIdx, 1);
        dedupedPhotos.unshift(coverItem);
      }
    }
    photoQueue = dedupedPhotos;
    initialPhotoSignature = photoQueue.map((x) => x.sourcePath || x.displayUrl).join("|");
    renderPhotoPreviews();
  } else if (isDraft && draft?.images) {
    photoQueue = draft.images.map((img, i) => toExistingQueueItem(img.url, i, true));
    initialPhotoSignature = photoQueue.map((x) => x.sourcePath || x.displayUrl).join("|");
    renderPhotoPreviews();
  } else {
    initialPhotoSignature = "";
    renderPhotoPreviews();
  }
  renderWebPreview();
  const initialProg = computeGuidedProductProgress(collectWebPreviewSnapshot());
  initialProg.steps.forEach((s) => { prevGuidedDone[s.key] = s.done; });
  guidedReady = true;
}
function archiveModal(sku) {
  const p = state.products.find((p) => p.sku === sku),
    archived = !p.archived_at;
  modal(
    archived ? "Archivar producto" : "Restaurar producto",
    `<div class="count-product">${photo(p)}<div><strong>${esc(p.name)}</strong><p>${esc(p.sku)}</p></div></div><p>${archived ? "Dejará de aparecer en el punto de venta. Sus fotos, cantidades y ventas se conservan y podrás restaurarlo en Archivados." : "Volverá al inventario activo y al punto de venta, con sus mismas fotos, código y stock."}</p>`,
    archived ? "Archivar" : "Restaurar",
    async () => {
      await saved("products/archive", { sku, archived, version: p.version });
      state.cart.delete(sku);
      state.requestId = null;
    },
  );
}
function publicationModal(sku) {
  const p = state.products.find((item) => item.sku === sku),
    published = Boolean(p.web_published && (!publicationMissing(p).length || p.web_risk_ack)),
    missing = publicationMissing(p);
  if (published) {
    modal("Ocultar de la web", `<div class="count-product">${photo(p)}<div><strong>${esc(p.name)}</strong><p>${esc(p.catalog_id)}</p></div></div><p>El producto dejará de aparecer en el catálogo público. Su inventario y su historial se conservan.</p>`, "Ocultar de la web", () => saved("products/publication", {sku:p.sku,published:false,version:p.version}));
    return;
  }
  const risk = missing.length > 0;
  modal(
    risk ? "Confirmar publicación con riesgo" : "Mostrar en la web",
    `<div class="count-product">${photo(p)}<div><strong>${esc(p.name)}</strong><p>${esc(p.catalog_id)}</p></div></div>${risk ? `<div class="notice risk"><strong>¿Estás seguro?</strong><p>Falta ${esc(missing.join(", "))}. Podría afectar a los compradores.</p></div>` : "<p>El producto cumple los datos requeridos y tiene unidades disponibles. Aparecerá en la tienda pública.</p>"}`,
    risk ? "Entiendo el riesgo, mostrar en la web" : "Mostrar en la web",
    () => saved("products/publication", {sku:p.sku,published:true,version:p.version,risk_confirmed:risk}),
  );
}
function cashModal(action) {
  if (action === "close") {
    cashCloseModal();
    return;
  }
  const labels = {
    open: "Abrir caja",
    in: "Registrar entrada",
    out: "Registrar retiro",
  };
  modal(
    labels[action],
    `<p>${action === "open" ? "Ingresa el efectivo inicial para este turno." : "Registra un movimiento manual de efectivo."}</p><div class="form-grid">${field("Importe (S/)", "amount", "number", "", 'required min="0" step="0.01"')}${["in", "out"].includes(action) ? field("Motivo", "note", "text", "", 'required maxlength="200"') : ""}</div>`,
    "Confirmar",
    (v) =>
      saved("cash", {
        action: ["in", "out"].includes(action) ? "movement" : action,
        location_id: state.activeLocationId,
        direction: action,
        amount_cents: cents(v.amount),
        note: v.note,
      }),
  );
}

function cashCloseModal() {
  modal(
    "Cerrar caja · Arqueo de efectivo",
    `<p>Realiza el arqueo físico del efectivo en la gaveta e ingresa el importe total contado. Puedes usar el asistente para contar billetes y monedas o escribir el total directamente.</p>
    <div style="margin-bottom:12px">
      <button type="button" class="button text small" id="btn-toggle-denom">${icon("cash", 15)} Desplegar asistente de billetes y monedas</button>
    </div>
    <div id="denom-calc" class="denom-calc-box" hidden>
      <small class="subtle">Indica cuántas unidades tienes de cada denominación para calcular el total automático:</small>
      <div class="denom-grid">
        <div class="denom-item"><span>Billetes S/ 100</span><input type="number" min="0" step="1" data-val="100" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Billetes S/ 50</span><input type="number" min="0" step="1" data-val="50" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Billetes S/ 20</span><input type="number" min="0" step="1" data-val="20" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Billetes S/ 10</span><input type="number" min="0" step="1" data-val="10" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Monedas S/ 5</span><input type="number" min="0" step="1" data-val="5" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Monedas S/ 2</span><input type="number" min="0" step="1" data-val="2" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Monedas S/ 1</span><input type="number" min="0" step="1" data-val="1" class="denom-input" placeholder="0"></div>
        <div class="denom-item"><span>Monedas S/ 0.50</span><input type="number" min="0" step="1" data-val="0.5" class="denom-input" placeholder="0"></div>
      </div>
      <div class="denom-calc-subtotal"><span>Total calculado por conteo:</span><strong id="denom-calc-total">S/ 0.00</strong></div>
    </div>
    <div class="form-grid">
      <label class="field full"><span>Efectivo físico contado (S/)</span><input name="amount" id="cash-counted-amount" type="number" required min="0" step="0.01" placeholder="0.00" autofocus></label>
      <label class="field full"><span>Observaciones del cierre (opcional)</span><input name="note" maxlength="200" placeholder="Ej. Turno completado sin observaciones."></label>
    </div>`,
    "Confirmar y cerrar turno",
    async (v) => {
      const res = await api("cash", {
        action: "close",
        location_id: state.activeLocationId,
        amount_cents: cents(v.amount),
        note: v.note,
      });
      await load();
      closeModal();
      shell();
      toast(res.message || "Cierre registrado");
      const closedSession = res.session || {
        id: state.cash.history?.[0]?.id,
        opening_cents: state.cash.history?.[0]?.opening_cents ?? 0,
        expected_cents: res.expected_cents ?? state.cash.history?.[0]?.expected_cents ?? 0,
        counted_cents: res.counted_cents ?? cents(v.amount),
      };
      cashCloseSummaryModal(closedSession);
    },
  );

  const btnToggle = $("#btn-toggle-denom");
  const denomBox = $("#denom-calc");
  if (btnToggle && denomBox) {
    btnToggle.onclick = () => {
      denomBox.hidden = !denomBox.hidden;
      setIconText(
        btnToggle,
        denomBox.hidden ? "cash" : "chevronUp",
        denomBox.hidden ? "Desplegar asistente de billetes y monedas" : "Ocultar asistente de conteo",
        15,
      );
    };
    const inputs = document.querySelectorAll(".denom-input");
    const countedInput = $("#cash-counted-amount");
    const totalEl = $("#denom-calc-total");
    const updateDenomTotal = () => {
      let sum = 0;
      inputs.forEach((inp) => {
        const qty = parseInt(inp.value, 10) || 0;
        const val = parseFloat(inp.dataset.val) || 0;
        sum += qty * val;
      });
      totalEl.textContent = cash(Math.round(sum * 100));
      if (countedInput) countedInput.value = sum.toFixed(2);
    };
    inputs.forEach((inp) => {
      inp.oninput = updateDenomTotal;
    });
  }
}

function cashCloseSummaryModal(session) {
  if (!session) return;
  const exp = session.expected_cents ?? 0;
  const counted = session.counted_cents ?? 0;
  const diff = counted - exp;

  const alertBox =
    diff === 0
      ? `<div class="arqueo-alert green"><span class="arqueo-badge stock-green">${icon("check", 13)} CAJA CUADRADA</span><p>El efectivo físico en gaveta coincide exactamente con el monto registrado por el sistema.</p></div>`
      : diff < 0
        ? `<div class="arqueo-alert orange"><span class="arqueo-badge orange">${icon("alert", 13)} FALTANTE DE ${cash(Math.abs(diff))}</span><p>El efectivo físico entregado es menor a lo esperado por el sistema.</p></div>`
        : `<div class="arqueo-alert blue"><span class="arqueo-badge blue">${icon("info", 13)} SOBRANTE DE +${cash(diff)}</span><p>El efectivo físico entregado supera lo esperado por el sistema.</p></div>`;

  modal(
    "Arqueo de Turno Registrado",
    `${alertBox}
    <div class="receipt-print-area">
      <div class="receipt-line"><span>Fondo inicial:</span><strong>${cash(session.opening_cents)}</strong></div>
      <div class="receipt-line"><span>Efectivo esperado por el sistema:</span><strong>${cash(exp)}</strong></div>
      <div class="receipt-line"><span>Efectivo contado y entregado:</span><strong>${cash(counted)}</strong></div>
      <div class="cart-total" style="margin-top:10px"><span>Diferencia:</span><strong>${cash(diff)}</strong></div>
    </div>
    <div class="actions" style="margin-top:16px">
      ${session.id ? `<button type="button" class="button primary" data-cash-report="${esc(session.id)}">Ver Reporte Z de Turno</button>` : ""}
    </div>`,
    null,
  );
}

async function cashZReportModal(sessionId) {
  if (!sessionId) return;
  try {
    const report = await api(`cash/report?session_id=${encodeURIComponent(sessionId)}`);
    const s = report.session;
    const tc = state.taxConfig || {};
    const diff = report.difference_cents;
    const diffBadge =
      diff === null
        ? '<span class="badge gray">En curso</span>'
        : diff === 0
          ? `<span class="badge stock-green">${icon("check", 12)} Cuadrado</span>`
          : diff < 0
            ? `<span class="badge orange">Faltante ${cash(diff)}</span>`
            : `<span class="badge blue">Sobrante +${cash(diff)}</span>`;

    const cashSales = report.payments.find((p) => p.provider === "cash")?.amount_cents || 0;
    const transferSales = report.payments.find((p) => p.provider === "transfer")?.amount_cents || 0;
    const terminalSales = report.payments.find((p) => p.provider === "terminal")?.amount_cents || 0;

    const boletas = report.documents.find((d) => d.doc_type === "03") || { count: 0, total_cents: 0 };
    const facturas = report.documents.find((d) => d.doc_type === "01") || { count: 0, total_cents: 0 };
    const notas = report.documents.find((d) => d.doc_type === "NV") || { count: 0, total_cents: 0 };

    const inMoves = report.movements.filter((m) => m.amount_cents > 0).reduce((acc, m) => acc + m.amount_cents, 0);
    const outMoves = Math.abs(report.movements.filter((m) => m.amount_cents < 0).reduce((acc, m) => acc + m.amount_cents, 0));

    modal(
      `Arqueo Z · ${s.location_name || "Sede principal"}`,
      `<div class="receipt-print-area">
        <div class="receipt-emisor">
          <strong>${esc(tc.business_name || state.company?.name || "Mi negocio")}</strong>
          <span>RUC: ${esc(tc.ruc || "20000000001")} · SEDE: ${esc(s.location_name || "Sede principal")}</span>
          <small>REPORTE Z DE CIERRE DE CAJA</small>
        </div>
        <p class="receipt-intro">
          <strong>Apertura:</strong> ${date(s.opened_at)}<br>
          <strong>Cierre:</strong> ${s.closed_at ? date(s.closed_at) : "Turno en curso"}<br>
          <strong>Resultado:</strong> ${diffBadge}
        </p>

        <h3 class="z-section-title">Ventas por Medio de Pago</h3>
        <div class="receipt-line"><span>Efectivo (cobrado en mostrador):</span><strong>${cash(cashSales)}</strong></div>
        <div class="receipt-line"><span>Transferencia / Yape / Plin:</span><strong>${cash(transferSales)}</strong></div>
        <div class="receipt-line"><span>Tarjetas en POS externo:</span><strong>${cash(terminalSales)}</strong></div>
        <div class="receipt-line" style="border-top:1px dashed #c0d4cc;padding-top:4px">
          <span>Total Vendido (${report.total_orders_count} ventas):</span><strong>${cash(report.total_sales_cents)}</strong>
        </div>

        <h3 class="z-section-title">Comprobantes Emitidos</h3>
        <div class="receipt-line"><span>Boletas de Venta (B001):</span><strong>${boletas.count} (${cash(boletas.total_cents)})</strong></div>
        <div class="receipt-line"><span>Facturas Electrónicas (F001):</span><strong>${facturas.count} (${cash(facturas.total_cents)})</strong></div>
        <div class="receipt-line"><span>Notas de Venta (NV01):</span><strong>${notas.count} (${cash(notas.total_cents)})</strong></div>

        <h3 class="z-section-title">Flujo de Efectivo en Gaveta</h3>
        <div class="receipt-line"><span>(+) Fondo inicial de apertura:</span><strong>${cash(s.opening_cents)}</strong></div>
        <div class="receipt-line"><span>(+) Ventas en efectivo:</span><strong>${cash(cashSales)}</strong></div>
        <div class="receipt-line"><span>(+) Entradas manuales de efectivo:</span><strong>${cash(inMoves)}</strong></div>
        <div class="receipt-line"><span>(-) Retiros manuales de efectivo:</span><strong>${cash(outMoves)}</strong></div>
        <div class="receipt-line" style="font-weight:600;border-top:1px solid #c0d4cc;padding-top:4px">
          <span>(=) Efectivo esperado por sistema:</span><strong>${cash(report.expected_cents)}</strong>
        </div>
        <div class="receipt-line" style="font-weight:600">
          <span>Efectivo contado físicamente:</span><strong>${s.counted_cents !== null && s.counted_cents !== undefined ? cash(s.counted_cents) : "—"}</strong>
        </div>
        <div class="cart-total" style="margin-top:8px">
          <span>Diferencia de arqueo:</span><strong>${diff !== null ? cash(diff) : "—"}</strong>
        </div>

        ${
          report.yape_audit
            ? (() => {
                const ya = report.yape_audit;
                const disc = Number(ya.discrepancy_cents || 0);
                const yapeBadge =
                  disc === 0 && ya.unclaimed_count === 0
                    ? `<span class="badge stock-green">${icon("check", 12)} Cuadrado con celular del dueño</span>`
                    : disc > 0
                      ? `<span class="badge orange" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;">Alerta: +${cash(disc)} declarado en caja sin Yape real recibido</span>`
                      : disc < 0
                        ? `<span class="badge orange">Pagos reales en APK sin facturar: ${cash(Math.abs(disc))}</span>`
                        : `<span class="badge orange">${ya.unclaimed_count} abono(s) reales aún sin vincular</span>`;
                return `<h3 class="z-section-title">Auditoría Anti-Robo Digital (Yape / Plin)</h3>
                  <div class="receipt-line"><span>Abonos reales detectados por APK (${ya.verified_count}):</span><strong>${cash(ya.verified_cents)}</strong></div>
                  <div class="receipt-line"><span>Total digital declarado en POS:</span><strong>${cash(ya.declared_transfer_cents)}</strong></div>
                  <div class="receipt-line"><span>Abonos reales aún sin reclamar:</span><strong>${ya.unclaimed_count}</strong></div>
                  <div class="receipt-line" style="margin-top:4px;"><span>Estado de auditoría digital:</span>${yapeBadge}</div>`;
              })()
            : ""
        }

        ${
          report.movements.length
            ? `<h3 class="z-section-title">Detalle de Entradas / Retiros</h3>
               ${report.movements.map((m) => `<div class="receipt-line"><small>${esc(m.note)} (${date(m.created_at)})</small><strong class="${m.amount_cents < 0 ? "trend-down" : "trend-up"}">${cash(m.amount_cents)}</strong></div>`).join("")}`
            : ""
        }
      </div>
      <div class="receipt-actions">
        <button type="button" class="button small primary" data-action="print-receipt">Imprimir Reporte Z</button>
      </div>`,
      null,
    );
  } catch (err) {
    toast(err.message);
  }
}
// Generador QR ISO/IEC 18004 en cliente (Nivel L · Versiones 1-10 · 0 dependencias externas)
const _QR_L_SPEC = [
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
const _GF_E = new Uint8Array(512);
const _GF_L = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    _GF_E[i] = x;
    _GF_L[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) _GF_E[i] = _GF_E[i - 255];
})();
function _gfM(a, b) { return a && b ? _GF_E[_GF_L[a] + _GF_L[b]] : 0; }
function _rsRem(data, ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= _gfM(poly[j], _GF_E[i]);
    }
    poly = next;
  }
  const rem = new Uint8Array(ecLen);
  for (const byte of data) {
    const f = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) rem[j] ^= _gfM(poly[j + 1], f);
  }
  return rem;
}
function renderClientQrSvg(text, px = 128) {
  let bytes = new TextEncoder().encode(String(text || ""));
  if (bytes.length > 240) bytes = bytes.subarray(0, 240);
  let ver = 1;
  while (ver < 10 && 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 > _QR_L_SPEC[ver][0] * 8) ver++;
  const [totalCw, ecLen, g1B, g1Cw, g2B, g2Cw, align] = _QR_L_SPEC[ver];
  const bits = [];
  const push = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  push(4, 4);
  push(bytes.length, ver <= 9 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  for (let i = 0; i < 4 && bits.length < totalCw * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const cw = new Uint8Array(totalCw);
  let bi = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    cw[bi++] = v;
  }
  for (let p = 0; bi < totalCw; p ^= 1) cw[bi++] = p ? 0x11 : 0xec;
  const blks = [], ecs = [];
  let off = 0;
  for (let b = 0; b < g1B; b++) { const s = cw.subarray(off, off + g1Cw); off += g1Cw; blks.push(s); ecs.push(_rsRem(s, ecLen)); }
  for (let b = 0; b < g2B; b++) { const s = cw.subarray(off, off + g2Cw); off += g2Cw; blks.push(s); ecs.push(_rsRem(s, ecLen)); }
  const outCw = [];
  const maxL = Math.max(g1Cw, g2Cw);
  for (let i = 0; i < maxL; i++) for (const b of blks) if (i < b.length) outCw.push(b[i]);
  for (let i = 0; i < ecLen; i++) for (const e of ecs) outCw.push(e[i]);
  const sz = ver * 4 + 17;
  const mod = Array.from({ length: sz }, () => new Uint8Array(sz));
  const fn = Array.from({ length: sz }, () => new Uint8Array(sz));
  const setF = (r, c, d) => { if (r >= 0 && c >= 0 && r < sz && c < sz) { mod[r][c] = d ? 1 : 0; fn[r][c] = 1; } };
  const fnd = (tr, lc) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const inO = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const bdr = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const ctr = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      setF(tr + dr, lc + dc, inO && (bdr || ctr));
    }
  };
  fnd(0, 0); fnd(0, sz - 7); fnd(sz - 7, 0);
  for (let i = 8; i < sz - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  for (const ar of align) for (const ac of align) {
    if ((ar === 6 && ac === 6) || (ar === 6 && ac === sz - 7) || (ar === sz - 7 && ac === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setF(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
  }
  for (let i = 0; i <= 8; i++) if (i !== 6) { setF(8, i, false); setF(i, 8, false); }
  for (let i = 0; i < 8; i++) { setF(8, sz - 1 - i, false); setF(sz - 1 - i, 8, false); }
  setF(sz - 8, 8, true);
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vb = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) { const bit = ((vb >>> i) & 1) === 1; const a = sz - 11 + (i % 3), b = Math.floor(i / 3); setF(b, a, bit); setF(a, b, bit); }
  }
  let idx = 0;
  const totB = outCw.length * 8;
  for (let right = sz - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < sz; vert++) {
      const r = ((right + 1) & 2) === 0 ? sz - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (fn[r][c]) continue;
        let d = idx < totB ? ((outCw[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1 : false;
        if (idx < totB) idx++;
        if ((r + c) % 2 === 0) d = !d;
        mod[r][c] = d ? 1 : 0;
      }
    }
  }
  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i++) setF(8, i, ((fmt >>> i) & 1) === 1);
  setF(8, 7, ((fmt >>> 6) & 1) === 1); setF(8, 8, ((fmt >>> 7) & 1) === 1); setF(7, 8, ((fmt >>> 8) & 1) === 1);
  for (let i = 9; i < 15; i++) setF(14 - i, 8, ((fmt >>> i) & 1) === 1);
  for (let i = 0; i < 8; i++) setF(sz - 1 - i, 8, ((fmt >>> i) & 1) === 1);
  for (let i = 8; i < 15; i++) setF(8, sz - 15 + i, ((fmt >>> i) & 1) === 1);
  setF(sz - 8, 8, true);
  let dPath = "";
  for (let r = 0; r < sz; r++) for (let c = 0; c < sz; c++) if (mod[r][c]) dPath += `M${c + 2},${r + 2}h1v1h-1z`;
  const vw = sz + 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${vw} ${vw}" shape-rendering="crispEdges" role="img" aria-label="Código QR oficial"><rect width="${vw}" height="${vw}" fill="#ffffff"/><path d="${dPath}" fill="#0f2922"/></svg>`;
}

function applySelectedVerifiedPaymentToCheckout(vp, total) {
  if (!vp || Number(vp.is_test || 0) === 1) return;
  const vpAmount = Number(vp.amount_cents || 0);
  const vpRef = `${vp.app_label || "Yape"}${vp.security_code ? " Cód." + vp.security_code : ""} · ${vp.sender_name || ""}`.replace(/\s+/g, " ").trim().slice(0, 80);
  const mSel = $("#pay-method");
  if (mSel) {
    if (vpAmount > 0 && vpAmount < total) {
      mSel.value = "mixed";
      mSel.dispatchEvent(new Event("change"));
      const m1 = $("#mix-m1");
      const a1 = $("#mix-a1");
      const m2 = $("#mix-m2");
      const a2 = $("#mix-a2");
      const refMix = $("#mix-ref");
      if (m1) m1.value = "transfer";
      if (a1) a1.value = (vpAmount / 100).toFixed(2);
      if (m2) m2.value = "cash";
      if (a2) a2.value = ((total - vpAmount) / 100).toFixed(2);
      if (refMix) refMix.value = vpRef;
    } else {
      mSel.value = "transfer";
      mSel.dispatchEvent(new Event("change"));
      const refEl = $("[name=payment_reference]");
      if (refEl) refEl.value = vpRef;
      if (vpAmount > total) {
        const errBox = $("#form-error");
        if (errBox) {
          errBox.textContent = `El pago verificado (${cash(vpAmount)}) supera el total del carrito (${cash(total)}). Ajusta las prendas o quita el vínculo.`;
        }
      }
    }
  }
  const custEl = $("#pos-customer");
  if (custEl && vp.sender_name && (custEl.value === "Cliente general" || !custEl.value)) {
    custEl.value = vp.sender_name;
  }
}

function checkout() {
  const total = [...state.cart].reduce(
    (s, [sku, q]) =>
      s + state.products.find((p) => p.sku === sku).price_cents * q,
    0,
  );
  const { subtotalCents, igvCents, exonerated } = calcTaxBreakdown(total);
  state.requestId ??= "FV-" + crypto.randomUUID();
  const activeVp =
    state.selectedVerifiedPayment && state.selectedVerifiedPayment.id === state.selectedVerifiedPaymentId && Number(state.selectedVerifiedPayment.is_test || 0) === 0
      ? state.selectedVerifiedPayment
      : (state.paymentAlerts || []).find((x) => x.id === state.selectedVerifiedPaymentId && x.status === "unclaimed" && Number(x.is_test || 0) === 0) || null;
  const vpBannerHtml = activeVp
    ? `<div class="vp-selected-checkout-banner" id="vp-selected-checkout-banner">
        <div>
          <strong>Pago verificado vinculado: ${esc(activeVp.app_label || "Yape")} ${cash(activeVp.amount_cents)}</strong>
          ${activeVp.sender_name ? `<span> · De ${esc(activeVp.sender_name)}</span>` : ""}
        </div>
        <button type="button" class="button small" id="btn-clear-vp">Quitar vínculo</button>
      </div>`
    : "";
  const customerDatalist = `<datalist id="customers-list"><option value="Cliente general"></option>${state.customers.map((c) => `<option value="${esc(c.name)}">${esc(c.doc_number || "")}</option>`).join("")}</datalist>`;
  const halfCash = Math.floor(total / 200) * 100 || Math.round(total / 2);
  const halfRest = total - halfCash;
  modal(
    "Registrar pago y comprobante SUNAT",
    `${vpBannerHtml}<div class="receipt-total"><small>Total a cobrar</small><strong>${cash(total)}</strong></div><div class="tax-breakdown-row"><span>${exonerated ? "Op. Exonerada" : "Op. Gravada"}: <strong>${cash(subtotalCents)}</strong></span><span>IGV (${exonerated ? "0%" : "18%"}): <strong>${cash(igvCents)}</strong></span></div><p>Selecciona el comprobante electrónico y confirma el pago recibido (simple o mixto).</p><div class="form-grid"><label class="field"><span>Comprobante SUNAT</span><select name="doc_type" id="doc-type"><option value="03">Boleta de Venta Electrónica (B001)</option><option value="01">Factura Electrónica (F001)</option><option value="NV">Nota de venta interna (NV01)</option></select></label><label class="field"><span>Medio de pago</span><select name="method" id="pay-method"><option value="cash">Efectivo</option><option value="transfer">Transferencia / Yape / Plin</option><option value="terminal">Tarjeta en POS externo</option><option value="mixed">Pago Mixto (Ej. Yape + Efectivo)</option></select></label><div class="field full"><span id="doc-label">DNI / RUC del cliente ${total >= 70000 ? "(Obligatorio por monto ≥ S/ 700)" : "(Opcional en Boleta < S/ 700)"}</span><div class="lookup-inline"><input name="customer_doc_number" id="pos-doc-number" placeholder="DNI (8 dígitos) o RUC (11 dígitos)" maxlength="15" ${total >= 70000 ? "required" : ""}><button type="button" class="button" id="btn-pos-lookup">${icon("search", 15)} Consultar RENIEC / SUNAT</button></div><small id="lookup-feedback" class="subtle">Puedes probar con DNI 45678901 o RUC 20100070970 / 20552103816.</small></div><label class="field"><span id="customer-label">Cliente / Razón Social</span><input name="customer" id="pos-customer" list="customers-list" value="Cliente general" required maxlength="160">${customerDatalist}</label><label class="field"><span>WhatsApp cliente (para enviar Boleta QR)</span><input name="customer_phone" id="pos-phone" type="tel" maxlength="25" placeholder="Ej. 999888777"></label><label class="field full" id="pos-address-wrap" hidden><span>Dirección fiscal</span><input name="customer_address" id="pos-address" maxlength="240" placeholder="Dirección fiscal del RUC"></label>${field("Efectivo recibido (S/)", "received", "number", (total / 100).toFixed(2), 'required min="0" step="0.01"')}<label class="field" id="reference-field" hidden><span>Referencia / N° Operación Yape o POS</span><input name="payment_reference" maxlength="100"></label><div class="field full mixed-pay-box" id="mixed-pay-wrap" hidden><strong>Dividir cobro entre 2 medios (Total: ${cash(total)})</strong><div class="form-grid" style="margin-top:8px"><label class="field"><span>Tramo 1 · Medio</span><select id="mix-m1"><option value="cash" selected>Efectivo</option><option value="transfer">Yape / Plin / Transferencia</option><option value="terminal">Tarjeta POS</option></select></label><label class="field"><span>Importe Tramo 1 (S/)</span><input type="number" id="mix-a1" step="0.01" min="0.01" value="${(halfCash / 100).toFixed(2)}"></label><label class="field"><span>Tramo 2 · Medio</span><select id="mix-m2"><option value="transfer" selected>Yape / Plin / Transferencia</option><option value="terminal">Tarjeta POS</option><option value="cash">Efectivo</option></select></label><label class="field"><span>Importe Tramo 2 (S/)</span><input type="number" id="mix-a2" step="0.01" min="0.01" value="${(halfRest / 100).toFixed(2)}"></label><label class="field full"><span>Referencia Yape / POS (opcional)</span><input type="text" id="mix-ref" maxlength="80" placeholder="Ej. Operación Yape 148920"></label></div></div></div><p class="subtle" id="pay-help">${state.cash.current ? "El comprobante se firmará y enviará automáticamente a SUNAT al confirmar." : "Debes abrir caja para cobrar en efectivo."}</p>`,
    "Confirmar y emitir",
    async (v) => {
      let splitPayments = undefined;
      if (v.method === "mixed") {
        const a1 = cents($("#mix-a1")?.value || "0");
        const a2 = cents($("#mix-a2")?.value || "0");
        const m1 = $("#mix-m1")?.value || "cash";
        const m2 = $("#mix-m2")?.value || "transfer";
        const refMix = ($("#mix-ref")?.value || "").trim();
        splitPayments = [
          { method: m1, amount_cents: a1, reference: m1 !== "cash" ? refMix : "" },
          { method: m2, amount_cents: a2, reference: m2 !== "cash" ? refMix : "" },
        ];
      }
      const payload = {
        request_id: state.requestId,
        location_id: state.activeLocationId,
        items: [...state.cart].map(([sku, quantity]) => ({ sku, quantity })),
        method: v.method,
        doc_type: v.doc_type || "03",
        customer: v.customer,
        customer_phone: v.customer_phone || "",
        customer_doc_number: v.customer_doc_number || "",
        customer_address: v.customer_address || "",
        payment_reference: v.method === "mixed" ? ($("#mix-ref")?.value || "").trim() : v.payment_reference,
        ...(state.selectedVerifiedPaymentId ? { verified_payment_id: state.selectedVerifiedPaymentId } : {}),
        ...(v.method === "cash" ? { received_cents: cents(v.received) } : {}),
        ...(splitPayments ? { split_payments: splitPayments } : {}),
      };
      const sale = await api("sales", payload);
      state.selectedVerifiedPaymentId = "";
      state.selectedVerifiedPayment = null;
      state.cart.clear();
      state.requestId = null;
      state.kardexReport = null;
      await load();
      shell();
      receipt({ ...sale, _justPhone: v.customer_phone || "" });
      toast(
        sale.sunat_status === "accepted"
          ? `Comprobante ${sale.number_formatted} aceptado por SUNAT`
          : "Venta registrada · Inventario actualizado",
      );
    },
  );
  const docTypeSelect = $("#doc-type"),
    docInput = $("#pos-doc-number"),
    customerInput = $("#pos-customer"),
    phoneInput = $("#pos-phone"),
    addressWrap = $("#pos-address-wrap"),
    addressInput = $("#pos-address"),
    feedback = $("#lookup-feedback");
  docTypeSelect.onchange = () => {
    const isFactura = docTypeSelect.value === "01",
      isNota = docTypeSelect.value === "NV";
    $("#doc-label").textContent = isFactura
      ? "RUC del cliente (11 dígitos obligatorio)"
      : isNota
        ? "DNI / RUC del cliente (Opcional)"
        : `DNI del cliente ${total >= 70000 ? "(Obligatorio ≥ S/ 700)" : "(Opcional < S/ 700)"}`;
    $("#customer-label").textContent = isFactura ? "Razón Social" : "Cliente";
    docInput.required = isFactura || (!isNota && total >= 70000);
    addressWrap.hidden = !isFactura && !addressInput.value;
    if (isFactura && customerInput.value === "Cliente general") customerInput.value = "";
    if (!isFactura && !customerInput.value) customerInput.value = "Cliente general";
  };
  customerInput.onchange = () => {
    const found = state.customers.find((c) => c.name === customerInput.value);
    if (found) {
      if (found.doc_number && !docInput.value) docInput.value = found.doc_number;
      if (found.phone && phoneInput && !phoneInput.value) phoneInput.value = found.phone;
      if (found.fiscal_address) {
        addressInput.value = found.fiscal_address;
        addressWrap.hidden = false;
      }
    }
  };
  $("#btn-pos-lookup").onclick = async () => {
    const num = docInput.value.trim();
    if (!num) {
      feedback.textContent = "Ingresa un DNI de 8 dígitos o RUC de 11 dígitos para consultar.";
      return;
    }
    const btnLookup = $("#btn-pos-lookup");
    btnLookup.disabled = true;
    feedback.textContent = "Consultando padrón RENIEC / SUNAT…";
    try {
      const res = await api("lookup/identity", {
        doc_type: num.length === 11 || docTypeSelect.value === "01" ? "RUC" : "DNI",
        number: num,
      });
      customerInput.value = res.name;
      if (res.address) {
        addressInput.value = res.address;
        addressWrap.hidden = false;
      }
      const existingCust = state.customers.find((c) => c.doc_number === num);
      if (existingCust?.phone && phoneInput && !phoneInput.value) phoneInput.value = existingCust.phone;
      if (res.doc_type === "6" && docTypeSelect.value === "03") {
        docTypeSelect.value = "01";
        docTypeSelect.onchange();
      }
      setIconText(feedback, "check", `${res.name}${res.state ? " · " + res.state : ""}${res.condition ? " · " + res.condition : ""} (${res.source})`, 13);
    } catch (err) {
      setIconText(feedback, "alert", err.message, 13);
    } finally {
      btnLookup.disabled = false;
    }
  };
  const mixA1 = $("#mix-a1");
  const mixA2 = $("#mix-a2");
  if (mixA1 && mixA2) {
    mixA1.oninput = () => {
      const v1 = Math.max(0, Math.round((Number(mixA1.value) || 0) * 100));
      const rem = Math.max(0, total - v1);
      mixA2.value = (rem / 100).toFixed(2);
    };
  }
  $("#pay-method").onchange = (e) => {
    const val = e.target.value;
    const isCashOnly = val === "cash";
    const isMixed = val === "mixed";
    const isSingleDigital = !isCashOnly && !isMixed;
    const received = $("[name=received]");
    received.closest("label").hidden = !isCashOnly;
    received.required = isCashOnly;
    $("#reference-field").hidden = !isSingleDigital;
    $("[name=payment_reference]").required = isSingleDigital;
    const mixWrap = $("#mixed-pay-wrap");
    if (mixWrap) mixWrap.hidden = !isMixed;
    $("#pay-help").textContent = isMixed
      ? "Cada tramo quedará registrado por separado para cuadrar exactamente tu caja y tus cobros digitales."
      : isSingleDigital
        ? "Este registro confirma un pago recibido y emite el comprobante electrónico a SUNAT."
        : state.cash.current
          ? "El vuelto se calculará y el comprobante se enviará a SUNAT al confirmar."
          : "Debes abrir caja para cobrar en efectivo.";
  };
  $("#btn-clear-vp")?.addEventListener("click", () => {
    state.selectedVerifiedPaymentId = "";
    state.selectedVerifiedPayment = null;
    $("#vp-selected-checkout-banner")?.remove();
    toast("Vínculo de pago Yape removido de esta venta");
  });
  if (activeVp) applySelectedVerifiedPaymentToCheckout(activeVp, total);
}
function receipt(s) {
  if (!s) return;
  const tc = state.taxConfig || {};
  const { subtotalCents, igvCents } = calcTaxBreakdown(s.total_cents);
  const sub = s.subtotal_cents ?? subtotalCents;
  const igv = s.igv_cents ?? igvCents;
  const docTitle =
    s.doc_type === "01"
      ? "FACTURA ELECTRÓNICA"
      : s.doc_type === "03"
        ? "BOLETA DE VENTA ELECTRÓNICA"
        : "NOTA DE VENTA ELECTRÓNICA";
  const numberLabel = s.number_formatted || s.id.slice(-8).toUpperCase();
  const issuerRuc = tc.ruc || "20000000001";
  const limaIssueDate = new Date(((s.paid_at || Math.floor(Date.now() / 1000)) - 18000) * 1000).toISOString().slice(0, 10);
  const qrPipe = `${issuerRuc}|${s.doc_type || "NV"}|${s.serie || "B001"}|${s.correlativo || 1}|${(igv / 100).toFixed(2)}|${(s.total_cents / 100).toFixed(2)}|${limaIssueDate}|${s.customer_doc_type || "0"}|${s.customer_doc_number || "00000000"}|${s.digest_value || "FLEXQR-VERIFIED"}|`;
  const qrSvg = renderClientQrSvg(qrPipe, 118);

  const matchedCustomer = (state.customers || []).find(
    (c) =>
      (s.customer_doc_number && s.customer_doc_number !== "00000000" && c.doc_number === s.customer_doc_number) ||
      String(c.name || "").toLowerCase() === String(s.customer || "").toLowerCase(),
  );
  const initialPhone = s._justPhone || matchedCustomer?.phone || "";
  const splitRowsHtml =
    s.method === "mixed" && Array.isArray(s.split_payments)
      ? s.split_payments
          .map((sp) => `<div class="receipt-line"><span>Pago tramo (${esc(methods[sp.method] || sp.method)})</span><strong>${cash(sp.amount_cents)}</strong></div>`)
          .join("")
      : "";
  const publicVoucherHref = s.voucher_url || "";

  modal(
    `${docTitle} · ${numberLabel}`,
    `<div class="receipt-print-area official-voucher-card">
      <div class="voucher-flexqr-topbar">
        <img src="/icons/icon-192.png" alt="Logo oficial FLEXQR">
        <div>
          <strong>COMPROBANTE OFICIAL LEGÍTIMO · FLEXQR</strong>
          <span>Representación impresa verificada con código QR</span>
        </div>
      </div>
      <div class="receipt-emisor official-emisor-grid">
        <div>
          <strong>${esc(tc.business_name || state.company?.name || "Mi negocio")}</strong>
          <span>${esc(tc.trade_name || state.company?.name || "Tienda Principal")}</span>
          <small>${esc(tc.fiscal_address || "Lima, Perú")}</small>
        </div>
        <div class="official-ruc-stamp">
          <span>R.U.C. ${esc(issuerRuc)}</span>
          <strong>${esc(docTitle)}</strong>
          <code>${esc(numberLabel)}</code>
        </div>
      </div>
      <p class="receipt-intro"><span class="badge">${s.state === "paid" ? "Pago confirmado" : "Revisar stock"}</span>${sunatBadge(s)}${state.mode === "demo" ? '<span class="badge orange">DEMOSTRACIÓN</span>' : ""}</p>
      <p><strong>Cliente:</strong> ${esc(s.customer)}${s.customer_doc_number && s.customer_doc_number !== "00000000" ? `<br><strong>${s.customer_doc_type === "6" || String(s.customer_doc_number).length === 11 ? "RUC" : "DNI"}:</strong> ${esc(s.customer_doc_number)}` : ""}${s.customer_address ? `<br><strong>Dirección:</strong> ${esc(s.customer_address)}` : ""}<br><span class="subtle">${date(s.paid_at)} · ${esc(s.location_name || "Sede principal")} · ${methods[s.method] || esc(s.method)}</span></p>
      ${s.lines.map((l) => `<div class="receipt-line"><span>${esc(l.name)} × ${l.quantity}</span><strong>${cash(l.unit_price_cents * l.quantity)}</strong></div>`).join("")}
      <div class="receipt-line"><span>${igv > 0 ? "Op. Gravada" : "Op. Exonerada"}</span><strong>${cash(sub)}</strong></div>
      <div class="receipt-line"><span>IGV (${igv > 0 ? "18%" : "0%"})</span><strong>${cash(igv)}</strong></div>
      <div class="cart-total"><span>Importe Total</span><strong>${cash(s.total_cents)}</strong></div>
      ${splitRowsHtml}
      ${s.method === "cash" ? `<div class="receipt-line"><span>Recibido</span><strong>${cash(s.received_cents)}</strong></div><div class="receipt-line"><span>Vuelto</span><strong>${cash(s.change_cents)}</strong></div>` : ""}
      <div class="official-qr-block">
        <div class="official-qr-svg">${qrSvg}</div>
        <div class="official-qr-info">
          <strong>Estado SUNAT:</strong> ${esc(s.sunat_description || (s.doc_type === "NV" ? "Documento de venta verificado." : "Comprobante electrónico firmado UBL 2.1."))}<br>
          ${s.digest_value ? `<small>Resumen Hash: <code>${esc(s.digest_value)}</code></small><br>` : ""}
          <small>Escanea el QR para verificar autenticidad tributaria.</small>
        </div>
      </div>
      <div class="voucher-flexqr-footer">
        <img src="/icons/icon-192.png" alt="FLEXQR">
        <span>Emitido con tecnología directa <strong>FLEXQR Stock Manager</strong> · stock.comunidadfortaleza.com</span>
      </div>
    </div>
    <div class="wa-send-voucher-bar">
      <div class="wa-send-voucher-head">
        <strong>${icon("whatsapp", 15)} Enviar Boleta Oficial con QR y sello FLEXQR por WhatsApp</strong>
      </div>
      <div class="wa-send-voucher-controls">
        <input type="tel" id="receipt-wa-phone" value="${esc(initialPhone)}" placeholder="Número WhatsApp (ej. 999888777)" maxlength="25">
        <button type="button" class="button primary small" id="btn-send-wa-voucher">${icon("whatsapp", 14)} Enviar a WhatsApp</button>
        ${publicVoucherHref ? `<a class="button small" href="${esc(publicVoucherHref)}" target="_blank" rel="noopener">${icon("qr", 13)} Abrir hoja imprimible ↗</a>` : ""}
      </div>
    </div>
    <div class="receipt-actions">
      <button type="button" class="button small" data-action="print-receipt">${icon("printer", 13)} Imprimir comprobante</button>
      ${s.has_xml ? `<a class="button small" href="/api/invoices/xml?order_id=${encodeURIComponent(s.id)}&kind=xml" download>Descargar XML ↓</a>` : ""}
      ${s.has_cdr ? `<a class="button small" href="/api/invoices/xml?order_id=${encodeURIComponent(s.id)}&kind=cdr" download>Descargar CDR SUNAT ↓</a>` : ""}
      ${state.remote ? (hasPlanFeature("credit_notes") ? `<button type="button" class="button small" data-credit-note="${esc(s.id)}">Cambio / Nota de Crédito (07)</button>` : `<button type="button" class="button small is-locked-btn" data-locked-feature="credit_notes">${icon("lock", 12)} Nota de Crédito (07)</button>`) : ""}
      ${s.doc_type && s.doc_type !== "NV" && s.sunat_status !== "accepted" ? `<button type="button" class="button small primary" data-retry-invoice="${esc(s.id)}">Reenviar a SUNAT</button>` : ""}
    </div>`,
  );

  const btnWa = $("#btn-send-wa-voucher");
  if (btnWa) {
    btnWa.onclick = () => {
      const ph = ($("#receipt-wa-phone")?.value || "").trim();
      const url = buildWhatsappVoucherUrl(s, ph);
      window.open(url, "_blank", "noopener,noreferrer");
      toast("Abriendo WhatsApp con la Boleta Oficial QR y sello FLEXQR");
    };
  }
}
// ============================================================================
// Bloque A + B: Compras Híbridas, Etiquetas QR, Modo Ráfaga, Mermas, Kárdex y Notas de Crédito
// ============================================================================
function openLabelPrintWindow(itemsToPrint = [], layoutMode = "thermal") {
  if (!itemsToPrint.length) return toast("Selecciona al menos una etiqueta para imprimir.");
  const companyTitle = state.taxConfig?.trade_name || state.company?.name || "FLEXQR";
  const cards = [];
  for (const it of itemsToPrint) {
    const copies = Math.min(80, Math.max(1, Number(it.copies || 1)));
    const qrSvg = renderClientQrSvg(it.sku, layoutMode === "thermal" ? 68 : 62);
    for (let i = 0; i < copies; i++) {
      cards.push(`
        <div class="qr-sticker">
          <div class="qr-left">${qrSvg}</div>
          <div class="qr-right">
            <div class="qr-brand"><img src="${location.origin}/icons/icon-192.png" alt="FLEXQR"><span>${esc(companyTitle)}</span></div>
            <strong class="qr-prod-name">${esc(String(it.name || "").slice(0, 34))}</strong>
            <div class="qr-meta">${esc(it.sku)}${it.size ? ` · T:${esc(it.size)}` : ""}${it.color ? ` · ${esc(String(it.color).slice(0, 10))}` : ""}</div>
            <div class="qr-price">${cash(it.price_cents)}</div>
          </div>
        </div>`);
    }
  }
  const win = window.open("", "_blank", "width=820,height=720");
  if (!win) return toast("Permite ventanas emergentes para imprimir tus etiquetas QR.");
  win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas QR · FLEXQR</title><style>
    *{box-sizing:border-box}
    body{margin:0;padding:${layoutMode === "thermal" ? "4mm" : "10mm"};font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#102a22;background:#f4f8f6}
    .toolbar{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;margin-bottom:14px;background:#fff;border:1px solid #d5e4dd;border-radius:10px}
    .toolbar button{background:#157a6c;color:#fff;border:0;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer}
    .sheet{display:grid;grid-template-columns:${layoutMode === "thermal" ? "repeat(auto-fill, 50mm)" : "repeat(3, 62mm)"};gap:${layoutMode === "thermal" ? "3mm" : "4mm"};justify-content:center}
    .qr-sticker{width:${layoutMode === "thermal" ? "50mm" : "62mm"};height:${layoutMode === "thermal" ? "26mm" : "28mm"};background:#fff;border:1px dashed #b9d0c6;border-radius:4px;padding:2mm;display:grid;grid-template-columns:auto 1fr;gap:2mm;align-items:center;page-break-inside:avoid;overflow:hidden}
    .qr-left svg{display:block;width:20mm;height:20mm}
    .qr-right{min-width:0;display:flex;flex-direction:column;gap:1px}
    .qr-brand{display:flex;align-items:center;gap:3px;font-size:6.5pt;font-weight:800;color:#157a6c;text-transform:uppercase}
    .qr-brand img{width:9px;height:9px;border-radius:2px}
    .qr-prod-name{font-size:7.5pt;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .qr-meta{font-family:ui-monospace,Consolas,monospace;font-size:6.8pt;color:#446056;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .qr-price{font-size:9.5pt;font-weight:800;color:#0d2820;margin-top:1px}
    @media print{body{background:#fff;padding:0}.toolbar{display:none!important}.qr-sticker{border:1px dotted #ccc}}
  </style></head><body>
    <div class="toolbar"><strong>${cards.length} etiqueta(s) QR listas (${layoutMode === "thermal" ? "Rollo térmico 50×25 mm" : "Hoja A4 3 columnas"}) · Con sello FLEXQR</strong><button onclick="window.print()">Imprimir ahora</button></div>
    <div class="sheet">${cards.join("")}</div>
  </body></html>`);
  win.document.close();
}

function qrLabelsModal(presetItems = null) {
  const activeProds = (state.products || []).filter((p) => !p.archived_at);
  let selected = Array.isArray(presetItems) && presetItems.length
    ? presetItems.map((x) => ({ ...x }))
    : activeProds.slice(0, 6).map((p) => ({
        sku: p.sku,
        name: p.name,
        size: p.size || "",
        color: p.color || "",
        price_cents: p.price_cents,
        copies: Math.max(1, Math.min(6, p.available || 1)),
      }));

  modal(
    "Generador de Etiquetas QR · FLEXQR",
    `<p>Imprime etiquetas adhesivas con <strong>Código QR real escaneable</strong>, código SKU, talla, precio y sello FLEXQR listas para ticketera térmica (50×25 mm) o impresora normal (Hoja A4).</p>
    <div class="form-grid">
      <label class="field">
        <span>Formato de papel</span>
        <select id="qr-layout-mode">
          <option value="thermal">Rollo etiqueta térmica (50 × 25 mm)</option>
          <option value="a4">Hoja A4 adhesiva (3 columnas)</option>
        </select>
      </label>
      <div class="field">
        <span>Agregar prenda a la cola</span>
        <div class="lookup-inline">
          <input id="qr-add-sku" list="qr-sku-list" placeholder="Escribe nombre o código SKU…">
          <datalist id="qr-sku-list">${activeProds.map((p) => `<option value="${esc(p.sku)}">${esc(p.name)}</option>`).join("")}</datalist>
          <button type="button" class="button" id="btn-qr-add">Agregar</button>
        </div>
      </div>
    </div>
    <div id="qr-queue-box" class="table-wrap" style="margin-top:12px;max-height:280px;overflow-y:auto"></div>`,
    "Abrir hoja de impresión QR",
    async () => {
      openLabelPrintWindow(selected, $("#qr-layout-mode")?.value || "thermal");
    },
  );

  const renderQueue = () => {
    const box = $("#qr-queue-box");
    if (!box) return;
    if (!selected.length) {
      box.innerHTML = `<p class="subtle" style="padding:12px">Agrega prendas arriba para generar sus etiquetas QR.</p>`;
      return;
    }
    box.innerHTML = `<table><thead><tr><th>Vista QR</th><th>Prenda</th><th>Precio</th><th>Copias</th><th></th></tr></thead><tbody>${selected
      .map(
        (it, idx) => `<tr>
        <td>${renderClientQrSvg(it.sku, 42)}</td>
        <td><strong>${esc(it.name)}</strong><div class="date-small">${esc(it.sku)}${it.size ? ` · Talla ${esc(it.size)}` : ""}</div></td>
        <td>${cash(it.price_cents)}</td>
        <td><input type="number" min="1" max="80" value="${it.copies}" data-qr-copies="${idx}" style="width:68px"></td>
        <td><button type="button" class="button small" data-qr-del="${idx}">Quitar</button></td>
      </tr>`,
      )
      .join("")}</tbody></table>`;
  };
  renderQueue();

  $("#qr-queue-box")?.addEventListener("input", (e) => {
    if (e.target.dataset.qrCopies !== undefined) {
      const idx = Number(e.target.dataset.qrCopies);
      if (selected[idx]) selected[idx].copies = Math.max(1, Math.min(80, Number(e.target.value) || 1));
    }
  });
  $("#qr-queue-box")?.addEventListener("click", (e) => {
    const btnDel = e.target.closest("[data-qr-del]");
    if (btnDel) {
      selected.splice(Number(btnDel.dataset.qrDel), 1);
      renderQueue();
    }
  });
  $("#btn-qr-add")?.addEventListener("click", () => {
    const q = ($("#qr-add-sku")?.value || "").trim().toLowerCase();
    if (!q) return;
    const found = activeProds.find((p) => p.sku.toLowerCase() === q || p.name.toLowerCase().includes(q));
    if (!found) return toast("Prenda no encontrada en el catálogo.");
    const ex = selected.find((x) => x.sku === found.sku);
    if (ex) ex.copies += 1;
    else selected.unshift({ sku: found.sku, name: found.name, size: found.size || "", color: found.color || "", price_cents: found.price_cents, copies: 1 });
    $("#qr-add-sku").value = "";
    renderQueue();
  });
}

function purchaseModal(presetSupplierId = "") {
  const activeSuppliers = (state.suppliers || []).filter((s) => s.active);
  const activeLocs = (state.locations || []).filter((l) => l.active);
  const activeProds = (state.products || []).filter((p) => !p.archived_at);
  let draftLines = [];

  modal(
    "Recibir Mercadería / Compra a Proveedor",
    `<p><strong>Modo Rápido (1 paso):</strong> suma unidades al stock de tu sede, prorratea el flete/movilidad en el <strong>Costo Promedio Ponderado</strong> y genera etiquetas QR al instante.</p>
    <div class="form-grid">
      <label class="field">
        <span>Proveedor</span>
        <select name="supplier_id" id="pur-supplier">
          <option value="">Compra directa / Gamarra general</option>
          ${activeSuppliers.map((s) => `<option value="${esc(s.id)}" ${s.id === presetSupplierId ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
        </select>
      </label>
      <label class="field">
        <span>Sede donde ingresa el stock</span>
        <select name="location_id" id="pur-location">
          ${activeLocs.map((l) => `<option value="${esc(l.id)}" ${l.id === state.activeLocationId ? "selected" : ""}>${esc(l.name)}</option>`).join("")}
        </select>
      </label>
      <div class="field full">
        <span>Buscar prenda para ingresar al almacén</span>
        <div class="lookup-inline">
          <input id="pur-search-sku" list="pur-sku-list" placeholder="Escanea o escribe código SKU / nombre de la prenda…">
          <datalist id="pur-sku-list">${activeProds.map((p) => `<option value="${esc(p.sku)}">${esc(p.name)} (Costo actual: ${p.cost_cents ? cash(p.cost_cents) : "S/ 0.00"})</option>`).join("")}</datalist>
          <button type="button" class="button primary" id="btn-pur-add-item">${icon("plus", 14)} Agregar fila</button>
        </div>
      </div>
    </div>
    <div id="pur-lines-wrap" class="table-wrap" style="margin-top:10px;max-height:240px;overflow-y:auto"></div>
    <div class="form-grid" style="margin-top:12px">
      <label class="field">
        <span>Flete / Movilidad / Envío (S/)</span>
        <input type="number" name="freight" id="pur-freight" min="0" step="0.01" value="0.00">
        <small>Se reparte automáticamente en el costo unitario real.</small>
      </label>
      <label class="field">
        <span>Nota interna (opcional)</span>
        <input type="text" name="note" maxlength="200" placeholder="Ej. Campaña Gala Invierno">
      </label>
    </div>
    <details class="sunat-optional-pse" style="margin-top:12px">
      <summary>Opcional contable: Registrar Factura/Boleta del proveedor o Compra al Crédito</summary>
      <div class="form-grid" style="margin-top:10px">
        <label class="field">
          <span>Tipo de comprobante recibido</span>
          <select name="doc_type" id="pur-doc-type">
            <option value="00">Ingreso rápido / Nota de pedido</option>
            <option value="01">Factura Electrónica (01)</option>
            <option value="03">Boleta de Venta (03)</option>
            <option value="09">Guía de Remisión (09)</option>
          </select>
        </label>
        <label class="field">
          <span>Serie y Número (si es Factura/Boleta)</span>
          <div class="lookup-inline">
            <input name="doc_serie" placeholder="F001" maxlength="8" style="max-width:90px">
            <input name="doc_number" placeholder="00001234" maxlength="20">
          </div>
        </label>
        <label class="field">
          <span>Condición de pago al proveedor</span>
          <select name="payment_condition" id="pur-pay-cond">
            <option value="cash">Al contado (Pagado hoy)</option>
            <option value="credit">Al crédito (Cuenta por pagar)</option>
          </select>
        </label>
        <label class="field" id="pur-credit-paid-wrap" hidden>
          <span>Adelanto entregado hoy (S/)</span>
          <input type="number" name="paid_now" min="0" step="0.01" value="0.00">
        </label>
        <label class="field full" id="pur-credit-due-wrap" hidden>
          <span>Fecha de vencimiento de pago al proveedor</span>
          <input type="date" name="due_date">
        </label>
      </div>
    </details>
    <div id="pur-summary-bar" class="tax-breakdown-row" style="margin-top:12px"><span>Prendas: <strong>0 unid.</strong></span><span>Total compra + flete: <strong>S/ 0.00</strong></span></div>`,
    "Confirmar ingreso de mercadería",
    async (v) => {
      if (!draftLines.length) throw Error("Agrega al menos una prenda a la compra antes de guardar.");
      const res = await api("purchases", {
        supplier_id: v.supplier_id || "",
        location_id: v.location_id || state.activeLocationId,
        freight_cents: cents(v.freight || "0"),
        note: v.note || "",
        doc_type: v.doc_type || "00",
        doc_serie: v.doc_serie || "",
        doc_number: v.doc_number || "",
        payment_condition: v.payment_condition || "cash",
        paid_cents: v.payment_condition === "credit" ? cents(v.paid_now || "0") : undefined,
        due_date: v.due_date || "",
        items: draftLines.map((ln) => ({
          sku: ln.sku,
          quantity: Number(ln.quantity),
          unit_cost_cents: cents(String(ln.unit_cost_soles)),
        })),
      });
      state.kardexReport = null;
      await load();
      closeModal(true);
      shell();
      toast(res.message);
      if (Array.isArray(res.label_items) && res.label_items.length) {
        qrLabelsModal(res.label_items);
      }
    },
  );

  const renderLines = () => {
    const box = $("#pur-lines-wrap");
    const sumBar = $("#pur-summary-bar");
    const freightCents = Math.max(0, Math.round((Number($("#pur-freight")?.value) || 0) * 100));
    const subCents = draftLines.reduce((acc, l) => acc + l.quantity * Math.round((Number(l.unit_cost_soles) || 0) * 100), 0);
    const units = draftLines.reduce((acc, l) => acc + l.quantity, 0);
    if (sumBar) {
      sumBar.innerHTML = `<span>Ingreso: <strong>+${units} unid.</strong></span><span>Mercadería: <strong>${cash(subCents)}</strong></span><span>Total con flete: <strong>${cash(subCents + freightCents)}</strong></span>`;
    }
    if (!box) return;
    if (!draftLines.length) {
      box.innerHTML = `<p class="subtle" style="padding:12px">Escribe o escanea una prenda arriba y pulsa «Agregar fila».</p>`;
      return;
    }
    box.innerHTML = `<table><thead><tr><th>Prenda</th><th>Stock actual</th><th>Cant. ingresa</th><th>Costo unit. (S/)</th><th>Subtotal</th><th></th></tr></thead><tbody>${draftLines
      .map(
        (l, idx) => `<tr>
        <td><strong>${esc(l.name)}</strong><div class="date-small">${esc(l.sku)}</div></td>
        <td>${l.current_stock ?? 0}</td>
        <td><input type="number" min="1" max="9999" value="${l.quantity}" data-pur-qty="${idx}" style="width:72px"></td>
        <td><input type="number" min="0" step="0.01" value="${l.unit_cost_soles}" data-pur-cost="${idx}" style="width:92px"></td>
        <td><strong>${cash(l.quantity * Math.round((Number(l.unit_cost_soles) || 0) * 100))}</strong></td>
        <td><button type="button" class="button small" data-pur-del="${idx}">Quitar</button></td>
      </tr>`,
      )
      .join("")}</tbody></table>`;
  };
  renderLines();

  $("#btn-pur-add-item")?.addEventListener("click", () => {
    const q = ($("#pur-search-sku")?.value || "").trim().toLowerCase();
    if (!q) return;
    const found = activeProds.find((p) => p.sku.toLowerCase() === q || p.name.toLowerCase().includes(q));
    if (!found) return toast("Prenda no encontrada. Créala primero en Nuevo producto.");
    const ex = draftLines.find((x) => x.sku === found.sku);
    if (ex) ex.quantity += 1;
    else {
      draftLines.push({
        sku: found.sku,
        name: found.name,
        current_stock: found.on_hand ?? 0,
        quantity: 1,
        unit_cost_soles: ((found.cost_cents || Math.round(found.price_cents * 0.5)) / 100).toFixed(2),
      });
    }
    $("#pur-search-sku").value = "";
    renderLines();
  });
  $("#pur-lines-wrap")?.addEventListener("input", (e) => {
    if (e.target.dataset.purQty !== undefined) {
      const idx = Number(e.target.dataset.purQty);
      if (draftLines[idx]) draftLines[idx].quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
      renderLines();
    }
    if (e.target.dataset.purCost !== undefined) {
      const idx = Number(e.target.dataset.purCost);
      if (draftLines[idx]) draftLines[idx].unit_cost_soles = e.target.value;
      const sumBar = $("#pur-summary-bar");
      const freightCents = Math.max(0, Math.round((Number($("#pur-freight")?.value) || 0) * 100));
      const subCents = draftLines.reduce((acc, l) => acc + l.quantity * Math.round((Number(l.unit_cost_soles) || 0) * 100), 0);
      const units = draftLines.reduce((acc, l) => acc + l.quantity, 0);
      if (sumBar) sumBar.innerHTML = `<span>Ingreso: <strong>+${units} unid.</strong></span><span>Mercadería: <strong>${cash(subCents)}</strong></span><span>Total con flete: <strong>${cash(subCents + freightCents)}</strong></span>`;
    }
  });
  $("#pur-lines-wrap")?.addEventListener("click", (e) => {
    const del = e.target.closest("[data-pur-del]");
    if (del) {
      draftLines.splice(Number(del.dataset.purDel), 1);
      renderLines();
    }
  });
  $("#pur-freight")?.addEventListener("input", renderLines);
  $("#pur-pay-cond")?.addEventListener("change", (e) => {
    const isCred = e.target.value === "credit";
    const w1 = $("#pur-credit-paid-wrap");
    const w2 = $("#pur-credit-due-wrap");
    if (w1) w1.hidden = !isCred;
    if (w2) w2.hidden = !isCred;
  });
}

function purchasePayModal(purchaseId) {
  const pu = (state.purchases || []).find((x) => x.id === purchaseId);
  if (!pu) return;
  modal(
    `Abonar a Proveedor · ${pu.purchase_code}`,
    `<p>Proveedor: <strong>${esc(pu.supplier_name)}</strong> · Saldo pendiente: <strong>${cash(pu.balance_due_cents)}</strong></p>
    <div class="form-grid">
      ${field("Monto a pagar ahora (S/)", "amount", "number", (pu.balance_due_cents / 100).toFixed(2), 'required min="0.10" step="0.01"')}
    </div>`,
    "Registrar pago",
    async (v) => {
      state.kardexReport = null;
      await saved("purchases/pay", { purchase_id: pu.id, amount_cents: cents(v.amount) });
    },
  );
}

function adjustmentModal(presetSku = "") {
  const activeProds = (state.products || []).filter((p) => !p.archived_at && p.on_hand !== null && p.on_hand > 0);
  modal(
    "Registrar Merma o Salida No Comercial (Tabla 12 SUNAT)",
    `<p>Descuenta unidades dañadas, fallas de fábrica, faltantes o uso interno registrándolas formalmente en el Kárdex Valorizado.</p>
    <div class="form-grid">
      <label class="field full">
        <span>Prenda afectada</span>
        <select name="sku" required>
          ${activeProds.map((p) => `<option value="${esc(p.sku)}" ${p.sku === presetSku ? "selected" : ""}>${esc(p.sku)} · ${esc(p.name)} (${p.available ?? p.on_hand} disp.)</option>`).join("")}
        </select>
      </label>
      <label class="field">
        <span>Tipo de baja (Tabla 12 SUNAT)</span>
        <select name="reason_code" required>
          <option value="13">13 · Merma o deterioro en tienda</option>
          <option value="14">14 · Desmedro / Prenda con falla</option>
          <option value="06">06 · Devolución entregada a proveedor</option>
          <option value="99_robo">99 · Faltante detectado en arqueo</option>
          <option value="99_interno">99 · Uso interno / Muestra / Regalo</option>
        </select>
      </label>
      ${field("Unidades a descontar", "quantity", "number", "1", 'required min="1" step="1"')}
      <label class="field full">
        <span>Detalle obligatorio para auditoría</span>
        <input name="note" required maxlength="200" placeholder="Ej. Cierre dañado detectado en revisión de perchero">
      </label>
    </div>`,
    "Confirmar baja en Kárdex",
    async (v) => {
      state.kardexReport = null;
      await saved("inventory/adjustments", {
        sku: v.sku,
        location_id: state.activeLocationId,
        reason_code: v.reason_code,
        quantity: Number(v.quantity),
        note: v.note,
      });
    },
  );
}

function burstCountModal() {
  const scanned = new Map();

  modal(
    "Auditoría en Modo Ráfaga · Cámara QR / Escáner",
    `<p>Escanea etiqueta tras etiqueta sin detenerte (con cámara del celular o pistola lectora). Cada lectura suma <strong>+1 unidad física contada</strong>.</p>
    <div class="form-grid">
      <div class="field full">
        <div class="lookup-inline">
          <input id="burst-code-input" placeholder="Escanea código QR / barras aquí y presiona Enter…" autocomplete="off">
          <button type="button" class="button" id="btn-burst-add">Sumar +1</button>
          <button type="button" class="button primary" id="btn-burst-cam">${icon("camera", 14)} Usar cámara</button>
        </div>
      </div>
    </div>
    <video id="burst-video" playsinline muted style="display:none;width:100%;max-height:190px;border-radius:10px;background:#000;margin-top:8px;object-fit:cover"></video>
    <div id="burst-list-box" class="table-wrap" style="margin-top:12px;max-height:240px;overflow-y:auto"></div>`,
    "Guardar conteo físico en sede",
    async () => {
      $("#btn-burst-cam")?._burstState?.stop?.();
      if (!scanned.size) throw Error("Escanea al menos una prenda antes de guardar.");
      state.kardexReport = null;
      await saved("inventory/burst-count", {
        location_id: state.activeLocationId,
        note: "Conteo verificado en Modo Ráfaga QR",
        counts: [...scanned.entries()].map(([sku, quantity]) => ({ sku, quantity })),
      });
    },
  );

  const camBtn = $("#btn-burst-cam");
  const camState = { stream: null, timerId: 0, rafId: 0, active: false, stop: null };
  const stopBurstCamera = () => {
    camState.active = false;
    if (camState.timerId) {
      clearTimeout(camState.timerId);
      camState.timerId = 0;
    }
    if (camState.rafId) {
      cancelAnimationFrame(camState.rafId);
      camState.rafId = 0;
    }
    if (camState.stream) {
      camState.stream.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      camState.stream = null;
    }
    const vid = $("#burst-video");
    if (vid) {
      try { vid.pause(); } catch {}
      vid.srcObject = null;
      vid.style.display = "none";
    }
    if (camBtn) {
      camBtn.innerHTML = `${icon("camera", 14)} Usar cámara`;
      camBtn.setAttribute("aria-pressed", "false");
    }
  };
  camState.stop = stopBurstCamera;
  if (camBtn) camBtn._burstState = camState;

  const dialogEl = $("#dialog");
  dialogEl?.addEventListener("close", stopBurstCamera, { once: true });

  const prevGuard = modalCloseGuard;
  modalCloseGuard = () => {
    stopBurstCamera();
    return prevGuard ? prevGuard() : true;
  };

  const renderScanned = () => {
    const box = $("#burst-list-box");
    if (!box) return;
    if (!scanned.size) {
      box.innerHTML = `<p class="subtle" style="padding:12px">Aún no has escaneado prendas en esta ráfaga.</p>`;
      return;
    }
    box.innerHTML = `<table><thead><tr><th>Prenda</th><th>Stock sistema</th><th>Contado ahora</th><th>Diferencia</th></tr></thead><tbody>${[...scanned.entries()]
      .map(([sku, qty]) => {
        const p = state.products.find((x) => x.sku === sku);
        const sys = p?.on_hand ?? 0;
        const diff = qty - sys;
        return `<tr><td><strong>${esc(p?.name || sku)}</strong><div class="date-small">${esc(sku)}</div></td><td>${sys}</td><td><input type="number" min="0" value="${qty}" data-burst-qty="${esc(sku)}" style="width:70px"></td><td><span class="badge ${diff === 0 ? "stock-green" : diff < 0 ? "orange" : "blue"}">${diff > 0 ? `+${diff}` : diff}</span></td></tr>`;
      })
      .join("")}</tbody></table>`;
  };
  renderScanned();

  const onScanCode = (raw) => {
    const match = resolveProductByBarcode(raw, state.activeLocationId, false);
    if (!match) {
      toast(`Código no reconocido: ${raw}`);
      return;
    }
    const sku = match.product.sku;
    scanned.set(sku, (scanned.get(sku) || 0) + 1);
    renderScanned();
    toast(`${match.product.name}: ${scanned.get(sku)} contadas`);
  };

  const inp = $("#burst-code-input");
  inp?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (inp.value.trim()) {
        onScanCode(inp.value.trim());
        inp.value = "";
      }
    }
  });
  $("#btn-burst-add")?.addEventListener("click", () => {
    if (inp?.value.trim()) {
      onScanCode(inp.value.trim());
      inp.value = "";
      inp.focus();
    }
  });
  $("#burst-list-box")?.addEventListener("input", (e) => {
    if (e.target.dataset.burstQty) {
      scanned.set(e.target.dataset.burstQty, Math.max(0, parseInt(e.target.value, 10) || 0));
      renderScanned();
    }
  });
  camBtn?.addEventListener("click", async () => {
    if (camState.active) {
      stopBurstCamera();
      return;
    }
    if (!("BarcodeDetector" in window)) {
      return toast("Tu navegador no incluye lector directo de cámara; usa el campo con pistola o teclado.");
    }
    try {
      const vid = $("#burst-video");
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (!camBtn.isConnected || !vid?.isConnected) {
        mediaStream.getTracks().forEach((t) => {
          try { t.stop(); } catch {}
        });
        return;
      }
      camState.stream = mediaStream;
      camState.active = true;
      camBtn.innerHTML = `${icon("close", 14)} Detener cámara`;
      camBtn.setAttribute("aria-pressed", "true");
      vid.srcObject = mediaStream;
      vid.style.display = "block";
      await vid.play();
      const detector = new window.BarcodeDetector({ formats: ["qr_code", "code_128", "ean_13", "ean_8"] });
      let lastCode = "";
      let lastTime = 0;
      const scheduleNext = () => {
        if (!camState.active || !vid.isConnected || vid.style.display === "none") return;
        camState.timerId = setTimeout(() => {
          camState.timerId = 0;
          if (!camState.active || !vid.isConnected || vid.style.display === "none") return;
          camState.rafId = requestAnimationFrame(tick);
        }, 150);
      };
      const tick = async () => {
        camState.rafId = 0;
        if (!camState.active || !vid.isConnected || vid.style.display === "none") return;
        try {
          const barcodes = await detector.detect(vid);
          if (barcodes.length) {
            const val = barcodes[0].rawValue;
            const now = Date.now();
            if (val && (val !== lastCode || now - lastTime > 1600)) {
              lastCode = val;
              lastTime = now;
              onScanCode(val);
            }
          }
        } catch {}
        scheduleNext();
      };
      tick();
    } catch {
      stopBurstCamera();
      toast("No se pudo acceder a la cámara del dispositivo.");
    }
  });
}

async function kardexModal(filterSku = "") {
  modal(
    "Kárdex Valorizado SUNAT (Formato 13.1)",
    `<p id="kardex-loading">Cargando movimientos valorizados y saldos…</p><div id="kardex-body"></div>`,
  );
  try {
    const res = await api(`kardex${filterSku ? `?sku=${encodeURIComponent(filterSku)}` : ""}`);
    state.kardexReport = res;
    const rows = res.kardex || [];
    const opNames = { "01": "01 Venta", "02": "02 Compra", "05": "05 Devolución", "06": "06 Dev. Prov.", "11": "11 Traslado", "13": "13 Merma", "14": "14 Desmedro", "16": "16 Conteo", "99": "99 Ajuste" };
    const bodyEl = $("#kardex-body");
    const loadEl = $("#kardex-loading");
    if (loadEl) loadEl.remove();
    if (!bodyEl) return;
    let kardexLimit = 150;
    const renderKardexRows = () => {
      const shown = rows.slice(0, kardexLimit);
      const remaining = rows.length - shown.length;
      const tbody = $("#kardex-tbody");
      if (tbody) {
        tbody.innerHTML = shown
          .map(
            (r) => `<tr>
              <td>${date(r.created_at)}</td>
              <td><span class="badge ${r.direction === "in" ? "stock-green" : "orange"}">${esc(opNames[r.op_type] || r.op_type)}</span></td>
              <td><code>${esc(r.doc_serie)}-${esc(r.doc_number)}</code></td>
              <td><strong>${esc(r.product_name || r.sku)}</strong><div class="date-small">${esc(r.sku)}</div></td>
              <td>${r.direction === "in" ? `+${r.quantity}` : "—"}</td>
              <td>${r.direction === "out" ? `-${r.quantity}` : "—"}</td>
              <td>${cash(r.unit_cost_cents)}</td>
              <td>${r.balance_qty !== null && r.balance_qty !== undefined ? `<strong>${r.balance_qty}</strong>` : "—"}</td>
            </tr>`,
          )
          .join("");
      }
      const moreWrap = $("#kardex-more-wrap");
      if (moreWrap) {
        moreWrap.innerHTML =
          remaining > 0
            ? `<button type="button" class="button small secondary" id="btn-kardex-more">Mostrar más (${remaining} restantes)</button>`
            : "";
        $("#btn-kardex-more")?.addEventListener("click", () => {
          kardexLimit += 150;
          renderKardexRows();
        });
      }
    };
    bodyEl.innerHTML = `
      <div class="toolbar" style="margin-bottom:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <span class="subtle">${rows.length} movimientos auditables · Costo Promedio Ponderado</span>
        <button type="button" class="button small primary" id="btn-export-kardex-131">${icon("down", 13)} Exportar Formato 13.1 SUNAT (CSV)</button>
      </div>
      ${rows.length
        ? `<div class="table-wrap" style="max-height:380px;overflow-y:auto"><table><thead><tr><th>Fecha</th><th>Tipo Op. (Tabla 12)</th><th>Documento</th><th>Prenda</th><th>Entrada</th><th>Salida</th><th>Costo Unit.</th><th>Saldo Físico</th></tr></thead><tbody id="kardex-tbody"></tbody></table></div><div id="kardex-more-wrap" style="margin-top:8px;display:flex;justify-content:center"></div>`
        : `<p class="subtle">Aún no hay movimientos en el Kárdex para este filtro.</p>`}`;
    if (rows.length) renderKardexRows();

    $("#btn-export-kardex-131")?.addEventListener("click", () => {
      const csvRows = [
        ["Fecha", "Tipo Doc (Tabla 10)", "Serie", "Numero", "Tipo Operacion (Tabla 12)", "SKU", "Producto", "Entrada Unid", "Costo Unit Entrada S/", "Salida Unid", "Costo Unit Salida S/", "Saldo Final Unid", "Costo Promedio S/", "Saldo Valorizado S/"],
        ...rows.map((r) => [
          new Date((r.created_at || 0) * 1000).toISOString().slice(0, 10),
          r.doc_type || "00",
          r.doc_serie || "",
          r.doc_number || "",
          r.op_type || "99",
          r.sku,
          r.product_name || r.sku,
          r.direction === "in" ? r.quantity : 0,
          r.direction === "in" ? (r.unit_cost_cents / 100).toFixed(2) : "0.00",
          r.direction === "out" ? r.quantity : 0,
          r.direction === "out" ? (r.unit_cost_cents / 100).toFixed(2) : "0.00",
          r.balance_qty ?? "",
          ((r.avg_cost_cents || r.unit_cost_cents || 0) / 100).toFixed(2),
          r.balance_value_cents != null ? (r.balance_value_cents / 100).toFixed(2) : "",
        ]),
      ];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(["\ufeff" + csvRows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }),
      );
      a.download = `kardex-valorizado-13.1-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      toast("Formato 13.1 SUNAT exportado");
    });
  } catch (err) {
    const loadEl = $("#kardex-loading");
    if (loadEl) loadEl.textContent = err.message;
  }
}

function creditNoteModal(orderId) {
  const s = (state.sales || []).find((x) => x.id === orderId);
  if (!s) return;
  const isOfficial = s.doc_type === "01" || s.doc_type === "03";
  const seriePreview = s.doc_type === "01" ? "FC01" : s.doc_type === "03" ? "BC01" : "NC01";

  modal(
    `Cambio / Nota de Crédito (${seriePreview}) · ${s.number_formatted || s.id.slice(-8)}`,
    `<p>${isOfficial ? `Se emitirá y firmará una <strong>Nota de Crédito Electrónica UBL 2.1 (07 · Serie ${seriePreview}) directa a SUNAT</strong>` : "Se registrará una Nota de Devolución"} y las prendas devueltas reingresarán automáticamente a tu inventario.</p>
    <div class="form-grid">
      <label class="field">
        <span>Motivo SUNAT (Catálogo 09)</span>
        <select name="reason_code">
          <option value="07">07 · Cambio de talla / modelo o devolución parcial</option>
          <option value="06">06 · Devolución total de prendas</option>
          <option value="01">01 · Anulación total de la operación</option>
        </select>
      </label>
      <label class="field">
        <span>Modalidad de reembolso</span>
        <select name="refund_method">
          <option value="exchange">Cambio por otra prenda / Vale en tienda</option>
          <option value="transfer">Devolución por Yape / Plin / Transferencia</option>
          <option value="cash">Devolución de efectivo de caja</option>
          <option value="terminal">Extorno en POS tarjeta</option>
        </select>
      </label>
      <label class="field full">
        <span>Sustento / Detalle</span>
        <input name="reason_text" value="Cambio de talla o devolución solicitada por cliente" required maxlength="180">
      </label>
    </div>
    <div class="table-wrap" style="margin-top:10px">
      <table>
        <thead><tr><th>Prenda vendida</th><th>Cant. comprada</th><th>Cant. a devolver al stock</th><th>Precio unit.</th></tr></thead>
        <tbody>
          ${(s.lines || [])
            .map(
              (l, idx) => `<tr>
              <td><strong>${esc(l.name)}</strong><div class="date-small">${esc(l.sku)}</div></td>
              <td>${l.quantity}</td>
              <td><input type="number" min="0" max="${l.quantity}" value="${l.quantity}" data-cn-sku="${esc(l.sku)}" class="cn-qty-inp" style="width:74px" id="cn-q-${idx}"></td>
              <td>${cash(l.unit_price_cents)}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`,
    `Emitir ${isOfficial ? "Nota de Crédito a SUNAT" : "Devolución"}`,
    async (v) => {
      const items = [...document.querySelectorAll(".cn-qty-inp")]
        .map((inp) => ({ sku: inp.dataset.cnSku, quantity: Math.max(0, parseInt(inp.value, 10) || 0) }))
        .filter((x) => x.quantity > 0);
      if (!items.length) throw Error("Indica al menos 1 unidad a devolver.");
      state.kardexReport = null;
      await saved("sales/credit-note", {
        order_id: s.id,
        reason_code: v.reason_code,
        reason_text: v.reason_text,
        refund_method: v.refund_method,
        restock: true,
        items,
      });
    },
  );
}

function customerModal() {
  modal(
    "Nuevo cliente (RENIEC / SUNAT)",
    `<div class="form-grid"><label class="field"><span>Tipo de documento</span><select name="doc_type" id="cust-doc-type"><option value="1">DNI (8 dígitos)</option><option value="6">RUC (11 dígitos)</option></select></label><div class="field"><span>Número de documento</span><div class="lookup-inline"><input name="doc_number" id="cust-doc-num" placeholder="DNI o RUC" maxlength="15"><button type="button" class="button" id="btn-cust-lookup">${icon("search", 15)} Consultar</button></div></div><label class="field full"><span>Nombre completo o Razón Social</span><input name="name" id="cust-name" required maxlength="160"></label><label class="field full"><span>Dirección fiscal (opcional)</span><input name="fiscal_address" id="cust-address" maxlength="240"></label>${field("Teléfono", "phone", "tel", "", 'maxlength="30"')}${field("Correo electrónico", "email", "email", "", 'maxlength="180"')}</div><p class="subtle" id="cust-lookup-msg">Ingresa un DNI o RUC y pulsa Consultar para autocompletar los datos del cliente.</p>`,
    "Crear cliente",
    (v) => saved("customers", v),
  );
  $("#btn-cust-lookup").onclick = async () => {
    const num = $("#cust-doc-num").value.trim();
    const msg = $("#cust-lookup-msg");
    if (!num) {
      msg.textContent = "Ingresa un número de DNI o RUC.";
      return;
    }
    $("#btn-cust-lookup").disabled = true;
    msg.textContent = "Consultando padrón…";
    try {
      const res = await api("lookup/identity", {
        doc_type: $("#cust-doc-type").value === "6" || num.length === 11 ? "RUC" : "DNI",
        number: num,
      });
      $("#cust-name").value = res.name;
      if (res.address) $("#cust-address").value = res.address;
      $("#cust-doc-type").value = res.doc_type;
      setIconText(msg, "check", `Verificado: ${res.name} (${res.source})`, 13);
    } catch (e) {
      setIconText(msg, "alert", e.message, 13);
    } finally {
      $("#btn-cust-lookup").disabled = false;
    }
  };
}
function taxConfigModal() {
  const tc = state.taxConfig || {};
  modal(
    "Datos tributarios e IGV · Conexión Directa SUNAT",
    `<p>Estos datos se incluyen dentro del XML UBL 2.1 firmado digitalmente para tus Boletas (B001) y Facturas (F001) enviadas directo a SUNAT.</p>
    <div class="sunat-dev-preset-bar">
      <div>
        <strong>Modo Desarrollador / Pruebas SUNAT</strong>
        <span>Carga en 1 clic el RUC oficial de pruebas <code>20000000001</code> dado por SUNAT para desarrolladores.</span>
      </div>
      <button type="button" class="button small" id="btn-tax-fill-dev">${icon("spark", 14)} Usar RUC de prueba SUNAT</button>
    </div>
    <div class="form-grid">
      <label class="field"><span>Modalidad de comprobantes</span><select name="doc_mode"><option value="sunat" ${tc.doc_mode !== "nv_only" ? "selected" : ""}>Boletas (B001), Facturas (F001) y Notas de Venta</option><option value="nv_only" ${tc.doc_mode === "nv_only" ? "selected" : ""}>Solo Notas de Venta internas (sin envío tributario)</option></select></label>
      <label class="field"><span>Ambiente de conexión directa SUNAT</span><select name="environment" id="tax-cfg-env"><option value="test" ${tc.environment !== "live" ? "selected" : ""}>Pruebas Directas · SUNAT Beta (e-beta.sunat.gob.pe)</option><option value="live" ${tc.environment === "live" ? "selected" : ""}>Producción Directa en Vivo (e-factura.sunat.gob.pe)</option></select></label>
      ${field("RUC del negocio (11 dígitos)", "ruc", "text", tc.ruc || "20000000001", 'id="tax-cfg-ruc" required maxlength="11"')}
      ${field("Razón Social", "business_name", "text", tc.business_name || state.company?.name || "Mi negocio", 'id="tax-cfg-legal" required maxlength="160"')}
      ${field("Nombre comercial", "trade_name", "text", tc.trade_name || state.company?.name || "Mi negocio", 'id="tax-cfg-trade" required maxlength="120"')}
      ${field("Código de distrito (Ubigeo INEI)", "ubigeo", "text", tc.ubigeo || "150113", 'id="tax-cfg-ubigeo" maxlength="6"')}
      <label class="field full"><span>Dirección fiscal registrada</span><input name="fiscal_address" id="tax-cfg-addr" value="${esc(tc.fiscal_address || state.company?.address || "Lima, Perú")}" required maxlength="240"></label>
      <label class="field full"><span>Afectación de IGV</span><select name="tax_mode"><option value="igv18" ${tc.tax_mode !== "exonerated" ? "selected" : ""}>Operación Gravada · Con IGV 18% incluido en precios (Catálogo 07 cód. 10)</option><option value="exonerated" ${tc.tax_mode === "exonerated" ? "selected" : ""}>Operación Exonerada de IGV · 0% (Amazonía / Régimen exonerado cód. 20)</option></select></label>
      <label class="check-field field full"><input name="auto_send_sunat" type="checkbox" ${tc.auto_send_sunat !== false ? "checked" : ""}> Transmitir automáticamente cada Boleta o Factura directo al Web Service de SUNAT al cobrar</label>
    </div>
    <details class="sunat-optional-pse">
      <summary>Opcional secundario: Enlace PSE externo (déjalo vacío para mantener Conexión Directa Propia a SUNAT)</summary>
      <div class="form-grid" style="margin-top:10px">
        ${field("Enlace proveedor PSE / OSE (vacío = 100% Directo SUNAT)", "pse_url", "url", tc.pse_url || "", 'id="tax-cfg-pse" maxlength="300" placeholder="Dejar vacío para conexión directa a SUNAT"')}
      </div>
    </details>`,
    "Guardar configuración SUNAT",
    (v) =>
      saved("tax-config", {
        ...v,
        auto_send_sunat: v.auto_send_sunat === "on",
      }),
  );
  const fillDev = $("#btn-tax-fill-dev");
  if (fillDev) {
    fillDev.onclick = () => {
      $("#tax-cfg-env").value = "test";
      $("#tax-cfg-ruc").value = SUNAT_DEV_DEFAULTS.ruc;
      $("#tax-cfg-legal").value = SUNAT_DEV_DEFAULTS.legal_name;
      $("#tax-cfg-trade").value = SUNAT_DEV_DEFAULTS.trade_name;
      $("#tax-cfg-ubigeo").value = SUNAT_DEV_DEFAULTS.ubigeo;
      $("#tax-cfg-addr").value = SUNAT_DEV_DEFAULTS.address;
      const pseInp = $("#tax-cfg-pse");
      if (pseInp) pseInp.value = "";
      toast("Valores oficiales de prueba SUNAT cargados. Pulsa Guardar si deseas aplicarlos.");
    };
  }
}
function testLookupModal(defaultType = "DNI") {
  const isRuc = defaultType === "RUC";
  modal(
    `Probar búsqueda de ${isRuc ? "RUC (SUNAT)" : "DNI (RENIEC)"}`,
    `<p>Comprueba cómo se completan los datos automáticamente. ${isRuc ? "RUCs de prueba listos: <strong>20000000001</strong>, <strong>20100070970</strong>, <strong>20508565934</strong> o <strong>20601234565</strong>." : "DNIs de prueba listos: <strong>45678901</strong>, <strong>72345678</strong>, <strong>10000001</strong> o <strong>40000001</strong>."}</p><div class="form-grid"><label class="field"><span>Tipo de documento</span><select id="test-lookup-type"><option value="DNI" ${!isRuc ? "selected" : ""}>DNI (8 dígitos)</option><option value="RUC" ${isRuc ? "selected" : ""}>RUC (11 dígitos)</option></select></label><div class="field"><span>Número a consultar</span><div class="lookup-inline"><input id="test-lookup-num" value="${isRuc ? "20100070970" : "45678901"}" maxlength="15"><button type="button" class="button primary" id="btn-run-test-lookup">Consultar</button></div></div></div><div id="test-lookup-result" class="sunat-cpe-box" style="margin-top:16px">Pulsa <strong>Consultar</strong> para ver la respuesta.</div>`,
  );
  $("#test-lookup-type").onchange = (e) => {
    $("#test-lookup-num").value = e.target.value === "RUC" ? "20100070970" : "45678901";
  };
  $("#btn-run-test-lookup").onclick = async () => {
    const out = $("#test-lookup-result");
    const btnRun = $("#btn-run-test-lookup");
    btnRun.disabled = true;
    out.textContent = "Consultando…";
    try {
      const r = await api("lookup/identity", {
        doc_type: $("#test-lookup-type").value,
        number: $("#test-lookup-num").value.trim(),
      });
      out.innerHTML = `<span class="badge stock-green">Consulta exitosa</span><br><strong>Nombre / Razón Social:</strong> ${esc(r.name)}<br><strong>Documento:</strong> ${r.doc_type === "6" ? "RUC" : "DNI"} ${esc(r.number)}<br>${r.address ? `<strong>Dirección Fiscal:</strong> ${esc(r.address)}<br>` : ""}${r.state ? `<strong>Estado:</strong> ${esc(r.state)} · ${esc(r.condition)}<br>` : ""}<strong>Origen:</strong> <code>${esc(r.source)}</code>`;
    } catch (e) {
      out.innerHTML = `<span class="badge red">Error de validación</span><br>${esc(e.message)}`;
    } finally {
      btnRun.disabled = false;
    }
  };
}
function downloadXmlBlob(fileName, content) {
  if (!content) return toast("El contenido XML no está disponible.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "application/xml;charset=utf-8" }));
  a.download = fileName || "comprobante-sunat.xml";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function testSunatModal(initialDocType = "both") {
  const tc = state.taxConfig || {};
  const storeRuc = tc.ruc && tc.ruc !== SUNAT_DEV_DEFAULTS.ruc ? tc.ruc : "";
  modal(
    "Consola Directa SUNAT · Prueba Oficial para Desarrolladores",
    `<p>Conecta <strong>en tiempo real y sin intermediarios</strong> contra el Web Service SOAP oficial de SUNAT (<code>${esc(SUNAT_DEV_DEFAULTS.endpoint_beta)}</code>). Genera el XML UBL 2.1, lo firma con RSA-SHA256, envía el ZIP y valida el CDR oficial <strong>sin tocar tu stock ni crear ventas reales</strong>.</p>
    <div class="sunat-dev-preset-bar">
      <div>
        <strong>Credenciales preestablecidas por SUNAT para desarrolladores</strong>
        <span>RUC <code>20000000001</code> · Usuario SOL <code>MODDATOS</code> · Clave <code>MODDATOS</code> · Firma X.509 RSA-2048 propia</span>
      </div>
      <div class="sunat-preset-btns">
        <button type="button" class="button small" id="btn-sunat-preset-official">RUC Oficial 20000000001</button>
        ${storeRuc ? `<button type="button" class="button small" id="btn-sunat-preset-store">Usar mi RUC (${esc(storeRuc)})</button>` : ""}
      </div>
    </div>
    <div class="form-grid">
      <label class="field full">
        <span>Comprobante(s) a transmitir directo a SUNAT</span>
        <select id="test-sunat-doctype">
          <option value="both" ${initialDocType === "both" ? "selected" : ""}>Probar ambos en vivo: Factura Electrónica (F001) + Boleta Electrónica (B001)</option>
          <option value="01" ${initialDocType === "01" ? "selected" : ""}>Factura Electrónica (01 · Serie F001)</option>
          <option value="03" ${initialDocType === "03" ? "selected" : ""}>Boleta de Venta Electrónica (03 · Serie B001)</option>
        </select>
      </label>
      <label class="field">
        <span>RUC Emisor de prueba</span>
        <input id="test-sunat-ruc" type="text" maxlength="11" value="${esc(SUNAT_DEV_DEFAULTS.ruc)}">
      </label>
      <label class="field">
        <span>Usuario SOL Beta</span>
        <input id="test-sunat-user" type="text" maxlength="40" value="${esc(SUNAT_DEV_DEFAULTS.sol_user)}">
      </label>
      <label class="field">
        <span>Clave SOL Beta</span>
        <input id="test-sunat-pass" type="text" maxlength="40" value="${esc(SUNAT_DEV_DEFAULTS.sol_password)}">
      </label>
      <label class="field">
        <span>Importe de prueba (S/ con IGV)</span>
        <input id="test-sunat-amount" type="number" min="1" max="50000" step="0.01" value="118.00">
      </label>
      <label class="field" id="test-sunat-custdoc-wrap">
        <span>Documento receptor</span>
        <input id="test-sunat-custdoc" type="text" maxlength="11" value="${esc(SUNAT_DEV_DEFAULTS.sample_factura_ruc)}">
      </label>
      <label class="field" id="test-sunat-custname-wrap">
        <span>Nombre / Razón Social receptor</span>
        <input id="test-sunat-custname" type="text" maxlength="140" value="${esc(SUNAT_DEV_DEFAULTS.sample_factura_name)}">
      </label>
    </div>
    <div class="actions" style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
      <button type="button" class="button primary" id="btn-run-sunat-test">${icon("rocket", 14)} Enviar directo a SUNAT ahora</button>
    </div>
    <div id="test-sunat-result" class="sunat-cpe-box" style="margin-top:16px">Listo para transmitir UBL 2.1 firmado directamente a <code>${esc(SUNAT_DEV_DEFAULTS.endpoint_beta)}</code> (0 terceros).</div>`,
  );

  const docSel = $("#test-sunat-doctype");
  const syncRecipient = () => {
    const dt = docSel?.value || "both";
    const docWrap = $("#test-sunat-custdoc-wrap");
    const nameWrap = $("#test-sunat-custname-wrap");
    if (dt === "both") {
      if (docWrap) docWrap.style.display = "none";
      if (nameWrap) nameWrap.style.display = "none";
      return;
    }
    if (docWrap) docWrap.style.display = "";
    if (nameWrap) nameWrap.style.display = "";
    $("#test-sunat-custdoc").value = dt === "01" ? SUNAT_DEV_DEFAULTS.sample_factura_ruc : SUNAT_DEV_DEFAULTS.sample_boleta_dni;
    $("#test-sunat-custname").value = dt === "01" ? SUNAT_DEV_DEFAULTS.sample_factura_name : SUNAT_DEV_DEFAULTS.sample_boleta_name;
  };
  if (docSel) docSel.onchange = syncRecipient;
  syncRecipient();

  const btnOfficial = $("#btn-sunat-preset-official");
  if (btnOfficial) {
    btnOfficial.onclick = () => {
      $("#test-sunat-ruc").value = SUNAT_DEV_DEFAULTS.ruc;
      $("#test-sunat-user").value = SUNAT_DEV_DEFAULTS.sol_user;
      $("#test-sunat-pass").value = SUNAT_DEV_DEFAULTS.sol_password;
      toast("RUC oficial 20000000001 restablecido");
    };
  }
  const btnStore = $("#btn-sunat-preset-store");
  if (btnStore && storeRuc) {
    btnStore.onclick = () => {
      $("#test-sunat-ruc").value = storeRuc;
      $("#test-sunat-user").value = SUNAT_DEV_DEFAULTS.sol_user;
      $("#test-sunat-pass").value = SUNAT_DEV_DEFAULTS.sol_password;
      toast(`Probando en SUNAT Beta con tu RUC ${storeRuc} + MODDATOS`);
    };
  }

  let latestProbeItems = [];
  const out = $("#test-sunat-result");
  out.addEventListener("click", (ev) => {
    const dlBtn = ev.target.closest("[data-probe-dl]");
    if (!dlBtn) return;
    const idx = Number(dlBtn.dataset.probeIdx || 0);
    const kind = dlBtn.dataset.probeDl;
    const item = latestProbeItems[idx];
    if (!item) return;
    if (kind === "xml") downloadXmlBlob(item.file_name || "ubl-firmado.xml", item.xml_signed);
    if (kind === "cdr") downloadXmlBlob(item.cdr_file_name || "R-cdr-sunat.xml", item.cdr_xml);
  });

  const runProbe = async () => {
    const btnRun = $("#btn-run-sunat-test");
    if (!btnRun) return;
    btnRun.disabled = true;
    out.textContent = "Firmando UBL 2.1 con RSA-SHA256 y transmitiendo directo al Web Service SOAP de SUNAT…";
    try {
      const dt = docSel?.value || "both";
      const totalCents = Math.max(100, Math.round((Number($("#test-sunat-amount")?.value) || 118) * 100));
      let r;
      if (!state.remote) {
        r = {
          ok: true,
          batch: dt === "both",
          results: (dt === "both" ? ["01", "03"] : [dt]).map((codeType, idx) => ({
            ok: true,
            status: "accepted",
            code: "0",
            doc_label: codeType === "01" ? "Factura Electrónica (01)" : "Boleta de Venta Electrónica (03)",
            description: `Simulación local: ${codeType === "01" ? "La Factura numero F001-1" : "La Boleta numero B001-1"}, ha sido aceptada`,
            number_formatted: `${codeType === "01" ? "F001" : "B001"}-0000000${idx + 1}`,
            total_cents: totalCents,
            latency_ms: 15,
            ruc_prueba: $("#test-sunat-ruc")?.value.trim() || SUNAT_DEV_DEFAULTS.ruc,
            usuario_sol: `${$("#test-sunat-ruc")?.value.trim() || SUNAT_DEV_DEFAULTS.ruc}MODDATOS`,
            digest_value: "LOCAL-SIMULATION-SHA256=",
            endpoint: SUNAT_DEV_DEFAULTS.endpoint_beta,
            xml_signed: "",
            cdr_xml: "",
          })),
        };
      } else {
        r = await api("integrations/test-sunat", {
          doc_type: dt,
          ruc: $("#test-sunat-ruc")?.value.trim() || SUNAT_DEV_DEFAULTS.ruc,
          sol_user: $("#test-sunat-user")?.value.trim() || SUNAT_DEV_DEFAULTS.sol_user,
          sol_password: $("#test-sunat-pass")?.value.trim() || SUNAT_DEV_DEFAULTS.sol_password,
          total_cents: totalCents,
          ...(dt !== "both"
            ? {
                customer_doc_number: $("#test-sunat-custdoc")?.value.trim() || "",
                customer_name: $("#test-sunat-custname")?.value.trim() || "",
              }
            : {}),
        });
      }
      latestProbeItems = Array.isArray(r.results) && r.results.length ? r.results : [r];
      out.innerHTML = latestProbeItems
        .map(
          (item, idx) => `
          <div class="sunat-probe-card">
            <div class="sunat-probe-head">
              <span class="badge ${item.status === "accepted" ? "stock-green" : "orange"}">${item.status === "accepted" ? `ACEPTADO DIRECTO POR SUNAT · CDR ${esc(item.code)}` : `Estado: ${esc(item.status)} (${esc(item.code)})`}</span>
              <span class="subtle">${esc(item.latency_ms || 0)} ms · Sin PSE</span>
            </div>
            <div><strong>${esc(item.doc_label || "Comprobante")}:</strong> ${esc(item.number_formatted)} · Total S/ ${(Number(item.total_cents || 0) / 100).toFixed(2)}</div>
            <div><strong>Respuesta oficial SUNAT:</strong> ${esc(item.description)}</div>
            <div><strong>Emisor / SOL:</strong> <code>${esc(item.ruc_prueba)}</code> · <code>${esc(item.usuario_sol)}</code></div>
            <div><strong>Resumen Firma (DigestValue):</strong> <code>${esc(item.digest_value || "—")}</code></div>
            <div><strong>Endpoint SOAP:</strong> <code>${esc(item.endpoint)}</code></div>
            ${item.xml_signed || item.cdr_xml ? `
            <div class="sunat-probe-downloads">
              ${item.xml_signed ? `<button type="button" class="button small" data-probe-dl="xml" data-probe-idx="${idx}">${icon("down", 13)} Descargar XML UBL 2.1 firmado</button>` : ""}
              ${item.cdr_xml ? `<button type="button" class="button small" data-probe-dl="cdr" data-probe-idx="${idx}">${icon("down", 13)} Descargar CDR oficial SUNAT</button>` : ""}
            </div>` : ""}
          </div>`,
        )
        .join("");
    } catch (e) {
      out.innerHTML = `<span class="badge red">Error de validación o red</span><br>${esc(e.message)}`;
    } finally {
      btnRun.disabled = false;
    }
  };
  $("#btn-run-sunat-test").onclick = runProbe;
  if (initialDocType === "both_autorun") {
    docSel.value = "both";
    syncRecipient();
    runProbe();
  }
}

function culqiConfigModal(presetMethod = null) {
  const cur = state.integrations?.culqi || {};
  const curMethod = presetMethod || cur.method || (cur.connected ? "checkout_api" : "none");
  const isOwner = !state.remote || state.user.role === "owner";

  modal(
    "Configurar forma de cobro con Culqi",
    `<p>Elige cómo prefieres cobrar. No necesitas usar programación si eliges <strong>Link de pago</strong> o <strong>POS físico</strong>.</p>
    <div class="video-inline-strip" aria-label="Videotutoriales oficiales de Culqi">
      <span class="video-inline-label">${icon("video", 14)} Tutoriales oficiales Culqi:</span>
      <button type="button" class="button small" data-video-tutorial="culqi_link_panel">${icon("play", 11)} Crear Link en CulqiPanel</button>
      <button type="button" class="button small" data-video-tutorial="culqi_link_app">${icon("play", 11)} Crear Link desde CulqiApp</button>
    </div>
    <div class="form-grid">
      <label class="field full">
        <span>¿Cómo quieres cobrar con Culqi?</span>
        <select name="method" id="culqi-method-select">
          <option value="culqilink" ${curMethod === "culqilink" ? "selected" : ""}>Link de pago CulqiLink (sin llaves API · recomendado si quieres simplicidad)</option>
          <option value="pos_culqifull" ${curMethod === "pos_culqifull" ? "selected" : ""}>POS físico en tienda (CulqiFull) + WhatsApp en web</option>
          <option value="checkout_api" ${curMethod === "checkout_api" ? "selected" : ""}>Pasarela dentro de la página web (Checkout + API v2)</option>
          <option value="none" ${curMethod === "none" ? "selected" : ""}>Solo coordinación por WhatsApp (desactivado)</option>
        </select>
      </label>
      <label class="field full" id="culqi-link-field">
        <span>Enlace de cobro CulqiLink (https://...)</span>
        <input name="payment_link" id="culqi-payment-link" type="url" maxlength="400" value="${esc(cur.payment_link || "")}" placeholder="https://culqilink.com/tu-comercio">
        <small>Créalo en tu CulqiApp o CulqiPanel. Acepta Visa, Mastercard, Yape, Plin y PagoEfectivo.</small>
      </label>
      <label class="field full" id="culqi-pos-field">
        <span>Nombre de tu terminal POS (opcional)</span>
        <input name="terminal_label" type="text" maxlength="80" value="${esc(cur.terminal_label || "POS CulqiFull en tienda")}" placeholder="Ej. POS Culqi Caja 1">
      </label>
      <label class="field full" id="culqi-env-field">
        <span>Ambiente de pasarela web</span>
        <select name="environment">
          <option value="test" ${cur.environment !== "live" ? "selected" : ""}>Modo Pruebas (integ-panel.culqi.com)</option>
          <option value="live" ${cur.environment === "live" ? "selected" : ""}>Tienda real (en vivo)</option>
        </select>
      </label>
    </div>
    <p class="subtle" id="culqi-api-role-note">
      ${isOwner
        ? 'Para Pasarela web API necesitarás pegar tus llaves <code>pk_</code> y <code>sk_</code> en el botón «Llaves API (pk_ / sk_)».'
        : 'Las llaves privadas (sk_) solo puede guardarlas el propietario desde su cuenta, pero sí puedes probar la conexión o usar Link de pago / POS físico.'}
    </p>`,
    "Guardar forma de cobro",
    (v) =>
      saved("integrations/culqi-config", {
        method: v.method,
        environment: v.environment || "test",
        payment_link: v.payment_link || "",
        terminal_label: v.terminal_label || "",
      }),
  );

  const sel = $("#culqi-method-select");
  const syncFields = () => {
    const m = sel?.value || "none";
    const linkBox = $("#culqi-link-field");
    const posBox = $("#culqi-pos-field");
    const envBox = $("#culqi-env-field");
    const noteBox = $("#culqi-api-role-note");
    if (linkBox) linkBox.style.display = m === "culqilink" ? "" : "none";
    if (posBox) posBox.style.display = m === "pos_culqifull" ? "" : "none";
    if (envBox) envBox.style.display = m === "checkout_api" ? "" : "none";
    if (noteBox) noteBox.style.display = m === "checkout_api" ? "" : "none";
  };
  if (sel) sel.onchange = syncFields;
  syncFields();
}

function testCulqiModal() {
  const cur = state.integrations?.culqi || {};
  const defaultTarget = cur.method === "culqilink" ? "culqilink" : cur.method === "pos_culqifull" ? "pos_culqifull" : "api";
  modal(
    "Probar conexión con Culqi",
    `<p>Comprueba en vivo que Culqi responde o valida tu Link de pago <strong>sin realizar ningún cobro real</strong>.</p>
    <div class="form-grid">
      <label class="field">
        <span>Qué deseas probar</span>
        <select id="test-culqi-target">
          <option value="api" ${defaultTarget === "api" ? "selected" : ""}>API oficial Culqi (api.culqi.com/v2)</option>
          <option value="culqilink" ${defaultTarget === "culqilink" ? "selected" : ""}>Enlace CulqiLink (sin llaves API)</option>
          <option value="pos_culqifull" ${defaultTarget === "pos_culqifull" ? "selected" : ""}>POS físico en tienda (CulqiFull)</option>
        </select>
      </label>
      <label class="field" id="test-culqi-env-wrap">
        <span>Ambiente API</span>
        <select id="test-culqi-env">
          <option value="test" ${cur.environment !== "live" ? "selected" : ""}>Modo Pruebas (sk_test_)</option>
          <option value="live" ${cur.environment === "live" ? "selected" : ""}>Tienda real (sk_live_)</option>
        </select>
      </label>
      <label class="field full" id="test-culqi-sk-wrap">
        <span>Llave secreta para esta prueba (opcional — no se guarda)</span>
        <input id="test-culqi-sk" type="password" autocomplete="off" maxlength="200" placeholder="${cur.has_active_keys ? "Deja vacío para probar las llaves ya guardadas por el propietario" : "Opcional: pega tu sk_test_... de integ-panel.culqi.com (si queda vacío verifica enlace con Culqi)"}">
        <small>A diferencia de SUNAT Beta, Culqi no entrega llaves globales genéricas; cada tienda obtiene gratis sus llaves de prueba en <a href="https://integ-panel.culqi.com" target="_blank" rel="noopener noreferrer">integ-panel.culqi.com ↗</a>.</small>
      </label>
      <label class="field full" id="test-culqi-link-wrap">
        <span>Enlace CulqiLink a verificar</span>
        <input id="test-culqi-link" type="url" maxlength="400" value="${esc(cur.payment_link || "")}" placeholder="https://culqilink.com/tu-comercio">
      </label>
    </div>
    <div class="actions" style="margin-top:14px">
      <button type="button" class="button primary" id="btn-run-culqi-test">Probar ahora</button>
    </div>
    <div id="test-culqi-result" class="sunat-cpe-box" style="margin-top:16px">Listo para verificar conexión con Culqi sin mover dinero.</div>`,
  );

  const targetSel = $("#test-culqi-target");
  const syncTestUi = () => {
    const t = targetSel?.value || "api";
    const envWrap = $("#test-culqi-env-wrap");
    const skWrap = $("#test-culqi-sk-wrap");
    const linkWrap = $("#test-culqi-link-wrap");
    if (envWrap) envWrap.style.display = t === "api" ? "" : "none";
    if (skWrap) skWrap.style.display = t === "api" ? "" : "none";
    if (linkWrap) linkWrap.style.display = t === "culqilink" ? "" : "none";
  };
  if (targetSel) targetSel.onchange = syncTestUi;
  syncTestUi();

  $("#btn-run-culqi-test").onclick = async () => {
    const out = $("#test-culqi-result");
    const btnRun = $("#btn-run-culqi-test");
    btnRun.disabled = true;
    out.textContent = "Conectando con Culqi…";
    try {
      const target = targetSel?.value || "api";
      const r = await api("integrations/test-culqi", {
        target,
        environment: $("#test-culqi-env")?.value || "test",
        test_secret_key: $("#test-culqi-sk")?.value.trim() || "",
        payment_link: $("#test-culqi-link")?.value.trim() || "",
      });
      const badgeClass = r.ok ? "stock-green" : r.reached_culqi ? "orange" : "red";
      const badgeLabel = r.ok
        ? "CONEXIÓN VERIFICADA"
        : r.requires_merchant_keys
          ? "SERVIDOR CULQI ACTIVO · FALTAN TUS LLAVES"
          : r.reached_culqi
            ? `CULQI RESPONDIÓ (HTTP ${esc(r.http_status || "")})`
            : "NO SE PUDO VERIFICAR";
      out.innerHTML = `<span class="badge ${badgeClass}">${badgeLabel}</span><br><strong>Resultado:</strong> ${esc(r.summary || "")}${r.endpoint ? `<br><strong>Servidor probado:</strong> <code>${esc(r.endpoint)}</code>` : ""}${r.link ? `<br><strong>Enlace verificado:</strong> <code>${esc(r.link)}</code>` : ""}${r.http_status ? `<br><strong>Respuesta HTTP:</strong> ${esc(r.http_status)}${r.culqi_type ? ` (${esc(r.culqi_type)})` : ""}` : ""}${r.key_prefix ? `<br><strong>Llave probada:</strong> <code>${esc(r.key_prefix)}</code>` : ""}`;
    } catch (e) {
      out.innerHTML = `<span class="badge red">Error</span><br>${esc(e.message)}`;
    } finally {
      btnRun.disabled = false;
    }
  };
}
function exportCSV() {
  const inventory = state.route === "inventory";
  const rows = inventory
    ? [
        [
          "Código",
          "Ficha",
          "Producto",
          "Categoría",
          "Precio S/",
          "Stock físico",
          "Reservado",
          "Disponible",
        ],
        ...filtered().map((p) => [
          p.sku,
          p.catalog_id,
          p.name,
          p.category,
          p.price_cents / 100,
          p.on_hand ?? "Por contar",
          p.reserved,
          p.available ?? "Por contar",
        ]),
      ]
    : [
        [
          "Venta",
          "Comprobante",
          "Cliente",
          "DNI/RUC",
          "Fecha Lima",
          "Canal",
          "Medio",
          "Unidades",
          "Subtotal S/",
          "IGV S/",
          "Total S/",
          "Estado SUNAT",
        ],
        ...state.sales.map((s) => [
          s.id,
          s.number_formatted || "NV",
          s.customer,
          s.customer_doc_number || "",
          date(s.paid_at),
          s.channel,
          s.method,
          s.units,
          (s.subtotal_cents ?? Math.round(s.total_cents / 1.18)) / 100,
          (s.igv_cents ?? s.total_cents - Math.round(s.total_cents / 1.18)) / 100,
          s.total_cents / 100,
          s.sunat_status || s.state,
        ]),
      ];
  const safe = (v) => {
    let t = String(v);
    if (typeof v !== "number" && /^[=+@-]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = `flexqr-${inventory ? "inventario" : "ventas"}-${state.mode}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Archivo CSV exportado");
}
async function switchMode(mode) {
  if (state.cart.size) {
    modal(
      "Cambiar espacio",
      "<p>Al cambiar de espacio se vaciará la venta actual sin registrar un pago.</p>",
      "Cambiar",
      async () => {
        state.cart.clear();
        state.requestId = null;
        closeModal();
        await performMode(mode);
      },
    );
    return;
  }
  await performMode(mode);
}
async function switchLocation(id) {
  const change=async()=>{
    state.cart.clear();
    state.requestId=null;
    state.activeLocationId=id;
    state.pendingLocationId=null;
    localStorage.setItem("flexqr-location",id);
    closeModal();
    renderLoadingSkeleton("Cambiando de sede…");
    await load();
    shell();
    toast("Sede activa: "+(state.locations.find(l=>l.id===id)?.name||"actualizada"));
  };
  if(state.cart.size){
    state.pendingLocationId=id;
    modal("Cambiar sede","<p>La venta en curso se vaciará para evitar registrar el stock en una sede distinta.</p>","Cambiar sede",change);
    return;
  }
  await change();
}
async function performMode(mode) {
  state.mode = mode;
  localStorage.setItem("flexqr-mode", mode);
  renderLoadingSkeleton("Cargando espacio…");
  await load();
  shell();
  toast(
    mode === "demo"
      ? "Demostración activa · Datos separados"
      : "Catálogo real activo",
  );
}
if (typeof window !== "undefined" && typeof document !== "undefined") {
document.addEventListener("click", async (e) => {
  const el = e.target.closest("button,a");
  if (!el) return;
  try {
    if (el.dataset.gallery) {
      const p = state.products.find((p) => p.sku === el.dataset.gallery);
      const rawImages = await api(
        "products/images?sku=" + encodeURIComponent(p.sku),
      );
      const normGalleryKey = (u) => {
        const v = String(u || "").trim();
        if (v.startsWith("https://xilianaboutique.comunidadfortaleza.com/")) {
          return v
            .slice("https://xilianaboutique.comunidadfortaleza.com/".length)
            .replace(/^\/+/, "");
        }
        if (v.startsWith("/public/media/")) {
          return "uploads/" + v.slice("/public/media/".length);
        }
        return v.replace(/^\/+/, "");
      };
      const images =
        Array.isArray(rawImages) && rawImages.length
          ? rawImages.map((img) => ({ ...img, inDb: true }))
          : p?.image
            ? [{ url: p.image, position: 0, inDb: false }]
            : [];
      if (p?.image && images.length > 1) {
        const coverKey = normGalleryKey(p.image);
        const coverIdx = images.findIndex((img) => normGalleryKey(img.url) === coverKey);
        if (coverIdx > 0) {
          const [cov] = images.splice(coverIdx, 1);
          images.unshift(cov);
        }
      }
      state.gallerySku = p.sku;
      state.galleryImages = images.map((image) => ({
        ...image,
        displayUrl: galleryImageUrl(image.url),
      }));
      const canRemove =
        state.remote && ["owner", "inventory", "support"].includes(state.user.role);
      modal(
        p.name,
        state.galleryImages.length
          ? `<div class="product-gallery">${state.galleryImages.map((image, i) => `<figure class="gallery-photo"><img src="${esc(image.displayUrl)}" alt="${esc(p.name)} · Foto ${i + 1}"><figcaption><span>${i === 0 ? "Foto 1 (Portada)" : `Foto ${i + 1}`}</span>${canRemove && image.inDb !== false ? `<button class="button small danger-outline" data-photo-delete="${i}">Eliminar foto</button>` : ""}</figcaption></figure>`).join("")}</div>`
          : "<p>Este producto todavía no tiene fotografías.</p>",
      );
      return;
    }
    if (el.dataset.nav) {
      e.preventDefault();
      nav(el.dataset.nav);
      return;
    }
    if (el.dataset.archive) {
      archiveModal(el.dataset.archive);
      return;
    }
    if (el.dataset.publication) {
      publicationModal(el.dataset.publication);
      return;
    }
    if (el.dataset.count) {
      countModal(el.dataset.count);
      return;
    }
    if (el.dataset.transfer) {
      transferModal(el.dataset.transfer);
      return;
    }
    if (el.dataset.productEdit) {
      unifiedProductModal(el.dataset.productEdit);
      return;
    }
    if (el.dataset.cost) { unifiedProductModal(el.dataset.cost); return; }
    if (el.dataset.supplierEdit) { supplierModal(el.dataset.supplierEdit); return; }
    if (el.dataset.purchaseSupplier) { purchaseModal(el.dataset.purchaseSupplier); return; }
    if (el.dataset.purchasePay) { purchasePayModal(el.dataset.purchasePay); return; }
    if (el.dataset.purchaseQr) {
      const pu = (state.purchases || []).find((x) => x.id === el.dataset.purchaseQr);
      if (pu?.lines?.length) {
        qrLabelsModal(pu.lines.map((l) => ({ sku: l.sku, name: l.name || l.sku, size: l.size || "", color: l.color || "", price_cents: l.price_cents || 0, copies: l.quantity })));
      }
      return;
    }
    if (el.dataset.qrSingle) {
      const p = state.products.find((x) => x.sku === el.dataset.qrSingle);
      if (p) qrLabelsModal([{ sku: p.sku, name: p.name, size: p.size || "", color: p.color || "", price_cents: p.price_cents, copies: Math.max(1, Math.min(6, p.available || 1)) }]);
      return;
    }
    if (el.dataset.creditNote) { creditNoteModal(el.dataset.creditNote); return; }
    if (el.dataset.custWaPrompt) {
      const c = (state.customers || []).find((x) => x.id === el.dataset.custWaPrompt);
      if (c) {
        modal(
          `Enviar WhatsApp a ${c.name}`,
          `<p>Este cliente aún no tiene número guardado. Escribe su celular para abrir WhatsApp directamente:</p>
          <div class="form-grid">${field("Celular WhatsApp", "wa_num", "tel", "", 'required maxlength="20" placeholder="Ej. 999888777"')}</div>`,
          "Abrir WhatsApp",
          async (v) => {
            const ph = normalizePePhone(v.wa_num);
            if (!ph) throw Error("Ingresa un número válido.");
            window.open(`https://wa.me/${ph}?text=${encodeURIComponent(`Hola ${c.name}, te saludamos de ${state.company?.name || "nuestra tienda"}.`)}`, "_blank", "noopener");
            closeModal(true);
          },
        );
      }
      return;
    }
    if (el.dataset.locationEdit) { locationModal(el.dataset.locationEdit); return; }
    if (el.dataset.photoDelete !== undefined) {
      const image=state.galleryImages?.[Number(el.dataset.photoDelete)],p=state.products.find(x=>x.sku===state.gallerySku);
      if(!image||!p) return;
      modal("Eliminar fotografía",`<div class="notice risk"><strong>Confirma la eliminación</strong><p>Se retirará esta foto de la galería de Stock Manager. Si pertenece al catálogo público, el archivo original de la web se conservará.</p></div><div class="photo-delete-preview"><img src="${esc(image.displayUrl)}" alt="Foto que se eliminará"></div>`,"Eliminar foto",()=>saved("products/images/delete",{sku:p.sku,position:Number(el.dataset.photoDelete),version:p.version}));
      return;
    }
    if (el.dataset.receipt) {
      receipt(state.sales.find((s) => s.id === el.dataset.receipt));
      return;
    }
    if (el.dataset.cashReport) {
      await cashZReportModal(el.dataset.cashReport);
      return;
    }
    if (el.dataset.retryInvoice) {
      el.disabled = true;
      toast("Reenviando comprobante a SUNAT…");
      const updated = await api("invoices/retry", { order_id: el.dataset.retryInvoice });
      await load();
      shell();
      receipt(updated);
      toast(updated.sunat_status === "accepted" ? `Comprobante ${updated.number_formatted} aceptado por SUNAT` : "Respuesta recibida de SUNAT");
      return;
    }
    if (el.dataset.add) {
      addToCart(el.dataset.add);
      return;
    }
    if (el.dataset.qty) {
      const sku = el.dataset.qty,
        q = state.cart.get(sku) + Number(el.dataset.delta),
        p = state.products.find((p) => p.sku === sku);
      if (q > p.available) return toast("No hay más unidades disponibles");
      q ? state.cart.set(sku, q) : state.cart.delete(sku);
      state.requestId = null;
      if (!patchPosCart()) renderContent();
      return;
    }
    if (el.dataset.status) {
      const previousPill = $(".t-tabs-pill");
      const previousWidth = previousPill?.style.width;
      const previousTransform = previousPill?.style.transform;
      state.status = el.dataset.status;
      state.page = 1;
      renderContent(true);
      const pill = $(".t-tabs-pill");
      pill.style.transition = "none";
      pill.style.width = previousWidth;
      pill.style.transform = previousTransform;
      // Pintar el origen medido antes de activar la transición del snippet.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          pill.style.transition = "";
          positionPill();
        }),
      );
      $(`[data-status="${state.status}"]`)?.focus();
      return;
    }
    if (el.dataset.companySwitch) {
      await switchCompanyById(el.dataset.companySwitch);
      return;
    }
    if (el.dataset.companyEdit) {
      companyModal(el.dataset.companyEdit);
      return;
    }
    if (el.dataset.userEdit) {
      userModal(el.dataset.userEdit);
      return;
    }
    if (el.dataset.auditDetail) {
      const row = state.audit.find((r) => r.id === el.dataset.auditDetail);
      modal(
        "Detalle del cambio",
        `<p><strong>${esc(row.actor_email)}</strong><br>${esc(row.action)} · ${date(row.created_at)}</p><p>Registro: ${esc(row.target_id)}</p><h3>Antes</h3><pre class="audit-json">${esc(JSON.stringify(row.before_json ? JSON.parse(row.before_json) : null, null, 2))}</pre><h3>Después</h3><pre class="audit-json">${esc(JSON.stringify(row.after_json ? JSON.parse(row.after_json) : null, null, 2))}</pre>`,
      );
      return;
    }
    if (el.dataset.videoTutorial) {
      videoTutorialModal(el.dataset.videoTutorial);
      return;
    }
    if (el.dataset.colorFilter !== undefined) {
      state.colorFilter = el.dataset.colorFilter;
      state.page = 1;
      renderContent(true);
      return;
    }
    if (el.dataset.setIndustry) {
      const chosenInd = el.dataset.setIndustry;
      const indMeta = COMPANY_INDUSTRIES.find((i) => i.id === chosenInd);
      if (state.remote) {
        if (state.user?.role !== "owner") {
          toast("Solo el propietario puede cambiar el rubro del negocio.");
          return;
        }
        el.disabled = true;
        try {
          await api("companies/update", {
            id: state.company.id,
            name: state.company.name,
            industry: chosenInd,
          });
          state.company.industry = chosenInd;
          const foundC = (state.companies || []).find((c) => c.id === state.company.id);
          if (foundC) foundC.industry = chosenInd;
          if (!industryUsesFashionSpecs(chosenInd)) state.colorFilter = "";
          renderContent();
          toast(`Rubro cambiado a «${indMeta?.label || chosenInd}» · Formulario adaptado`);
        } catch (err) {
          el.disabled = false;
          toast(err.message);
        }
      } else {
        try { localStorage.setItem("flexqr-local-industry", chosenInd); } catch {}
        state.company.industry = chosenInd;
        if (!industryUsesFashionSpecs(chosenInd)) state.colorFilter = "";
        renderContent();
        toast(`Rubro cambiado a «${indMeta?.label || chosenInd}» · Formulario adaptado`);
      }
      return;
    }
    const action = el.dataset.action;
    if (action === "company-switcher") {
      companySwitcherModal();
      return;
    }
    if (action === "company-new") {
      companyModal();
      return;
    }
    if (action === "open-onboarding") {
      closeModal(true);
      nav("onboarding");
      return;
    }
    if (action === "open-subscription") {
      subscriptionPlansModal();
      return;
    }
    if (action === "admin-refresh-saas") {
      await loadSaasOverview();
      toast("Cobros SaaS actualizados");
      return;
    }
    if (action === "admin-download-backup") {
      el.disabled = true;
      try {
        const res = await fetch("/api/admin/backup?save=1");
        if (!res.ok) throw Error("No se pudo generar el respaldo D1.");
        const blob = await res.blob();
        const urlObj = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = urlObj;
        a.download = `flexqr-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(urlObj), 4000);
        toast("Respaldo D1 descargado y guardado en R2");
      } finally {
        if (el.isConnected) el.disabled = false;
      }
      return;
    }
    if (el.dataset.saasPaid30) {
      const targetCid = el.dataset.saasPaid30;
      const row = (state.saasOverview?.companies || []).find((x) => x.company_id === targetCid);
      if (!row) return;
      el.disabled = true;
      try {
        const upd = await api("subscription/admin", {
          company_id: targetCid,
          plan_id: row.plan_id || "emprendedor",
          plan_status: "active",
          addon_whatsapp_ai: Boolean(row.addons?.whatsapp_ai),
          addon_extra_locations: Number(row.addons?.extra_locations || 0),
          addon_extra_companies: Number(row.addons?.extra_companies || 0),
          paid_days: 30,
          notes: row.notes || "Renovado +30 días desde Panel Maestro",
        });
        toast(upd.message || "+30 días aplicados");
        await loadSaasOverview();
      } finally {
        if (el.isConnected) el.disabled = false;
      }
      return;
    }
    if (el.dataset.lockedFeature) {
      lockedFeatureModal(el.dataset.lockedFeature);
      return;
    }
    if (action === "manage-users") nav("users");
    if (action === "blind-close") {
      blindCloseCashModal();
      return;
    }
    if (action === "credentials" || action === "guide-credentials") credentialModal(el.dataset.provider);
    if (action === "integration-guide") integrationGuide(el.dataset.provider);
    if (action === "user-new") userModal();
    if (action === "logout") {
      const r = await fetch("/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrf },
      });
      if (!r.ok) throw Error("No se pudo cerrar la sesión.");
      location.replace("/login");
      return;
    }
    if (action === "toggle-mobile-cart") {
      $("#pos-cart-aside")?.classList.toggle("is-open-mobile");
      return;
    }
    if (action === "pwa-install") {
      if (deferredInstallPrompt) {
        const promptEvent = deferredInstallPrompt;
        deferredInstallPrompt = null;
        promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === "accepted") {
          toast("¡Instalación iniciada!");
          const b = $("#btn-pwa-install");
          if (b) b.style.display = "none";
        }
      } else if (typeof Navigator.prototype?.install === "function") {
        try {
          await navigator.install();
          toast("¡Aplicación instalada!");
          const b = $("#btn-pwa-install");
          if (b) b.style.display = "none";
        } catch(err) {
          if (err.name !== "AbortError") toast("No se pudo iniciar la instalación: " + err.message);
        }
      } else {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isIOS) {
          modal(
            "Instalar en iPhone o iPad",
            `<div class="notice">
              <strong>Pasos para instalar como app en la pantalla de inicio:</strong>
              <ol style="margin: 10px 0 0 18px; padding: 0; line-height: 1.6;">
                <li>Toca el botón <strong>Compartir</strong> ${icon("down", 14)} en la barra inferior de Safari.</li>
                <li>Desplaza la lista y pulsa <strong>«Añadir a pantalla de inicio»</strong>.</li>
                <li>Pulsa <strong>«Añadir»</strong> arriba a la derecha para confirmar.</li>
              </ol>
            </div>`,
            "Entendido"
          );
        } else {
          toast("Abre el menú de tu navegador y selecciona 'Instalar aplicación' o 'Agregar a la pantalla principal'.");
        }
      }
      return;
    }
    if (action === "sort-name") {
      state.nameSort = state.nameSort === "asc" ? "desc" : "asc";
      state.page = 1;
      renderContent();
      $(".sort-product").focus();
    }
    if (action === "menu") {
      document.body.classList.toggle("menu-open");
      syncMenu();
    }
    if (action === "close") {
      if(state.pendingLocationId){$("#location-switch").value=state.activeLocationId;state.pendingLocationId=null;}
      closeModal();
    }
    if (action === "new-sale") nav("pos");
    if (action === "alerts") {
      internalNotificationsModal();
      return;
    }
    if (action === "business-geo-config") {
      businessGeoConfigModal(el.dataset.locationId || state.activeLocationId);
      return;
    }
    if (action === "real") await switchMode("real");
    if (action === "product") unifiedProductModal();
    if (action === "duplicates-audit") openDuplicatesAuditModal();
    if (action === "supplier-new") supplierModal();
    if (action === "purchase-new") purchaseModal();
    if (action === "qr-labels-modal") qrLabelsModal();
    if (action === "burst-count-modal") burstCountModal();
    if (action === "adjustment-modal") adjustmentModal();
    if (action === "kardex-modal") kardexModal();
    if (action === "location-new") locationModal();
    if (action === "photo-draft") photoDraftModal();
    if (action === "complete-draft") unifiedProductModal(null, state.drafts.find(d=>d.id===el.dataset.id));
    if (action === "customer") customerModal();
    if (action === "tax-config-modal") taxConfigModal();
    if (action === "test-lookup") testLookupModal(el.dataset.docType || "DNI");
    if (action === "test-sunat-beta") testSunatModal("both");
    if (action === "test-sunat-both") testSunatModal("both_autorun");
    if (action === "test-culqi") testCulqiModal();
    if (action === "culqi-config-modal") culqiConfigModal(el.dataset.culqiMethod || null);
    if (action === "culqi-copy-link") {
      const link = el.dataset.link || "";
      if (link && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        toast("Link de pago copiado");
      }
      return;
    }
    if (action === "toggle-blind-cash") {
      const cur = localStorage.getItem("flexqr-blind-cash") === "1";
      localStorage.setItem("flexqr-blind-cash", cur ? "0" : "1");
      renderContent();
      return;
    }
    if (action === "print-receipt") window.print();
    if (action?.startsWith("cash-")) cashModal(action.slice(5));
    if (action === "checkout") checkout();
    if (action === "toggle-payment-alerts") {
      await togglePaymentAlerts();
      return;
    }
    if (action === "toggle-payment-voice") {
      state.paymentVoiceEnabled = !state.paymentVoiceEnabled;
      try { localStorage.setItem("flexqr-yape-voice", state.paymentVoiceEnabled ? "1" : "0"); } catch {}
      renderContent(true);
      toast(state.paymentVoiceEnabled ? "Voz corta de pagos verídicos activada" : "Voz silenciada (solo alerta visual)");
      return;
    }
    if (action === "detect-gps-location") {
      detectEmployeeGpsLocation();
      return;
    }
    if (action === "payment-verifier-config") {
      paymentVerifierConfigModal();
      return;
    }
    if (el.dataset.claimPayment) {
      const pid = el.dataset.claimPayment;
      if (state.remote) {
        const res = await api("payment-alerts/claim", { id: pid, location_id: state.activeLocationId });
        toast(res.message || "Pago marcado como cobrado");
        await pollPaymentAlerts(false);
        renderContent(true);
      }
      return;
    }
    if (el.dataset.apptStatus && el.dataset.apptId) {
      await api("appointments/status", {
        id: el.dataset.apptId,
        status: el.dataset.apptStatus,
      });
      await loadAppointments();
      toast("Estado de cita actualizado");
      return;
    }
    if (el.dataset.useVerifiedPayment) {
      const pid = el.dataset.useVerifiedPayment;
      const vp = (state.paymentAlerts || []).find((x) => x.id === pid);
      if (vp) useVerifiedPaymentInPos(vp);
      return;
    }
    if (action === "layaway-from-cart") {
      layawayCreateModal();
      return;
    }
    if (el.dataset.layawayFilter) {
      state.layawayFilter = el.dataset.layawayFilter;
      state.layawayLimit = 150;
      renderContent(true);
      return;
    }
    if (el.dataset.layawayPay) {
      layawayPayModal(el.dataset.layawayPay);
      return;
    }
    if (el.dataset.layawayDetail) {
      layawayDetailModal(el.dataset.layawayDetail);
      return;
    }
    if (el.dataset.layawayCancel) {
      layawayCancelModal(el.dataset.layawayCancel);
      return;
    }
    if (el.dataset.customerLayaways) {
      state.search = el.dataset.customerLayaways;
      state.layawayFilter = "active";
      nav("sales");
      return;
    }
    if (action === "prev" || action === "next") {
      state.page += action === "next" ? 1 : -1;
      renderContent();
    }
    if (action === "pos-more") {
      state.posLimit = (state.posLimit || 60) + 60;
      renderContent();
    }
    if (action === "layaway-more") {
      state.layawayLimit = (state.layawayLimit || 150) + 150;
      renderContent(true);
    }
    if (action === "sales-load-more") {
      el.disabled = true;
      const more = await api(`sales?limit=200&offset=${state.sales.length}`);
      if (Array.isArray(more) && more.length) {
        const seen = new Set(state.sales.map((s) => s.id));
        state.sales = [...state.sales, ...more.filter((s) => !seen.has(s.id))];
        renderContent();
        toast(`Se cargaron ${more.length} ventas adicionales`);
      } else {
        toast("Ya se muestran todas las ventas registradas");
        renderContent();
      }
      return;
    }
    if (action === "export") exportCSV();
    if (action === "report-bug") bugReportModal();
    if (action === "updates") updatesPanelModal();
    if (action === "business-talk") {
      businessTalkModal();
      return;
    }
    if (action === "copy-xiliana-link") {
      try {
        await navigator.clipboard.writeText(XILIANA_SHOWCASE_URL);
        toast("Link de Xiliana Boutique copiado: " + XILIANA_SHOWCASE_URL);
      } catch {
        toast("Ejemplo en vivo: " + XILIANA_SHOWCASE_URL);
      }
      return;
    }
    if (action === "dismiss-biz-banner") {
      try {
        localStorage.setItem(`flexqr-biz-banner-dismissed-${state.company?.id || "demo"}`, "1");
      } catch {}
      renderContent();
      return;
    }
    if (action === "smart-import-products") {
      smartImportModal("products", { fromOnboarding: act.dataset.fromOnboarding === "1" });
      return;
    }
    if (action === "smart-import-customers") {
      smartImportModal("customers", { fromOnboarding: act.dataset.fromOnboarding === "1" });
      return;
    }
    if (action === "updates-goto") {
      const targetRoute = act.dataset.route || "dashboard";
      closeModal(true);
      if (routeAllowed(targetRoute)) nav(targetRoute);
      return;
    }
    if (action === "guide")
      modal(
        "Tu negocio, paso a paso",
        "<p><strong>1. Cuenta tus prendas.</strong> En Inventario, confirma el stock físico con los códigos existentes.</p><p><strong>2. Abre caja.</strong> Registra tu fondo de efectivo inicial.</p><p><strong>3. Registra ventas y comprobantes.</strong> Elige Boleta (B001) o Factura (F001), consulta el DNI/RUC y envía el comprobante UBL 2.1 a SUNAT.</p><p><strong>4. Revisa el día.</strong> Consulta ventas, descarga XML/CDR, revisa reportes y el cierre de caja.</p><p>Prueba todo primero en <strong>Demostración</strong> o con <strong>SUNAT Beta</strong>.</p>",
      );
  } catch (err) {
    toast(err.message);
  }
});

function businessTalkModal() {
  const companyName = state.company?.name || "Mi Negocio";
  const industryLabel = currentCompanyIndustry() || "boutique";
  const bt = {
    modality: "Cita Remota (Google Meet / Zoom / Video)",
    day: "Esta semana",
    slot: "Tarde (2pm - 6pm)",
    detail: "",
    budget: "Implementación Completa Negocio (S/ 350 - S/ 800)",
    webCatalog: "Sí, quiero Sistema + Catálogo Web como Xiliana Boutique",
    contact: state.user?.name ? `${state.user.name}` : "",
    phone: state.company?.phone || "",
  };

  modal(
    "Hablemos de Negocios · Cotiza tu Sistema + Catálogo Web",
    `<div id="biz-talk-root" class="biz-talk-modal"></div>`,
    { wide: true },
  );

  const root = $("#biz-talk-root");
  if (!root) return;

  const buildUrls = () => {
    const subj = `[Hablemos de Negocios · FLEXQR] ${companyName} · ${bt.modality}`;
    const lines = [
      "Hola Fabrizzio, quiero conversar sobre FLEXQR para mi negocio:",
      "",
      `• Negocio / Rubro: ${companyName} (${industryLabel})`,
      ...(bt.contact ? [`• Nombre: ${bt.contact}`] : []),
      ...(bt.phone ? [`• WhatsApp / Teléfono: ${bt.phone}`] : []),
      `1. Modalidad de cita preferida: ${bt.modality}`,
      `2. Disponibilidad: ${bt.day} · ${bt.slot}${bt.detail ? ` (${bt.detail})` : ""}`,
      `3. Presupuesto estimado: ${bt.budget}`,
      `4. Catálogo Web: ${bt.webCatalog}`,
      ...(bt.webCatalog.includes("Xiliana")
        ? [`• Referencia vista: Catálogo Web en vivo Xiliana Boutique (${XILIANA_SHOWCASE_URL})`]
        : []),
    ];
    const body = lines.join("\n");
    const budgetMap = {
      "Plan Emprendedor (S/ 99 - S/ 199)": 250,
      "Implementación Completa Negocio (S/ 350 - S/ 800)": 650,
      "Proyecto Multi-Sede + Web a Medida (S/ 900+)": 1400,
      "Necesito asesoría para definir presupuesto": 650,
    };
    const citasQs = new URLSearchParams({
      nombre: state.user?.name || "",
      negocio: companyName || "",
      rubro: currentCompanyIndustry() || "",
      modalidad: bt.modality.includes("Presencial") ? "Presencial (Lima)" : "Remota (Meet / Zoom)",
      presupuesto: String(budgetMap[bt.budget] || 650),
      catalogo: bt.webCatalog.includes("Solo")
        ? "Solo sistema POS e inventario por ahora"
        : bt.webCatalog.includes("comparar")
          ? "Quiero ver la muestra de Xiliana primero"
          : "Sí, quiero catálogo web tipo Xiliana Boutique",
      whatsapp: bt.phone || "",
      notas: bt.detail || "",
      origen: "panel-app",
    });
    return {
      body,
      citasUrl: `/citas?${citasQs.toString()}`,
      waUrl: `https://wa.me/${SOCIAL_LINKS.whatsappNumber}?text=${encodeURIComponent(body)}`,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SOCIAL_LINKS.bugEmail)}&su=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`,
    };
  };

  const renderBiz = () => {
    const urls = buildUrls();
    root.innerHTML = `
      <p class="biz-talk-lead">Responde estas 4 preguntas rápidas con un toque para coordinar tu demostración personalizada y cotización exacta:</p>

      <section class="biz-talk-q">
        <strong>1. ¿Cómo prefieres nuestra cita?</strong>
        <div class="biz-talk-grid2">
          ${[
            ["Cita Remota (Google Meet / Zoom / Video)", "Rápida desde tu celular o PC (20 min)"],
            ["Cita Presencial (Lima)", "Visita directa en tu tienda o reunión coordinada"],
          ]
            .map(
              ([val, sub]) => `<button type="button" class="biz-choice-card ${bt.modality === val ? "is-picked" : ""}" data-bt-field="modality" data-bt-val="${esc(val)}">
                <b>${esc(val)}</b>
                <small>${esc(sub)}</small>
              </button>`,
            )
            .join("")}
        </div>
      </section>

      <section class="biz-talk-q">
        <strong>2. ¿Cuál es tu disponibilidad para conversar?</strong>
        <div class="biz-chip-row">
          ${["Hoy", "Mañana", "Esta semana", "Fin de semana"]
            .map((d) => `<button type="button" class="biz-chip ${bt.day === d ? "is-picked" : ""}" data-bt-field="day" data-bt-val="${esc(d)}">${esc(d)}</button>`)
            .join("")}
        </div>
        <div class="biz-chip-row" style="margin-top:6px;">
          ${["Mañana (9am - 1pm)", "Tarde (2pm - 6pm)", "Noche (6pm - 9pm)"]
            .map((s) => `<button type="button" class="biz-chip ${bt.slot === s ? "is-picked" : ""}" data-bt-field="slot" data-bt-val="${esc(s)}">${esc(s)}</button>`)
            .join("")}
        </div>
        <div class="biz-inputs-row">
          <input type="text" id="bt-detail-inp" value="${esc(bt.detail)}" placeholder="Día/hora exacta o distrito si es presencial (opcional)" maxlength="120">
          <input type="tel" id="bt-phone-inp" value="${esc(bt.phone)}" placeholder="Tu WhatsApp para confirmarte (opcional)" maxlength="25">
        </div>
      </section>

      <section class="biz-talk-q">
        <strong>3. ¿Cuál es tu presupuesto estimado para implementar tu sistema?</strong>
        <div class="biz-talk-grid2">
          ${[
            ["Plan Emprendedor (S/ 99 - S/ 199)", "Ideal para empezar rápido con 1 sede y caja"],
            ["Implementación Completa Negocio (S/ 350 - S/ 800)", "Inventario, POS, Facturación SUNAT + migración Excel"],
            ["Proyecto Multi-Sede + Web a Medida (S/ 900+)", "Varias tiendas, roles y tienda online conectada en vivo"],
            ["Necesito asesoría para definir presupuesto", "Cuéntame tu tamaño y armamos una propuesta justa"],
          ]
            .map(
              ([val, sub]) => `<button type="button" class="biz-choice-card ${bt.budget === val ? "is-picked" : ""}" data-bt-field="budget" data-bt-val="${esc(val)}">
                <b>${esc(val)}</b>
                <small>${esc(sub)}</small>
              </button>`,
            )
            .join("")}
        </div>
      </section>

      <section class="biz-talk-q">
        <strong>4. ¿Deseas también tu propio Catálogo Web en vivo tipo Xiliana Boutique?</strong>
        <div class="biz-talk-grid3">
          ${[
            ["Sí, quiero Sistema + Catálogo Web como Xiliana Boutique", "Con colores, tallas y stock en tiempo real"],
            ["Quiero cotizar ambos para comparar", "Sistema interno vs. combo con Catálogo Web"],
            ["Solo Sistema de Inventario, POS y SUNAT", "Sin tienda o catálogo web por ahora"],
          ]
            .map(
              ([val, sub]) => `<button type="button" class="biz-choice-card ${bt.webCatalog === val ? "is-picked" : ""}" data-bt-field="webCatalog" data-bt-val="${esc(val)}">
                <b>${esc(val)}</b>
                <small>${esc(sub)}</small>
              </button>`,
            )
            .join("")}
        </div>
      </section>

      <section class="biz-showcase-card">
        <div>
          <span class="biz-talk-eyebrow">EJEMPLO REAL CONECTADO A STOCK MANAGER</span>
          <strong>Xiliana Boutique (Catálogo Web con múltiples colores, tallas y sedes en vivo)</strong>
          <small>${esc(XILIANA_SHOWCASE_URL)} · Cada cambio de precio, foto, color o stock se refleja solo en la web.</small>
        </div>
        <div class="biz-showcase-btns">
          <a class="button small" href="${XILIANA_SHOWCASE_URL}" target="_blank" rel="noopener noreferrer">Abrir Xiliana Boutique ↗</a>
          <button type="button" class="button small" id="bt-copy-xiliana">${icon("clipboard", 13)} Copiar link</button>
        </div>
      </section>

      <div class="biz-talk-foot">
        <a class="button primary" id="bt-open-citas" href="${esc(urls.citasUrl)}" target="_blank" rel="noopener noreferrer">${icon("spark", 15)} Agendar en calendario (/citas) prellenado →</a>
        <a class="button" id="bt-send-wa" href="${esc(urls.waUrl)}" target="_blank" rel="noopener noreferrer">${icon("whatsapp", 15)} WhatsApp directo</a>
        <a class="button" id="bt-send-gmail" href="${esc(urls.gmailUrl)}" target="_blank" rel="noopener noreferrer">${icon("mail", 15)} Gmail</a>
      </div>
    `;

    root.querySelectorAll("[data-bt-field]").forEach((btn) => {
      btn.onclick = () => {
        bt[btn.dataset.btField] = btn.dataset.btVal;
        renderBiz();
      };
    });
    const refreshLinks = () => {
      const next = buildUrls();
      const ciEl = $("#bt-open-citas", root);
      const waEl = $("#bt-send-wa", root);
      const gmEl = $("#bt-send-gmail", root);
      if (ciEl) ciEl.href = next.citasUrl;
      if (waEl) waEl.href = next.waUrl;
      if (gmEl) gmEl.href = next.gmailUrl;
    };
    const detInp = $("#bt-detail-inp", root);
    if (detInp) detInp.oninput = () => { bt.detail = detInp.value.trim(); refreshLinks(); };
    const phInp = $("#bt-phone-inp", root);
    if (phInp) phInp.oninput = () => { bt.phone = phInp.value.trim(); refreshLinks(); };
    const copyBtn = $("#bt-copy-xiliana", root);
    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(XILIANA_SHOWCASE_URL);
          toast("Link copiado: " + XILIANA_SHOWCASE_URL);
        } catch {
          toast(XILIANA_SHOWCASE_URL);
        }
      };
    }
  };

  renderBiz();
}

function updatesPanelModal() {
  const items = [
    {
      ver: "v36.0",
      badge: "NUEVO",
      title: "Múltiples Colores y Tallas en Xiliana Boutique + «Hablemos de Negocios»",
      desc: "Las tarjetas y fichas web muestran cuadritos de colores y tallas que actualizan fotos, códigos y consulta WhatsApp en vivo, junto al módulo comercial «Hablemos de Negocios» en Ventas y Demo para agendar citas remotas o presenciales con ejemplo en vivo.",
      route: "sales",
      cta: "Ir a Ventas y Negocios",
    },
    {
      ver: "v35.0",
      badge: "NUEVO",
      title: "Paleta de Colores por Rubro, Creación Múltiple y Fotos Estilo WhatsApp",
      desc: "Filtro y paleta visual de colores para boutiques (ocultos automáticamente en Boticas/Clínicas/Restaurantes desde Configuración), creación de varios colores/tallas a la vez y carga arrastrando fotos como en WhatsApp eligiendo si son del mismo producto o distintos.",
      route: "inventory",
      cta: "Ir a Inventario",
    },
    {
      ver: "v34.0",
      badge: "NUEVO",
      title: "Importador Inteligente Excel (.xlsx / .csv), Bsale, Alegra y Shopify",
      desc: "Migra cientos de productos y clientes en segundos subiendo tu archivo exportado o pegando desde Excel con emparejamiento automático y asistente SUNAT para personas mayores.",
      route: "onboarding",
      cta: "Ir al Asistente",
    },
    {
      ver: "v33.0",
      badge: "NUEVO",
      title: "Boleta / Factura Oficial con QR SUNAT por WhatsApp",
      desc: "Cada venta genera su comprobante imprimible oficial (/comprobante/...) con QR tributario SUNAT y sello FLEXQR. Envíalo por WhatsApp en 1 clic desde el POS, Ventas o Clientes.",
      route: "customers",
      cta: "Ir a Clientes / WhatsApp",
    },
    {
      ver: "v33.0",
      badge: "NUEVO",
      title: "Compras a Proveedores en 2 Velocidades + Flete y Costo Promedio",
      desc: "Registra mercadería en 1 paso (prorrateando flete en el costo promedio ponderado) o activa el desplegable de Factura y Crédito para controlar cuentas por pagar y abonos.",
      route: "suppliers",
      cta: "Ir a Proveedores",
    },
    {
      ver: "v33.0",
      badge: "NUEVO",
      title: "Kárdex Valorizado SUNAT 13.1 + Utilidad Bruta Real y Mermas",
      desc: "Mide tu ganancia real descontando costo de ventas y mermas, detecta stock estancado (+45 días) y exporta el Kárdex Formato 13.1 (Tabla 12 SUNAT) en CSV.",
      route: "reports",
      cta: "Ir a Reportes y Kárdex",
    },
    {
      ver: "v33.0",
      badge: "NUEVO",
      title: "Etiquetas QR (50x25 mm / A4) + Conteo en Modo Ráfaga con Cámara",
      desc: "Imprime etiquetas QR con SKU, talla, precio y marca FLEXQR sin programas externos y realiza conteos físicos escaneando continuo con la cámara del celular o lector láser.",
      route: "inventory",
      cta: "Ir a Inventario",
    },
  ];
  modal(
    "Actualizaciones del sistema (v36) · Cómo funciona",
    `<div class="updates-modal-head-note">
      <p>Estas novedades también están publicadas de forma abierta para clientes y buscadores en el panel público de FLEXQR.</p>
      <a class="button primary small" href="/actualizaciones" target="_blank" rel="noopener noreferrer">Abrir panel público /actualizaciones ↗</a>
    </div>
    <div class="updates-modal-list">
      ${items
        .map(
          (it) => `<article class="updates-modal-card">
            <div class="updates-modal-meta">
              <span class="badge ok">${esc(it.ver)}</span>
              <span class="badge">${esc(it.badge)}</span>
            </div>
            <strong>${esc(it.title)}</strong>
            <p>${esc(it.desc)}</p>
            ${
              routeAllowed(it.route)
                ? `<button type="button" class="button small" data-action="updates-goto" data-route="${esc(it.route)}">${esc(it.cta)} →</button>`
                : ""
            }
          </article>`,
        )
        .join("")}
    </div>`,
    { wide: true },
  );
}

// =========================================================================
// IMPORTADOR INTELIGENTE MULTI-SISTEMA (Excel .xlsx / CSV / TSV / Bsale / Alegra / Shopify / Loyverse)
// =========================================================================
function normHeader(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseDelimitedText(rawText) {
  const clean = String(rawText || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = clean.split("\n").filter((l) => l.trim().length > 0);
  if (!lines.length) return [];
  const sample = lines.slice(0, 5).join("\n");
  const tabCount = (sample.match(/\t/g) || []).length;
  const semiCount = (sample.match(/;/g) || []).length;
  const commaCount = (sample.match(/,/g) || []).length;
  const delim =
    tabCount >= semiCount && tabCount >= commaCount && tabCount > 0
      ? "\t"
      : semiCount > commaCount
        ? ";"
        : ",";

  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v !== "")) rows.push(row);
  }
  return rows;
}

async function decodeSpreadsheetText(arrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(arrayBuffer);
  } catch {
    return new TextDecoder("windows-1252").decode(arrayBuffer);
  }
}

async function unzipXlsxEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("El archivo .xlsx no tiene una estructura ZIP válida.");
  const cdSize = view.getUint32(eocd + 12, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  const entries = new Map();
  let ptr = cdOffset;
  const decoder = new TextDecoder("utf-8");

  while (ptr < cdOffset + cdSize) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOffset = view.getUint32(ptr + 42, true);
    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (
      name === "xl/sharedStrings.xml" ||
      name === "xl/worksheets/sheet1.xml" ||
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(name)
    ) {
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) {
        entries.set(name, decoder.decode(slice));
      } else if (method === 8) {
        if (typeof DecompressionStream === "undefined") {
          throw new Error("Tu navegador no soporta lectura directa de .xlsx. Guárdalo como CSV o pega las celdas desde Excel.");
        }
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        entries.set(name, decoder.decode(outBuf));
      }
    }
  }
  return entries;
}

function colRefToIndex(ref) {
  const letters = String(ref || "").replace(/[^A-Z]/gi, "").toUpperCase();
  let n = 0;
  for (let i = 0; i < letters.length; i++) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, n - 1);
}

async function parseXlsxBuffer(arrayBuffer) {
  const entries = await unzipXlsxEntries(arrayBuffer);
  const parser = new DOMParser();
  const shared = [];
  if (entries.has("xl/sharedStrings.xml")) {
    const sDoc = parser.parseFromString(entries.get("xl/sharedStrings.xml"), "application/xml");
    sDoc.querySelectorAll("si").forEach((si) => {
      const parts = [];
      si.querySelectorAll("t").forEach((t) => parts.push(t.textContent || ""));
      shared.push(parts.join(""));
    });
  }
  const sheetKey =
    entries.has("xl/worksheets/sheet1.xml")
      ? "xl/worksheets/sheet1.xml"
      : [...entries.keys()].find((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k));
  if (!sheetKey) throw new Error("No se encontró ninguna hoja de datos dentro del archivo Excel.");
  const doc = parser.parseFromString(entries.get(sheetKey), "application/xml");
  const rows = [];
  doc.querySelectorAll("sheetData > row").forEach((rowEl) => {
    const cells = [];
    rowEl.querySelectorAll("c").forEach((cEl) => {
      const ref = cEl.getAttribute("r");
      const idx = ref ? colRefToIndex(ref) : cells.length;
      const type = cEl.getAttribute("t") || "";
      let val = "";
      if (type === "s") {
        const siIdx = Number(cEl.querySelector("v")?.textContent || -1);
        val = shared[siIdx] ?? "";
      } else if (type === "inlineStr") {
        val = cEl.querySelector("is t")?.textContent || cEl.textContent || "";
      } else {
        val = cEl.querySelector("v")?.textContent || "";
      }
      cells[idx] = String(val).trim();
    });
    for (let k = 0; k < cells.length; k++) if (cells[k] === undefined) cells[k] = "";
    if (cells.some((v) => v !== "")) rows.push(cells);
  });
  return rows;
}

const IMPORT_FIELD_DEFS = {
  products: [
    { key: "name", label: "Nombre del producto *", required: true, aliases: ["nombre", "nombre producto", "producto", "title", "item name", "articulo", "descripcion corta", "name", "prenda", "modelo", "nombre del producto"] },
    { key: "sku", label: "Código / SKU", aliases: ["sku", "codigo", "codigo sku", "variant sku", "referencia", "codigo de barras", "barcode", "cod", "codigo interno", "item code", "codigo producto"] },
    { key: "price_soles", label: "Precio venta (S/) *", required: true, aliases: ["precio", "precio venta", "precio de venta", "variant price", "price", "p venta", "pvp", "precio unitario", "precio publico", "precio soles", "valor venta"] },
    { key: "cost_soles", label: "Precio costo (S/)", aliases: ["costo", "precio costo", "precio de costo", "costo inicial", "cost", "cost per item", "p compra", "precio compra", "costo unitario"] },
    { key: "quantity", label: "Stock actual", aliases: ["stock", "cantidad", "existencias", "stock actual", "cantidad inicial", "variant inventory qty", "in stock", "disponible", "inventario", "qty", "unidades", "saldo"] },
    { key: "minimum_stock", label: "Stock mínimo", aliases: ["stock minimo", "minimo", "stock min", "min stock", "alerta minimo", "punto de reorden"] },
    { key: "category", label: "Categoría", aliases: ["categoria", "tipo", "tipo de producto", "category", "type", "linea", "familia", "rubro", "coleccion", "grupo"] },
    { key: "size", label: "Talla", aliases: ["talla", "talle", "size", "option1 value", "variante", "medida"] },
    { key: "color", label: "Color", aliases: ["color", "colour", "option2 value", "tono"] },
    { key: "supplier_name", label: "Proveedor / Marca", aliases: ["proveedor", "marca", "vendor", "supplier", "fabricante"] },
    { key: "description", label: "Descripción", aliases: ["descripcion", "detalle", "body html", "notas", "observacion", "description"] },
  ],
  customers: [
    { key: "name", label: "Nombre / Razón social *", required: true, aliases: ["nombre", "cliente", "razon social", "nombre completo", "full name", "name", "first name", "nombres", "contacto", "empresa", "denominacion"] },
    { key: "last_name", label: "Apellidos (se une al nombre)", aliases: ["apellido", "apellidos", "last name"] },
    { key: "phone", label: "Celular / WhatsApp", aliases: ["telefono", "celular", "whatsapp", "phone", "movil", "tel", "numero", "fono"] },
    { key: "doc_number", label: "DNI / RUC", aliases: ["dni", "ruc", "dni ruc", "documento", "identificacion", "numero documento", "nro documento", "tax id", "doc"] },
    { key: "email", label: "Correo electrónico", aliases: ["correo", "email", "e mail", "mail", "correo electronico"] },
    { key: "address", label: "Dirección", aliases: ["direccion", "domicilio", "address", "direccion fiscal", "ubicacion", "distrito"] },
  ],
};

function detectSourceSystem(headers) {
  const joined = headers.map(normHeader).join(" | ");
  if (joined.includes("variant sku") || joined.includes("variant price") || joined.includes("option1 value")) return "Shopify";
  if (joined.includes("nombre producto") && (joined.includes("variante") || joined.includes("tipo de producto"))) return "Bsale";
  if (joined.includes("referencia") && (joined.includes("costo inicial") || joined.includes("precio de venta"))) return "Alegra";
  if (joined.includes("in stock") && joined.includes("sku")) return "Loyverse";
  if (joined.includes("identificacion") || joined.includes("razon social")) return "Alegra / Siigo / SUNAT";
  return "Excel / CSV";
}

function autoMapImportHeaders(headers, kind) {
  const defs = IMPORT_FIELD_DEFS[kind] || [];
  const mapping = headers.map(() => "");
  const usedFields = new Set();
  const normList = headers.map(normHeader);

  // Pass 1: exact alias match
  normList.forEach((h, idx) => {
    if (!h) return;
    for (const def of defs) {
      if (usedFields.has(def.key)) continue;
      if (def.aliases.includes(h)) {
        mapping[idx] = def.key;
        usedFields.add(def.key);
        break;
      }
    }
  });

  // Pass 2: partial contains match
  normList.forEach((h, idx) => {
    if (!h || mapping[idx]) return;
    for (const def of defs) {
      if (usedFields.has(def.key)) continue;
      if (def.aliases.some((al) => al.length >= 3 && (h.includes(al) || al.includes(h)))) {
        mapping[idx] = def.key;
        usedFields.add(def.key);
        break;
      }
    }
  });
  return mapping;
}

function cleanNumericImport(raw) {
  const s = String(raw ?? "")
    .replace(/S\/|PEN|\$|\s+/gi, "")
    .replace(/,(?=\d{1,2}$)/, ".")
    .replace(/,(?=\d{3}\b)/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function downloadImportTemplate(kind) {
  const content =
    kind === "products"
      ? [
          "SKU;Nombre;Categoria;Precio Venta;Precio Costo;Stock;Stock Minimo;Talla;Color;Proveedor",
          "XL-501;Vestido Gala Esmeralda;Gala;249.00;130.00;8;2;M;Esmeralda;Taller Lima",
          "XL-502;Blusa Saten Perla;Blusas;89.90;45.00;15;3;S;Perla;Importaciones Sur",
        ].join("\n")
      : [
          "Nombre;Telefono WhatsApp;DNI o RUC;Correo;Direccion",
          "Maria Gomez;987654321;45678912;maria@ejemplo.com;Av. Larco 450 Miraflores",
          "Inversiones Norte SAC;999888777;20512345671;ventas@norte.pe;Jr. Gamarra 820 La Victoria",
        ].join("\n");
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = kind === "products" ? "plantilla-productos-flexqr.csv" : "plantilla-clientes-flexqr.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function smartImportModal(kind = "products", opts = {}) {
  const isProducts = kind === "products";
  const defs = IMPORT_FIELD_DEFS[kind];
  const activeLocs = (state.locations || []).filter((l) => l.active);
  const ctx = {
    rawRows: [],
    headers: [],
    dataRows: [],
    mapping: [],
    sourceSystem: "Excel / CSV",
    fileName: "",
    onDuplicate: isProducts ? "update" : "skip",
    locationId: state.activeLocationId || activeLocs[0]?.id || "location-main",
    busy: false,
  };

  function buildNormalizedRecords() {
    const valid = [];
    const invalid = [];
    ctx.dataRows.forEach((row, rIdx) => {
      const rec = {};
      ctx.mapping.forEach((fieldKey, cIdx) => {
        if (!fieldKey) return;
        const val = String(row[cIdx] ?? "").trim();
        if (!val) return;
        if (fieldKey === "last_name") {
          rec.name = rec.name ? `${rec.name} ${val}` : val;
        } else if (!rec[fieldKey]) {
          rec[fieldKey] = val;
        }
      });
      if (isProducts) {
        const priceNum = cleanNumericImport(rec.price_soles);
        const costNum = cleanNumericImport(rec.cost_soles);
        const qtyNum = cleanNumericImport(rec.quantity);
        const minNum = cleanNumericImport(rec.minimum_stock);
        if (!rec.name) {
          invalid.push({ row: rIdx + 2, reason: "Sin nombre" });
          return;
        }
        if (priceNum === null || priceNum <= 0) {
          invalid.push({ row: rIdx + 2, reason: `Precio inválido (${rec.price_soles || "vacío"})` });
          return;
        }
        valid.push({
          sku: rec.sku || "",
          name: rec.name,
          category: rec.category || "General",
          price_soles: priceNum,
          cost_soles: costNum !== null && costNum >= 0 ? costNum : "",
          quantity: qtyNum !== null && qtyNum >= 0 ? Math.round(qtyNum) : 0,
          minimum_stock: minNum !== null && minNum >= 0 ? Math.round(minNum) : 2,
          size: rec.size || "",
          color: rec.color || "",
          supplier_name: rec.supplier_name || "",
          description: rec.description || "",
        });
      } else {
        if (!rec.name && !rec.phone) {
          invalid.push({ row: rIdx + 2, reason: "Sin nombre ni teléfono" });
          return;
        }
        valid.push({
          name: rec.name || rec.phone,
          phone: rec.phone || "",
          doc_number: String(rec.doc_number || "").replace(/\D+/g, ""),
          email: rec.email || "",
          fiscal_address: rec.address || "",
        });
      }
    });
    return { valid, invalid };
  }

  function loadTableRows(rows, label) {
    if (!rows || rows.length < 2) {
      toast("El archivo o texto debe tener al menos una fila de encabezados y una fila de datos.");
      return;
    }
    const maxCols = Math.max(...rows.slice(0, 20).map((r) => r.length));
    ctx.headers = Array.from({ length: maxCols }, (_, i) => String(rows[0][i] || `Columna ${i + 1}`).trim());
    ctx.dataRows = rows.slice(1).filter((r) => r.some((v) => String(v || "").trim() !== ""));
    ctx.sourceSystem = detectSourceSystem(ctx.headers);
    ctx.mapping = autoMapImportHeaders(ctx.headers, kind);
    ctx.fileName = label;
    renderImporterBody();
  }

  function renderImporterBody() {
    const mount = $("#smart-import-root");
    if (!mount) return;
    const hasData = ctx.dataRows.length > 0;
    const { valid, invalid } = hasData ? buildNormalizedRecords() : { valid: [], invalid: [] };

    mount.innerHTML = `
      <div class="smart-imp-banner">
        <div>
          <strong>Migra sin digitar uno por uno</strong>
          <p>Sube tu archivo exportado de <strong>Excel (.xlsx / .csv), Bsale, Alegra, Shopify, Loyverse o Siigo</strong>, o copia y pega tus celdas directamente aquí. Detectamos las columnas automáticamente.</p>
        </div>
        <button type="button" class="button small" id="si-dl-tpl">${icon("down", 14)} Descargar plantilla CSV</button>
      </div>

      <div class="smart-imp-drop-grid">
        <label class="smart-imp-dropzone" for="si-file-input">
          ${icon("file", 24)}
          <strong>${ctx.fileName ? `Archivo cargado: ${esc(ctx.fileName)}` : "Toca aquí para elegir archivo (.xlsx, .csv, .txt)"}</strong>
          <small>Funciona con archivos directo de Excel, Bsale, Alegra, Shopify o Google Sheets</small>
          <input type="file" id="si-file-input" accept=".xlsx,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
        </label>
        <div class="smart-imp-paste">
          <label for="si-paste-area"><strong>O pega directo desde Excel / Google Sheets (Ctrl+V):</strong></label>
          <textarea id="si-paste-area" rows="3" placeholder="${isProducts ? "Pega tus filas con encabezados (ej. Nombre, SKU, Precio, Costo, Stock, Talla)..." : "Pega tus filas con encabezados (ej. Nombre, WhatsApp, DNI/RUC, Correo)..."}"></textarea>
          <button type="button" class="button small" id="si-parse-paste">Analizar texto pegado</button>
        </div>
      </div>

      ${
        hasData
          ? `<div class="smart-imp-detected-bar">
              <span class="badge stock-green">${icon("check", 12)} Formato detectado: ${esc(ctx.sourceSystem)}</span>
              <span class="badge ok">${valid.length} ${isProducts ? "productos listos" : "clientes listos"}</span>
              ${invalid.length ? `<span class="badge orange">${invalid.length} filas con datos incompletos (se omitirán)</span>` : ""}
              <div class="smart-imp-opts">
                ${
                  isProducts && activeLocs.length > 1
                    ? `<label><span>Sede destino:</span><select id="si-loc-sel">${activeLocs.map((l) => `<option value="${esc(l.id)}" ${l.id === ctx.locationId ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select></label>`
                    : ""
                }
                <label><span>Si ya existe:</span>
                  <select id="si-dup-sel">
                    <option value="update" ${ctx.onDuplicate === "update" ? "selected" : ""}>Actualizar datos existentes</option>
                    <option value="skip" ${ctx.onDuplicate === "skip" ? "selected" : ""}>Omitir duplicados</option>
                  </select>
                </label>
              </div>
            </div>

            <div class="smart-imp-map-box">
              <strong>Revisa el emparejamiento automático de columnas (puedes ajustar cualquiera):</strong>
              <div class="smart-imp-map-grid">
                ${ctx.headers
                  .map(
                    (h, idx) => `<label class="smart-imp-map-col">
                      <span>Columna archivo: <b>${esc(h)}</b></span>
                      <select data-si-map="${idx}">
                        <option value="">— Ignorar columna —</option>
                        ${defs.map((d) => `<option value="${d.key}" ${ctx.mapping[idx] === d.key ? "selected" : ""}>${esc(d.label)}</option>`).join("")}
                      </select>
                    </label>`,
                  )
                  .join("")}
              </div>
            </div>

            <div class="smart-imp-preview">
              <strong>Vista previa limpia (primeras ${Math.min(8, valid.length)} de ${valid.length} filas válidas):</strong>
              ${
                valid.length
                  ? `<div class="table-wrap"><table><thead><tr>${
                      isProducts
                        ? "<th>SKU</th><th>Nombre</th><th>Categoría</th><th>Precio S/</th><th>Costo S/</th><th>Stock</th><th>Talla / Color</th>"
                        : "<th>Nombre / Razón Social</th><th>Teléfono / WhatsApp</th><th>DNI / RUC</th><th>Correo</th><th>Dirección</th>"
                    }</tr></thead><tbody>${valid
                      .slice(0, 8)
                      .map((r) =>
                        isProducts
                          ? `<tr><td><code>${esc(r.sku || "Auto")}</code></td><td><strong>${esc(r.name)}</strong></td><td>${esc(r.category)}</td><td>S/ ${Number(r.price_soles).toFixed(2)}</td><td>${r.cost_soles !== "" ? `S/ ${Number(r.cost_soles).toFixed(2)}` : "—"}</td><td>${r.quantity}</td><td>${esc([r.size, r.color].filter(Boolean).join(" · ") || "—")}</td></tr>`
                          : `<tr><td><strong>${esc(r.name)}</strong></td><td>${esc(r.phone || "—")}</td><td>${esc(r.doc_number || "—")}</td><td>${esc(r.email || "—")}</td><td>${esc(r.fiscal_address || "—")}</td></tr>`,
                      )
                      .join("")}</tbody></table></div>`
                  : `<p class="subtle" style="margin:8px 0;">Asigna al menos ${isProducts ? "«Nombre del producto *» y «Precio venta (S/) *»" : "«Nombre / Razón social *»"} en el emparejamiento de arriba.</p>`
              }
            </div>

            <div class="smart-imp-actions">
              <span id="si-progress-msg" class="subtle"></span>
              <button type="button" class="button primary" id="si-run-import" ${valid.length && !ctx.busy ? "" : "disabled"}>
                ${icon("check", 15)} Importar ${valid.length} ${isProducts ? "productos ahora" : "clientes ahora"} →
              </button>
            </div>`
          : ""
      }
    `;

    $("#si-dl-tpl").onclick = () => downloadImportTemplate(kind);
    $("#si-file-input").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const isXlsx = /\.xlsx$/i.test(file.name);
        const rows = isXlsx ? await parseXlsxBuffer(buf) : parseDelimitedText(await decodeSpreadsheetText(buf));
        loadTableRows(rows, file.name);
      } catch (err) {
        toast(err.message || "No pudimos leer ese archivo.");
      }
    };
    $("#si-parse-paste").onclick = () => {
      const txt = $("#si-paste-area")?.value || "";
      loadTableRows(parseDelimitedText(txt), "Texto pegado desde Excel");
    };
    mount.querySelectorAll("[data-si-map]").forEach((sel) => {
      sel.onchange = () => {
        ctx.mapping[Number(sel.dataset.siMap)] = sel.value;
        renderImporterBody();
      };
    });
    const dupSel = $("#si-dup-sel");
    if (dupSel) dupSel.onchange = () => { ctx.onDuplicate = dupSel.value; };
    const locSel = $("#si-loc-sel");
    if (locSel) locSel.onchange = () => { ctx.locationId = locSel.value; };

    const runBtn = $("#si-run-import");
    if (runBtn) {
      runBtn.onclick = async () => {
        if (!valid.length || ctx.busy) return;
        ctx.busy = true;
        runBtn.disabled = true;
        const prog = $("#si-progress-msg");
        const CHUNK = 200;
        let totalCreated = 0;
        let totalUpdated = 0;
        let totalSkipped = 0;
        try {
          if (state.remote) {
            const chunks = Math.ceil(valid.length / CHUNK);
            for (let i = 0; i < chunks; i++) {
              const slice = valid.slice(i * CHUNK, (i + 1) * CHUNK);
              if (prog) prog.textContent = `Importando lote ${i + 1} de ${chunks} (${slice.length} registros)…`;
              const res = await api(isProducts ? "import/products" : "import/customers", {
                method: "POST",
                body: isProducts
                  ? {
                      items: slice,
                      on_duplicate: ctx.onDuplicate,
                      location_id: ctx.locationId,
                      source_system: ctx.sourceSystem,
                    }
                  : {
                      customers: slice,
                      on_duplicate: ctx.onDuplicate,
                      source_system: ctx.sourceSystem,
                    },
              });
              totalCreated += Number(res.created || 0);
              totalUpdated += Number(res.updated || 0);
              totalSkipped += Number(res.skipped || 0);
            }
            await load();
            closeModal(true);
            if (opts.fromOnboarding && state.route === "onboarding") {
              ensureOnboardingDraft().step = isProducts ? 4 : 5;
            }
            renderContent();
            toast(
              `Migración lista (${ctx.sourceSystem}): ${totalCreated} nuevos${totalUpdated ? `, ${totalUpdated} actualizados` : ""}${totalSkipped ? `, ${totalSkipped} omitidos` : ""}.`,
            );
          } else {
            // Local demo mode fallback
            if (isProducts) {
              for (const r of valid) {
                const sku = r.sku || `IMP-${Math.floor(1000 + Math.random() * 9000)}`;
                state.products.unshift({
                  sku,
                  catalog_id: `CUSTOM-${sku}`,
                  name: r.name,
                  category: r.category,
                  price_cents: Math.round(r.price_soles * 100),
                  cost_cents: r.cost_soles !== "" ? Math.round(r.cost_soles * 100) : null,
                  available: r.quantity,
                  minimum_stock: r.minimum_stock,
                  size: r.size || null,
                  color: r.color || null,
                });
                totalCreated++;
              }
            } else {
              for (const r of valid) {
                state.customers.unshift({
                  id: `cust-${Math.random().toString(36).slice(2, 9)}`,
                  name: r.name,
                  phone: r.phone,
                  email: r.email,
                  doc_number: r.doc_number,
                  fiscal_address: r.fiscal_address,
                });
                totalCreated++;
              }
            }
            closeModal(true);
            renderContent();
            toast(`Importación local lista: ${totalCreated} ${isProducts ? "productos" : "clientes"} cargados.`);
          }
        } catch (err) {
          ctx.busy = false;
          runBtn.disabled = false;
          if (prog) prog.textContent = "";
          toast(err.message || "Ocurrió un error al importar.");
        }
      };
    }
  }

  modal(
    isProducts
      ? "Importador Inteligente de Productos (Excel / CSV / Bsale / Alegra / Shopify)"
      : "Importador Inteligente de Clientes (Excel / CSV / Bsale / Alegra / Shopify)",
    `<div id="smart-import-root"></div>`,
    { wide: true },
  );
  renderImporterBody();
}
let searchDebounceTimer = null;
document.addEventListener("input", (e) => {
  if (e.target.id !== "list-search") return;
  const val = e.target.value;
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    const current = $("#list-search");
    const wasFocused = Boolean(current && document.activeElement === current);
    const selStart = current ? current.selectionStart : val.length;
    const selEnd = current ? current.selectionEnd : val.length;
    const selDir = current?.selectionDirection || "none";
    state.search = val;
    state.page = 1;
    renderContent();
    const input = $("#list-search");
    if (input && wasFocused) {
      input.focus({ preventScroll: true });
      if (typeof selStart === "number" && typeof selEnd === "number") {
        try {
          input.setSelectionRange(selStart, selEnd, selDir);
        } catch {}
      }
    }
  }, 120);
});
document.addEventListener("change", async (e) => {
  try {
    if (e.target.id === "category") {
      state.category = e.target.value;
      state.page = 1;
      renderContent();
    }
    if (e.target.id === "supplier-tier-filter") {
      state.supplierTierFilter = e.target.value;
      renderContent();
    }
    if (e.target.dataset?.supplierRate) {
      const id = e.target.dataset.supplierRate;
      const rating = e.target.value ? Number(e.target.value) : null;
      const prevRow = state.suppliers.find((s) => s.id === id);
      const prevVal = prevRow?.rating != null ? String(prevRow.rating) : "";
      e.target.disabled = true;
      try {
        const res = await api("suppliers/rating", { id, rating });
        if (prevRow) {
          prevRow.rating = res.rating ?? null;
          state.suppliers.sort(
            (a, b) =>
              Number(Boolean(b.active)) - Number(Boolean(a.active)) ||
              Number(b.rating || 0) - Number(a.rating || 0) ||
              String(a.name || "").localeCompare(String(b.name || ""), "es"),
          );
        }
        renderContent();
        toast(res.message || "Calificación actualizada");
      } catch (err) {
        e.target.value = prevVal;
        e.target.disabled = false;
        toast(err.message);
      }
      return;
    }
    if (e.target.id === "mode") await switchMode(e.target.value);
    if (e.target.id === "location-switch") await switchLocation(e.target.value);
    if (e.target.id === "period") {
      state.period = e.target.value;
      renderLoadingSkeleton("Actualizando resumen…");
      state.dashboard = await api("dashboard?period=" + state.period + "&location_id=" + encodeURIComponent(state.activeLocationId));
      renderContent();
    }
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "global-search") {
    e.preventDefault();
    const q = new FormData(e.target).get("query");
    nav(state.user.role === "cashier" ? "pos" : "inventory");
    state.search = q;
    renderContent();
  }
});
let scannerBuffer = "";
let lastKeyTime = 0;

document.addEventListener("keydown", (e) => {
  // 1. Enter key in #list-search input
  if (e.target && e.target.id === "list-search" && e.key === "Enter") {
    e.preventDefault();
    clearTimeout(searchDebounceTimer);
    handleBarcodeScan(e.target.value);
    return;
  }

  // 2. Existing tab keydown handling
  if (
    e.target &&
    e.target.matches(".t-tab") &&
    ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
  ) {
    e.preventDefault();
    const tabs = [
      ...e.target.closest("[role=tablist]").querySelectorAll(".t-tab"),
    ];
    const i = tabs.indexOf(e.target);
    tabs[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? tabs.length - 1
          : (i + (e.key === "ArrowLeft" ? -1 : 1) + tabs.length) % tabs.length
    ].click();
    return;
  }

  // 3. Hardware Keyboard Wedge Scanner support (when not typing in other text inputs/textareas)
  if (e.target && e.target.matches("input, textarea, select") && e.target.id !== "list-search") {
    scannerBuffer = "";
    return;
  }

  const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  if (e.key === "Enter") {
    if (scannerBuffer.length >= 3) {
      e.preventDefault();
      const code = scannerBuffer;
      scannerBuffer = "";
      handleBarcodeScan(code);
    } else {
      scannerBuffer = "";
    }
    return;
  }

  // Buffer printable ASCII characters arriving within 60ms (scanner speed)
  if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
    if (now - lastKeyTime > 60 && scannerBuffer.length > 0) {
      scannerBuffer = "";
    }
    scannerBuffer += e.key;
    lastKeyTime = now;
  }
});
$("#dialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  closeModal();
});
$("#dialog").addEventListener("click", (e) => {
  if (e.target === $("#dialog")) closeModal();
});
$("#dialog").addEventListener("close", () => {
  $("#btn-burst-cam")?._burstState?.stop?.();
  document.body.classList.remove("has-open-dialog");
});
document.addEventListener("dragover", (e) => {
  if (state.route === "inventory" && !$("#dialog")?.open && Array.from(e.dataTransfer?.types || []).includes("Files")) {
    e.preventDefault();
  }
});
document.addEventListener("drop", (e) => {
  if (state.route !== "inventory" || $("#dialog")?.open) return;
  const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/") || resolvePhotoMime(f));
  if (!files.length) return;
  e.preventDefault();
  photoBatchStudioModal(files);
});
window.addEventListener("resize", () => {
  positionPill();
  syncMenu();
});

// PWA Install API & beforeinstallprompt
let deferredInstallPrompt = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = $("#btn-pwa-install");
    if (btn) btn.style.display = "flex";
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    const btn = $("#btn-pwa-install");
    if (btn) btn.style.display = "none";
    toast("¡FLEXQR Stock instalado en tu dispositivo!");
  });

  // Online / Offline Status
  window.addEventListener("online", () => {
    document.body.classList.remove("is-offline");
    toast("Conexión a internet restablecida");
  });
  window.addEventListener("offline", () => {
    document.body.classList.add("is-offline");
    toast("Modo sin conexión · Los datos se actualizarán al reconectar");
  });

  // Real User Monitoring (Core Web Vitals -> /public/rum, sin costo en D1)
  if (typeof PerformanceObserver === "function" && typeof navigator?.sendBeacon === "function") {
    const rum = { app: "flexqr-stock-panel", path: "/panel", lcp_ms: null, cls: 0, inp_ms: null, ttfb_ms: null };
    try {
      const navEntry = performance?.getEntriesByType?.("navigation")?.[0];
      if (navEntry && navEntry.responseStart > 0) rum.ttfb_ms = Math.round(navEntry.responseStart);
    } catch {}
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) rum.lcp_ms = Math.round(last.startTime);
      }).observe({ type: "largest-contentful-paint", buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput && Number.isFinite(e.value)) rum.cls = Math.round((rum.cls + e.value) * 1000) / 1000;
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (Number.isFinite(e.duration)) rum.inp_ms = Math.max(rum.inp_ms || 0, Math.round(e.duration));
        }
      }).observe({ type: "event", buffered: true, durationThreshold: 40 });
    } catch {}
    let rumSent = false;
    window.addEventListener("pagehide", () => {
      if (rumSent || !state.remote) return;
      rumSent = true;
      try {
        navigator.sendBeacon(
          "/public/rum",
          JSON.stringify({
            ...rum,
            path: `/panel#${state.route}`,
            effective_type: navigator.connection?.effectiveType || null,
            viewport_w: window.innerWidth || null,
          }),
        );
      } catch {}
    }, { once: true });
  }

  // Service Worker Registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      let pendingSwReload = false;
      const canAutoReload = () =>
        !(state.cart && state.cart.size > 0) && !document.querySelector("#dialog[open]");
      const scheduleSwReload = () => {
        if (canAutoReload()) {
          toast("Nueva versión disponible · Actualizando…");
          setTimeout(() => {
            if (canAutoReload()) window.location.reload();
            else pendingSwReload = true;
          }, 1500);
        } else {
          pendingSwReload = true;
          toast("Nueva versión lista · Se aplicará al finalizar la venta actual");
        }
      };
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (pendingSwReload) return;
        scheduleSwReload();
      });
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          reg.addEventListener("updatefound", () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  scheduleSwReload();
                }
              });
            }
          });
        })
        .catch((err) => console.warn("SW registration error:", err));
    });
  }
}

try {
  const session = await api("session");
  csrf = session.token;
  state.remote = Boolean(session.remote);
  state.user = session.user || state.user;
  if (session.company) state.company = session.company;
  if (Array.isArray(session.companies)) state.companies = session.companies;
  if (typeof session.pending_appointments_count === "number") {
    state.pendingAppointmentsCount = session.pending_appointments_count;
  }
  if (state.remote) {
    state.mode = "real";
    const shortcutRoute = resolveInitialShortcutRoute();
    state.route =
      shortcutRoute ||
      (state.user.role === "cashier"
        ? "pos"
        : state.user.role === "inventory"
          ? "inventory"
          : "dashboard");
  }
  await load();
  const urlQuery = new URLSearchParams(location.search);
  const shortcutRoute = resolveInitialShortcutRoute();
  if (
    state.remote &&
    state.user?.role === "owner" &&
    (urlQuery.get("bienvenida") === "1" || (!shortcutRoute && state.onboarding?.completed === false))
  ) {
    state.route = "onboarding";
  } else if (shortcutRoute && !state.remote) {
    state.route = shortcutRoute;
  }
  if (typeof window !== "undefined") {
    window.addEventListener("hashchange", () => {
      const next = String(location.hash || "").replace(/^#\/?/, "").split("?")[0].trim().toLowerCase();
      if (next && routes[next] && routeAllowed(next) && state.route !== next) nav(next);
    });
  }
  shell();
  startPaymentAlertsPolling();
  if (
    state.remote &&
    !state.user?.is_super_admin &&
    (urlQuery.get("mostrar_citas") === "1" || state.subscription?.requires_activation)
  ) {
    const shownKey = `flexqr-citas-shown-${state.company?.id || "trial"}`;
    const forced = urlQuery.get("mostrar_citas") === "1";
    let already = false;
    try {
      already = sessionStorage.getItem(shownKey) === "1";
    } catch {}
    if (forced || !already) {
      try {
        sessionStorage.setItem(shownKey, "1");
      } catch {}
      if (forced && typeof history?.replaceState === "function") {
        urlQuery.delete("mostrar_citas");
        const cleanQs = urlQuery.toString();
        history.replaceState(null, "", location.pathname + (cleanQs ? `?${cleanQs}` : ""));
      }
      requestAnimationFrame(() => subscriptionPlansModal({ fromLogin: true }));
    }
  }
} catch (err) {
  const isOfflineBoot =
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    err instanceof TypeError ||
    /sin conexi[oó]n|network|failed to fetch/i.test(String(err?.message || ""));
  const cachedSnap = isOfflineBoot ? readOfflineBootstrapSnapshot() : null;
  if (cachedSnap?.boot) {
    state.offlineReadOnly = true;
    state.remote = Boolean(cachedSnap.session?.remote ?? true);
    if (cachedSnap.session?.user) state.user = cachedSnap.session.user;
    if (cachedSnap.session?.company) state.company = cachedSnap.session.company;
    if (Array.isArray(cachedSnap.session?.companies)) state.companies = cachedSnap.session.companies;
    state.mode = state.remote ? "real" : state.mode;
    const offlineShortcutRoute = resolveInitialShortcutRoute();
    state.route =
      offlineShortcutRoute ||
      (state.user?.role === "cashier"
        ? "pos"
        : state.user?.role === "inventory"
          ? "inventory"
          : "dashboard");
    applyBootstrapPayload(cachedSnap.boot);
    document.body.classList.add("is-offline");
    shell();
    toast("Modo sin conexión (solo lectura) · Mostrando últimos datos guardados");
  } else {
    $("#app").innerHTML =
      `<div class="boot"><h1>No se pudo abrir el espacio</h1><p>${esc(err.message)}</p><button class="button" id="retry">Reintentar</button></div>`;
    $("#retry").onclick = () => location.reload();
  }
}
}

