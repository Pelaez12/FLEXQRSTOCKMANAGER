import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const appJsPath = join(__dirname, "../app/app.js");
const appJsCode = readFileSync(appJsPath, "utf8");

/**
 * Creates an execution harness executing the real app/app.js in Node's VM.
 */
function createHarness(initialProducts = [], initialLocation = "loc-central") {
  const toastMessages = [];
  const eventListeners = {};
  const domElements = {};

  const mockToast = {
    textContent: "",
    classList: {
      add: () => {},
      remove: () => {},
    },
  };

  const mockSearchInput = {
    id: "list-search",
    value: "",
    selectionStart: 0,
    focusCalled: false,
    selectCalled: false,
    focus: function () {
      this.focusCalled = true;
    },
    select: function () {
      this.selectCalled = true;
    },
    setSelectionRange: function () {},
  };

  const mockApp = { innerHTML: "" };
  const mockContent = { innerHTML: "" };
  const mockDialog = {
    open: false,
    showModal: () => {},
    close: () => {},
    setAttribute: () => {},
    addEventListener: () => {},
  };
  const mockModal = {
    innerHTML: "",
    classList: {
      add: () => {},
      remove: () => {},
    },
  };

  domElements["#toast"] = mockToast;
  domElements["#list-search"] = mockSearchInput;
  domElements["#app"] = mockApp;
  domElements["#content"] = mockContent;
  domElements["#dialog"] = mockDialog;
  domElements["#modal"] = mockModal;

  const mockDoc = {
    activeElement: null,
    body: {
      matches: () => false,
      classList: {
        add: () => {},
        remove: () => {},
        contains: () => false,
        toggle: () => {},
      },
    },
    addEventListener: (evt, cb) => {
      eventListeners[evt] = eventListeners[evt] || [];
      eventListeners[evt].push(cb);
    },
    querySelector: (sel) => domElements[sel] || null,
    querySelectorAll: () => [],
    getElementById: (id) => domElements["#" + id] || null,
    createElement: () => ({
      href: "",
      download: "",
      click: () => {},
    }),
  };

  const mockWindow = {
    scrollTo: () => {},
    addEventListener: () => {},
    print: () => {},
  };

  const mockLocalStorage = {
    store: {
      "flexqr-mode": "real",
      "flexqr-location": initialLocation,
    },
    getItem: function (k) {
      return this.store[k] ?? null;
    },
    setItem: function (k, v) {
      this.store[k] = String(v);
    },
  };

  let perfTime = 1000;
  const mockPerformance = {
    now: () => perfTime,
  };

  const context = {
    document: mockDoc,
    window: mockWindow,
    localStorage: mockLocalStorage,
    performance: mockPerformance,
    navigator: {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (cb) => {
      if (typeof cb === "function") cb();
    },
    setTimeout: (cb) => {
      // Execute immediately or return dummy id
      return 123;
    },
    clearTimeout: () => {},
    fetch: async () => ({
      ok: true,
      json: async () => ({}),
    }),
    crypto: {
      randomUUID: () => "mock-uuid-1234",
    },
    console: {
      log: () => {},
      warn: () => {},
      error: () => {},
    },
    Intl,
    Date,
    Math,
    String,
    Number,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    JSON,
    Error,
    toastMessages,
  };

  vm.createContext(context);

  // We wrap toast to record messages for assertions
  const toastWrapper = `
    const origToast = toast;
    toast = function(msg) {
      toastMessages.push(msg);
      $("#toast").textContent = msg;
    };
  `;

  // Execute app.js up to line 2161 (before DOM event listeners and bootstrap)
  // or execute the whole file. If window & document exist, the bottom code runs.
  // To avoid unhandled rejection from await api("session") in test harness,
  // we mock api("session") returning valid session data.
  const apiMockScript = `
    async function api(path, body) {
      if (path === "session") return { token: "csrf-token", remote: false, user: { role: "owner", name: "Boutique Owner" } };
      if (path === "locations") return [{ id: "loc-central", name: "Sede Central", active: true, is_default: true }];
      if (path === "products") return [];
      if (path === "inventory/levels?location_id=" + encodeURIComponent(state.activeLocationId)) return [];
      return {};
    }
  `;

  // In browser, <script type="module"> allows top-level await at the bottom bootstrap (lines 2454, 2467).
  // In Node's vm.Script, we wrap the bootstrap block in an async IIFE so the script parses cleanly.
  let executableCode = appJsCode.replace(
    /try\s*\{\s*const session = await api\("session"\);[\s\S]*?location\.reload\(\);\s*\}/,
    `(async () => {
      try {
        const session = await api("session");
        csrf = session.token;
        state.remote = Boolean(session.remote);
        state.user = session.user || state.user;
        if (state.remote) {
          state.mode = "real";
          state.route = state.user.role === "cashier" ? "pos" : state.user.role === "inventory" ? "inventory" : "dashboard";
        }
        await load();
        shell();
      } catch (err) {
        $("#app").innerHTML = '<div class="boot"><h1>No se pudo abrir el espacio</h1></div>';
      }
    })();`
  );

  // Inject api mock
  executableCode = executableCode.replace(
    /async function api\(path, body\) \{[\s\S]*?\n\}/,
    apiMockScript
  );

  const exportsBridge = `
    globalThis.state = state;
    globalThis.resolveProductByBarcode = resolveProductByBarcode;
    globalThis.addToCart = addToCart;
    globalThis.handleBarcodeScan = handleBarcodeScan;
    globalThis.filtered = filtered;
  `;

  vm.runInContext(executableCode + "\n" + exportsBridge + "\n" + toastWrapper, context);

  // Seed state products and active location
  context.state.products = JSON.parse(JSON.stringify(initialProducts));
  context.state.activeLocationId = initialLocation;
  context.state.cart = new Map();

  return {
    context,
    toastMessages,
    mockSearchInput,
    mockDoc,
    eventListeners,
    setPerfTime: (t) => {
      perfTime = t;
    },
  };
}

// Sample test catalog with multi-branch, universal, and legacy products
function createSampleProducts() {
  return [
    {
      sku: "PROD-A",
      name: "Vestido Sirena Azul",
      catalog_id: "CAT-A01",
      barcode: "LEGACY-BAR-A",
      barcodes: [
        { id: "b1", barcode: "TAG-99", location_id: null, label: "EAN Universal" },
        { id: "b2", barcode: "CODE-UNI-ONLY", location_id: null, label: "Solo Universal" },
      ],
      available: 5,
      on_hand: 5,
      archived_at: null,
    },
    {
      sku: "PROD-B",
      name: "Vestido Gala Encaje",
      catalog_id: "CAT-B02",
      barcode: null,
      barcodes: [
        { id: "b3", barcode: "TAG-99", location_id: "loc-1", label: "Etiqueta Central Sede 1" },
        { id: "b4", barcode: "SHARED-BRANCH", location_id: "loc-1", label: "Shared B1" },
      ],
      available: 2,
      on_hand: 2,
      archived_at: null,
    },
    {
      sku: "PROD-C",
      name: "Vestido Corto Brillo",
      catalog_id: "CAT-C03",
      barcode: null,
      barcodes: [
        { id: "b5", barcode: "SHARED-BRANCH", location_id: "loc-2", label: "Shared B2" },
        { id: "b6", barcode: "TAG-LOC2-ONLY", location_id: "loc-2", label: "Sede 2 Only" },
      ],
      available: 3,
      on_hand: 3,
      archived_at: null,
    },
    {
      sku: "PROD-UNCOUNTED",
      name: "Vestido Pendiente Conteo",
      catalog_id: "CAT-U04",
      barcode: "UNCOUNTED-BAR",
      barcodes: [
        { id: "b7", barcode: "TAG-UNCOUNTED", location_id: null, label: "Universal Uncounted" },
      ],
      available: null,
      on_hand: null,
      archived_at: null,
    },
    {
      sku: "PROD-OUTOFSTOCK",
      name: "Vestido Agotado",
      catalog_id: "CAT-Z05",
      barcode: "ZERO-BAR",
      barcodes: [
        { id: "b8", barcode: "TAG-OUTOFSTOCK", location_id: null, label: "Universal Zero" },
      ],
      available: 0,
      on_hand: 0,
      archived_at: null,
    },
    {
      sku: "PROD-ARCHIVED",
      name: "Vestido Antiguo Archivado",
      catalog_id: "CAT-ARC06",
      barcode: "ARC-BAR",
      barcodes: [
        { id: "b9", barcode: "TAG-ARCHIVED", location_id: null, label: "Archived Universal" },
      ],
      available: 1,
      on_hand: 1,
      archived_at: 1700000000,
    },
    {
      sku: "PROD-LEGACY-ONLY",
      name: "Vestido Sin Barcodes Adicionales",
      catalog_id: "CAT-LEG07",
      barcode: "LEGACY-ONLY-123",
      barcodes: [],
      available: 4,
      on_hand: 4,
      archived_at: null,
    },
  ];
}

// ============================================================================
// SUITE 1: Branch Priority Resolution & Multi-Branch Disambiguation
// ============================================================================
test("Suite 1: Branch Priority Resolution Hierarchy (Priority 1 > Priority 2 > Priority 3)", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { resolveProductByBarcode } = harness.context;

  // 1.1 In Branch 1: Barcode "TAG-99" exists on PROD-A (universal) and PROD-B (loc-1).
  // Priority 1 (Branch match) MUST take precedence over Priority 2 (Universal).
  const scanB1 = resolveProductByBarcode("TAG-99", "loc-1");
  assert.ok(scanB1, "Scan in Branch 1 must find a product");
  assert.equal(scanB1.product.sku, "PROD-B", "Branch 1 must resolve to PROD-B (Priority 1 branch override)");
  assert.equal(scanB1.matchType, "branch");
  assert.equal(scanB1.matchedBarcode.location_id, "loc-1");

  // 1.2 In Branch 2: Barcode "TAG-99" has no Branch 2 override, so falls back to PROD-A (Universal).
  const scanB2 = resolveProductByBarcode("TAG-99", "loc-2");
  assert.ok(scanB2, "Scan in Branch 2 must find a product");
  assert.equal(scanB2.product.sku, "PROD-A", "Branch 2 must resolve to PROD-A (Priority 2 universal fallback)");
  assert.equal(scanB2.matchType, "universal");
  assert.equal(scanB2.matchedBarcode.location_id, null);

  // 1.3 In Branch 3: Barcode "TAG-99" has no Branch 3 override, falls back to PROD-A (Universal).
  const scanB3 = resolveProductByBarcode("TAG-99", "loc-3");
  assert.ok(scanB3);
  assert.equal(scanB3.product.sku, "PROD-A");
  assert.equal(scanB3.matchType, "universal");

  // 1.4 Coexisting Branch Barcodes: "SHARED-BRANCH" is in PROD-B for loc-1 and PROD-C for loc-2.
  const scanShared1 = resolveProductByBarcode("SHARED-BRANCH", "loc-1");
  assert.ok(scanShared1);
  assert.equal(scanShared1.product.sku, "PROD-B", "In loc-1 must resolve to PROD-B");
  assert.equal(scanShared1.matchType, "branch");

  const scanShared2 = resolveProductByBarcode("SHARED-BRANCH", "loc-2");
  assert.ok(scanShared2);
  assert.equal(scanShared2.product.sku, "PROD-C", "In loc-2 must resolve to PROD-C");
  assert.equal(scanShared2.matchType, "branch");

  // In loc-3, "SHARED-BRANCH" has no universal record and no loc-3 record -> MUST return null.
  const scanShared3 = resolveProductByBarcode("SHARED-BRANCH", "loc-3");
  assert.equal(scanShared3, null, "In loc-3, unmapped branch barcode must return null");

  // 1.5 Strict branch isolation: "TAG-LOC2-ONLY" scanned in loc-1 must return null
  const scanForeign = resolveProductByBarcode("TAG-LOC2-ONLY", "loc-1");
  assert.equal(scanForeign, null, "Branch 1 must NOT resolve barcode belonging strictly to Branch 2");

  // But resolves in loc-2
  const scanLocal = resolveProductByBarcode("TAG-LOC2-ONLY", "loc-2");
  assert.ok(scanLocal);
  assert.equal(scanLocal.product.sku, "PROD-C");
});

