import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import worker from "../cloudflare/worker/worker.mjs";
import { hash, epoch, random, SESSION_COOKIE } from "../cloudflare/worker/auth.mjs";
import { createZipArchive, transmitToSunat, getOrCreateTestCertificate, SUNAT_DEVELOPER_PRESETS } from "../cloudflare/worker/sunat.mjs";
import { validateHttpsPaymentUrl, testCulqiConnection } from "../cloudflare/worker/culqi.mjs";
import { D1 } from "./helpers/d1-fixture.mjs";

const root = new URL("../", import.meta.url);
const origin = "https://stock.comunidadfortaleza.com";
const clientId = "test.apps.googleusercontent.com";
const PNG_BASE64 = Buffer.from([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0,
  0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 96, 0, 0, 0, 2, 0, 1, 226,
  33, 188, 51, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]).toString("base64");

function fixture(extraEnv = {}) {
  const db = new D1();
  const files = new Map();
  const env = {
    APP_ORIGIN: origin,
    GOOGLE_CLIENT_ID: clientId,
    SUNAT_MOCK: "1",
    CREDENTIAL_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    XILIANA_DB: db,
    PRODUCT_MEDIA: {
      async put(key, data, options) {
        files.set(key, { body: data, httpMetadata: options?.httpMetadata });
      },
      async get(key) {
        const item = files.get(key);
        if (!item) return null;
        return {
          ...item,
          async arrayBuffer() {
            return item.body.buffer.slice(item.body.byteOffset, item.body.byteOffset + item.body.byteLength);
          },
        };
      },
      async delete(key) {
        files.delete(key);
      },
    },
    ...extraEnv,
  };
  return { db, env, files };
}

async function loginSession(f, role = "owner") {
  const id = role === "owner" ? "owner-initial" : "test-" + role;
  const email = role === "owner" ? "fabrizziopelaez91@gmail.com" : `${role}@gmail.com`;
  if (role !== "owner") {
    f.db.sqlite
      .prepare("INSERT INTO users(id,email,name,role,created_at,updated_at) VALUES(?,?,?,?,?,?)")
      .run(id, email, role, role === "support" ? "cashier" : role, epoch(), epoch());
    if (role === "support") {
      f.db.sqlite.prepare("INSERT INTO user_role_overrides VALUES(?,'support')").run(id);
    }
  }
  const token = random();
  const csrf = random();
  f.db.sqlite
    .prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)")
    .run(await hash(token), id, csrf, epoch(), epoch() + 3600);
  return { id, email, csrf, token, cookie: `${SESSION_COOKIE}=${token}` };
}

async function call(f, path, s = null, payload = undefined, extra = {}) {
  const req = new Request(origin + path, {
    method: payload === undefined ? "GET" : "POST",
    headers: {
      ...(s ? { Cookie: s.cookie, "X-CSRF-Token": s.csrf } : {}),
      ...(payload === undefined ? {} : { Origin: origin, "Content-Type": "application/json" }),
      ...extra,
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  return worker.fetch(req, f.env, { waitUntil() {} });
}

test("/api/bootstrap consolidates state and rejects unauthenticated callers", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    assert.equal((await call(f, "/api/bootstrap")).status, 401);
    const res = await call(f, "/api/bootstrap?period=month", owner);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(Array.isArray(body.locations), true);
    assert.equal(Array.isArray(body.products), true);
    assert.equal(body.integrations.cloudflare.web_connected, true);
    assert.equal(typeof body.activeLocationId, "string");
    assert.ok(body.taxConfig);
  } finally {
    f.db.close();
  }
});

test("web category rules, /public/catalog-feed auto-sync, sold-out hiding, and /public/media/ guard", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    // 1. Producto web válido en "Cortos con brillo"
    const resDress = await call(f, "/api/products", owner, {
      sku: "WEB-BRILLO-001",
      name: "Vestido corto lentejuelas prueba",
      category: "Cortos con brillo",
      price_cents: 39900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(resDress.status, 200);
    await resDress.json();
    const dressDbRow = f.db.sqlite.prepare("SELECT web_published FROM products WHERE sku=?").get("WEB-BRILLO-001");
    assert.equal(dressDbRow.web_published, 1);

    // 2. Categoría interna sin tarjeta en web ("Exhibición interna") rechaza web_published=true y si se crea queda oculta
    const resInternalReject = await call(f, "/api/products", owner, {
      sku: "INTERNAL-EXHIB-001",
      name: "Prenda interna sin tarjeta",
      category: "Exhibición interna",
      price_cents: 18900,
      quantity: 3,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(resInternalReject.status, 400);

    const resInternal = await call(f, "/api/products", owner, {
      sku: "INTERNAL-EXHIB-001",
      name: "Prenda interna sin tarjeta",
      category: "Exhibición interna",
      price_cents: 18900,
      quantity: 3,
      web_published: false,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(resInternal.status, 200);
    await resInternal.json();
    const internalDbRow = f.db.sqlite.prepare("SELECT web_published FROM products WHERE sku=?").get("INTERNAL-EXHIB-001");
    assert.equal(internalDbRow.web_published, 0);

    // Intentar publicar manualmente una categoría sin tarjeta web devuelve 400
    const pubReject = await call(f, "/api/products/publication", owner, {
      sku: "INTERNAL-EXHIB-001",
      published: true,
      version: 0,
    });
    assert.equal(pubReject.status, 400);

    // 3. /public/catalog-feed incluye al vestido en vivo con su Código de Stock Manager (display_code), omite la categoría interna no publicada
    const feedRes1 = await call(f, "/public/catalog-feed");
    assert.equal(feedRes1.status, 200);
    const feed1 = await feedRes1.json();
    assert.equal(JSON.stringify(feed1).includes("INTERNAL-EXHIB-001"), false);
    assert.equal(feed1.live_items.length, 1);
    const liveDress = feed1.live_items[0];
    assert.equal(liveDress.name, "Vestido corto lentejuelas prueba");
    assert.equal(liveDress.category, "Vestidos cortos con brillo");
    assert.equal(liveDress.display_code, "WEB-BRILLO-001");
    assert.ok(liveDress.image.startsWith("/public/media/"), liveDress.image);

    // Imagen pública accesible solo mientras el producto está activo y con stock
    const mediaOk = await call(f, liveDress.image);
    assert.equal(mediaOk.status, 200);
    assert.equal((await call(f, "/public/media/..%2Fsecret.png")).status, 404);

    // 4. Si se agota el stock (0 unidades), desaparece de live_items y /public/media/ devuelve 404, pero sigue en el panel
    const countZero = await call(f, "/api/inventory/count", owner, {
      sku: "WEB-BRILLO-001",
      quantity: 0,
      version: 0,
      note: "Conteo a cero de prueba",
    });
    assert.equal(countZero.status, 200);

    const feed2 = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feed2.live_items.length, 0);
    const st = feed2.products.find((p) => p.catalog_id === liveDress.catalog_id);
    assert.equal(st?.status, "sold_out");
    assert.equal((await call(f, liveDress.image)).status, 404);

    // El panel sigue viendo el producto en /api/products para poder reponerlo
    const panelProducts = await (await call(f, "/api/products", owner)).json();
    assert.ok(panelProducts.some((p) => p.sku === "WEB-BRILLO-001" && p.available === 0));

    // 5. Cambiar categoría a "Exhibición interna" rechaza web_published=true (400) y al guardar sin publicar apaga web_published = 0
    const curVer = f.db.sqlite.prepare("SELECT version FROM products WHERE sku=?").get("WEB-BRILLO-001").version;
    const resRecatReject = await call(f, "/api/products/details", owner, {
      sku: "WEB-BRILLO-001",
      name: "Vestido recategorizado",
      category: "Exhibición interna",
      price_cents: 39900,
      web_published: true,
      version: curVer,
    });
    assert.equal(resRecatReject.status, 400);

    const resRecat = await call(f, "/api/products/details", owner, {
      sku: "WEB-BRILLO-001",
      name: "Vestido recategorizado",
      category: "Exhibición interna",
      price_cents: 39900,
      version: curVer,
    });
    assert.equal(resRecat.status, 200);
    const updatedRow = f.db.sqlite.prepare("SELECT web_published FROM products WHERE sku=?").get("WEB-BRILLO-001");
    assert.equal(updatedRow.web_published, 0);
  } finally {
    f.db.close();
  }
});

test("integration credentials allow saving pse_url for SUNAT", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    const res = await call(f, "/api/integration-credentials", owner, {
      provider: "sunat",
      environment: "live",
      values: {
        sol_user: "MODDATOS",
        sol_password: "moddatos123",
        pse_url: "https://ose.example.pe/ol-ti-itcpe/billService",
      },
    });
    assert.equal(res.status, 200);
    const countRow = f.db.sqlite
      .prepare("SELECT COUNT(*) n FROM integration_secrets WHERE provider='sunat' AND environment='live' AND field='pse_url'")
      .get();
    assert.equal(countRow.n, 1);
  } finally {
    f.db.close();
  }
});

test("transmitToSunat retries transient 503 and handles namespace faults & persistent 502 cleanly", async (t) => {
  const f = fixture({ SUNAT_MOCK: "0" });
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    f.db.close();
  });

  const doc = {
    id: "inv-1",
    doc_type: "03",
    serie: "B001",
    correlativo: "00000001",
    number_formatted: "B001-00000001",
    total_cents: 11800,
    subtotal_cents: 10000,
    igv_cents: 1800,
    tax_mode: "igv18",
    issued_at: epoch(),
    customer_doc_type: "1",
    customer_doc_number: "12345678",
    customer_name: "CLIENTE PRUEBA",
  };
  const lines = [{ sku: "SKU-1", name: "Vestido Prueba", quantity: 1, unit_price_cents: 11800 }];
  const cfg = {
    ruc: "20000000001",
    legal_name: "XILIANA BOUTIQUE",
    trade_name: "XILIANA BOUTIQUE",
    address: "AV. HORACIO URTEAGA 1438 TIENDA 166",
    ubigeo: "150113",
    environment: "test",
    tax_mode: "igv18",
  };

  // Case 1: 503 on first attempt, then valid CDR ZIP on second attempt
  const cdrXml = `<ar:ApplicationResponse xmlns:ar="urn:oasis:names:specification:ubl:schema:xsd:ApplicationResponse-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cac:DocumentResponse xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"><cac:Response><cbc:ResponseCode>0</cbc:ResponseCode><cbc:Description>La Boleta B001-00000001 ha sido aceptada</cbc:Description></cac:Response></cac:DocumentResponse></ar:ApplicationResponse>`;
  const cdrZip = await createZipArchive("R-20000000001-03-B001-00000001.xml", new TextEncoder().encode(cdrXml));
  const cdrBase64 = Buffer.from(cdrZip).toString("base64");

  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) return new Response("Service Unavailable", { status: 503 });
    return new Response(
      `<soap-env:Envelope xmlns:soap-env="http://schemas.xmlsoap.org/soap/envelope/"><soap-env:Body><ser:sendBillResponse xmlns:ser="http://service.sunat.gob.pe"><applicationResponse>${cdrBase64}</applicationResponse></ser:sendBillResponse></soap-env:Body></soap-env:Envelope>`,
      { status: 200 },
    );
  };
  const okRes = await transmitToSunat(f.env, doc, lines, cfg);
  assert.equal(calls, 2);
  assert.equal(okRes.sunat_status, "accepted");
  assert.equal(okRes.sunat_code, "0");

  // Case 2: Persistent 502 non-SOAP HTML => pending SUNAT_UNAVAILABLE (not rejected)
  globalThis.fetch = async () => new Response("<html>Bad Gateway</html>", { status: 502 });
  const unavailRes = await transmitToSunat(f.env, doc, lines, cfg);
  assert.equal(unavailRes.sunat_status, "pending");
  assert.equal(unavailRes.sunat_code, "SUNAT_UNAVAILABLE");

  // Case 3: Prefixed soapenv:faultcode / soapenv:faultstring => rejected
  globalThis.fetch = async () =>
    new Response(
      `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body><soapenv:Fault><soapenv:faultcode>soapenv:Client.1033</soapenv:faultcode><soapenv:faultstring>El comprobante ya fue informado</soapenv:faultstring></soapenv:Fault></soapenv:Body></soapenv:Envelope>`,
      { status: 500 },
    );
  const faultRes = await transmitToSunat(f.env, doc, lines, cfg);
  assert.equal(faultRes.sunat_status, "rejected");
  assert.equal(faultRes.sunat_code, "soapenv:Client.1033");
});

test("/public/catalog-feed exposes boolean-only branch availability and rich 2000-char notes", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");

    // Crear segunda sede ("Shopping Way")
    const locRes = await call(f, "/api/locations", owner, {
      name: "Shopping Way",
      address: "Jr. Mariscal Luzuriaga 442",
      active: true,
    });
    assert.equal(locRes.status, 200);
    const locs = await (await call(f, "/api/locations", owner)).json();
    const shopWay = locs.find((l) => l.name === "Shopping Way");
    assert.ok(shopWay);

    const richNote = "**Tela satinada premium**\n• **Corte:** sirena con caída fluida\n• **Ideal para:** gala nocturna";
    const createRes = await call(f, "/api/products", owner, {
      sku: "WEB-BRANCH-001",
      name: "Vestido Esmeralda Gala",
      category: "Largos",
      price_cents: 48900,
      size: "M",
      color: "Verde esmeralda",
      note: richNote,
      web_published: true,
      branch_stocks: [
        { location_id: "location-main", quantity: 74291 },
        { location_id: shopWay.id, quantity: 0 },
      ],
    });
    assert.equal(createRes.status, 200);
    const ver0 = f.db.sqlite.prepare("SELECT version FROM products WHERE sku=?").get("WEB-BRANCH-001").version;
    const pubAck = await call(f, "/api/products/publication", owner, {
      sku: "WEB-BRANCH-001",
      published: true,
      risk_confirmed: true,
      version: ver0,
    });
    assert.equal(pubAck.status, 200);

    const feed1 = await (await call(f, "/public/catalog-feed")).json();
    assert.ok(Array.isArray(feed1.locations));
    assert.equal(feed1.locations.length >= 2, true);
    const live = feed1.live_items.find((x) => x.name === "Vestido Esmeralda Gala");
    assert.ok(live);
    assert.equal(live.note, richNote);
    assert.ok(Array.isArray(live.available_locations));

    const mainBranch1 = live.available_locations.find((b) => b.id === "location-main");
    const wayBranch1 = live.available_locations.find((b) => b.id === shopWay.id);
    assert.equal(mainBranch1.in_stock, true);
    assert.equal(wayBranch1.in_stock, false);

    // Nunca filtrar cantidades numéricas ni SKUs internos en available_locations
    for (const branch of live.available_locations) {
      assert.equal("quantity" in branch, false);
      assert.equal("on_hand" in branch, false);
      assert.equal("available" in branch, false);
      assert.equal("reserved" in branch, false);
      assert.equal("sku" in branch, false);
      assert.deepEqual(
        Object.keys(branch).sort(),
        ["address", "id", "in_stock", "is_default", "name"],
      );
    }
    const serialized = JSON.stringify(live.available_locations);
    assert.equal(serialized.includes("74291"), false);
    assert.equal(serialized.includes("WEB-BRANCH-001"), false);
    assert.equal("sku" in live, false);

    // Actualizar descripción larga (>1500 chars) y trasladar stock solo a Shopping Way
    const longNote = "**Detalles exclusivos**\n• " + "A".repeat(1600);
    const curVer = f.db.sqlite.prepare("SELECT version FROM products WHERE sku=?").get("WEB-BRANCH-001").version;
    const updRes = await call(f, "/api/products/details", owner, {
      sku: "WEB-BRANCH-001",
      name: "Vestido Esmeralda Gala",
      category: "Largos",
      price_cents: 48900,
      note: longNote,
      web_published: true,
      version: curVer,
      branch_stocks: [
        { location_id: "location-main", quantity: 0 },
        { location_id: shopWay.id, quantity: 3 },
      ],
    });
    assert.equal(updRes.status, 200);

    const feed2 = await (await call(f, "/public/catalog-feed")).json();
    const live2 = feed2.live_items.find((x) => x.name === "Vestido Esmeralda Gala");
    assert.equal(live2.note.length, longNote.length);
    const mainBranch2 = live2.available_locations.find((b) => b.id === "location-main");
    const wayBranch2 = live2.available_locations.find((b) => b.id === shopWay.id);
    assert.equal(mainBranch2.in_stock, false);
    assert.equal(wayBranch2.in_stock, true);
  } finally {
    f.db.close();
  }
});

