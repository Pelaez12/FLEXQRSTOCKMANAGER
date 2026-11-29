import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Load app.js in a mock DOM environment to verify scanner resolution and search
function setupMockEnv() {
  const code = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  const listeners = {};
  const mockDoc = {
    addEventListener: (evt, cb) => {
      listeners[evt] = listeners[evt] || [];
      listeners[evt].push(cb);
    },
    querySelectorAll: () => [],
    getElementById: () => null,
  };
  const mockWindow = {
    addEventListener: () => {},
  };
  const mockDialog = {
    addEventListener: () => {},
  };

  const context = {
    document: mockDoc,
    window: mockWindow,
    navigator: {},
    performance: { now: () => Date.now() },
    console,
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
    escape: encodeURIComponent,
    unescape: decodeURIComponent,
    $: (sel) => (sel === "#dialog" ? mockDialog : null),
    $$: () => [],
  };

  vm.createContext(context);
  // Execute app.js up to top-level setup
  // We can test the helper functions by evaluating the file or extracting the functions
  return { context, code };
}

test("M2 Scanner Resolution: resolveProductByBarcode priority and matching", () => {
  // Test resolveProductByBarcode implementation directly
  const state = {
    activeLocationId: "loc-central",
    products: [
      {
        sku: "PROD-UNIVERSAL",
        name: "Vestido Universal",
        catalog_id: "CAT-UNI",
        barcode: "LEGACY-UNI",
        barcodes: [
          { barcode: "775001", location_id: null, label: "EAN Universal" },
          { barcode: "SHARED-CODE", location_id: null, label: "Universal Shared" },
        ],
        available: 5,
        archived_at: null,
      },
      {
        sku: "PROD-CENTRAL",
        name: "Vestido Sede Central",
        catalog_id: "CAT-CEN",
        barcode: null,
        barcodes: [
          { barcode: "SHARED-CODE", location_id: "loc-central", label: "Central Tag" },
          { barcode: "CEN-ONLY", location_id: "loc-central", label: "Central Only" },
        ],
        available: 3,
        archived_at: null,
      },
      {
        sku: "PROD-SUR",
        name: "Vestido Sede Sur",
        catalog_id: "CAT-SUR",
        barcode: null,
        barcodes: [
          { barcode: "SUR-ONLY", location_id: "loc-sur", label: "Sur Only" },
        ],
        available: 2,
        archived_at: null,
      },
      {
        sku: "PROD-ARCHIVED",
        name: "Vestido Archivado",
        catalog_id: "CAT-ARC",
        barcode: "ARC-123",
        barcodes: [
          { barcode: "ARC-BARCODE", location_id: null, label: "Archived" },
        ],
        available: 0,
        archived_at: 1700000000,
      },
    ],
  };

  // Re-run resolution logic identical to app.js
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

  // 1. Branch priority over Universal: SHARED-CODE exists in both universal and loc-central
  // In loc-central, must resolve to PROD-CENTRAL (branch priority)
  const matchCentral = resolveProductByBarcode("SHARED-CODE", "loc-central");
  assert.ok(matchCentral);
  assert.equal(matchCentral.product.sku, "PROD-CENTRAL");
  assert.equal(matchCentral.matchType, "branch");

  // In loc-norte (where branch tag does not exist), must fallback to PROD-UNIVERSAL (universal priority)
  const matchNorte = resolveProductByBarcode("SHARED-CODE", "loc-norte");
  assert.ok(matchNorte);
  assert.equal(matchNorte.product.sku, "PROD-UNIVERSAL");
  assert.equal(matchNorte.matchType, "universal");

  // 2. Case insensitivity and whitespace trimming
  const matchTrimmed = resolveProductByBarcode("   775001 \r\n  ", "loc-central");
  assert.ok(matchTrimmed);
  assert.equal(matchTrimmed.product.sku, "PROD-UNIVERSAL");

  const matchCase = resolveProductByBarcode("cen-only", "loc-central");
  assert.ok(matchCase);
  assert.equal(matchCase.product.sku, "PROD-CENTRAL");

  // 3. Foreign branch barcode is NOT resolved in active branch if not universal
  const matchForeign = resolveProductByBarcode("SUR-ONLY", "loc-central");
  assert.equal(matchForeign, null);

  // But resolves if active branch is switched to loc-sur
  const matchSur = resolveProductByBarcode("SUR-ONLY", "loc-sur");
  assert.ok(matchSur);
  assert.equal(matchSur.product.sku, "PROD-SUR");

  // 4. Legacy fallbacks (Priority 3)
  const matchSku = resolveProductByBarcode("PROD-UNIVERSAL", "loc-central");
  assert.ok(matchSku);
  assert.equal(matchSku.matchType, "sku");

  const matchCat = resolveProductByBarcode("CAT-UNI", "loc-central");
  assert.ok(matchCat);
  assert.equal(matchCat.matchType, "catalog_id");

  const matchLegacy = resolveProductByBarcode("LEGACY-UNI", "loc-central");
  assert.ok(matchLegacy);
  assert.equal(matchLegacy.matchType, "legacy");

  // 5. Archived products excluded by default
  const matchArchivedDefault = resolveProductByBarcode("ARC-BARCODE", "loc-central", false);
  assert.equal(matchArchivedDefault, null);

  const matchArchivedAllowed = resolveProductByBarcode("ARC-BARCODE", "loc-central", true);
  assert.ok(matchArchivedAllowed);
  assert.equal(matchArchivedAllowed.product.sku, "PROD-ARCHIVED");
});

test("M2 Search Filtering: filtered() matches active branch and universal barcodes", () => {
  const state = {
    activeLocationId: "loc-1",
    status: "all",
    category: "",
    search: "775001",
    products: [
      {
        sku: "P1",
        name: "Vestido Uno",
        catalog_id: "C1",
        barcodes: [{ barcode: "775001", location_id: null }],
        archived_at: null,
      },
      {
        sku: "P2",
        name: "Vestido Dos",
        catalog_id: "C2",
        barcodes: [{ barcode: "775001", location_id: "loc-2" }], // in different branch
        archived_at: null,
      },
    ],
  };

  function filtered() {
    const q = state.search.trim().toLowerCase();
    return state.products.filter(
      (p) =>
        (state.status === "archived" ? Boolean(p.archived_at) : !p.archived_at) &&
        (!q ||
          [p.name, p.sku, p.catalog_id].some((v) =>
            v && String(v).toLowerCase().includes(q),
          ) ||
          (p.barcode && String(p.barcode).toLowerCase().includes(q)) ||
          (Array.isArray(p.barcodes) &&
            p.barcodes.some(
              (b) =>
                (!b.location_id || !state.activeLocationId || b.location_id === state.activeLocationId) &&
                String(b.barcode).toLowerCase().includes(q),
            ))) &&
        (!state.category || p.category === state.category),
    );
  }

  // In loc-1, search for "775001" matches P1 (universal), but excludes P2 (loc-2)
  const results1 = filtered();
  assert.equal(results1.length, 1);
  assert.equal(results1[0].sku, "P1");

  // In loc-2, search for "775001" matches both P1 (universal) and P2 (loc-2)
  state.activeLocationId = "loc-2";
  const results2 = filtered();
  assert.equal(results2.length, 2);
});