// ============================================================================
// SUITE 2: Ambiguous and Edge-Case Inputs (Whitespace, Casing, Nulls, Special Chars)
// ============================================================================
test("Suite 2: Ambiguous and Edge-Case Inputs to Scanner Resolution", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { resolveProductByBarcode } = harness.context;

  // 2.1 Leading and trailing whitespace with CRLF / tabs
  const scanWhitespace = resolveProductByBarcode("  \r\n\t TAG-99 \t\n  ", "loc-1");
  assert.ok(scanWhitespace, "Must handle whitespace and newlines");
  assert.equal(scanWhitespace.product.sku, "PROD-B");

  // 2.2 Mixed-case inputs ("tag-99", "Tag-99", "tAg-99")
  assert.equal(resolveProductByBarcode("tag-99", "loc-1")?.product.sku, "PROD-B");
  assert.equal(resolveProductByBarcode("Tag-99", "loc-1")?.product.sku, "PROD-B");
  assert.equal(resolveProductByBarcode("TAG-99", "loc-1")?.product.sku, "PROD-B");

  assert.equal(resolveProductByBarcode("code-uni-only", "loc-1")?.product.sku, "PROD-A");
  assert.equal(resolveProductByBarcode("CODE-UNI-ONLY", "loc-1")?.product.sku, "PROD-A");
  assert.equal(resolveProductByBarcode("Code-Uni-Only", "loc-1")?.product.sku, "PROD-A");

  // 2.3 Empty strings, whitespace-only, null, undefined, numbers
  assert.equal(resolveProductByBarcode(""), null);
  assert.equal(resolveProductByBarcode("   "), null);
  assert.equal(resolveProductByBarcode("\t\r\n"), null);
  assert.equal(resolveProductByBarcode(null), null);
  assert.equal(resolveProductByBarcode(undefined), null);

  // 2.4 Numeric input (e.g. integer barcode passed from scanner event)
  // If barcode is numeric string e.g. "775123", passing 775123 should resolve safely
  harness.context.state.products[0].barcodes.push({
    id: "num1",
    barcode: "775123",
    location_id: null,
  });
  const scanNumber = resolveProductByBarcode(775123, "loc-1");
  assert.ok(scanNumber);
  assert.equal(scanNumber.product.sku, "PROD-A");

  // 2.5 Non-existent barcode
  assert.equal(resolveProductByBarcode("DOES-NOT-EXIST-ANYWHERE", "loc-1"), null);
});