test("Panel UX: analyzeProductReadiness, etiquetas dinámicas, alertas y responsive sin desbordes", () => {
  const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  const stylesCss = readFileSync(new URL("../app/styles.css", import.meta.url), "utf8");

  const officialMatch = appJs.match(/const OFFICIAL_CATEGORIES = \[[\s\S]*?\];/);
  const webCardsMatch = appJs.match(/const WEB_CARD_CATEGORIES = \[[\s\S]*?\];/);
  const webCatMatch = appJs.match(/const WEB_CATEGORY_SET = new Set\([^\)]*\)\s*;?/);
  const aliasMatch = appJs.match(/const CATEGORY_ALIAS_MAP = new Map\(\[[\s\S]*?\]\);/);
  const canonFnMatch = appJs.match(/function canonicalCategory\(raw\) \{[\s\S]*?\n\}/);
  const tabLabelFnMatch = appJs.match(/function getWebDetailTabLabel\([\s\S]*?\n\}/);
  const readinessFnMatch = appJs.match(/function analyzeProductReadiness\(snap = \{\}\) \{[\s\S]*?\n\}/);
  const syncMenuMatch = appJs.match(/function syncMenu\(\) \{[\s\S]*?\n\}/);
  const noticeMatch = appJs.match(/function notice\(\) \{[\s\S]*?\n\}/);

  assert.ok(officialMatch, "Debe existir OFFICIAL_CATEGORIES");
  assert.ok(webCardsMatch, "Debe existir WEB_CARD_CATEGORIES");
  assert.ok(webCatMatch, "Debe existir WEB_CATEGORY_SET");
  assert.ok(aliasMatch, "Debe existir CATEGORY_ALIAS_MAP");
  assert.ok(canonFnMatch, "Debe existir canonicalCategory");
  assert.ok(tabLabelFnMatch, "Debe existir getWebDetailTabLabel");
  assert.ok(readinessFnMatch, "Debe existir analyzeProductReadiness");
  assert.ok(syncMenuMatch, "Debe existir syncMenu");
  assert.ok(noticeMatch, "Debe existir notice");

  const sandbox = {
    state: { mode: "real", dashboard: { unknown_stock: 1 } },
    matchMedia: () => ({ matches: true }),
    document: { body: { classList: { contains: () => false } } },
    $: () => null,
    icon: () => "",
  };
  vm.createContext(sandbox);
  vm.runInContext(
     `${officialMatch[0]}
      ${webCardsMatch[0]}
      ${webCatMatch[0]}
      ${aliasMatch[0]}
      ${canonFnMatch[0]}
      ${tabLabelFnMatch[0]}
      ${readinessFnMatch[0]}
      ${syncMenuMatch[0]}
      ${noticeMatch[0]}
      globalThis.__officialCategories = OFFICIAL_CATEGORIES;
      globalThis.__webCards = WEB_CARD_CATEGORIES;`,
    sandbox,
  );

  // 0. Orden exacto y sinónimos deduplicados de las 10 categorías oficiales
  assert.deepEqual(Array.from(sandbox.__officialCategories), [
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
  assert.equal(sandbox.canonicalCategory("Cortos"), "Vestidos cortos");
  assert.equal(sandbox.canonicalCategory("Vestido Cortos Brillos"), "Vestidos cortos con brillo");
  assert.equal(sandbox.canonicalCategory("Vestidos Bandages"), "Bandage");
  assert.equal(sandbox.canonicalCategory("Brallett"), "Brallete");
  assert.equal(sandbox.canonicalCategory("Brallette"), "Brallete");
  assert.equal(sandbox.canonicalCategory("Enterizo"), "Enterizos");
  assert.equal(sandbox.canonicalCategory("Gala"), "Vestidos largos de gala");

  // 1. Etiqueta de pestaña dinámica según categoría y 10 colecciones web sincronizadas
  assert.deepEqual(Array.from(sandbox.__webCards), [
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
  assert.equal(sandbox.getWebDetailTabLabel("Accesorios"), "Al abrir el accesorio");
  assert.equal(sandbox.getWebDetailTabLabel("Vestidos cortos con brillo"), "Al abrir el vestido");
  assert.equal(sandbox.getWebDetailTabLabel("Cortos con brillo"), "Al abrir el vestido");
  assert.equal(sandbox.getWebDetailTabLabel("Vestidos largos de gala"), "Al abrir el vestido");
  assert.equal(sandbox.getWebDetailTabLabel("Brallete"), "Al abrir la prenda");
  assert.equal(sandbox.getWebDetailTabLabel("Faldas"), "Al abrir la prenda");
  assert.equal(sandbox.getWebDetailTabLabel("Enterizos"), "Al abrir la prenda");
  assert.equal(sandbox.getWebDetailTabLabel("Exhibición interna"), "Al abrir en la web");

  // 2. Checklist de datos faltantes obligatorios
  const missingReq = sandbox.analyzeProductReadiness({
    name: " ",
    category: "",
    priceRaw: "",
    countedBranches: 0,
    hasAnyStock: false,
    inWebCat: false,
    wantWeb: false,
    photos: [],
  });
  assert.equal(missingReq.canSave, false);
  assert.equal(
    missingReq.requiredMissing.map((x) => x.key).join(","),
    "name,category,price",
  );

  // 3. Campos obligatorios llenos, pero web marcada sin foto ni stock
  const missingWeb = sandbox.analyzeProductReadiness({
    name: "Vestido Luna",
    category: "Largos",
    priceRaw: "249.00",
    countedBranches: 0,
    hasAnyStock: false,
    inWebCat: true,
    wantWeb: true,
    photos: [],
    note: "",
  });
  assert.equal(missingWeb.canSave, true);
  assert.equal(missingWeb.needsWebBlockConfirm, true);
  assert.equal(missingWeb.canPublishNow, false);
  assert.equal(
    missingWeb.webMissing.map((x) => x.key).join(","),
    "photo,stock",
  );
  assert.equal(missingWeb.optionalTips.length, 1);

  // 4. Producto 100% completo para publicar en web
  const completeWeb = sandbox.analyzeProductReadiness({
    name: "Vestido Esmeralda",
    category: "Largos",
    priceRaw: "350",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/1.jpg"],
    note: "**Corte sirena**",
  });
  assert.equal(completeWeb.canSave, true);
  assert.equal(completeWeb.needsWebBlockConfirm, false);
  assert.equal(completeWeb.canPublishNow, true);
  assert.equal(completeWeb.requiredMissing.length, 0);
  assert.equal(completeWeb.webMissing.length, 0);

  // 5. syncMenu null-safe y gramática singular/plural en notice()
  assert.doesNotThrow(() => sandbox.syncMenu());
  assert.match(sandbox.notice(), /de 1 producto para empezar/);
  assert.doesNotMatch(sandbox.notice(), /1 productos/);
  sandbox.state.dashboard.unknown_stock = 3;
  assert.match(sandbox.notice(), /de 3 productos para empezar/);

  // 6. Contratos UX de vista previa completa y modal principal
  assert.equal(appJs.includes("Listo, volver al producto"), false);
  assert.match(appJs, /← Volver al producto/);
  assert.match(appJs, /Guardar datos/);
  assert.match(appJs, /prod-readiness-bar/);
  assert.match(appJs, /wfs-readiness-banner/);
  assert.match(appJs, /modalForm\.noValidate = true/);

  // 7. Reglas CSS anti-desborde móvil y escritorio en @media (max-width: 820px)
  const media820Start = stylesCss.indexOf("@media (max-width: 820px)");
  assert.ok(media820Start > 0);
  const mediaBlock = stylesCss.slice(media820Start);
  assert.match(mediaBlock, /width:\s*100vw/);
  assert.match(mediaBlock, /max-width:\s*100vw/);
  assert.match(mediaBlock, /\.web-studio-body\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(mediaBlock, /\.web-studio-detail-grid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test("Culqi multi-modo (CulqiLink, POS CulqiFull, API v2), seguridad y Configuración minimalista", async () => {
  const f = fixture({ CULQI_MOCK: "1" });
  try {
    const owner = await loginSession(f, "owner");
    const support = await loginSession(f, "support");
    const cashier = await loginSession(f, "cashier");
    const inventory = await loginSession(f, "inventory");

    // 1. Validación estricta anti-SSRF / HTTPS en enlaces CulqiLink
    assert.equal(validateHttpsPaymentUrl("http://culqilink.com/xiliana").valid, false);
    assert.equal(validateHttpsPaymentUrl("https://localhost/pay").valid, false);
    assert.equal(validateHttpsPaymentUrl("https://192.168.1.50/pay").valid, false);
    assert.equal(validateHttpsPaymentUrl("https://user:pass@culqilink.com/pay").valid, false);
    const validLink = validateHttpsPaymentUrl("https://culqilink.com/xiliana-boutique");
    assert.equal(validLink.valid, true);
    assert.equal(validLink.isCulqiDomain, true);

    // 2. Permisos RBAC en endpoints Culqi
    assert.equal((await call(f, "/api/integrations/test-culqi", cashier, {})).status, 403);
    assert.equal((await call(f, "/api/integrations/culqi-config", cashier, { method: "pos_culqifull" })).status, 403);
    assert.equal((await call(f, "/api/integrations/test-culqi", inventory, {})).status, 403);

    // 3. Prueba API Culqi sin llaves guardadas responde alcance real + requiere llaves de comercio
    const noKeyRes = await call(f, "/api/integrations/test-culqi", support, { target: "api", environment: "test" });
    assert.equal(noKeyRes.status, 200);
    const noKeyBody = await noKeyRes.json();
    assert.equal(noKeyBody.ok, false);
    assert.equal(noKeyBody.reached_culqi, true);
    assert.equal(noKeyBody.requires_merchant_keys, true);
    assert.equal(noKeyBody.http_status, 401);

    // 4. Rechazo de mezcla de prefijos test/live y prueba con llave efímera sin guardarla
    const badPrefix = await testCulqiConnection(
      f.env,
      { id: support.id, email: "support@example.com", role: "support" },
      { target: "api", environment: "test", test_secret_key: "sk_live_invalidmix123456" },
    );
    assert.equal(badPrefix.ok, false);
    assert.match(badPrefix.summary, /sk_test_/);

    const ephemeralSecret = "sk_test_ephemeralprobe123456";
    let sawAuthHeader = "";
    const mockedLiveOk = await testCulqiConnection(
      f.env,
      { id: support.id, email: "support@example.com", role: "support" },
      { target: "api", environment: "test", test_secret_key: ephemeralSecret },
      async (reqUrl, init) => {
        sawAuthHeader = init?.headers?.Authorization || "";
        assert.equal(reqUrl, "https://api.culqi.com/v2/charges?limit=1");
        return new Response(JSON.stringify({ data: [], paging: {} }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    );
    assert.equal(sawAuthHeader, `Bearer ${ephemeralSecret}`);
    assert.equal(mockedLiveOk.ok, true);
    assert.equal(mockedLiveOk.http_status, 200);
    assert.equal(JSON.stringify(mockedLiveOk).includes(ephemeralSecret), false);
    assert.equal(f.db.sqlite.prepare("SELECT COUNT(*) n FROM integration_secrets").get().n, 0);

    // 5. Propietario guarda llaves encriptadas y verifica desde backend sin exponer secretos
    const saveCreds = await call(f, "/api/integration-credentials", owner, {
      provider: "culqi",
      environment: "test",
      values: {
        public_key: "pk_test_xiliana1234567890",
        secret_key: "sk_test_xiliana1234567890",
      },
    });
    assert.equal(saveCreds.status, 200);

    const savedApiTest = await (await call(f, "/api/integrations/test-culqi", owner, { target: "api", environment: "test" })).json();
    assert.equal(savedApiTest.ok, true);
    assert.equal(savedApiTest.source, "saved");
    assert.equal(JSON.stringify(savedApiTest).includes("sk_test_xiliana1234567890"), false);

    // 6. Soporte puede configurar CulqiLink y POS CulqiFull sin tocar llaves privadas
    const saveLink = await call(f, "/api/integrations/culqi-config", support, {
      method: "culqilink",
      payment_link: "https://culqilink.com/xiliana-boutique",
      environment: "test",
    });
    assert.equal(saveLink.status, 200);

    const testLink = await (await call(f, "/api/integrations/test-culqi", support, { target: "culqilink" })).json();
    assert.equal(testLink.ok, true);
    assert.equal(testLink.is_culqi_domain, true);

    const boot = await (await call(f, "/api/bootstrap", support)).json();
    const integ = await (await call(f, "/api/integrations", support)).json();
    assert.equal(boot.integrations.culqi.method, "culqilink");
    assert.equal(boot.integrations.culqi.connected, true);
    assert.equal(boot.integrations.culqi.web_checkout_ready, true);
    assert.equal(integ.culqi.method, "culqilink");
    assert.equal(integ.culqi.payment_link, "https://culqilink.com/xiliana-boutique");

    // 7. Cambiar a POS físico CulqiFull mantiene connected=true y web_checkout_ready=false
    const savePos = await call(f, "/api/integrations/culqi-config", owner, {
      method: "pos_culqifull",
      terminal_label: "POS CulqiFull Caja 1",
    });
    assert.equal(savePos.status, 200);
    const integPos = await (await call(f, "/api/integrations", owner)).json();
    assert.equal(integPos.culqi.method, "pos_culqifull");
    assert.equal(integPos.culqi.connected, true);
    assert.equal(integPos.culqi.web_checkout_ready, false);

    // 8. Contratos UI minimalistas de Configuración y Service Worker v6
    const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
    const stylesCss = readFileSync(new URL("../app/styles.css", import.meta.url), "utf8");
    assert.match(appJs, /class="settings-stack"/);
    assert.equal(appJs.includes("settings-grid"), false);
    assert.match(appJs, /culqi-mode-item/);
    assert.match(appJs, /function culqiConfigModal/);
    assert.match(appJs, /function testCulqiModal/);
    assert.match(appJs, /Probar conexión Culqi/);
    assert.match(stylesCss, /\.settings-stack/);
    assert.match(stylesCss, /\.culqi-mode-item/);
  } finally {
    f.db.close();
  }
});

test("Subida de fotos: resolvePhotoMime y captura segura de FileList antes de limpiar value", () => {
  const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  const mimeFnMatch = appJs.match(/function resolvePhotoMime\(file\) \{[\s\S]*?\n\}/);
  assert.ok(mimeFnMatch, "Debe existir resolvePhotoMime");

  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(mimeFnMatch[0], sandbox);

  assert.equal(sandbox.resolvePhotoMime({ type: "image/jpeg", name: "a.jpg" }), "image/jpeg");
  assert.equal(sandbox.resolvePhotoMime({ type: "image/jpg", name: "b.JPG" }), "image/jpeg");
  assert.equal(sandbox.resolvePhotoMime({ type: "", name: "foto.jpeg" }), "image/jpeg");
  assert.equal(sandbox.resolvePhotoMime({ type: "application/octet-stream", name: "vestido.webp" }), "image/webp");
  assert.equal(sandbox.resolvePhotoMime({ type: "", name: "archivo.png" }), "image/png");
  assert.equal(sandbox.resolvePhotoMime({ type: "image/gif", name: "anim.gif" }), "");

  // Asegurar que no regrese el bug de FileList viva (limpiar value antes de copiar files)
  assert.match(appJs, /const picked = Array\.from\(e\.target\?\.files \|\| \[\]\);/);
  assert.doesNotMatch(appJs, /const files = e\.target\.files;\s*e\.target\.value = "";/);
});

test("/public/catalog-feed devuelve category_counts en tiempo real solo de prendas web publicadas y verificadas", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    // Base inicial vacía: las 7 colecciones empiezan en 0
    const resEmpty = await call(f, "/public/catalog-feed");
    assert.equal(resEmpty.status, 200);
    assert.equal(
      resEmpty.headers.get("Cache-Control"),
      "no-cache, no-store, must-revalidate",
    );
    const emptyFeed = await resEmpty.json();
    assert.equal(emptyFeed.category_counts["Vestidos cortos con brillo"], 0);
    assert.equal(emptyFeed.total_web_models, 0);

    // 1. Prenda verificada con web_published=1 y stock=2 suma +1 (acepta categoría oficial y alias legacy)
    await call(f, "/api/products", owner, {
      sku: "CNT-WEB-1",
      name: "Vestido Corto Brillo Verificado",
      category: "Vestidos cortos con brillo",
      price_cents: 32900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });

    // 2. Borrador en product_drafts NO debe sumar
    await call(f, "/api/product-drafts", owner, {
      images: [{ data: PNG_BASE64 }],
    });

    // 3. Producto en categoría web con web_published=0 NO debe sumar
    await call(f, "/api/products", owner, {
      sku: "CNT-HIDDEN-1",
      name: "Vestido Corto Oculto",
      category: "Cortos con brillo",
      price_cents: 29900,
      quantity: 3,
      web_published: false,
      images: [{ data: PNG_BASE64 }],
    });

    // 4. Producto agotado con stock 0 NO debe sumar aunque web_published=1
    await call(f, "/api/products", owner, {
      sku: "CNT-ZERO-1",
      name: "Vestido Gala Agotado",
      category: "Gala",
      price_cents: 45900,
      quantity: 0,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });

    // 4b. Alias Brallett -> Brallete y Faldas SÍ permiten publicación web y suman en category_counts
    const bralletPub = await call(f, "/api/products", owner, {
      sku: "CNT-BRALLET-1",
      name: "Brallete Perlas Prueba",
      category: "Brallett",
      price_cents: 12900,
      quantity: 1,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(bralletPub.status, 200);

    const faldaPub = await call(f, "/api/products", owner, {
      sku: "CNT-FALDA-1",
      name: "Falda Short Cristales Prueba",
      category: "Falda",
      price_cents: 15900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(faldaPub.status, 200);

    // Categoría interna fuera de las 9 colecciones rechaza publicación web (400)
    const unmappedReject = await call(f, "/api/products", owner, {
      sku: "CNT-EXHIB-1",
      name: "Prenda Exhibición Interna",
      category: "Exhibición interna",
      price_cents: 19900,
      quantity: 1,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(unmappedReject.status, 400);

    const feed1 = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feed1.category_counts["Vestidos cortos con brillo"], 1);
    assert.equal(feed1.category_counts["Vestidos largos de gala"], 0);
    assert.equal(feed1.category_counts["Brallete"], 1);
    assert.equal(feed1.category_counts["Faldas"], 1);
    assert.equal(feed1.total_web_models, 3);

    // 5. Ocultar de la web la prenda verificada baja el contador correspondiente sin tocar Brallete/Faldas
    const row = f.db.sqlite.prepare("SELECT version FROM products WHERE sku=?").get("CNT-WEB-1");
    await call(f, "/api/products/publication", owner, {
      sku: "CNT-WEB-1",
      published: false,
      version: row.version,
    });

    const feed2 = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feed2.category_counts["Vestidos cortos con brillo"], 0);
    assert.equal(feed2.category_counts["Brallete"], 1);
    assert.equal(feed2.category_counts["Faldas"], 1);
    assert.equal(feed2.total_web_models, 2);
  } finally {
    f.db.close();
  }
});

test("Proveedores: calificación 1 a 3 (Mala, Bueno, Excelente), ordenamiento y clasificación por nivel", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");

    // 1. Crear proveedor con calificación 3 (Excelente)
    const createTop = await call(f, "/api/suppliers", owner, {
      name: "Atelier Perlas VIP",
      contact_name: "Lucía",
      rating: 3,
      active: true,
    });
    assert.equal(createTop.status, 200);
    const createdTop = await createTop.json();
    assert.equal(createdTop.rating, 3);

    // 2. Crear otro sin calificar y otro con calificación 2 (Bueno)
    const createMid = await call(f, "/api/suppliers", owner, {
      name: "Textiles Lima Sur",
      rating: 2,
      active: true,
    });
    assert.equal(createMid.status, 200);
    const createdMid = await createMid.json();

    const createUnrated = await call(f, "/api/suppliers", owner, {
      name: "ZProveedor Sin Calificar",
      active: true,
    });
    assert.equal(createUnrated.status, 200);
    const createdUnrated = await createUnrated.json();

    // 3. Validaciones 400 para calificaciones fuera de 1..3 o no enteras
    for (const badRating of [0, 4, 10, -1, 2.5, "abc", true]) {
      const badRes = await call(f, "/api/suppliers", owner, {
        name: "Proveedor Inválido",
        rating: badRating,
      });
      assert.equal(badRes.status, 400, `Debe rechazar calificación ${String(badRating)}`);
    }

    // 4. Actualizar calificación vía POST /api/suppliers/rating (1 = Mala, null = quitar)
    const rateLow = await call(f, "/api/suppliers/rating", owner, {
      id: createdMid.id,
      rating: 1,
    });
    assert.equal(rateLow.status, 200);
    assert.equal((await rateLow.json()).rating, 1);

    // Cajero no puede calificar proveedores (403); ID inexistente devuelve 404
    const rateForbidden = await call(f, "/api/suppliers/rating", cashier, {
      id: createdTop.id,
      rating: 2,
    });
    assert.equal(rateForbidden.status, 403);

    const rateMissing = await call(f, "/api/suppliers/rating", owner, {
      id: "sup-inexistente",
      rating: 3,
    });
    assert.equal(rateMissing.status, 404);

    // 5. GET /api/suppliers ordena activos de mayor calificación (3) a menor (1) y luego sin calificar (COALESCE 0)
    const list = await (await call(f, "/api/suppliers", owner)).json();
    assert.equal(list[0].id, createdTop.id);
    assert.equal(list[0].rating, 3);
    assert.equal(list[1].id, createdMid.id);
    assert.equal(list[1].rating, 1);
    assert.equal(list[2].id, createdUnrated.id);
    assert.equal(list[2].rating, null);

    // Auditoría registra supplier.rate
    const audit = f.db.sqlite.prepare("SELECT action, after_json FROM audit_log WHERE target_id=? ORDER BY rowid DESC LIMIT 1").get(createdMid.id);
    assert.equal(audit.action, "supplier.rate");
    assert.equal(JSON.parse(audit.after_json).rating, 1);

    // 6. Verificar escala 1..3 y clasificaciones del UI (app.js)
    const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
    const scaleMatch = appJs.match(/const SUPPLIER_RATING_SCALE = \[[\s\S]*?\];/);
    const tierFnMatch = appJs.match(/function getSupplierTier\(rating\) \{[\s\S]*?\n\}/);
    assert.ok(scaleMatch, "Debe existir SUPPLIER_RATING_SCALE");
    assert.ok(tierFnMatch, "Debe existir getSupplierTier");
    const uiCtx = {};
    vm.createContext(uiCtx);
    vm.runInContext(`${scaleMatch[0]}\n${tierFnMatch[0]}\nglobalThis.__scale = SUPPLIER_RATING_SCALE;\nglobalThis.__tier = getSupplierTier;`, uiCtx);
    assert.equal(uiCtx.__scale.length, 3);
    assert.deepEqual(Array.from(uiCtx.__scale[0]), [3, "3 · Excelente"]);
    assert.deepEqual(Array.from(uiCtx.__scale[1]), [2, "2 · Bueno"]);
    assert.deepEqual(Array.from(uiCtx.__scale[2]), [1, "1 · Mala"]);
    assert.equal(uiCtx.__tier(3).label, "Excelente");
    assert.equal(uiCtx.__tier(2).label, "Bueno");
    assert.equal(uiCtx.__tier(1).label, "Mala");
    assert.equal(uiCtx.__tier(null).label, "Sin calificar");
    assert.ok(appJs.includes('id="prod-supplier-rating-box"'), "Nuevo/Editar producto debe incluir cuadro de calificación del proveedor");
    assert.ok(appJs.includes('id="prod-supplier-rating"'), "Nuevo/Editar producto debe incluir menú desplegable editable de calificación 1-3");
    assert.ok(appJs.includes('id="prod-supplier-tier-badge"'), "Nuevo/Editar producto debe mostrar badge de clasificación del proveedor");
    assert.ok(appJs.includes('id="quick-supplier-rating"'), "Agregar proveedor rápido debe permitir elegir calificación 1-3");
    assert.ok(appJs.includes('id="btn-gen-sku"'), "Nuevo producto debe incluir botón Generar código para SKU");
    assert.ok(appJs.includes('id="prod-sku"'), "Nuevo producto debe incluir id prod-sku para auto-generación");
    assert.ok(appJs.includes('function generateUniqueProductSku()'), "app.js debe incluir generateUniqueProductSku()");
  } finally {
    f.db.close();
  }
});

test("SKU vacío se auto-genera como código numérico único en /api/products y /public/catalog-feed expone display_code", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const r1 = await call(f, "/api/products", owner, {
      name: "Vestido Sin SKU Manual",
      category: "Vestidos largos de gala",
      price_cents: 59900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(r1.status, 200);
    const b1 = await r1.json();
    assert.match(String(b1.sku), /^\d{4,}$/);
    assert.ok(b1.message.includes(b1.sku));

    const r2 = await call(f, "/api/products", owner, {
      sku: "   ",
      name: "Vestido Con SKU Espacios",
      category: "Bandage",
      price_cents: 34900,
      quantity: 1,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(r2.status, 200);
    const b2 = await r2.json();
    assert.match(String(b2.sku), /^\d{4,}$/);
    assert.notEqual(b1.sku, b2.sku);

    const feed = await (await call(f, "/public/catalog-feed")).json();
    const item1 = feed.live_items.find((it) => it.name === "Vestido Sin SKU Manual");
    assert.ok(item1);
    assert.equal(item1.display_code, b1.sku);
  } finally {
    f.db.close();
  }
});

test("Actualizar fotos/portada con foto nueva promovida, reordenamiento de galería y /public/catalog-feed sync", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.ok(appJs.includes("data-make-cover="), "app.js debe unificar el botón Hacer portada para existentes y nuevas");
    assert.ok(appJs.includes("cover_staged_index"), "app.js debe enviar cover_staged_index al promover una foto nueva");
    assert.ok(appJs.includes("photo_order"), "app.js debe enviar photo_order completo");

    // 1. Crear producto con foto inicial A
    const cr = await call(f, "/api/products", owner, {
      sku: "6092",
      name: "Vestido Bandage Prueba Fotos",
      category: "Bandage",
      price_cents: 37900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64, name: "a.png", type: "image/png" }],
    });
    assert.equal(cr.status, 200);
    const p1 = (await (await call(f, "/api/products", owner)).json()).find((x) => x.sku === "6092");
    const imgs1 = await (await call(f, "/api/products/images?sku=6092", owner)).json();
    assert.equal(imgs1.length, 1);
    const imgAPath = p1.image;

    // 2. Subir foto nueva B (diferente contenido SHA) y promoverla como portada (staged index 0 -> cover)
    const PNG_ALT_BASE64 = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0,
      0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 15, 4, 0, 9, 251, 3,
      253, 167, 132, 169, 98, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ]).toString("base64");

    const updPromote = await call(f, "/api/products/details", owner, {
      sku: "6092",
      version: p1.version,
      name: "Vestido Bandage Prueba Fotos",
      category: "Bandage",
      price_cents: 37900,
      web_published: true,
      cover_staged_index: 0,
      photo_order: [
        { type: "staged", index: 0 },
        { type: "existing", source_path: imgAPath, url: "/" + imgAPath },
      ],
      images: [{ data: PNG_ALT_BASE64, name: "b.png", type: "image/png" }],
    });
    assert.equal(updPromote.status, 200);

    const p2 = (await (await call(f, "/api/products", owner)).json()).find((x) => x.sku === "6092");
    const imgs2 = await (await call(f, "/api/products/images?sku=6092", owner)).json();
    assert.equal(imgs2.length, 2, "Debe conservar ambas fotos en galería");
    assert.equal(imgs2[0].position, 0);
    assert.equal(imgs2[1].position, 1);
    assert.equal("/" + p2.image, imgs2[0].url, "products.image debe coincidir exactamente con position 0");
    assert.notEqual(p2.image, imgAPath, "La portada debe haberse actualizado a la foto nueva B");
    assert.equal(imgs2[1].url, "/" + imgAPath, "La foto anterior A debe quedar en position 1");

    const feed1 = await (await call(f, "/public/catalog-feed")).json();
    const live1 = feed1.live_items.find((it) => it.display_code === "6092");
    assert.ok(live1);
    assert.equal(live1.images.length, 2);
    assert.equal(live1.image, live1.images[0], "live_item.image debe coincidir con images[0] en catalog-feed");
    assert.equal(live1.image, "/public/media/" + p2.image.replace(/^uploads\//, ""));

    // 3. Reordenar fotos existentes (sin subir nuevas) poniendo A nuevamente como portada
    const updReorder = await call(f, "/api/products/details", owner, {
      sku: "6092",
      version: p2.version,
      name: "Vestido Bandage Prueba Fotos",
      category: "Bandage",
      price_cents: 37900,
      web_published: true,
      cover_image: imgAPath,
      photo_order: [
        { type: "existing", source_path: imgAPath, url: "/" + imgAPath },
        { type: "existing", source_path: p2.image, url: "/" + p2.image },
      ],
      images_retained: true,
    });
    assert.equal(updReorder.status, 200);

    const p3 = (await (await call(f, "/api/products", owner)).json()).find((x) => x.sku === "6092");
    const imgs3 = await (await call(f, "/api/products/images?sku=6092", owner)).json();
    assert.equal(p3.image, imgAPath, "La portada debe volver a A tras reordenar");
    assert.equal(imgs3[0].url, "/" + imgAPath, "position 0 debe actualizarse a A");
    assert.equal(imgs3[1].url, "/" + p2.image, "position 1 debe pasar a B");

    const feed2 = await (await call(f, "/public/catalog-feed")).json();
    const live2 = feed2.live_items.find((it) => it.display_code === "6092");
    assert.equal(live2.image, "/public/media/" + imgAPath.replace(/^uploads\//, ""));
    assert.equal(live2.images[0], live2.image);
    assert.equal(live2.images[1], "/public/media/" + p2.image.replace(/^uploads\//, ""));
  } finally {
    f.db.close();
  }
});

test("Liquidación: original_price_cents se persiste en D1, se expone en /public/catalog-feed y app.js tiene apartado dedicado", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.ok(appJs.includes('id="prod-liquidation-box"'), "app.js debe incluir apartado #prod-liquidation-box");
    assert.ok(appJs.includes('id="prod-original-price"'), "app.js debe incluir campo #prod-original-price");
    assert.ok(appJs.includes('id="wfs-original-price"'), "Full Preview Studio debe incluir #wfs-original-price");
    assert.ok(appJs.includes("price-sale-panel"), "Tabla de inventario debe resaltar precios de liquidación");

    const migRow = f.db.sqlite.prepare("SELECT version FROM schema_migrations WHERE version='0014-original-price'").get();
    assert.ok(migRow, "Debe registrar migración 0014-original-price");

    // 1. Crear producto nuevo directamente en Liquidación con precio real y precio rebajado
    const cr = await call(f, "/api/products", owner, {
      sku: "9101",
      name: "Vestido Liquidación Nuevo",
      category: "Liquidación",
      price_cents: 11900,
      original_price_cents: 29900,
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64, name: "liq.png", type: "image/png" }],
    });
    assert.equal(cr.status, 200);

    const prods1 = await (await call(f, "/api/products", owner)).json();
    const created = prods1.find((x) => x.sku === "9101");
    assert.equal(created.price_cents, 11900);
    assert.equal(created.original_price_cents, 29900);

    const feed1 = await (await call(f, "/public/catalog-feed")).json();
    const live1 = feed1.live_items.find((x) => x.display_code === "9101");
    assert.ok(live1);
    assert.equal(live1.price_cents, 11900);
    assert.equal(live1.original_price_cents, 29900);

    // 2. Actualizar precio real vs precio liquidación en /api/products/details
    const upd = await call(f, "/api/products/details", owner, {
      sku: "9101",
      version: created.version,
      name: "Vestido Liquidación Nuevo",
      category: "Liquidación",
      price_cents: 9900,
      original_price_cents: 24900,
      web_published: true,
    });
    assert.equal(upd.status, 200);

    const feed2 = await (await call(f, "/public/catalog-feed")).json();
    const live2 = feed2.live_items.find((x) => x.display_code === "9101");
    assert.equal(live2.price_cents, 9900);
    assert.equal(live2.original_price_cents, 24900);

    // 3. Mover fuera de Liquidación limpiando original_price_cents
    const pAfter = (await (await call(f, "/api/products", owner)).json()).find((x) => x.sku === "9101");
    const updOut = await call(f, "/api/products/details", owner, {
      sku: "9101",
      version: pAfter.version,
      name: "Vestido Bandage Precio Regular",
      category: "Bandage",
      price_cents: 24900,
      original_price_cents: null,
      web_published: true,
    });
    assert.equal(updOut.status, 200);
    const feed3 = await (await call(f, "/public/catalog-feed")).json();
    const live3 = feed3.live_items.find((x) => x.display_code === "9101");
    assert.equal(live3.price_cents, 24900);
    assert.equal(live3.original_price_cents, undefined);
  } finally {
    f.db.close();
  }
});

test("Deshabilitar una sede (Shopping Way) en Editar limpia stock_levels a NULL y mantiene desmarcada la sede", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.ok(appJs.includes("hasAnyExplicitLoc"), "app.js debe usar hasAnyExplicitLoc al reconstruir el checklist de sedes");
    assert.ok(appJs.includes("distRes.distribution"), "app.js debe leer distRes.distribution para conservar null sin convertirlo a 0");
    assert.ok(appJs.includes("enabled: false"), "app.js debe enviar enabled: false para sedes desmarcadas");

    const locRes = await call(f, "/api/locations", owner, {
      name: "Shopping Way",
      address: "Jr. Mariscal Luzuriaga 442",
      active: true,
    });
    assert.equal(locRes.status, 200);
    const locs = await (await call(f, "/api/locations", owner)).json();
    const shopWay = locs.find((l) => l.name === "Shopping Way");
    assert.ok(shopWay);

    // 1. Crear producto con stock en ambas sedes (Shopping Way = 0)
    const cr = await call(f, "/api/products", owner, {
      sku: "7701",
      name: "Vestido Prueba Sede",
      category: "Bandage",
      price_cents: 31900,
      web_published: true,
      branch_stocks: [
        { location_id: "location-main", enabled: true, quantity: 2 },
        { location_id: shopWay.id, enabled: true, quantity: 0 },
      ],
      images: [{ data: PNG_BASE64, name: "sede.png", type: "image/png" }],
    });
    assert.equal(cr.status, 200);

    const dist1 = await (await call(f, "/api/inventory/distribution?sku=7701", owner)).json();
    assert.equal(dist1.locations.find((l) => l.id === shopWay.id).on_hand, 0);

    // 2. Editar desmarcando Shopping Way (enabled: false, quantity: null)
    const prod1 = (await (await call(f, "/api/products", owner)).json()).find((x) => x.sku === "7701");
    const upd = await call(f, "/api/products/details", owner, {
      sku: "7701",
      version: prod1.version,
      name: "Vestido Prueba Sede",
      category: "Bandage",
      price_cents: 31900,
      web_published: true,
      branch_stocks: [
        { location_id: "location-main", enabled: true, quantity: 2 },
        { location_id: shopWay.id, enabled: false, quantity: null },
      ],
    });
    assert.equal(upd.status, 200);

    const dist2 = await (await call(f, "/api/inventory/distribution?sku=7701", owner)).json();
    assert.equal(dist2.distribution.find((d) => d.location_id === "location-main").on_hand, 2);
    assert.equal(
      dist2.distribution.find((d) => d.location_id === shopWay.id).on_hand,
      null,
      "La sede desmarcada debe quedar con distribution.on_hand=null",
    );
    assert.equal(dist2.locations.find((l) => l.id === "location-main").on_hand, 2);
    assert.equal(
      dist2.locations.find((l) => l.id === shopWay.id).on_hand,
      null,
      "La sede desmarcada debe quedar con on_hand=null para no volver a marcarse",
    );

    const feed = await (await call(f, "/public/catalog-feed")).json();
    const liveItem = feed.live_items.find((x) => x.display_code === "7701");
    assert.ok(liveItem);
    assert.equal(liveItem.available_locations.find((l) => l.id === shopWay.id).in_stock, false);
  } finally {
    f.db.close();
  }
});

test("Anti-duplicados, edición de código principal (SKU) y Opción B en formulario", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");

    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.ok(appJs.includes("Código de la prenda (SKU)"), "app.js debe mostrar etiqueta clara arriba");
    assert.ok(appJs.includes("+ Usar código de barras distinto en esta sede"), "app.js debe ocultar el código distinto de sede bajo toggle");
    assert.ok(appJs.includes("openDuplicatesAuditModal"), "app.js debe incluir consulta interna de duplicados");
    assert.ok(appJs.includes("promotedBranchCodeKey"), "app.js debe rescatar código de sede como principal si el de arriba quedó vacío");

    // 1. Crear producto A con SKU "9677" y código alternativo "1636" (replicando caso reportado)
    const crA = await call(f, "/api/products", owner, {
      sku: "9677",
      name: "Brallette Negro Brilloso Con Lentejuelas",
      category: "Brallete",
      price_cents: 12900,
      branch_stocks: [{ location_id: "location-main", enabled: true, quantity: 1 }],
      barcodes: [{ barcode: "1636", location_id: "location-main", label: "Sede Tienda principal" }],
      images: [{ data: PNG_BASE64, name: "brallette.png", type: "image/png" }],
    });
    assert.equal(crA.status, 200);

    // 2. Crear producto B con SKU "2103"
    const crB = await call(f, "/api/products", owner, {
      sku: "2103",
      name: "Vestido Largo Crema De Flores",
      category: "Vestidos largos",
      price_cents: 45900,
      branch_stocks: [{ location_id: "location-main", enabled: true, quantity: 2 }],
      images: [{ data: PNG_BASE64, name: "flores.png", type: "image/png" }],
    });
    assert.equal(crB.status, 200);

    // 3. No se puede crear otro producto usando SKU igual (insensible a mayúsculas/espacios) ni usando código alternativo "1636"
    const dupSku = await call(f, "/api/products", owner, {
      sku: " 9677 ",
      name: "Otro",
      category: "Brallete",
      price_cents: 9900,
      images: [{ data: PNG_BASE64, name: "x.png", type: "image/png" }],
    });
    assert.equal(dupSku.status, 409);

    const dupAgainstBarcode = await call(f, "/api/products", owner, {
      sku: "1636",
      name: "Choca Con Alternativo",
      category: "Brallete",
      price_cents: 9900,
      images: [{ data: PNG_BASE64, name: "x.png", type: "image/png" }],
    });
    assert.equal(dupAgainstBarcode.status, 409);

    // 4. Tampoco se puede agregar como barcode el SKU principal ("2103") de otro producto
    const crossBarcode = await call(f, "/api/products", owner, {
      sku: "3091",
      name: "Vestido Largo Crema de Ramas",
      category: "Vestidos largos",
      price_cents: 28900,
      barcodes: [{ barcode: "2103", location_id: "location-main", label: "Sede" }],
      images: [{ data: PNG_BASE64, name: "ramas.png", type: "image/png" }],
    });
    assert.equal(crossBarcode.status, 409);

    // 5. Consulta interna live check-duplicate detecta código en uso y nombres parecidos
    const chk = await (await call(
      f,
      "/api/products/check-duplicate?sku=1636&name=Brallette%20negro%20brilloso%20lentejuelas",
      owner,
    )).json();
    assert.equal(chk.code_conflicts.length, 1);
    assert.equal(chk.code_conflicts[0].sku, "9677");
    assert.equal(chk.code_conflicts[0].match_kind, "barcode");
    assert.ok(chk.name_matches.some((m) => m.sku === "9677"));

    // Excluir al propio producto no da falso conflicto
    const chkSelf = await (await call(f, "/api/products/check-duplicate?sku=1636&exclude_sku=9677", owner)).json();
    assert.equal(chkSelf.code_conflicts.length, 0);

    // Cashier no accede a check-duplicate ni a inventory/duplicates (RBAC)
    assert.equal((await call(f, "/api/products/check-duplicate?sku=1636", cashier)).status, 403);
    assert.equal((await call(f, "/api/inventory/duplicates", cashier)).status, 403);

    // 6. Renombrar SKU "9677" -> "1636" en Editar limpia el barcode redundante y conserva foto y stock
    const prods1 = await (await call(f, "/api/products", owner)).json();
    const prod9677 = prods1.find((x) => x.sku === "9677");
    assert.equal(prod9677.sku_locked, 0);

    const renameRes = await call(f, "/api/products/details", owner, {
      sku: "9677",
      new_sku: "1636",
      version: prod9677.version,
      name: prod9677.name,
      category: "Brallete",
      price_cents: 12900,
      branch_stocks: [{ location_id: "location-main", enabled: true, quantity: 1 }],
      barcodes: [],
    });
    assert.equal(renameRes.status, 200);
    const renameJson = await renameRes.json();
    assert.equal(renameJson.sku, "1636");

    const prods2 = await (await call(f, "/api/products", owner)).json();
    assert.equal(prods2.some((x) => x.sku === "9677"), false);
    const prod1636 = prods2.find((x) => x.sku === "1636");
    assert.ok(prod1636);
    assert.equal(prod1636.on_hand, 1);
    assert.equal(prod1636.barcodes.length, 0);
    const imgs1636 = await (await call(f, "/api/products/images?sku=1636", owner)).json();
    assert.equal(imgs1636.length, 1);

    // 7. Auditoría de inventario sin duplicados ni cruces cuando está limpio
    const auditClean = await (await call(f, "/api/inventory/duplicates", owner)).json();
    assert.equal(auditClean.summary.has_duplicates, false);

    // 8. Tras registrar una venta, sku_locked pasa a 1 y ya no permite cambiar SKU (409)
    const cashOpen = await call(f, "/api/cash", owner, { action: "open", amount_cents: 10000, location_id: "location-main" });
    assert.equal(cashOpen.status, 200);
    const saleRes = await call(f, "/api/sales", cashier, {
      request_id: "SALE-LOCK-1636",
      method: "cash",
      received_cents: 15000,
      location_id: "location-main",
      items: [{ sku: "1636", quantity: 1 }],
    });
    assert.equal(saleRes.status, 200);

    const prodsAfterSale = await (await call(f, "/api/products", owner)).json();
    const lockedProd = prodsAfterSale.find((x) => x.sku === "1636");
    assert.equal(lockedProd.sku_locked, 1);

    const blockedRename = await call(f, "/api/products/details", owner, {
      sku: "1636",
      new_sku: "9999",
      version: lockedProd.version,
      name: lockedProd.name,
      category: "Brallete",
      price_cents: 12900,
    });
    assert.equal(blockedRename.status, 409);
  } finally {
    f.db.close();
  }
});

test("Optimización D1: índices 0015 eliminan full scans y caché Edge en /public/catalog-feed + /public/media purga al mutar", async () => {
  const f = fixture();
  const prevCaches = globalThis.caches;
  try {
    const migRow = f.db.sqlite.prepare("SELECT version FROM schema_migrations WHERE version='0015-performance-indexes'").get();
    assert.ok(migRow, "Debe registrar migración 0015-performance-indexes");

    // 1. Verificar EXPLAIN QUERY PLAN usa índices en las consultas calientes
    const planSuppliers = f.db.sqlite
      .prepare("EXPLAIN QUERY PLAN SELECT s.id,(SELECT COUNT(*) FROM products p WHERE p.supplier_id=s.id) c FROM suppliers s")
      .all()
      .map((r) => r.detail)
      .join(" | ");
    assert.match(planSuppliers, /idx_products_supplier/i);

    const planLocations = f.db.sqlite
      .prepare("EXPLAIN QUERY PLAN SELECT l.id,(SELECT COUNT(*) FROM stock_levels s WHERE s.location_id=l.id AND s.on_hand IS NOT NULL) c FROM locations l")
      .all()
      .map((r) => r.detail)
      .join(" | ");
    assert.match(planLocations, /idx_stock_levels_location/i);

    const planSkuNorm = f.db.sqlite
      .prepare("EXPLAIN QUERY PLAN SELECT p.sku FROM products p WHERE LOWER(TRIM(p.sku))=LOWER(?)")
      .all("122")
      .map((r) => r.detail)
      .join(" | ");
    assert.match(planSkuNorm, /idx_products_sku_norm/i);

    const planMedia = f.db.sqlite
      .prepare("EXPLAIN QUERY PLAN SELECT 1 FROM product_images pi WHERE pi.source_path=?")
      .all("uploads/a.png")
      .map((r) => r.detail)
      .join(" | ");
    assert.match(planMedia, /idx_product_images_source/i);

    // 2. Instalar caché Edge simulado (caches.default) y contar llamadas D1
    const edgeStore = new Map();
    globalThis.caches = {
      default: {
        async match(req) {
          const hit = edgeStore.get(req.url);
          return hit ? hit.clone() : undefined;
        },
        async put(req, res) {
          edgeStore.set(req.url, res.clone());
        },
        async delete(req) {
          return edgeStore.delete(req.url);
        },
      },
    };

    const origPrepare = f.db.prepare.bind(f.db);
    let dbPrepares = 0;
    f.db.prepare = (...args) => {
      dbPrepares++;
      return origPrepare(...args);
    };

    const owner = await loginSession(f, "owner");
    const cr = await call(f, "/api/products", owner, {
      sku: "CACHE-77",
      name: "Vestido Optimizado",
      category: "Vestidos largos",
      price_cents: 49900,
      quantity: 3,
      web_published: true,
      images: [{ data: PNG_BASE64, name: "opt.png", type: "image/png" }],
    });
    assert.equal(cr.status, 200);
    const createdProd = (await (await call(f, "/api/products", owner)).json()).find((p) => p.sku === "CACHE-77");
    const mediaPath = "/public/media/" + createdProd.image.replace(/^uploads\//, "");

    // Primera carga del feed lee D1 y guarda en caches.default
    dbPrepares = 0;
    const feed1 = await call(f, "/public/catalog-feed");
    assert.equal(feed1.status, 200);
    assert.ok(dbPrepares > 0);
    assert.equal((await feed1.json()).total_web_models, 1);

    // Llamadas repetidas (incluso con query params distintos) sirven desde caché con 0 lecturas D1
    dbPrepares = 0;
    const feed2 = await call(f, "/public/catalog-feed?t=999");
    const feed3 = await call(f, "/public/catalog-feed");
    assert.equal(feed2.status, 200);
    assert.equal(feed3.status, 200);
    assert.equal(dbPrepares, 0, "Hits repetidos en /public/catalog-feed no deben consultar D1");

    // Imagen pública /public/media/... cacheada al primer hit y 0 D1 en siguientes
    dbPrepares = 0;
    const m1 = await call(f, mediaPath);
    assert.equal(m1.status, 200);
    assert.ok(dbPrepares > 0);
    dbPrepares = 0;
    const m2 = await call(f, mediaPath);
    assert.equal(m2.status, 200);
    assert.equal(dbPrepares, 0, "Hits repetidos en /public/media/ deben servirse desde caché Edge");

    // Mutación (ajuste de stock a 0) purga automáticamente /public/catalog-feed
    const cnt = await call(f, "/api/inventory/count", owner, {
      sku: "CACHE-77",
      location_id: "location-main",
      quantity: 0,
      version: createdProd.version,
      note: "Agotado en tienda",
    });
    assert.equal(cnt.status, 200);

    const feedAfterMut = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feedAfterMut.total_web_models, 0, "La mutación debe purgar la caché Edge y reflejar el stock agotado al instante");

    // Verificar ahorro de polling en storefront (cuando está presente) y check_only en panel
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.ok(appJs.includes('qs.set("code_only", "1")'), "app.js debe consultar solo código en D1 al cambiar código");
    const stockAvailUrl = new URL("../stock-availability.js", root);
    if (existsSync(stockAvailUrl)) {
      const stockAvailJs = readFileSync(stockAvailUrl, "utf8");
      assert.ok(stockAvailJs.includes("180000"), "Storefront debe refrescar en segundo plano cada 180s en vez de 20s");
      assert.equal(stockAvailJs.includes("cache: 'no-store'"), false, "fetchCatalogState debe permitir caché HTTP");
    }
  } finally {
    globalThis.caches = prevCaches;
    f.db.close();
  }
});

test("Velocidad integral: ETag/304 estáticos, Server-Timing, RUM, paginación API, índices 0016 y cola background_jobs", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");

    // 1. Migración 0016 aplicada e índices usados por SQLite
    const mig = f.db.sqlite
      .prepare("SELECT version FROM schema_migrations WHERE version='0016-speed-indexes'")
      .get();
    assert.equal(mig?.version, "0016-speed-indexes");
    const ordersPlan = f.db.sqlite
      .prepare("EXPLAIN QUERY PLAN SELECT id FROM orders WHERE state='paid' AND paid_at>=0 ORDER BY paid_at DESC, id DESC LIMIT 20")
      .all()
      .map((r) => r.detail)
      .join(" | ");
    assert.match(ordersPlan, /idx_orders_state_paid_at/i);

    // 2. Estáticos con ETag, Cache-Control público y 304 Not Modified
    const appResp = await call(f, "/app.js");
    assert.equal(appResp.status, 200);
    assert.match(appResp.headers.get("Cache-Control") || "", /public.*max-age=300/i);
    const etag = appResp.headers.get("ETag");
    assert.ok(etag && etag.startsWith('W/"'), "Debe emitir ETag para /app.js");
    assert.match(appResp.headers.get("Server-Timing") || "", /app;dur=/);
    assert.ok(appResp.headers.get("X-Trace-Id"));

    const notMod = await worker.fetch(
      new Request(origin + "/app.js", { headers: { "If-None-Match": etag } }),
      f.env,
    );
    assert.equal(notMod.status, 304);

    // 3. RUM endpoint acepta Web Vitals sin tocar D1
    const rumResp = await worker.fetch(
      new Request(origin + "/public/rum", {
        method: "POST",
        headers: { Origin: "https://xilianaboutique.comunidadfortaleza.com", "Content-Type": "application/json" },
        body: JSON.stringify({ app: "xiliana-storefront", path: "/colecciones/gala/", lcp_ms: 820, cls: 0.01, inp_ms: 42, ttfb_ms: 65 }),
      }),
      f.env,
    );
    assert.equal(rumResp.status, 204);
    assert.equal(rumResp.headers.get("Access-Control-Allow-Origin"), "https://xilianaboutique.comunidadfortaleza.com");

    // 4. Paginación ?limit=&offset= en /api/products, /api/sales, /api/audit
    for (let i = 1; i <= 3; i++) {
      const cr = await call(f, "/api/products", owner, {
        sku: `SPD-${i}`,
        name: `Vestido Speed ${i}`,
        category: "Bandage",
        price_cents: 19900,
        quantity: 2,
      });
      assert.equal(cr.status, 200);
    }
    const page1 = await call(f, "/api/products?limit=2&offset=0", owner);
    assert.equal(page1.status, 200);
    assert.equal(page1.headers.get("X-Total-Count"), "3");
    assert.equal((await page1.json()).length, 2);
    const page2 = await call(f, "/api/products?limit=2&offset=2", owner);
    assert.equal((await page2.json()).length, 1);

    const auditPage = await call(f, "/api/audit?limit=2&offset=0", owner);
    assert.equal(auditPage.status, 200);
    assert.equal((await auditPage.json()).length, 2);

    // 5. Cola durable background_jobs procesa limpieza r2.delete en scheduled()
    await f.env.PRODUCT_MEDIA.put("orphan-test.webp", new Uint8Array([1, 2, 3]), { httpMetadata: { contentType: "image/webp" } });
    assert.ok(await f.env.PRODUCT_MEDIA.get("orphan-test.webp"));
    f.db.sqlite
      .prepare("INSERT INTO background_jobs(id,kind,payload_json,status,attempts,run_after,created_at) VALUES('job-1','r2.delete',?,'pending',0,0,0)")
      .run(JSON.stringify({ key: "orphan-test.webp" }));
    const waits = [];
    await worker.scheduled({}, f.env, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
    assert.equal(await f.env.PRODUCT_MEDIA.get("orphan-test.webp"), null);
    const doneJob = f.db.sqlite.prepare("SELECT status FROM background_jobs WHERE id='job-1'").get();
    assert.equal(doneJob?.status, "done");
  } finally {
    f.db.close();
  }
});

test("73. Immutable D1 .bind() en instrumentDb (/auth/config Google Login 200) y alertas rojas de stock mínimo/web", async () => {
  // 1. Mock estricto de D1 donde .bind() devuelve una nueva instancia inmutable (como Cloudflare D1 real)
  const f = fixture();
  try {
    const rawSqlite = f.db.sqlite;
    const strictD1 = {
      prepare(sql) {
        const makeStmt = (boundArgs = null) => ({
          _sql: sql,
          _args: boundArgs,
          bind(...args) {
            return makeStmt(args);
          },
          async first() {
            if (boundArgs === null && sql.includes("?")) {
              throw new Error("D1_ERROR: unbound parameters on first()");
            }
            return rawSqlite.prepare(sql).get(...(boundArgs || [])) || null;
          },
          async all() {
            if (boundArgs === null && sql.includes("?")) {
              throw new Error("D1_ERROR: unbound parameters on all()");
            }
            return { results: rawSqlite.prepare(sql).all(...(boundArgs || [])), meta: {} };
          },
          async run() {
            if (boundArgs === null && sql.includes("?")) {
              throw new Error("D1_ERROR: unbound parameters on run()");
            }
            const info = rawSqlite.prepare(sql).run(...(boundArgs || []));
            return { success: true, meta: { changes: info.changes } };
          },
        });
        return makeStmt(null);
      },
      async batch(stmts) {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        return out;
      },
    };
    const strictEnv = { ...f.env, XILIANA_DB: strictD1 };
    const authCfg = await worker.fetch(new Request(origin + "/auth/config"), strictEnv);
    assert.equal(authCfg.status, 200, "GET /auth/config no debe fallar con D1 .bind() inmutable");
    const body = await authCfg.json();
    assert.ok(body.clientId);
    assert.ok(body.nonce);
    assert.ok(body.csrf);
    assert.match(authCfg.headers.get("Set-Cookie") || "", /__Host-flexqr_challenge=/);

    // Verificar que D1 sí guardó el challenge en auth_challenges
    const saved = rawSqlite.prepare("SELECT nonce, csrf FROM auth_challenges WHERE nonce = ?").get(body.nonce);
    assert.equal(saved?.csrf, body.csrf);
  } finally {
    f.db.close();
  }

  // 2. Validación de stock mínimo vacío, alertas rojas web y redirección focusProductTarget("minimum_stock")
  const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  const readinessFnMatch = appJs.match(/function analyzeProductReadiness\(snap = \{\}\) \{[\s\S]*?\n\}/);
  assert.ok(readinessFnMatch, "Debe existir analyzeProductReadiness");
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(readinessFnMatch[0], sandbox);

  const missMin = sandbox.analyzeProductReadiness({
    name: "Vestido Gala",
    category: "Largos",
    priceRaw: "299.00",
    minimumStockRaw: "",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/1.jpg"],
  });
  assert.equal(missMin.canSave, false);
  assert.equal(missMin.hasMinimumStock, false);
  assert.equal(missMin.requiredMissing.map((x) => x.key).join(","), "minimum_stock");
  assert.match(missMin.requiredMissing[0].hint, /ALERTA: Te falta stock mínimo/i);
  assert.match(missMin.requiredMissing[0].chipLabel, /ALERTA: Te falta stock mínimo/i);

  const missPhoto = sandbox.analyzeProductReadiness({
    name: "Vestido Gala",
    category: "Largos",
    priceRaw: "299.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: [],
  });
  assert.equal(missPhoto.webMissing.map((x) => x.key).join(","), "photo");
  assert.equal(missPhoto.webMissing[0].hint, "ALERTA: Falta ingresar la foto");
  assert.equal(missPhoto.webMissing[0].chipLabel, "ALERTA: Falta ingresar la foto");

  assert.match(appJs, /key === "minimum_stock"/);
  assert.match(appJs, /renderMissingAlertNotification/);
  assert.match(appJs, /form-error is-alert/);
  assert.match(appJs, /photo-empty-alert/);
});

test("74. Panel móvil tipo canvas, off-canvas 768px y flujo guiado paso a paso para personas mayores", () => {
  const appJs = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  const stylesCss = readFileSync(new URL("../app/styles.css", import.meta.url), "utf8");

  const readinessFnMatch = appJs.match(/function analyzeProductReadiness\(snap = \{\}\) \{[\s\S]*?\n\}/);
  const guidedFnMatch = appJs.match(/function computeGuidedProductProgress\(snap = \{\}\) \{[\s\S]*?\n\}/);
  assert.ok(readinessFnMatch, "Debe existir analyzeProductReadiness");
  assert.ok(guidedFnMatch, "Debe existir computeGuidedProductProgress");

  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${readinessFnMatch[0]}\n${guidedFnMatch[0]}`, sandbox);

  // 1. Progresión paso a paso 0/5 -> 1/5 -> 3/5 -> 5/5
  const step0 = sandbox.computeGuidedProductProgress({
    name: "",
    category: "",
    priceRaw: "",
    minimumStockRaw: "2",
    countedBranches: 0,
    hasAnyStock: false,
    inWebCat: false,
    wantWeb: true,
    photos: [],
  });
  assert.equal(step0.completedCount, 0);
  assert.equal(step0.totalSteps, 5);
  assert.equal(step0.percent, 0);
  assert.equal(step0.nextStep.key, "name");
  assert.equal(step0.allComplete, false);

  const step1 = sandbox.computeGuidedProductProgress({
    name: "Vestido Aurora",
    category: "",
    priceRaw: "",
    minimumStockRaw: "2",
    countedBranches: 0,
    hasAnyStock: false,
    inWebCat: false,
    wantWeb: true,
    photos: [],
  });
  assert.equal(step1.completedCount, 1);
  assert.equal(step1.percent, 20);
  assert.equal(step1.nextStep.key, "category");

  const step3 = sandbox.computeGuidedProductProgress({
    name: "Vestido Aurora",
    category: "Bandage",
    priceRaw: "249.00",
    minimumStockRaw: "2",
    countedBranches: 0,
    hasAnyStock: false,
    inWebCat: true,
    wantWeb: true,
    photos: [],
  });
  assert.equal(step3.completedCount, 3);
  assert.equal(step3.percent, 60);
  assert.equal(step3.nextStep.key, "stock");

  const step4 = sandbox.computeGuidedProductProgress({
    name: "Vestido Aurora",
    category: "Bandage",
    priceRaw: "249.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: [],
  });
  assert.equal(step4.completedCount, 4);
  assert.equal(step4.percent, 80);
  assert.equal(step4.nextStep.key, "photo");

  const step5 = sandbox.computeGuidedProductProgress({
    name: "Vestido Aurora",
    category: "Bandage",
    priceRaw: "249.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/aurora.webp"],
  });
  assert.equal(step5.completedCount, 5);
  assert.equal(step5.percent, 100);
  assert.equal(step5.nextStep, null);
  assert.equal(step5.allComplete, true);

  // 2. Contratos UI/CSS: móvil off-canvas, studio canvas switcher y paso a paso guiado
  assert.match(appJs, /sidebar-mobile-head/);
  assert.match(appJs, /max-width:768px/);
  assert.match(appJs, /web-studio-mobile-switch/);
  assert.match(appJs, /data-mobile-pane="editor"/);
  assert.match(appJs, /prod-guided-bar/);
  assert.match(appJs, /guided-cat-grid/);
  assert.match(appJs, /qty-stepper-btn/);
  assert.match(appJs, /prod-optional-details/);
  assert.match(appJs, /scrollToGuidedTarget/);
  assert.match(appJs, /scheduleGuidedAdvance/);

  assert.match(stylesCss, /\.web-studio-mobile-switch/);
  assert.match(stylesCss, /\.prod-guided-bar/);
  assert.match(stylesCss, /\.guided-step-card/);
  assert.match(stylesCss, /\.qty-stepper-btn/);
  assert.match(stylesCss, /\.inventory-table td\[data-label\]::before/);
  assert.match(stylesCss, /#modal-form\s*\{[\s\S]*?display:\s*flex;[\s\S]*?min-height:\s*0;/);
  assert.match(appJs, /function scrollModalToElement/);
  assert.match(appJs, /const defaultCategory = p \? canonicalCategory\(p\.category\) : "";/);
});


test("Multi-Empresas: aislamiento total entre empresas, catálogo público exclusivo de Xiliana y cambio de sesión", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");

    // 1. Crear producto publicado en Xiliana Boutique (company-xiliana)
    const createXilianaProd = await call(f, "/api/products", owner, {
      name: "Vestido Gala Xiliana Real",
      category: "Vestidos largos de gala",
      sku: "XIL-GALA-01",
      price_cents: 45900,
      quantity: 5,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(createXilianaProd.status, 200);

    // 2. Crear Empresa B (Clínica Sonrisa) con switch_now=true
    const createCompB = await call(f, "/api/companies", owner, {
      name: "Clínica Dental Sonrisa",
      industry: "clinic",
      tagline: "Odontología moderna",
      ruc: "20100070970",
      address: "Av. Arequipa 1250, Lima",
      phone: "+51 987 654 321",
      switch_now: true,
    });
    assert.equal(createCompB.status, 200);
    const compBData = await createCompB.json();
    assert.equal(compBData.ok, true);
    const compBId = compBData.company.id;
    assert.notEqual(compBId, "company-xiliana");

    // 3. En Empresa B el inventario empieza vacío (no ve productos de Xiliana)
    const prodsInB0 = await (await call(f, "/api/products", owner)).json();
    assert.equal(prodsInB0.length, 0);

    // 4. Crear producto y sede propia en Empresa B con el mismo nombre "Tienda principal" sin colisión
    const prodB = await call(f, "/api/products", owner, {
      name: "Kit Blanqueamiento LED Pro",
      category: "Vestidos largos de gala",
      sku: "CLI-LED-99",
      price_cents: 18000,
      quantity: 9,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(prodB.status, 200);

    // 5. Intentar editar o contar un SKU de Xiliana desde Empresa B da 404 (aislamiento de escritura)
    const crossEdit = await call(f, "/api/products/details", owner, {
      sku: "XIL-GALA-01",
      version: 1,
      name: "Intento cruzado",
    });
    assert.equal(crossEdit.status, 404);

    // 6. Catálogo público /public/catalog-feed SOLO expone Xiliana Boutique y jamás Empresa B
    const feed = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feed.live_items.some((i) => i.display_code === "XIL-GALA-01"), true);
    assert.equal(feed.live_items.some((i) => i.display_code === "CLI-LED-99"), false);

    // 7. Regresar a company-xiliana restaura la vista de Xiliana intacta
    const swBack = await call(f, "/api/companies/switch", owner, { company_id: "company-xiliana" });
    assert.equal(swBack.status, 200);
    const prodsInXil = await (await call(f, "/api/products", owner)).json();
    assert.equal(prodsInXil.some((p) => p.sku === "XIL-GALA-01"), true);
    assert.equal(prodsInXil.some((p) => p.sku === "CLI-LED-99"), false);
  } finally {
    f.db.close();
  }
});

test("Asistente Onboarding Paso a Paso (6 pasos): validaciones con alertas, sedes, inventario, contactos y SUNAT aislado", async () => {
  const f = fixture();
  try {
    // Simular nuevo dueño externo que se registra para su propio negocio (sin acceso a Xiliana)
    const newOwnerId = "user-nuevo-dueno";
    const newCompId = "cmp-bodega-don-pepe";
    const now = epoch();
    f.db.sqlite
      .prepare(
        "INSERT INTO companies(id,slug,name,tagline,industry,contact_email,onboarding_completed,active,created_at,updated_at) VALUES(?,?,?,?,?,?,0,1,?,?)",
      )
      .run(newCompId, "bodega-don-pepe", "Negocio de Pepe", "Tu negocio, en orden", "general", "donpepe@gmail.com", now, now);
    f.db.sqlite
      .prepare(
        "INSERT INTO users(id,email,name,role,active,default_company_id,created_at,updated_at) VALUES(?,?,?,'owner',1,?,?,?)",
      )
      .run(newOwnerId, "donpepe@gmail.com", "Pepe Morales", newCompId, now, now);
    f.db.sqlite
      .prepare("INSERT INTO company_memberships(user_id,company_id,role,active,created_at,updated_at) VALUES(?,?,'owner',1,?,?)")
      .run(newOwnerId, newCompId, now, now);
    f.db.sqlite
      .prepare("INSERT INTO locations(id,name,display_name,company_id,address,active,is_default,created_at,updated_at) VALUES(?,?,?,?,?,1,1,?,?)")
      .run("loc-pepe-1", `${newCompId}::Tienda principal`, "Tienda principal", newCompId, "", now, now);

    const token = random();
    const csrfToken = random();
    const sessHash = await hash(token);
    f.db.sqlite.prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)").run(sessHash, newOwnerId, csrfToken, now, now + 3600);
    f.db.sqlite.prepare("INSERT INTO session_companies VALUES(?,?,?)").run(sessHash, newCompId, now);
    const pepeSession = { id: newOwnerId, csrf: csrfToken, cookie: `${SESSION_COOKIE}=${token}` };

    // Aislamiento: Pepe NO puede cambiarse a company-xiliana (403)
    const forbiddenSwitch = await call(f, "/api/companies/switch", pepeSession, { company_id: "company-xiliana" });
    assert.equal(forbiddenSwitch.status, 403);

    // Estado inicial onboarding_completed = false
    const ob0 = await (await call(f, "/api/onboarding", pepeSession)).json();
    assert.equal(ob0.completed, false);

    // Paso 1: Si falta nombre devuelve ALERTA 400; con nombre guarda bien
    const badStep1 = await call(f, "/api/onboarding/save", pepeSession, { step: "business", name: "" });
    assert.equal(badStep1.status, 400);
    assert.match((await badStep1.json()).error, /ALERTA/);

    const okStep1 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "business",
      name: "Minimarket Don Pepe",
      industry: "retail",
      phone: "999111222",
      address: "Av. Perú 820, SMP",
    });
    assert.equal(okStep1.status, 200);

    // Paso 2: 2 sedes + stock mínimo = 4 + notificaciones activas
    const okStep2 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "locations",
      sede_mode: "multi",
      locations: [
        { name: "Local Av. Perú", address: "Av. Perú 820" },
        { name: "Almacén Los Olivos", address: "Jr. Las Palmeras 210" },
      ],
      default_min_stock: 4,
      notifications_enabled: true,
    });
    assert.equal(okStep2.status, 200);
    const pepeLocs = await (await call(f, "/api/locations", pepeSession)).json();
    assert.equal(pepeLocs.length, 2);

    // Paso 3: Producto sin precio dispara ALERTA en fila exacta; lista válida crea productos con stock mínimo 4
    const badStep3 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "inventory",
      items: [{ name: "Arroz Extra 5kg", category: "Abarrotes", price_soles: "", quantity: 10 }],
    });
    assert.equal(badStep3.status, 400);
    assert.match((await badStep3.json()).error, /ALERTA/);

    const okStep3 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "inventory",
      items: [
        { name: "Arroz Extra 5kg", category: "Abarrotes", price_soles: "22.50", quantity: 15 },
        { name: "Aceite Vegetal 1L", category: "Abarrotes", price_soles: "9.90", quantity: 20, minimum_stock: 5 },
      ],
    });
    assert.equal(okStep3.status, 200);
    const pepeProds = await (await call(f, "/api/products", pepeSession)).json();
    assert.equal(pepeProds.length, 2);
    assert.equal(pepeProds.find((p) => p.name === "Arroz Extra 5kg").minimum_stock, 4);

    // Paso 4: Importación de contactos del celular (deduplicando repetidos)
    const okStep4 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "customers",
      customers: [
        { name: "Rosa Torres", phone: "+51 988 777 666", source: "Contactos del móvil" },
        { name: "Rosa Torres Dup", phone: "51988777666", source: "Contactos del móvil" },
        { name: "Carlos Vega", phone: "977123456", doc_number: "45678901", source: "Contactos del móvil" },
      ],
    });
    assert.equal(okStep4.status, 200);
    const step4Body = await okStep4.json();
    assert.equal(step4Body.imported, 2);

    // Paso 5: SUNAT valida RUC inválido con ALERTA y guarda configuración aislada sin alterar Xiliana
    const badStep5 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "sunat",
      doc_mode: "sunat",
      ruc: "20123456789",
      legal_name: "MINIMARKET DON PEPE S.A.C.",
    });
    assert.equal(badStep5.status, 400);
    assert.match((await badStep5.json()).error, /ALERTA/);

    const okStep5 = await call(f, "/api/onboarding/save", pepeSession, {
      step: "sunat",
      doc_mode: "sunat",
      ruc: "20100070970",
      legal_name: "MINIMARKET DON PEPE S.A.C.",
      address: "AV. PERU 820, SMP",
      tax_mode: "igv18",
    });
    assert.equal(okStep5.status, 200);

    // Paso 6: Finalizar asistente
    const okStep6 = await call(f, "/api/onboarding/save", pepeSession, { step: "complete" });
    assert.equal(okStep6.status, 200);
    const obFinal = await (await call(f, "/api/onboarding", pepeSession)).json();
    assert.equal(obFinal.completed, true);
  } finally {
    f.db.close();
  }
});

test("Landing page pública renovada: botón primera vez, demo SVG de 4 ítems, guía app móvil y TikTok/LinkedIn", async () => {
  const f = fixture();
  try {
    const homeRes = await call(f, "/");
    assert.equal(homeRes.status, 200);
    const csp = homeRes.headers.get("Content-Security-Policy") || "";
    assert.match(csp, /frame-src[^;]*https:\/\/www\.tiktok\.com/);
    const html = await homeRes.text();
    assert.match(html, /\/landing\.js/);
    assert.match(html, /¿Es tu primera vez o deseas probar para tu negocio\?/);
    assert.match(html, /\/login\?modo=registro/);
    assert.match(html, /https:\/\/www\.tiktok\.com\/@fabrizzio\.pelaez/);
    assert.match(html, /linkedin\.com\/in\/fabrizzio-pelaez-bautista-2a29a7429/);
    assert.match(html, /7708182920514538770/);
    assert.match(html, /7708073278551739668/);
    assert.match(html, /Así se ve FLEXQR en tu celular/);

    const landingJsRes = await call(f, "/landing.js");
    assert.equal(landingJsRes.status, 200);
    const landingJs = await landingJsRes.text();
    assert.match(landingJs, /Vestido Gala Esmeralda/);
    assert.match(landingJs, /Combo Parrillero Familiar/);
    assert.match(landingJs, /Kit Blanqueamiento LED/);
    assert.match(landingJs, /Zapatillas Urban Pro/);
  } finally {
    f.db.close();
  }
});


test("Paso 1 del modal de productos incluye SKU, costo, talla, color, proveedor y calificación (1-3) obligatorios, y descripción web opcional", () => {
  const appJs = readFileSync(new URL("app/app.js", root), "utf8");

  // 1. Verificar estructuralmente que todos los campos están dentro de Paso 1 (data-guided-step="name") y NO en #prod-optional-details
  const step1Start = appJs.indexOf('data-guided-step="name"');
  const step2Start = appJs.indexOf('data-guided-step="category"');
  const optStart = appJs.indexOf('id="prod-optional-details"');
  assert.ok(step1Start > 0 && step2Start > step1Start && optStart > step2Start);

  const step1Html = appJs.slice(step1Start, step2Start);
  const optHtml = appJs.slice(optStart, optStart + 1800);

  for (const marker of [
    'name="name"',
    'id="prod-sku"',
    'name="cost"',
    'name="size"',
    'name="color"',
    'id="prod-supplier"',
    'id="prod-supplier-rating"',
    'id="prod-note"',
  ]) {
    assert.ok(step1Html.includes(marker), `Debe estar en Paso 1: ${marker}`);
    assert.equal(optHtml.includes(marker), false, `No debe quedar en opcionales: ${marker}`);
  }
  assert.ok(step1Html.includes("Descripción detallada para la tienda web (opcional)"));
  assert.equal(step1Html.includes('id="prod-note" rows="3" maxlength="1000" required'), false);

  // 2. Evaluar analyzeProductReadiness con enforceStep1Details=true
  const fnStart = appJs.indexOf("function analyzeProductReadiness(");
  const fnEnd = appJs.indexOf("function syncAdjacentFieldHint(");
  const snippet = appJs.slice(fnStart, fnEnd);
  const sandbox = {};
  vm.runInNewContext(snippet, sandbox);

  const missingStep1 = sandbox.analyzeProductReadiness({
    enforceStep1Details: true,
    name: "Vestido Gala",
    sku: "",
    costRaw: "",
    size: "",
    color: "",
    supplierId: "",
    supplierRating: "",
    note: "",
    category: "Vestidos largos de gala",
    priceRaw: "299.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/1.webp"],
  });
  assert.equal(missingStep1.canSave, false);
  assert.equal(missingStep1.step1Complete, false);
  assert.equal(
    missingStep1.requiredMissing.map((x) => x.key).join(","),
    "sku,cost,size,color,supplier,supplier_rating",
  );

  const completeWithoutNote = sandbox.analyzeProductReadiness({
    enforceStep1Details: true,
    name: "Vestido Gala",
    sku: "1636",
    costRaw: "120.00",
    size: "M",
    color: "Esmeralda",
    supplierId: "sup-1",
    supplierRating: "3",
    note: "",
    category: "Vestidos largos de gala",
    priceRaw: "299.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/1.webp"],
  });
  assert.equal(completeWithoutNote.canSave, true);
  assert.equal(completeWithoutNote.step1Complete, true);
  assert.equal(completeWithoutNote.requiredMissing.length, 0);
  assert.ok(completeWithoutNote.optionalTips.some((x) => x.key === "note"));

  const completeStep1 = sandbox.analyzeProductReadiness({
    enforceStep1Details: true,
    name: "Vestido Gala",
    sku: "1636",
    costRaw: "120.00",
    size: "M",
    color: "Esmeralda",
    supplierId: "sup-1",
    supplierRating: "3",
    note: "Tela gasa con caída elegante.",
    category: "Vestidos largos de gala",
    priceRaw: "299.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["https://cdn.example/1.webp"],
  });
  assert.equal(completeStep1.canSave, true);
  assert.equal(completeStep1.step1Complete, true);
  assert.equal(completeStep1.requiredMissing.length, 0);

  // 3. Para rubros no textiles (Ej. Farmacia / Botica) requireFashionSpecs=false permite guardar sin talla ni color
  const pharmacyReady = sandbox.analyzeProductReadiness({
    enforceStep1Details: true,
    requireFashionSpecs: false,
    name: "Vitamina C 1000mg Tubo",
    sku: "BOT-001",
    costRaw: "12.00",
    size: "",
    color: "",
    supplierId: "sup-1",
    supplierRating: "3",
    note: "Suplemento vitamínico en tabletas efervescentes.",
    category: "Vitaminas",
    priceRaw: "24.50",
    minimumStockRaw: "5",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: false,
    wantWeb: false,
    photos: [],
  });
  assert.equal(pharmacyReady.canSave, true);
  assert.equal(pharmacyReady.step1Complete, true);
  assert.equal(pharmacyReady.requiredMissing.length, 0);
});

test("SUNAT Directo sin PSE: soporta Certificado X.509 PEM + Llave PKCS#8 en Producción y reporta estado en /api/bootstrap", async (t) => {
  const f = fixture({ SUNAT_MOCK: "0" });
  const owner = await loginSession(f, "owner");
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    f.db.close();
  });

  // Generar un par X.509 + llave privada PKCS#8 real con WebCrypto
  const generated = await getOrCreateTestCertificate("20601234565");
  const pkcs8Bytes = new Uint8Array(await crypto.subtle.exportKey("pkcs8", generated.privateKey));
  const keyPem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(pkcs8Bytes).toString("base64")}\n-----END PRIVATE KEY-----`;
  const certPem = `-----BEGIN CERTIFICATE-----\n${generated.certBase64}\n-----END CERTIFICATE-----`;

  const saveCreds = await call(f, "/api/integration-credentials", owner, {
    provider: "sunat",
    environment: "live",
    clear_pse: true,
    values: {
      ruc: "20601234565",
      sol_user: "FACTURADOR1",
      sol_password: "ClaveSolSegura2026",
      certificate_pem: certPem,
      private_key_pem: keyPem,
    },
  });
  assert.equal(saveCreds.status, 200);

  const saveTax = await call(f, "/api/tax-config", owner, {
    ruc: "20601234565",
    business_name: "BOUTIQUE EVENTOS GALA LIMA E.I.R.L.",
    trade_name: "Eventos Gala",
    fiscal_address: "AV. JAVIER PRADO ESTE 4200, SURCO",
    ubigeo: "150140",
    tax_mode: "igv18",
    environment: "live",
    pse_url: "",
    auto_send_sunat: true,
  });
  assert.equal(saveTax.status, 200);

  const boot = await (await call(f, "/api/bootstrap", owner)).json();
  assert.equal(boot.integrations.sunat.connection_mode, "direct_sunat");
  assert.equal(boot.integrations.sunat.direct_no_third_party, true);
  assert.equal(boot.integrations.sunat.live_sol_configured, true);
  assert.equal(boot.integrations.sunat.live_cert_configured, true);
  assert.equal(boot.integrations.sunat.live_direct_ready, true);
  assert.equal(boot.integrations.sunat.endpoint, SUNAT_DEVELOPER_PRESETS.endpoint_live);

  // Verificar transmisión SOAP directa al endpoint oficial de producción SUNAT usando el certificado PEM propio
  const cdrXml = `<ar:ApplicationResponse xmlns:ar="urn:oasis:names:specification:ubl:schema:xsd:ApplicationResponse-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cac:DocumentResponse xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"><cac:Response><cbc:ResponseCode>0</cbc:ResponseCode><cbc:Description>La Factura numero F001-1, ha sido aceptada</cbc:Description></cac:Response></cac:DocumentResponse></ar:ApplicationResponse>`;
  const cdrZip = await createZipArchive("R-20601234565-01-F001-1.xml", new TextEncoder().encode(cdrXml));
  const cdrBase64 = Buffer.from(cdrZip).toString("base64");

  let capturedUrl = "";
  let capturedHeaders = {};
  globalThis.fetch = async (url, opts) => {
    capturedUrl = String(url);
    capturedHeaders = opts.headers || {};
    return new Response(
      `<soap-env:Envelope xmlns:soap-env="http://schemas.xmlsoap.org/soap/envelope/"><soap-env:Body><ser:sendBillResponse xmlns:ser="http://service.sunat.gob.pe"><applicationResponse>${cdrBase64}</applicationResponse></ser:sendBillResponse></soap-env:Body></soap-env:Envelope>`,
      { status: 200 },
    );
  };

  const liveRes = await transmitToSunat(
    f.env,
    {
      doc_type: "01",
      serie: "F001",
      correlativo: 1,
      number_formatted: "F001-00000001",
      environment: "live",
      customer_doc_type: "6",
      customer_doc_number: "20100070970",
      customer_name: "SUPERMERCADOS PERUANOS SOCIEDAD ANONIMA",
      tax_mode: "igv18",
      subtotal_cents: 10000,
      igv_cents: 1800,
      total_cents: 11800,
      issued_at: epoch(),
    },
    [{ sku: "GALA-1", name: "Vestido Gala", quantity: 1, unit_price_cents: 11800 }],
    boot.taxConfig,
  );

  assert.equal(capturedUrl, "https://e-factura.sunat.gob.pe/ol-ti-itcpfegem/billService");
  assert.match(String(capturedHeaders.Authorization || ""), /^Basic /);
  assert.equal(capturedHeaders.Connection, "close");
  assert.equal(liveRes.sunat_status, "accepted");
  assert.equal(liveRes.sunat_code, "0");
  assert.equal(liveRes.cert_source, "propio_pem_x509");
});

test("SUNAT Beta Directo real (e-beta.sunat.gob.pe): acepta Factura F001 y Boleta B001 con valores de desarrollador sin terceros", async () => {
  const f = fixture({ SUNAT_MOCK: "0" });
  const owner = await loginSession(f, "owner");
  try {
    // 1. Verificar cartera local sin API externa en lookup/identity
    const createCust = await call(f, "/api/customers", owner, {
      name: "INVERSIONES TEXTILES GAMARRA S.A.C.",
      doc_type: "RUC",
      doc_number: "20512345671",
      fiscal_address: "JR. GAMARRA 850, LA VICTORIA",
    });
    assert.equal(createCust.status, 200);
    const localLookup = await (await call(f, "/api/lookup/identity", owner, {
      doc_type: "RUC",
      number: "20512345671",
    })).json();
    assert.equal(localLookup.ok, true);
    assert.equal(localLookup.name, "INVERSIONES TEXTILES GAMARRA S.A.C.");
    assert.match(localLookup.source, /Cartera local/);

    // 2. Probar envío real directo a e-beta.sunat.gob.pe (Factura F001 + Boleta B001 en lote)
    const sunatRes = await call(f, "/api/integrations/test-sunat", owner, {
      doc_type: "both",
      ruc: SUNAT_DEVELOPER_PRESETS.ruc,
      sol_user: SUNAT_DEVELOPER_PRESETS.sol_user,
      sol_password: SUNAT_DEVELOPER_PRESETS.sol_password,
      total_cents: 11800,
    });
    assert.equal(sunatRes.status, 200);
    const body = await sunatRes.json();
    assert.equal(body.batch, true);
    assert.equal(body.results.length, 2);
    // Si hay red disponible hacia e-beta.sunat.gob.pe, ambos comprobantes deben volver con código CDR "0"
    for (const item of body.results) {
      assert.equal(item.mode, "direct_sunat_soap");
      assert.equal(item.direct_no_third_party, true);
      assert.equal(item.endpoint, "https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService");
      assert.ok(item.xml_signed.includes("<ds:Signature Id=\"SignatureSP\">"));
      if (item.status !== "pending") {
        assert.equal(item.status, "accepted", `Fallo inesperado en ${item.doc_label}: ${item.description}`);
        assert.equal(item.code, "0");
        assert.ok(item.cdr_xml.includes("ResponseCode"));
      }
    }
  } finally {
    f.db.close();
  }
});

test("Ciclo Retail Completo: Compras híbridas + Costo Promedio + Pago Mixto + Boleta QR con sello FLEXQR + Nota de Crédito 07 en vivo SUNAT + Kárdex 13.1", async () => {
  const f = fixture({ SUNAT_MOCK: "0" });
  const owner = await loginSession(f, "owner");
  try {
    // 1. Crear proveedor y prenda inicial (2 unid. a costo S/ 100.00, venta S/ 250.00)
    await call(f, "/api/suppliers", owner, { name: "Atelier Gamarra Gala", phone: "999111222", rating: 3, active: true });
    const sups = await (await call(f, "/api/suppliers", owner)).json();
    const supId = sups[0].id;

    const prodRes = await call(f, "/api/products", owner, {
      sku: "GALA-QR-01",
      name: "Vestido Sirena Esmeralda",
      category: "Vestidos largos de gala",
      price_cents: 25000,
      cost_cents: 10000,
      size: "M",
      color: "Esmeralda",
      supplier_id: supId,
      quantity: 2,
      minimum_stock: 2,
    });
    assert.equal(prodRes.status, 200);

    // 2. Compra híbrida a proveedor al crédito: +3 unid. a S/ 120.00 + flete S/ 30.00 (S/ 10.00 flete/unid => costo efectivo S/ 130.00)
    // Costo promedio esperado: (2 * 100 + 3 * 130) / 5 = 590 / 5 = S/ 118.00 (11800 cents)
    const purRes = await call(f, "/api/purchases", owner, {
      supplier_id: supId,
      location_id: "location-main",
      freight_cents: 3000,
      doc_type: "01",
      doc_serie: "F001",
      doc_number: "00004521",
      payment_condition: "credit",
      paid_cents: 15000,
      due_date: "2026-12-15",
      note: "Reposición temporada fiestas",
      items: [{ sku: "GALA-QR-01", quantity: 3, unit_cost_cents: 12000 }],
    });
    assert.equal(purRes.status, 200);
    const purBody = await purRes.json();
    assert.equal(purBody.units, 3);
    assert.equal(purBody.label_items.length, 1);
    assert.equal(purBody.label_items[0].copies, 3);

    const updatedProd = f.db.sqlite.prepare("SELECT cost_cents FROM products WHERE sku='GALA-QR-01'").get();
    assert.equal(updatedProd.cost_cents, 11800);
    const updatedStock = f.db.sqlite.prepare("SELECT on_hand FROM stock_levels WHERE sku='GALA-QR-01' AND location_id='location-main'").get();
    assert.equal(updatedStock.on_hand, 5);

    // 3. Abrir caja con S/ 50.00 y vender 1 vestido (S/ 250.00) con PAGO MIXTO (S/ 100.00 Efectivo + S/ 150.00 Yape) + WhatsApp cliente
    assert.equal((await call(f, "/api/cash", owner, { action: "open", amount_cents: 5000, location_id: "location-main" })).status, 200);

    const saleRes = await call(f, "/api/sales", owner, {
      request_id: "FV-MIXED-QR-0001",
      location_id: "location-main",
      doc_type: "03",
      method: "mixed",
      customer: "Camila Andrea Rojas Castillo",
      customer_doc_number: "45678901",
      customer_phone: "992272521",
      items: [{ sku: "GALA-QR-01", quantity: 1 }],
      split_payments: [
        { method: "cash", amount_cents: 10000, reference: "" },
        { method: "transfer", amount_cents: 15000, reference: "YAPE-778899" },
      ],
    });
    assert.equal(saleRes.status, 200);
    const saleObj = await saleRes.json();
    assert.equal(saleObj.method, "mixed");
    assert.equal(saleObj.split_payments.length, 2);
    assert.ok(saleObj.voucher_url.startsWith("/comprobante/FV-MIXED-QR-0001?sig="));

    // Verificar que la caja suma exactamente los S/ 50 apertura + S/ 100 efectivo (NO los S/ 150 de Yape)
    const cashInfo = await (await call(f, "/api/cash?location_id=location-main", owner)).json();
    assert.equal(cashInfo.current.expected_cents, 15000);

    // Verificar que el teléfono WhatsApp del cliente quedó autoguardado en Clientes
    const custRows = await (await call(f, "/api/customers", owner)).json();
    assert.ok(custRows.some((c) => c.doc_number === "45678901" && c.phone === "992272521"));

    // 4. Verificar página pública imprimible del comprobante con QR oficial y Logo oficial FLEXQR
    const pubVoucherRes = await call(f, saleObj.voucher_url);
    assert.equal(pubVoucherRes.status, 200);
    const voucherHtml = await pubVoucherRes.text();
    assert.match(voucherHtml, /BOLETA DE VENTA ELECTRÓNICA/);
    assert.match(voucherHtml, /\/icons\/icon-192\.png/);
    assert.match(voucherHtml, /Emitido con FLEXQR Stock Manager/);
    assert.match(voucherHtml, /aria-label="Código QR de verificación oficial"/);
    assert.equal((await call(f, "/comprobante/FV-MIXED-QR-0001?sig=invalid")).status, 404);

    // 5. Registrar Merma (1 unidad dañada) y verificar Kárdex 13.1 + Utilidad Bruta Real
    const adjRes = await call(f, "/api/inventory/adjustments", owner, {
      sku: "GALA-QR-01",
      location_id: "location-main",
      reason_code: "13",
      quantity: 1,
      note: "Lentejuela suelta en exhibición",
    });
    assert.equal(adjRes.status, 200);

    const kardexBeforeCn = await (await call(f, "/api/kardex", owner)).json();
    assert.ok(kardexBeforeCn.kardex.length >= 2);
    // Venta S/ 250 - Costo S/ 118 - Merma S/ 118 = S/ 14.00 (1400 cents)
    assert.equal(kardexBeforeCn.financials.gross_revenue_cents, 25000);
    assert.equal(kardexBeforeCn.financials.cogs_cents, 11800);
    assert.equal(kardexBeforeCn.financials.shrinkage_loss_cents, 11800);
    assert.equal(kardexBeforeCn.financials.net_profit_cents, 1400);
    assert.equal(kardexBeforeCn.financials.supplier_payable_cents, 24000); // Total 39000 - pagado 15000

    // Abonar saldo al proveedor
    assert.equal((await call(f, "/api/purchases/pay", owner, { purchase_id: purBody.id, amount_cents: 24000 })).status, 200);

    // 6. Emitir Nota de Crédito Electrónica UBL 2.1 (07 · BC01) directa a SUNAT Beta real y reingresar stock
    const cnRes = await call(f, "/api/sales/credit-note", owner, {
      order_id: saleObj.id,
      reason_code: "07",
      reason_text: "Cambio de talla solicitado por clienta",
      refund_method: "exchange",
      items: [{ sku: "GALA-QR-01", quantity: 1 }],
    });
    assert.equal(cnRes.status, 200);
    const cnBody = await cnRes.json();
    assert.equal(cnBody.credit_note.serie, "BC01");
    if (cnBody.credit_note.sunat_status !== "pending") {
      assert.equal(cnBody.credit_note.sunat_status, "accepted", cnBody.credit_note.sunat_description);
      assert.equal(cnBody.credit_note.sunat_code, "0");
      const cnXmlRes = await call(f, `/api/credit-notes/xml?id=${encodeURIComponent(cnBody.credit_note.id)}&kind=xml`, owner);
      assert.equal(cnXmlRes.status, 200);
      assert.match(await cnXmlRes.text(), /<CreditNote /);
    }

    // Stock después de compra (5) - venta (1) - merma (1) + devolución NC (1) = 4 unidades
    const afterCnStock = f.db.sqlite.prepare("SELECT on_hand FROM stock_levels WHERE sku='GALA-QR-01' AND location_id='location-main'").get();
    assert.equal(afterCnStock.on_hand, 4);

    // 7. Modo Ráfaga QR actualiza stock auditado en bloque
    const burstRes = await call(f, "/api/inventory/burst-count", owner, {
      location_id: "location-main",
      counts: [{ sku: "GALA-QR-01", quantity: 4 }],
    });
    assert.equal(burstRes.status, 200);
  } finally {
    f.db.close();
  }
});

test("Importador Inteligente Multi-Sistema: POST /api/import/products y /api/import/customers con deduplicación, actualización y RBAC", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  const inventoryUser = await loginSession(f, "inventory");
  const cashier = await loginSession(f, "cashier");
  try {
    // 1. Cajero no puede importar productos ni clientes (403)
    const forbidProd = await call(f, "/api/import/products", cashier, {
      items: [{ name: "Bloqueado", price_soles: 50, quantity: 1 }],
    });
    assert.equal(forbidProd.status, 403);
    const forbidCust = await call(f, "/api/import/customers", cashier, {
      customers: [{ name: "Cliente Bloqueado", phone: "999111222" }],
    });
    assert.equal(forbidCust.status, 403);

    // 2. Inventario importa productos simulando exportación de Bsale (con proveedor nuevo, talla y color)
    const imp1 = await call(f, "/api/import/products", inventoryUser, {
      source_system: "Bsale",
      on_duplicate: "update",
      items: [
        {
          sku: "BSALE-001",
          name: "Vestido Satinado Bsale",
          category: "Gala",
          price_soles: "229,90",
          cost_soles: "115.00",
          quantity: 7,
          minimum_stock: 2,
          size: "M",
          color: "Vino",
          supplier_name: "Confecciones Gamarra VIP",
        },
        {
          sku: "BSALE-002",
          name: "Blusa Lino Alegra",
          category: "Blusas",
          price_soles: "S/ 89.00",
          cost_soles: "40.00",
          quantity: 12,
        },
      ],
    });
    assert.equal(imp1.status, 200);
    const body1 = await imp1.json();
    assert.equal(body1.created, 2);
    assert.equal(body1.updated, 0);

    const prod1 = f.db.sqlite.prepare("SELECT p.name, p.size, p.color, p.cost_cents, i.price_cents, s.on_hand FROM products p JOIN items i USING(sku) JOIN stock_levels s ON s.sku=p.sku AND s.location_id='location-main' WHERE p.sku='BSALE-001'").get();
    assert.equal(prod1.name, "Vestido Satinado Bsale");
    assert.equal(prod1.price_cents, 22990);
    assert.equal(prod1.cost_cents, 11500);
    assert.equal(prod1.on_hand, 7);
    assert.equal(prod1.size, "M");
    assert.equal(prod1.color, "Vino");

    // 3. Reimportar el mismo SKU en modo update actualiza precio y stock sin duplicar
    const imp2 = await call(f, "/api/import/products", owner, {
      source_system: "Shopify",
      on_duplicate: "update",
      items: [
        { sku: "BSALE-001", name: "Vestido Satinado Bsale Edicion 2", price_soles: 259, quantity: 10 },
      ],
    });
    assert.equal(imp2.status, 200);
    const body2 = await imp2.json();
    assert.equal(body2.created, 0);
    assert.equal(body2.updated, 1);
    const prod1After = f.db.sqlite.prepare("SELECT p.name, i.price_cents, s.on_hand FROM products p JOIN items i USING(sku) JOIN stock_levels s ON s.sku=p.sku AND s.location_id='location-main' WHERE p.sku='BSALE-001'").get();
    assert.equal(prod1After.price_cents, 25900);
    assert.equal(prod1After.on_hand, 10);

    // 4. Importar clientes con DNI, RUC válido, documento inválido (aviso sin abortar) y deduplicación
    const custImp = await call(f, "/api/import/customers", owner, {
      source_system: "Alegra",
      on_duplicate: "skip",
      customers: [
        { name: "Lucia Paredes", phone: "987654321", doc_number: "45678912", email: "lucia@test.pe", fiscal_address: "Av. Pardo 120" },
        { name: "Comercial Andina SAC", phone: "999000111", doc_number: "20512345671", email: "compras@andina.pe" },
        { name: "Lucia Paredes Duplicada", phone: "987654321", doc_number: "45678912" },
        { name: "Cliente Doc Invalido", phone: "911222333", doc_number: "1234" },
      ],
    });
    assert.equal(custImp.status, 200);
    const custBody = await custImp.json();
    assert.equal(custBody.created, 3);
    assert.equal(custBody.skipped, 1);
    assert.equal(custBody.warnings.length, 1);

    const savedRuc = f.db.sqlite.prepare("SELECT doc_type, doc_number, phone FROM customers WHERE name='Comercial Andina SAC'").get();
    assert.equal(savedRuc.doc_type, "RUC");
    assert.equal(savedRuc.doc_number, "20512345671");
    assert.equal(savedRuc.phone, "999000111");
  } finally {
    f.db.close();
  }
});

test("Asistente SUNAT Guiado: Serie Nueva Segura B002/F002 y Continuidad de Correlativos (ej. B001-452 -> B001-00000453)", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    await call(f, "/api/products", owner, {
      sku: "SUNAT-SER-01",
      name: "Prenda Prueba Serie",
      category: "Gala",
      price_cents: 10000,
      quantity: 10,
    });
    await call(f, "/api/cash", owner, { action: "open", amount_cents: 5000, location_id: "location-main" });

    // 1. Dueño NO sabe su último número -> Serie Nueva Segura B002 / F002
    const obSafe = await call(f, "/api/onboarding/save", owner, {
      step: "sunat",
      doc_mode: "sunat",
      ruc: "20000000001",
      legal_name: "BOUTIQUE SERIE SEGURA SAC",
      tax_mode: "igv18",
      continuity_mode: "new_safe_series",
      boleta_serie: "B002",
      factura_serie: "F002",
      boleta_last_number: 0,
      factura_last_number: 0,
      environment: "test",
    });
    assert.equal(obSafe.status, 200);
    const saleB2 = await call(f, "/api/sales", owner, {
      request_id: "SALE-SERIE-SEGURA-01",
      items: [{ sku: "SUNAT-SER-01", quantity: 1 }],
      method: "cash",
      received_cents: 10000,
      location_id: "location-main",
      doc_type: "03",
      customer: "Cliente Serie Segura",
    });
    assert.equal(saleB2.status, 200);
    const bodyB2 = await saleB2.json();
    assert.equal(bodyB2.number_formatted, "B002-00000001");

    // 2. Dueño SÍ sabe su último número (B001-00452) -> sigue exactamente en B001-00000453
    const obCont = await call(f, "/api/onboarding/save", owner, {
      step: "sunat",
      doc_mode: "sunat",
      ruc: "20000000001",
      legal_name: "BOUTIQUE SERIE SEGURA SAC",
      tax_mode: "igv18",
      continuity_mode: "continue_existing",
      boleta_serie: "B001",
      factura_serie: "F001",
      boleta_last_number: 452,
      factura_last_number: 118,
      environment: "test",
    });
    assert.equal(obCont.status, 200);
    const saleCont = await call(f, "/api/sales", owner, {
      request_id: "SALE-SERIE-CONT-02",
      items: [{ sku: "SUNAT-SER-01", quantity: 1 }],
      method: "cash",
      received_cents: 10000,
      location_id: "location-main",
      doc_type: "03",
      customer: "Cliente Continuidad",
    });
    assert.equal(saleCont.status, 200);
    const bodyCont = await saleCont.json();
    assert.equal(bodyCont.number_formatted, "B001-00000453");
  } finally {
    f.db.close();
  }
});