// ============================================================================
// SUITE 3: Fallback Hierarchy (Priority 3: p.barcode, p.sku, p.catalog_id)
// ============================================================================
test("Suite 3: Fallback Hierarchy for Legacy Products without product_barcodes", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { resolveProductByBarcode } = harness.context;

  // 3.1 Fallback to p.barcode
  const matchBarcode = resolveProductByBarcode("LEGACY-ONLY-123", "loc-1");
  assert.ok(matchBarcode);
  assert.equal(matchBarcode.product.sku, "PROD-LEGACY-ONLY");
  assert.equal(matchBarcode.matchType, "legacy");

  // 3.2 Fallback to p.sku
  const matchSku = resolveProductByBarcode("PROD-LEGACY-ONLY", "loc-1");
  assert.ok(matchSku);
  assert.equal(matchSku.product.sku, "PROD-LEGACY-ONLY");
  assert.equal(matchSku.matchType, "sku");

  // Case-insensitive SKU
  const matchSkuLower = resolveProductByBarcode("prod-legacy-only", "loc-1");
  assert.ok(matchSkuLower);
  assert.equal(matchSkuLower.product.sku, "PROD-LEGACY-ONLY");

  // 3.3 Fallback to p.catalog_id
  const matchCat = resolveProductByBarcode("CAT-LEG07", "loc-1");
  assert.ok(matchCat);
  assert.equal(matchCat.product.sku, "PROD-LEGACY-ONLY");
  assert.equal(matchCat.matchType, "catalog_id");

  // Case-insensitive catalog_id
  const matchCatLower = resolveProductByBarcode("cat-leg07", "loc-1");
  assert.ok(matchCatLower);
  assert.equal(matchCatLower.product.sku, "PROD-LEGACY-ONLY");

  // 3.4 Priority 1 & 2 override Priority 3:
  // If Product X has p.sku = "COLLISION", but Product Y has branch barcode "COLLISION",
  // resolving "COLLISION" in that branch MUST resolve Product Y (Priority 1), NOT Product X.
  harness.context.state.products.push({
    sku: "COLLISION-SKU",
    name: "Vestido con SKU en colisión",
    catalog_id: "CAT-COL",
    barcode: null,
    barcodes: [],
    available: 1,
  });
  harness.context.state.products.push({
    sku: "PROD-OVERRIDER",
    name: "Vestido con código prioritario",
    catalog_id: "CAT-OVR",
    barcode: null,
    barcodes: [
      { id: "ovr1", barcode: "COLLISION-SKU", location_id: "loc-1", label: "Priority 1 Override" },
    ],
    available: 1,
  });

  const scanCollision = resolveProductByBarcode("COLLISION-SKU", "loc-1");
  assert.ok(scanCollision);
  assert.equal(
    scanCollision.product.sku,
    "PROD-OVERRIDER",
    "Branch barcode (Priority 1) MUST take precedence over legacy SKU match (Priority 3)"
  );
  assert.equal(scanCollision.matchType, "branch");
});

// ============================================================================
// SUITE 4: POS Cart Behavior and Stock Bounds
// ============================================================================
test("Suite 4: POS Cart Addition, Sequential Scans, Stock Bounds, and Uncounted Stock", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { addToCart, handleBarcodeScan, state } = harness.context;
  state.route = "pos";

  // 4.1 Sequential scans increment cart quantity up to available
  // PROD-B has available = 2
  assert.equal(state.cart.get("PROD-B") || 0, 0);

  const res1 = addToCart("PROD-B");
  assert.equal(res1, true, "First add to cart should succeed");
  assert.equal(state.cart.get("PROD-B"), 1);

  const res2 = addToCart("PROD-B");
  assert.equal(res2, true, "Second add to cart should succeed up to available limit (2)");
  assert.equal(state.cart.get("PROD-B"), 2);

  // 4.2 Exceeding available stock is blocked
  const res3 = addToCart("PROD-B");
  assert.equal(res3, false, "Third add to cart must be blocked when available = 2");
  assert.equal(state.cart.get("PROD-B"), 2, "Cart quantity must remain 2");
  assert.ok(
    harness.toastMessages.some((m) => m.includes("No hay más unidades disponibles")),
    "Toast message must notify user of stock limit"
  );

  // 4.3 Uncounted stock (available === null) is blocked
  const resUncounted = addToCart("PROD-UNCOUNTED");
  assert.equal(resUncounted, false, "Uncounted product (available === null) must be blocked");
  assert.equal(state.cart.has("PROD-UNCOUNTED"), false);
  assert.ok(
    harness.toastMessages.some((m) => m.includes("Stock no confirmado")),
    "Toast must inform user to count product before selling"
  );

  // 4.4 Out of stock product (available === 0) is blocked
  const resZero = addToCart("PROD-OUTOFSTOCK");
  assert.equal(resZero, false, "Product with 0 available must be blocked");
  assert.equal(state.cart.has("PROD-OUTOFSTOCK"), false);

  // 4.5 Non-existent product SKU is handled safely
  const resNonExistent = addToCart("DOES-NOT-EXIST");
  assert.equal(resNonExistent, false);
  assert.ok(harness.toastMessages.some((m) => m.includes("Prenda no encontrada")));

  // 4.6 Full handleBarcodeScan in POS:
  // Scanning "TAG-99" in loc-1 resolves to PROD-B (which is currently at 2/2) -> toast stock limit
  harness.toastMessages.length = 0;
  handleBarcodeScan("TAG-99");
  assert.ok(
    harness.toastMessages.some((m) => m.includes("No hay más unidades disponibles")),
    "Barcode scan of full item must report stock exhaustion"
  );

  // Scanning "TAG-OUTOFSTOCK" -> blocked
  handleBarcodeScan("TAG-OUTOFSTOCK");
  assert.equal(state.cart.has("PROD-OUTOFSTOCK"), false);

  // Scanning "TAG-UNCOUNTED" -> blocked
  handleBarcodeScan("TAG-UNCOUNTED");
  assert.equal(state.cart.has("PROD-UNCOUNTED"), false);

  // Scanning unknown barcode in POS -> toast "Código no encontrado"
  harness.toastMessages.length = 0;
  handleBarcodeScan("UNKNOWN-CODE-XYZ");
  assert.ok(
    harness.toastMessages.some((m) => m.includes("Código no encontrado: \"UNKNOWN-CODE-XYZ\""))
  );
  assert.equal(harness.mockSearchInput.selectCalled, true, "Search input should be selected on unknown barcode");

  // Scanning PROD-A ("CODE-UNI-ONLY") in POS -> successfully adds to cart and clears search
  harness.mockSearchInput.value = "CODE-UNI-ONLY";
  state.search = "CODE-UNI-ONLY";
  handleBarcodeScan("CODE-UNI-ONLY");
  assert.equal(state.cart.get("PROD-A"), 1);
  assert.equal(state.search, "", "Search query must be cleared on successful scan in POS");
  assert.equal(harness.mockSearchInput.value, "", "Search input value must be cleared");
});