test("Rubro en Configuración + Colores y Carga Múltiple WhatsApp-style en App UI", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    // 1. Cambiar rubro a pharmacy desde Configuracion (/api/companies/update) y restaurar a boutique
    const updPharmacy = await call(f, "/api/companies/update", owner, {
      id: "company-xiliana",
      name: "Xiliana Boutique",
      industry: "pharmacy",
    });
    assert.equal(updPharmacy.status, 200);
    const bootPharm = await (await call(f, "/api/bootstrap", owner)).json();
    assert.equal(bootPharm.company.industry, "pharmacy");

    const updBoutique = await call(f, "/api/companies/update", owner, {
      id: "company-xiliana",
      name: "Xiliana Boutique",
      industry: "boutique",
    });
    assert.equal(updBoutique.status, 200);

    // 2. Verificar presencia de Paleta de Colores, Subida Estilo WhatsApp y Lote Mismo vs Distintos en app.js
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.match(appJs, /PRODUCT_COLOR_PALETTE/);
    assert.match(appJs, /data-set-industry/);
    assert.match(appJs, /data-color-filter/);
    assert.match(appJs, /wa-drop-overlay/);
    assert.match(appJs, /function photoBatchStudioModal/);
    assert.match(appJs, /Son del MISMO/);
    assert.match(appJs, /Son .* DISTINTOS/);
    assert.match(appJs, /btn-toggle-multi-variant/);
  } finally {
    f.db.close();
  }
});

test("/public/catalog-feed agrupa múltiples colores/tallas sin filtrar SKUs ni stock + Hablemos de Negocios en App/Landing", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    // Crear dos variantes de color/talla del mismo vestido publicadas en la web
    for (const [sku, size, color] of [
      ["GALA-COLOR-ESM", "S, M", "Esmeralda"],
      ["GALA-COLOR-VIN", "L", "Vino"],
    ]) {
      const res = await call(f, "/api/products", owner, {
        sku,
        name: "Vestido Sirena Colores",
        category: "Gala",
        price_cents: 45900,
        size,
        color,
        quantity: 3,
        web_published: true,
        images: [{ data: PNG_BASE64 }],
      });
      assert.equal(res.status, 200);
    }

    const feed = await (await call(f, "/public/catalog-feed")).json();
    const item = feed.live_items.find((x) => x.name === "Vestido Sirena Colores");
    assert.ok(item);
    assert.deepEqual(item.colors, ["Esmeralda", "Vino"]);
    assert.deepEqual(item.sizes, ["S", "M", "L"]);
    assert.ok(Array.isArray(item.variants) && item.variants.length === 2);
    assert.equal("sku" in item, false);
    assert.equal(JSON.stringify(item.variants).includes("GALA-COLOR-ESM") && !("sku" in item.variants[0]), true);

    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    const pagesMjs = readFileSync(new URL("cloudflare/worker/pages.mjs", root), "utf8");
    const landingJs = readFileSync(new URL("cloudflare/worker/landing.js", root), "utf8");
    assert.match(appJs, /function businessTalkModal/);
    assert.match(appJs, /collectPreviewVariantSummary/);
    assert.match(appJs, /xilianaboutique\.comunidadfortaleza\.com/);
    assert.match(pagesMjs, /id="public-business-modal"/);
    assert.match(pagesMjs, /Cita Remota/);
    assert.match(pagesMjs, /Cita Presencial/);
    assert.match(landingJs, /data-pbz-field/);
  } finally {
    f.db.close();
  }
});