// ============================================================================
// SUITE 5: Search Filtering in filtered() and Branch Isolation
// ============================================================================
test("Suite 5: Search Filtering filtered() with Multi-Barcode Branch Isolation", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { filtered, state } = harness.context;
  state.status = "all";
  state.category = "";

  // 5.1 Search by universal barcode ("CODE-UNI-ONLY")
  state.search = "code-uni-only";
  const resUni = filtered();
  assert.equal(resUni.length, 1);
  assert.equal(resUni[0].sku, "PROD-A");

  // 5.2 Search by branch barcode in active branch ("SHARED-BRANCH" in loc-1)
  // In loc-1, "SHARED-BRANCH" is assigned to PROD-B (loc-1) and PROD-C (loc-2).
  // filtered() MUST only return PROD-B, isolating and excluding PROD-C!
  state.activeLocationId = "loc-1";
  state.search = "shared-branch";
  const resBranch1 = filtered();
  assert.equal(resBranch1.length, 1, "Must only return PROD-B in Branch 1");
  assert.equal(resBranch1[0].sku, "PROD-B");

  // Switching active location to loc-2
  state.activeLocationId = "loc-2";
  const resBranch2 = filtered();
  assert.equal(resBranch2.length, 1, "Must only return PROD-C in Branch 2");
  assert.equal(resBranch2[0].sku, "PROD-C");

  // Switching active location to loc-3 (where SHARED-BRANCH does not exist)
  state.activeLocationId = "loc-3";
  const resBranch3 = filtered();
  assert.equal(resBranch3.length, 0, "Must return 0 results in Branch 3");

  // 5.3 Shared code "TAG-99" (Universal on PROD-A, Branch 1 on PROD-B)
  // In loc-1: PROD-B matches via branch barcode; PROD-A matches via universal barcode. Both visible in search.
  state.activeLocationId = "loc-1";
  state.search = "TAG-99";
  const resTag99_loc1 = filtered();
  const skus1 = resTag99_loc1.map((p) => p.sku).sort();
  assert.deepEqual(skus1, ["PROD-A", "PROD-B"]);

  // In loc-2: PROD-B (loc-1 barcode) is NOT in active branch, so PROD-B is excluded.
  // PROD-A is universal, so PROD-A matches.
  state.activeLocationId = "loc-2";
  state.search = "TAG-99";
  const resTag99_loc2 = filtered();
  assert.equal(resTag99_loc2.length, 1);
  assert.equal(resTag99_loc2[0].sku, "PROD-A");

  // 5.4 Search by legacy p.barcode, p.sku, p.catalog_id
  state.search = "LEGACY-ONLY-123";
  assert.equal(filtered().length, 1);
  assert.equal(filtered()[0].sku, "PROD-LEGACY-ONLY");

  state.search = "CAT-LEG07";
  assert.equal(filtered().length, 1);
  assert.equal(filtered()[0].sku, "PROD-LEGACY-ONLY");

  state.search = "PROD-LEGACY-ONLY";
  assert.equal(filtered().length, 1);
  assert.equal(filtered()[0].sku, "PROD-LEGACY-ONLY");

  // 5.5 Archived product search isolation
  state.search = "TAG-ARCHIVED";
  // When state.status === "all", archived product MUST be excluded
  state.status = "all";
  assert.equal(filtered().length, 0);

  // When state.status === "archived", archived product MUST be included
  state.status = "archived";
  const resArchived = filtered();
  assert.equal(resArchived.length, 1);
  assert.equal(resArchived[0].sku, "PROD-ARCHIVED");
});

// ============================================================================
// SUITE 6: Archived Product Scanner Resolution Disambiguation
// ============================================================================
test("Suite 6: Scanner Resolution with Archived Products", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { resolveProductByBarcode } = harness.context;

  // By default (includeArchived = false), archived product barcodes must return null
  const scanNormal = resolveProductByBarcode("TAG-ARCHIVED", "loc-1", false);
  assert.equal(scanNormal, null, "Normal scan must ignore archived products");

  // When includeArchived = true (inventory archived view), resolves
  const scanArchived = resolveProductByBarcode("TAG-ARCHIVED", "loc-1", true);
  assert.ok(scanArchived);
  assert.equal(scanArchived.product.sku, "PROD-ARCHIVED");
});

// ============================================================================
// SUITE 7: Hardware Keyboard Wedge Scanner Event Buffer Simulation
// ============================================================================
test("Suite 7: Global Keydown Hardware Wedge Buffer Simulation", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { eventListeners, setPerfTime } = harness;
  const { state } = harness.context;
  state.route = "pos";

  const keydownListeners = eventListeners["keydown"] || [];
  assert.ok(keydownListeners.length > 0, "Keydown listener must be registered");
  const onKeydown = keydownListeners[0];

  function sendKey(key, target = harness.mockDoc.body, deltaMs = 15) {
    harness.setPerfTime(harness.context.performance.now() + deltaMs);
    onKeydown({
      key,
      target,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      preventDefault: () => {},
    });
  }

  // 7.1 Simulate rapid scanner keystrokes (<60ms interval) terminated by Enter
  // Barcode: "CODE-UNI-ONLY" -> PROD-A
  const barcode = "CODE-UNI-ONLY";
  for (const ch of barcode) {
    sendKey(ch, harness.mockDoc.body, 10);
  }
  // Terminating Enter
  sendKey("Enter", harness.mockDoc.body, 10);

  assert.equal(state.cart.get("PROD-A"), 1, "Rapid keystrokes must trigger scan and add to cart");

  // 7.2 Human slow typing (>60ms delta) should reset buffer and NOT scan
  for (const ch of "TAG-99") {
    sendKey(ch, harness.mockDoc.body, 150); // 150ms > 60ms
  }
  sendKey("Enter", harness.mockDoc.body, 150);
  // Because each key arrived after 150ms, buffer was reset and at Enter length < 3
  // Cart should still have 0 for PROD-B
  assert.equal(state.cart.has("PROD-B"), false, "Slow manual typing outside input must not trigger scan");

  // 7.3 Keystrokes inside form input (not #list-search) clear scanner buffer
  const regularInput = { matches: (s) => s.includes("input"), id: "other-input" };
  sendKey("T", harness.mockDoc.body, 10);
  sendKey("A", harness.mockDoc.body, 10);
  sendKey("G", regularInput, 10); // typing inside an input resets buffer
  sendKey("Enter", harness.mockDoc.body, 10);
  assert.equal(state.cart.has("PROD-B"), false);

  // 7.4 Enter in #list-search directly calls handleBarcodeScan
  const searchInput = { id: "list-search", value: "TAG-99", matches: (s) => s.includes("input") };
  onKeydown({
    key: "Enter",
    target: searchInput,
    preventDefault: () => {},
  });
  assert.equal(state.cart.get("PROD-B"), 1, "Enter in #list-search must trigger handleBarcodeScan");
});