test("Separados y Créditos: reserva stock por sede, oculta de la web la última unidad, genera QR público y liquida Boleta sin duplicar efectivo", async () => {
  const f = fixture();
  const owner = await loginSession(f, "owner");
  try {
    // 1. Abrir caja en sede principal con S/ 100.00 iniciales
    const openRes = await call(f, "/api/cash", owner, {
      action: "open",
      location_id: "location-main",
      amount_cents: 10000,
    });
    assert.equal(openRes.status, 200);

    // 2. Crear vestido con stock 1 en sede principal publicado en web
    const pRes = await call(f, "/api/products", owner, {
      sku: "LAY-GALA-01",
      name: "Vestido Gala Marrón Seda",
      category: "Gala",
      price_cents: 30000,
      size: "M",
      color: "Marrón chocolate",
      quantity: 1,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(pRes.status, 200);

    let feed = await (await call(f, "/public/catalog-feed")).json();
    assert.ok(feed.live_items.some((it) => it.name === "Vestido Gala Marrón Seda"));

    // 3. Crear Separado con adelanto S/ 100.00 en efectivo
    const createRes = await call(f, "/api/layaways", owner, {
      kind: "layaway",
      location_id: "location-main",
      customer_name: "Lucía Ramos",
      customer_doc_number: "45678901",
      customer_phone: "999111222",
      lines: [{ sku: "LAY-GALA-01", quantity: 1 }],
      initial_payment_cents: 10000,
      payment_provider: "cash",
      due_date: "2026-12-15",
      doc_preference: "03",
    });
    assert.equal(createRes.status, 200);
    const created = await createRes.json();
    assert.equal(created.account.code, "SEP-0001");
    assert.equal(created.account.balance_cents, 20000);

    // Stock disponible en sede y catálogo web cae a 0 (oculto en web, sin filtrar sku ni reserved)
    feed = await (await call(f, "/public/catalog-feed")).json();
    assert.equal(feed.live_items.some((it) => it.name === "Vestido Gala Marrón Seda"), false);

    // Constancia pública QR (/separado/<id>?sig=...) responde 200 con SVG QR
    const qrRes = await call(f, created.account.public_url);
    assert.equal(qrRes.status, 200);
    const qrHtml = await qrRes.text();
    assert.match(qrHtml, /CONSTANCIA DE SEPARADO/);
    assert.match(qrHtml, /<svg/);

    // Verificar que Caja sumó los S/ 100.00 de adelanto (total esperado = 100 + 100 = S/ 200.00)
    const cashMid = await (await call(f, "/api/cash?location_id=location-main", owner)).json();
    assert.equal(cashMid.current.expected_cents, 20000);

    // 4. Liquidar los S/ 200.00 restantes en efectivo -> emite Boleta y libera stock físicamente
    const payRes = await call(f, "/api/layaways/pay", owner, {
      layaway_id: created.account.id,
      amount_cents: 20000,
      provider: "cash",
    });
    assert.equal(payRes.status, 200);
    const paidBody = await payRes.json();
    assert.equal(paidBody.account.status, "completed");
    assert.equal(paidBody.account.balance_cents, 0);
    assert.ok(paidBody.sale && paidBody.sale.number_formatted.startsWith("B001-"));

    // Verificar NO doble conteo en Caja: S/ 100 inicial + S/ 100 adelanto + S/ 200 liquidación = S/ 400.00 (no S/ 700)
    const cashAfter = await (await call(f, "/api/cash?location_id=location-main", owner)).json();
    assert.equal(cashAfter.current.expected_cents, 40000);

    const stockAfter = f.db.sqlite
      .prepare("SELECT on_hand, reserved FROM stock_levels WHERE sku='LAY-GALA-01' AND location_id='location-main'")
      .get();
    assert.equal(stockAfter.on_hand, 0);
    assert.equal(stockAfter.reserved, 0);

    // 5. Probar anulación de separado libera stock de vuelta a web y Venta al Crédito descuenta de inmediato
    const p2Res = await call(f, "/api/products", owner, {
      sku: "LAY-CAN-02",
      name: "Vestido Corto Camel",
      category: "Cortos",
      price_cents: 22000,
      size: "S",
      color: "Camel",
      quantity: 2,
      web_published: true,
      images: [{ data: PNG_BASE64 }],
    });
    assert.equal(p2Res.status, 200);

    const sep2 = await (await call(f, "/api/layaways", owner, {
      kind: "layaway",
      location_id: "location-main",
      customer_name: "Ana Díaz",
      lines: [{ sku: "LAY-CAN-02", quantity: 2 }],
      initial_payment_cents: 0,
      payment_provider: "yape",
    })).json();
    assert.equal((await (await call(f, "/public/catalog-feed")).json()).live_items.some((x) => x.name === "Vestido Corto Camel"), false);

    const canRes = await call(f, "/api/layaways/cancel", owner, {
      layaway_id: sep2.account.id,
      reason: "Cliente no recogió",
    });
    assert.equal(canRes.status, 200);
    assert.equal((await (await call(f, "/public/catalog-feed")).json()).live_items.some((x) => x.name === "Vestido Corto Camel"), true);

    const credRes = await (await call(f, "/api/layaways", owner, {
      kind: "credit",
      location_id: "location-main",
      customer_name: "Rosa Paredes",
      lines: [{ sku: "LAY-CAN-02", quantity: 1 }],
      initial_payment_cents: 5000,
      payment_provider: "yape",
      doc_preference: "03",
    })).json();
    assert.equal(credRes.account.kind, "credit");
    assert.equal(credRes.account.balance_cents, 17000);
    assert.ok(credRes.sale && credRes.sale.id);
  } finally {
    f.db.close();
  }
});

test("Modal de producto incluye Paso 6 obligatorio #extra-colors-panel (Sí/No, paleta, otro color, sede desplegable, stock, SKU, fotos)", () => {
  const appJs = readFileSync(new URL("app/app.js", root), "utf8");
  const photoStepStart = appJs.indexOf('data-guided-step="photo"');
  const colorStepStart = appJs.indexOf('data-guided-step="colors"');
  const webBoxStart = appJs.indexOf('class="field full web-visibility-box"');
  const extraIdx = appJs.indexOf('id="extra-colors-panel"');
  assert.ok(photoStepStart > 0 && colorStepStart > photoStepStart && webBoxStart > colorStepStart);
  assert.ok(extraIdx > photoStepStart && extraIdx < webBoxStart);
  assert.match(appJs, /name:\s*"Marrón"/);
  assert.match(appJs, /id="btn-ec-choice-yes"/);
  assert.match(appJs, /id="btn-ec-choice-no"/);
  assert.match(appJs, /id="extra-color-picker-palette"/);
  assert.match(appJs, /id="extra-color-custom-input"/);
  assert.match(appJs, /id="btn-add-extra-color"/);
  assert.match(appJs, /data-ec-field="color"/);
  assert.match(appJs, /<select data-ec-field="location_id"/);
  assert.doesNotMatch(appJs, /<span>Stock en sede principal<\/span>/);

  const fnStart = appJs.indexOf("function analyzeProductReadiness(");
  const fnEnd = appJs.indexOf("function syncAdjacentFieldHint(");
  const sandbox = {};
  vm.runInNewContext(appJs.slice(fnStart, fnEnd), sandbox);

  const baseSnap = {
    enforceStep1Details: true,
    requireFashionSpecs: true,
    hasExtraColorsStep: true,
    requireExtraColorsChoice: true,
    name: "Vestido Gala",
    sku: "4501",
    costRaw: "95.00",
    size: "S",
    color: "Negro",
    supplierId: "sup-1",
    supplierRating: "3",
    note: "Vestido largo satinado.",
    category: "Vestidos largos",
    priceRaw: "249.00",
    minimumStockRaw: "2",
    countedBranches: 1,
    hasAnyStock: true,
    inWebCat: true,
    wantWeb: true,
    photos: ["data:image/webp;base64,AAA"],
  };

  // 1. Sin responder Sí/No bloquea guardado y deja Paso 6 pendiente
  const rUnanswered = sandbox.analyzeProductReadiness({ ...baseSnap, extraColorsChoice: null, extraVariants: [] });
  assert.equal(rUnanswered.canSave, false);
  assert.ok(rUnanswered.requiredMissing.some((m) => m.key === "extra_colors"));
  const pUnanswered = sandbox.computeGuidedProductProgress({ ...baseSnap, extraColorsChoice: null, extraVariants: [] });
  assert.equal(pUnanswered.totalSteps, 6);
  assert.equal(pUnanswered.nextStep?.key, "colors");

  // 2. Responder "no" completa Paso 6 (6/6) y habilita guardar
  const rNo = sandbox.analyzeProductReadiness({ ...baseSnap, extraColorsChoice: "no", extraVariants: [] });
  assert.equal(rNo.canSave, true);
  assert.equal(rNo.extraColorsComplete, true);
  const pNo = sandbox.computeGuidedProductProgress({ ...baseSnap, extraColorsChoice: "no", extraVariants: [] });
  assert.equal(pNo.allComplete, true);
  assert.equal(pNo.completedCount, 6);

  // 3. Responder "yes" sin fotos o sede bloquea; con color+sede+sku+foto pasa 6/6
  const rYesMissing = sandbox.analyzeProductReadiness({
    ...baseSnap,
    extraColorsChoice: "yes",
    extraVariants: [{ color: "Rosado", location_id: "loc-2", sku: "4582", photos: [] }],
  });
  assert.equal(rYesMissing.canSave, false);
  assert.ok(rYesMissing.requiredMissing.some((m) => m.key === "extra_colors"));

  const rYesReady = sandbox.analyzeProductReadiness({
    ...baseSnap,
    extraColorsChoice: "yes",
    extraVariants: [{ color: "Rosado", location_id: "loc-2", sku: "4582", photos: ["data:image/webp;base64,BBB"] }],
  });
  assert.equal(rYesReady.canSave, true);
  assert.equal(rYesReady.extraColorsComplete, true);
  const pYesReady = sandbox.computeGuidedProductProgress({
    ...baseSnap,
    extraColorsChoice: "yes",
    extraVariants: [{ color: "Rosado", location_id: "loc-2", sku: "4582", photos: ["data:image/webp;base64,BBB"] }],
  });
  assert.equal(pYesReady.allComplete, true);
});

test("Inventario general muestra variantes multicolor por modelo y filtro rápido Varios colores", () => {
  const appJs = readFileSync(new URL("app/app.js", root), "utf8");
  const stylesCss = readFileSync(new URL("app/styles.css", root), "utf8");

  assert.match(appJs, /function collectInventoryRowColors\(/);
  assert.match(appJs, /function renderInventoryColorCell\(/);
  assert.match(appJs, /data-color-filter="__multicolor__"/);
  assert.match(appJs, /inv-multicolor-pill/);
  assert.match(appJs, /inv-color-sibling-chip/);
  assert.match(stylesCss, /\.inv-multicolor-pill\s*\{/);
  assert.match(stylesCss, /\.inv-color-sibling-chip\s*\{/);

  const fnStart = appJs.indexOf("function parseSpecTokens(");
  const fnEnd = appJs.indexOf("function collectPreviewVariantSummary(");
  assert.ok(fnStart > 0 && fnEnd > fnStart);

  const sandbox = {
    normalizeDupName: (raw) =>
      String(raw || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim(),
    canonicalCategory: (raw) => String(raw || "").trim().toLowerCase(),
    esc: (v) => String(v ?? ""),
    resolveColorHex: () => "#38bdf8",
  };
  vm.runInNewContext(appJs.slice(fnStart, fnEnd), sandbox);

  const catalog = [
    { sku: "5479", name: "Vestido Corto Tipo Blazer Celeste con Falda Plisada", category: "Vestidos cortos", color: "Celeste", size: "S", archived_at: null },
    { sku: "7315", name: "Vestido Corto Tipo Blazer Celeste con Falda Plisada", category: "Vestidos cortos", color: "Rosa", size: "S", archived_at: null },
    { sku: "8840", name: "Vestido Corto Tipo Blazer Celeste con Falda Plisada", category: "Vestidos cortos", color: "Blanco", size: "S", archived_at: null },
    { sku: "9999", name: "Vestido Corto Tipo Blazer Celeste con Falda Plisada", category: "Vestidos cortos", color: "Negro", size: "S", archived_at: "2026-12-01T00:00:00Z" },
    { sku: "3101", name: "Vestido Largo Gala", category: "Vestidos largos", color: "Borgoña / Vino", size: "M", archived_at: null },
    { sku: "3205", name: "Enterizo Palazzo Celeste", category: "Enterizos", color: "Celeste", size: "S / M", archived_at: null },
  ];

  // 1. Modelo con 3 SKUs hermanos de color (ignora archivado 9999)
  const blazerInfo = sandbox.collectInventoryRowColors(catalog[0], catalog);
  assert.equal(blazerInfo.totalColors, 3);
  assert.equal(blazerInfo.isMultiColor, true);
  assert.deepEqual(Array.from(blazerInfo.ownColors), ["Celeste"]);
  assert.deepEqual(
    Array.from(blazerInfo.siblingColors, (s) => `${s.color}:${s.sku}`),
    ["Rosa:7315", "Blanco:8840"],
  );
  const blazerHtml = sandbox.renderInventoryColorCell(catalog[0], catalog);
  assert.match(blazerHtml, /3 colores/);
  assert.match(blazerHtml, /data-product-edit="7315"/);
  assert.match(blazerHtml, /data-product-edit="8840"/);

  // 2. Producto con colores combinados en un solo SKU ("Borgoña / Vino")
  const combinedInfo = sandbox.collectInventoryRowColors(catalog[4], catalog);
  assert.equal(combinedInfo.totalColors, 2);
  assert.equal(combinedInfo.isMultiColor, true);
  assert.deepEqual(Array.from(combinedInfo.ownColors), ["Borgoña", "Vino"]);
  assert.equal(combinedInfo.siblingColors.length, 0);
  const combinedHtml = sandbox.renderInventoryColorCell(catalog[4], catalog);
  assert.match(combinedHtml, /2 colores/);

  // 3. Producto de un solo color sin hermanos
  const singleInfo = sandbox.collectInventoryRowColors(catalog[5], catalog);
  assert.equal(singleInfo.totalColors, 1);
  assert.equal(singleInfo.isMultiColor, false);
  const singleHtml = sandbox.renderInventoryColorCell(catalog[5], catalog);
  assert.doesNotMatch(singleHtml, /inv-multicolor-pill/);
});

test("Detector Anti-Estafas Yape/Interbank/BBVA: horario laboral Lima, Modo Privado, GPS por sede, RBAC y anti doble uso", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const cashier = await loginSession(f, "cashier");

    // 1. Cashier no puede ver ni modificar config ni enviar prueba (403)
    const cCfg = await call(f, "/api/payment-alerts/config", cashier);
    assert.equal(cCfg.status, 403);
    const cTest = await call(f, "/api/payment-alerts/test", cashier, { app_id: "yape", amount_cents: 5000 });
    assert.equal(cTest.status, 403);

    // 2. Owner habilita Plan Multi-Sede GPS y configura GPS en una sucursal (Miraflores, Lima)
    f.db.sqlite.prepare("UPDATE company_subscriptions SET plan_id='multisede', monthly_price_cents=26990 WHERE company_id='company-xiliana'").run();
    const locRes = await call(f, "/api/locations", owner, {
      id: "location-main",
      name: "Tienda Principal Miraflores",
      lat: -12.1219,
      lng: -77.0297,
      geofence_radius_m: 200,
    });
    assert.equal(locRes.status, 200);

    // 3. Owner habilita Detector Anti-Estafas con horario L-S 09:00-21:00
    const cfgRes = await call(f, "/api/payment-alerts/config", owner, {
      enabled: true,
      paused: false,
      require_work_hours: true,
      work_days: [1, 2, 3, 4, 5, 6],
      work_start_hhmm: "09:00",
      work_end_hhmm: "21:00",
      allowed_apps: ["yape", "interbank", "bbva", "bcp", "scotiabank"],
    });
    assert.equal(cfgRes.status, 200);
    const cfgData = await cfgRes.json();
    const token = cfgData.config.webhook_token;
    assert.ok(token && token.startsWith("FXP-"));
    assert.match(cfgData.config.pair_qr_svg, /<svg/);

    // Helper para simular POST desde la APK Android del dueño
    const pushWebhook = (payload, hdrToken = token) =>
      worker.fetch(
        new Request(`${origin}/api/webhooks/payment-push`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-FLEXQR-TOKEN": hdrToken,
          },
          body: JSON.stringify(payload),
        }),
        f.env,
        { waitUntil() {} },
      );

    const limaNow = new Date(Date.now() - 5 * 3600 * 1000);
    const dayShift = limaNow.getUTCDay() === 0 ? 1 : 0;
    const mondayLima1400 = Math.floor(Date.UTC(limaNow.getUTCFullYear(), limaNow.getUTCMonth(), limaNow.getUTCDate() + dayShift, 19, 0, 0) / 1000);
    const mondayLima2330 = mondayLima1400 + Math.floor(9.5 * 3600);

    // 4. Pago Yape real con código de seguridad de 3 dígitos y GPS cerca de la sede
    const yapeRes = await pushWebhook({
      package_name: "com.bcp.innovacxion.yapeapp",
      title: "Confirmación de Pago",
      text: "Yape! María Elena Quispe te envió un pago por S/ 185.50. El cód. de seguridad es: 492",
      lat: -12.1221,
      lng: -77.0295,
      test_epoch: mondayLima1400,
    });
    assert.equal(yapeRes.status, 200);
    const yapeJson = await yapeRes.json();
    assert.equal(yapeJson.accepted, true);
    assert.equal(yapeJson.payment.app_id, "yape");
    assert.equal(yapeJson.payment.amount_cents, 18550);
    assert.equal(yapeJson.payment.security_code, "492");
    assert.match(yapeJson.payment.sender_name, /María Elena Quispe/i);
    assert.equal(yapeJson.payment.location_id, "location-main");
    assert.ok(yapeJson.payment.gps_distance_m <= 60);

    // 5. Pago Interbank Plin y BBVA Plin
    const ibkJson = await (
      await pushWebhook({
        package_name: "pe.com.interbank.mobilebanking",
        title: "Interbank · Plin",
        text: "Recibiste un pago Plin de Carlos Mendoza por S/ 95.00",
        test_epoch: mondayLima1400 + 10,
      })
    ).json();
    assert.equal(ibkJson.accepted, true);
    assert.equal(ibkJson.payment.app_id, "interbank");
    assert.equal(ibkJson.payment.amount_cents, 9500);

    const bbvaJson = await (
      await pushWebhook({
        package_name: "com.bbva.nxt_peru",
        title: "BBVA Perú",
        text: "Lucía Torres te plineó S/ 120.00 en tu cuenta BBVA",
        test_epoch: mondayLima1400 + 20,
      })
    ).json();
    assert.equal(bbvaJson.accepted, true);
    assert.equal(bbvaJson.payment.app_id, "bbva");
    assert.equal(bbvaJson.payment.amount_cents, 12000);

    // 6. Rechazar pago saliente ("Enviaste S/ 50.00") y fuera de horario laboral (23:30 Lima)
    const outJson = await (
      await pushWebhook({
        package_name: "com.bcp.innovacxion.yapeapp",
        title: "Yape",
        text: "Enviaste un pago de S/ 50.00 a Bodega Don Pepe",
        test_epoch: mondayLima1400 + 30,
      })
    ).json();
    assert.equal(outJson.accepted, false);
    assert.equal(outJson.reason, "outgoing_or_non_income");

    const nightJson = await (
      await pushWebhook({
        package_name: "com.bcp.innovacxion.yapeapp",
        title: "Confirmación de Pago",
        text: "Yape! Juan Pérez te envió un pago por S/ 40.00",
        test_epoch: mondayLima2330,
      })
    ).json();
    assert.equal(nightJson.accepted, false);
    assert.equal(nightJson.reason, "outside_work_hours");

    // 7. Modo Privado (paused: true) bloquea notificaciones incluso en horario laboral
    await call(f, "/api/payment-alerts/config", owner, { paused: true });
    const pausedJson = await (
      await pushWebhook({
        package_name: "com.bcp.innovacxion.yapeapp",
        title: "Confirmación de Pago",
        text: "Yape! Pedro Castillo te envió un pago por S/ 70.00",
        test_epoch: mondayLima1400 + 40,
      })
    ).json();
    assert.equal(pausedJson.accepted, false);
    assert.equal(pausedJson.reason, "verifier_paused");

    // 8. Cashier ve los 3 pagos verídicos, reclama el Yape una vez (200) y segundo reclamo falla (409 Anti Doble Uso)
    const listRes = await call(f, "/api/payment-alerts", cashier);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.payments.length, 3);

    const claim1 = await call(f, "/api/payment-alerts/claim", cashier, {
      id: yapeJson.payment.id,
      location_id: "location-main",
    });
    assert.equal(claim1.status, 200);

    const claim2 = await call(f, "/api/payment-alerts/claim", owner, {
      id: yapeJson.payment.id,
      location_id: "location-main",
    });
    assert.equal(claim2.status, 409);

    // 9. /conectar-apk: anónimo redirige a /login?next=/conectar-apk, cashier 403, owner entrega deep-link flexqr://pair
    const anonPair = await worker.fetch(new Request(`${origin}/conectar-apk`), f.env, { waitUntil() {} });
    assert.equal(anonPair.status, 302);
    assert.equal(anonPair.headers.get("location"), "/login?next=/conectar-apk");

    const cashierPair = await call(f, "/conectar-apk", cashier);
    assert.equal(cashierPair.status, 403);

    const ownerPair = await call(f, "/conectar-apk", owner);
    assert.equal(ownerPair.status, 200);
    const ownerPairHtml = await ownerPair.text();
    assert.match(ownerPairHtml, /flexqr:\/\/pair\?/);

    // 10. UI incluye mapa OpenStreetMap en Configuración y campanita interna con Yape verificado
    const appJs = readFileSync(new URL("app/app.js", root), "utf8");
    assert.match(appJs, /function businessGeoConfigModal\(/);
    assert.match(appJs, /function internalNotificationsModal\(/);
    assert.match(appJs, /id="vp-bell-count"/);
    assert.match(appJs, /tile\.openstreetmap\.org/);

    // 11. Reanudar detector y validar formatos reales adicionales + /conectar-apk?cambiar_cuenta=1 + /descargar-apk
    await call(f, "/api/payment-alerts/config", owner, { paused: false });

    const yapeIntJson = await (
      await pushWebhook({
        package_name: "com.bcp.innovacxion.yapeapp",
        title: "Yape",
        text: "¡Yape! JUAN CARLOS PEREZ GOMEZ te envió un pago por S/ 45. El cód. de seguridad es: 019",
        test_epoch: mondayLima1400 + 50,
      })
    ).json();
    assert.equal(yapeIntJson.accepted, true);
    assert.equal(yapeIntJson.payment.amount_cents, 4500);
    assert.equal(yapeIntJson.payment.security_code, "019");
    assert.equal(yapeIntJson.payment.sender_name, "JUAN CARLOS PEREZ GOMEZ");

    const yapeQrJson = await (
      await pushWebhook({
        package_name: "com.bcp.innovacxion.yapeapp",
        title: "Yape",
        text: "Te yapearon S/ 35.50 de ANA TORRES. Cód. de seguridad: 901",
        test_epoch: mondayLima1400 + 60,
      })
    ).json();
    assert.equal(yapeQrJson.accepted, true);
    assert.equal(yapeQrJson.payment.amount_cents, 3550);
    assert.equal(yapeQrJson.payment.security_code, "901");
    assert.equal(yapeQrJson.payment.sender_name, "ANA TORRES");

    const plinTitleJson = await (
      await pushWebhook({
        package_name: "pe.com.interbank.mobilebanking",
        title: "¡Te plinearon S/ 150.00!",
        text: "Recibiste un pago de ROSA MARIA VARGAS",
        test_epoch: mondayLima1400 + 70,
      })
    ).json();
    assert.equal(plinTitleJson.accepted, true);
    assert.equal(plinTitleJson.payment.app_id, "interbank");
    assert.equal(plinTitleJson.payment.amount_cents, 15000);
    assert.equal(plinTitleJson.payment.sender_name, "ROSA MARIA VARGAS");

    const bbvaCleanJson = await (
      await pushWebhook({
        package_name: "com.bbva.nxt_peru",
        title: "BBVA Perú",
        text: "Recibiste S/ 95.00 de LUCIA TORRES con Plin.",
        test_epoch: mondayLima1400 + 80,
      })
    ).json();
    assert.equal(bbvaCleanJson.accepted, true);
    assert.equal(bbvaCleanJson.payment.app_id, "bbva");
    assert.equal(bbvaCleanJson.payment.amount_cents, 9500);
    assert.equal(bbvaCleanJson.payment.sender_name, "LUCIA TORRES");

    const switchRes = await call(f, "/conectar-apk?cambiar_cuenta=1", owner);
    assert.equal(switchRes.status, 302);
    assert.equal(switchRes.headers.get("location"), "/login?next=/conectar-apk");

    const dlFallback = await worker.fetch(new Request(`${origin}/descargar-apk`), f.env, { waitUntil() {} });
    assert.equal(dlFallback.status, 302);
    assert.match(dlFallback.headers.get("location"), /FLEXQR-Detector-Pagos\.apk$/);

    await f.env.PRODUCT_MEDIA.put("downloads/FLEXQR-Detector-Pagos.apk", new Uint8Array([80, 75, 3, 4]), {});
    const dlR2 = await worker.fetch(new Request(`${origin}/descargar-apk`), f.env, { waitUntil() {} });
    assert.equal(dlR2.status, 200);
    assert.equal(dlR2.headers.get("content-type"), "application/vnd.android.package-archive");
  } finally {
    f.db.close();
  }
});

test("Página pública /citas (estilo Calendly + Google Ads) y POST /api/public/appointments guardan reserva en D1", async () => {
  const f = fixture();
  try {
    const pageRes = await worker.fetch(new Request(`${origin}/citas`), f.env, { waitUntil() {} });
    assert.equal(pageRes.status, 200);
    const html = await pageRes.text();
    assert.match(html, /id="gads-cards"/);
    assert.match(html, /id="cal-days"/);
    assert.match(html, /id="budget-slider"/);
    assert.match(html, /id="sum-setup"/);
    assert.match(html, /\/citas\.js/);

    const jsRes = await worker.fetch(new Request(`${origin}/citas.js`), f.env, { waitUntil() {} });
    assert.equal(jsRes.status, 200);

    const postRes = await worker.fetch(
      new Request(`${origin}/api/public/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact_name: "Carla Mendoza",
          whatsapp: "992272521",
          business_name: "Boutique Carla",
          industry: "Boutique / Moda",
          modality: "Remota (Meet / Zoom)",
          appointment_date: "2026-12-03",
          appointment_time: "15:00",
          budget_pen: 650,
          wants_web_catalog: "Sí, quiero catálogo web tipo Xiliana Boutique",
        }),
      }),
      f.env,
      { waitUntil() {} },
    );
    assert.equal(postRes.status, 200);
    const data = await postRes.json();
    assert.equal(data.ok, true);
    assert.match(data.appointment.code, /^CITA-\d{4}$/);
    assert.equal(data.appointment.budget_pen, 650);

    const empRes = await worker.fetch(
      new Request(`${origin}/api/public/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.201" },
        body: JSON.stringify({
          contact_name: "Mateo Ruiz",
          whatsapp: "988776655",
          business_name: "Bodega Mateo",
          appointment_date: "2026-12-04",
          appointment_time: "11:00",
          budget_pen: 70,
          budget_tier: "emprendedor",
        }),
      }),
      f.env,
      { waitUntil() {} },
    );
    assert.equal(empRes.status, 200);
    const empData = await empRes.json();
    assert.equal(empData.appointment.budget_pen, 70);
  } finally {
    f.db.close();
  }
});

test("Regresión GET /comprobante/:id para Nota de Venta sin digest_value devuelve HTTP 200 sin ReferenceError", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    assert.equal(
      (await call(f, "/api/products", owner, {
        sku: "NV-TEST-01",
        name: "Blusa Seda Nota",
        category: "Blusas",
        price_cents: 8000,
        quantity: 5,
      })).status,
      200,
    );
    assert.equal((await call(f, "/api/cash", owner, { action: "open", amount_cents: 10000 })).status, 200);

    const saleRes = await call(f, "/api/sales", owner, {
      request_id: "SALE-NV-NO-DIGEST-1",
      items: [{ sku: "NV-TEST-01", quantity: 1 }],
      method: "cash",
      doc_type: "NV",
      customer: "Cliente Nota",
      received_cents: 8000,
    });
    assert.equal(saleRes.status, 200);
    const saleJson = await saleRes.json();
    assert.ok(saleJson.voucher_url?.startsWith("/comprobante/"), `Expected voucher_url, got ${saleJson.voucher_url}`);
    // Garantizar que sea Nota de Venta sin digest_value en tax_documents
    f.db.sqlite.prepare("DELETE FROM tax_documents WHERE order_id = ?").run(saleJson.id);

    const voucherRes = await worker.fetch(new Request(origin + saleJson.voucher_url), f.env, { waitUntil() {} });
    assert.equal(voucherRes.status, 200);
    const html = await voucherRes.text();
    assert.match(html, /NOTA DE VENTA/i);
    assert.doesNotMatch(html, /ReferenceError/);
  } finally {
    f.db.close();
  }
});

test("Regresión rendimiento O(N) collectInventoryRowColors sobre catálogo de 2,000 productos (< 200ms)", () => {
  const appJs = readFileSync(new URL("app/app.js", root), "utf8");
  const fnStart = appJs.indexOf("function parseSpecTokens(");
  const fnEnd = appJs.indexOf("function collectPreviewVariantSummary(");
  assert.ok(fnStart > 0 && fnEnd > fnStart);

  const sandbox = {
    normalizeDupName: (raw) =>
      String(raw || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim(),
    canonicalCategory: (raw) => String(raw || "").trim().toLowerCase(),
    esc: (v) => String(v ?? ""),
    resolveColorHex: () => "#38bdf8",
  };
  vm.runInNewContext(appJs.slice(fnStart, fnEnd), sandbox);

  const palette = ["Negro", "Blanco", "Celeste", "Rosa", "Vino"];
  const catalog = [];
  for (let i = 0; i < 2000; i++) {
    const modelIdx = Math.floor(i / 4);
    catalog.push({
      sku: `SKU-${String(i).padStart(4, "0")}`,
      name: `Vestido Modelo ${modelIdx}`,
      category: modelIdx % 2 === 0 ? "Vestidos cortos" : "Vestidos largos",
      color: palette[i % palette.length],
      size: "S",
      archived_at: null,
    });
  }

  const t0 = performance.now();
  let multiCount = 0;
  for (let i = 0; i < catalog.length; i++) {
    const info = sandbox.collectInventoryRowColors(catalog[i], catalog);
    if (info.isMultiColor && info.totalColors === 4) multiCount++;
  }
  const elapsedMs = performance.now() - t0;

  assert.equal(multiCount, 2000);
  assert.ok(elapsedMs < 200, `Expected 2,000 lookups in < 200ms, took ${elapsedMs.toFixed(1)}ms`);
});

test("Regresión Wave 2 (b): retryInvoice bloquea con 409 el reenvío de comprobante ya aceptado por SUNAT", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    assert.equal(
      (await call(f, "/api/products", owner, {
        sku: "SKU-RETRY-409",
        name: "Vestido Retry Guard",
        category: "Vestidos",
        price_cents: 10000,
        quantity: 4,
      })).status,
      200,
    );
    assert.equal((await call(f, "/api/cash", owner, { action: "open", amount_cents: 10000 })).status, 200);

    const saleRes = await call(f, "/api/sales", owner, {
      request_id: "SALE-RETRY-409-1",
      items: [{ sku: "SKU-RETRY-409", quantity: 1 }],
      method: "cash",
      doc_type: "03",
      customer: "Cliente Boleta Aceptada",
      received_cents: 10000,
    });
    assert.equal(saleRes.status, 200);
    const saleJson = await saleRes.json();
    const docRow = f.db.sqlite.prepare("SELECT sunat_status FROM tax_documents WHERE order_id = ?").get(saleJson.id);
    assert.equal(docRow?.sunat_status, "accepted");

    const retryRes = await call(f, "/api/invoices/retry", owner, { order_id: saleJson.id });
    assert.equal(retryRes.status, 409);
    const retryBody = await retryRes.json();
    assert.match(retryBody.error || "", /aceptado por SUNAT/i);
  } finally {
    f.db.close();
  }
});