// ============================================================================
// SUITE 8: Adversarial Stress Testing & Structural Resilience
// ============================================================================
test("Suite 8: Adversarial Stress, Injection Chars, Extreme Strings & Resilient Structures", (t) => {
  const harness = createHarness(createSampleProducts(), "loc-1");
  const { resolveProductByBarcode, filtered, addToCart, state } = harness.context;

  // 8.1 Extremely long scan input (e.g. 5,000 chars) should not crash or hang
  const longInput = "A".repeat(5000);
  const startLong = performance.now();
  const longResult = resolveProductByBarcode(longInput, "loc-1");
  const endLong = performance.now();
  assert.equal(longResult, null);
  assert.ok(endLong - startLong < 100, "5,000-char input must resolve in < 100ms");

  // 8.2 Regex special characters in scan and search (literal matching, no regex injection)
  // Input: ".*" or "(a|b)" or "[" or "\\"
  const regexChars = [".*", "(a|b)", "[a-z]", "\\", "?+", "$^", "{2,5}"];
  for (const rc of regexChars) {
    // None should crash resolveProductByBarcode
    assert.equal(resolveProductByBarcode(rc, "loc-1"), null);

    // In filtered(), regex characters should NOT cause regex syntax errors or match all
    state.search = rc;
    const matches = filtered();
    // None of our sample products have literal ".*", so matches must be 0
    assert.equal(
      matches.length,
      0,
      `Search query "${rc}" must perform literal match and not act as regex wildcards`
    );
  }

  // 8.3 Literal matching when product barcode actually contains punctuation
  state.products.push({
    sku: "PROD-SPECIAL-CHARS",
    name: "Vestido con Caracteres",
    catalog_id: "CAT-SPEC",
    barcode: null,
    barcodes: [
      { id: "sp1", barcode: "TAG.V1-B#2026/01", location_id: null },
    ],
    available: 10,
  });

  const scanPunctuation = resolveProductByBarcode("TAG.V1-B#2026/01", "loc-1");
  assert.ok(scanPunctuation);
  assert.equal(scanPunctuation.product.sku, "PROD-SPECIAL-CHARS");

  // Search by exact substring with punctuation
  state.search = ".V1-B#2026";
  const searchPunct = filtered();
  assert.equal(searchPunct.length, 1);
  assert.equal(searchPunct[0].sku, "PROD-SPECIAL-CHARS");

  // 8.4 Multiple distinct barcodes on single product (EAN, Supplier, Internal Tag, Box Tag)
  state.products.push({
    sku: "PROD-MULTI-BARCODE",
    name: "Vestido Multi-Código",
    catalog_id: "CAT-MULTI",
    barcode: "LEGACY-M01",
    barcodes: [
      { id: "mb1", barcode: "EAN-1234567890123", location_id: null, label: "EAN-13" },
      { id: "mb2", barcode: "PROV-TAG-888", location_id: null, label: "Proveedor" },
      { id: "mb3", barcode: "BOX-CENTRAL-01", location_id: "loc-1", label: "Caja Sede 1" },
      { id: "mb4", barcode: "RACK-SLOT-99", location_id: "loc-1", label: "Perchero Sede 1" },
    ],
    available: 5,
  });

  // Each of the 4 barcodes + legacy barcode + SKU + catalog_id MUST resolve to PROD-MULTI-BARCODE
  const allCodes = [
    "EAN-1234567890123",
    "PROV-TAG-888",
    "BOX-CENTRAL-01",
    "RACK-SLOT-99",
    "LEGACY-M01",
    "PROD-MULTI-BARCODE",
    "CAT-MULTI",
  ];
  for (const c of allCodes) {
    const res = resolveProductByBarcode(c, "loc-1");
    assert.ok(res, `Code "${c}" must resolve to PROD-MULTI-BARCODE`);
    assert.equal(res.product.sku, "PROD-MULTI-BARCODE");
  }

  // 8.5 Resilient against malformed barcode records (e.g. empty strings, null codes)
  state.products.push({
    sku: "PROD-MALFORMED",
    name: null,
    catalog_id: undefined,
    barcode: null,
    barcodes: "not-an-array", // non-array barcodes property
    available: 1,
  });
  state.products.push({
    sku: "PROD-CORRUPT-ELEMENTS",
    name: "Vestido con elementos con campos vacios",
    barcodes: [
      { id: "empty", barcode: "", location_id: "loc-1" },
      { id: "spaces", barcode: "   ", location_id: "loc-1" },
    ],
    available: 1,
  });

  // Should not throw when resolving or searching
  assert.doesNotThrow(() => {
    resolveProductByBarcode("TAG-99", "loc-1");
    resolveProductByBarcode("RANDOM-CODE", "loc-1");
    state.search = "vestido";
    filtered();
  }, "Resolver and filtered() must handle non-array barcodes and empty barcode strings without crashing");

  // 8.6 Negative or zero available stock boundary
  state.products.push({
    sku: "PROD-NEGATIVE",
    name: "Vestido Stock Negativo",
    available: -2,
  });
  assert.equal(addToCart("PROD-NEGATIVE"), false, "Negative stock must be rejected");

  // 8.7 Location null or undefined (e.g. before initial location loads)
  const scanNoLoc = resolveProductByBarcode("TAG-99", null);
  assert.ok(scanNoLoc);
  // Without active location, Priority 1 is skipped, so Universal PROD-A wins
  assert.equal(scanNoLoc.product.sku, "PROD-A");
  assert.equal(scanNoLoc.matchType, "universal");
});