test("Regresión Wave 2 (c): GET /comprobante/:id usa data-action='print-voucher' sin onclick inline y GET /voucher-print.js sirve JS válido", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    assert.equal(
      (await call(f, "/api/products", owner, {
        sku: "SKU-CSP-PRINT-1",
        name: "Blusa CSP Print",
        category: "Blusas",
        price_cents: 7500,
        quantity: 3,
      })).status,
      200,
    );
    assert.equal((await call(f, "/api/cash", owner, { action: "open", amount_cents: 5000 })).status, 200);

    const saleRes = await call(f, "/api/sales", owner, {
      request_id: "SALE-CSP-PRINT-1",
      items: [{ sku: "SKU-CSP-PRINT-1", quantity: 1 }],
      method: "cash",
      doc_type: "NV",
      customer: "Cliente CSP Print",
      received_cents: 7500,
    });
    assert.equal(saleRes.status, 200);
    const saleJson = await saleRes.json();

    const voucherRes = await worker.fetch(new Request(origin + saleJson.voucher_url), f.env, { waitUntil() {} });
    assert.equal(voucherRes.status, 200);
    const html = await voucherRes.text();
    assert.doesNotMatch(html, /onclick\s*=\s*["']window\.print/i);
    assert.match(html, /data-action="print-voucher"/);
    assert.match(html, /<script[^>]+src="\/voucher-print\.js"/);

    const jsRes = await worker.fetch(new Request(`${origin}/voucher-print.js`), f.env, { waitUntil() {} });
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get("Content-Type") || "", /javascript/i);
    const jsCode = await jsRes.text();
    assert.doesNotThrow(() => new vm.Script(jsCode));
    assert.match(jsCode, /print-voucher/);
    assert.match(jsCode, /window\.print/);
  } finally {
    f.db.close();
  }
});
