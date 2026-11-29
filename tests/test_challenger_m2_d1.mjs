/**
 * Milestone 2 Cloudflare D1 / Worker Adversarial Challenger Test Suite
 * Empirical verification of Multi-Barcode / Multi-Code Management by Branch (Requirement R2).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../cloudflare/worker/worker.mjs";
import {
  hash,
  epoch,
  random,
  SESSION_COOKIE,
} from "../cloudflare/worker/auth.mjs";

const root = new URL("../", import.meta.url);
const origin = "https://stock.comunidadfortaleza.com";

class D1 {
  constructor() {
    this.sqlite = new DatabaseSync(":memory:");
    this.sqlite.exec("PRAGMA foreign_keys=ON");
    for (const file of [
      "0001-schema.sql",
      "0002-product-archive.sql",
      "0003-google-auth.sql",
      "0004-photo-drafts.sql",
      "0005-integration-secrets.sql",
      "0006-support-role.sql",
      "0007-web-publication.sql",
      "0008-cost-suppliers-locations.sql",
      "0009-sunat-reniec-invoicing.sql",
      "0010-product-note.sql",
      "0011-multi-barcode.sql",
      "0014-original-price.sql",
    ]) {
      this.sqlite.exec(
        readFileSync(new URL("cloudflare/" + file, root), "utf8"),
      );
    }
  }
  prepare(sql) {
    const sqlite = this.sqlite;
    let args = [];
    const s = {
      bind(...p) {
        args = p;
        return s;
      },
      async first() {
        return sqlite.prepare(sql).get(...args) || null;
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...args), success: true };
      },
      async run() {
        const r = sqlite.prepare(sql).run(...args);
        return { success: true, meta: { changes: Number(r.changes) } };
      },
    };
    return s;
  }
  async batch(statements) {
    this.sqlite.exec("BEGIN");
    try {
      const results = [];
      for (const s of statements) results.push(await s.run());
      this.sqlite.exec("COMMIT");
      return results;
    } catch (e) {
      this.sqlite.exec("ROLLBACK");
      throw e;
    }
  }
  close() {
    this.sqlite.close();
  }
}

function fixture() {
  const db = new D1();
  const env = {
    XILIANA_DB: db,
    APP_ORIGIN: origin,
    SESSION_SECRET: "test-secret-32-bytes-session-ok!",
    SUPPORT_NOTIFICATION_EMAIL: "support@xiliana.pe",
  };
  return { db, env };
}

async function loginSession(f, role = "owner") {
  const id = role === "owner" ? "owner-initial" : role + "-" + random(),
    email =
      role === "owner" ? "fabrizziopelaez91@gmail.com" : `${role}-${random()}@gmail.com`;
  if (role !== "owner")
    f.db.sqlite
      .prepare(
        "INSERT INTO users(id,email,name,role,created_at,updated_at) VALUES(?,?,?,?,?,?)",
      )
      .run(id, email, role, role, epoch(), epoch());
  const token = random(),
    csrf = random();
  f.db.sqlite
    .prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)")
    .run(await hash(token), id, csrf, epoch(), epoch() + 3600);
  return { id, email, csrf, token, cookie: SESSION_COOKIE + "=" + token };
}

function request(path, s = null, payload = undefined, extra = {}) {
  return new Request(origin + path, {
    method: payload === undefined ? "GET" : "POST",
    headers: {
      ...(s ? { Cookie: s.cookie, "X-CSRF-Token": s.csrf } : {}),
      ...(payload === undefined
        ? {}
        : { Origin: origin, "Content-Type": "application/json" }),
      ...extra,
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
}

async function call(f, path, s, p, headers) {
  return worker.fetch(request(path, s, p, headers), f.env, { waitUntil() {} });
}

// ---------------------------------------------------------------------
// TEST 1: Universal Uniqueness & Case Insensitivity
// ---------------------------------------------------------------------
test("D1 Challenger: Universal barcode uniqueness enforced case-insensitively across products", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    await call(f, "/api/products", s, { sku: "D1-PROD-A", name: "Prod A", category: "Cat", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "D1-PROD-B", name: "Prod B", category: "Cat", price_cents: 1000 });

    // Prod A gets universal code
    const resA = await call(f, "/api/products/barcodes", s, {
      sku: "D1-PROD-A",
      barcodes: [{ barcode: "UNI-CF-001", location_id: null, label: "Universal Global" }],
    });
    assert.equal(resA.status, 200);

    // Prod B exact match -> 409
    const resB1 = await call(f, "/api/products/barcodes", s, {
      sku: "D1-PROD-B",
      barcodes: [{ barcode: "UNI-CF-001", location_id: null }],
    });
    assert.equal(resB1.status, 409);
    const b1Json = await resB1.json();
    assert.ok(b1Json.error.includes("ya está registrado"));

    // Prod B lowercase variant -> 409
    const resB2 = await call(f, "/api/products/barcodes", s, {
      sku: "D1-PROD-B",
      barcodes: [{ barcode: "uni-cf-001", location_id: null }],
    });
    assert.equal(resB2.status, 409);

    // Prod B padded whitespace variant -> 409
    const resB3 = await call(f, "/api/products/barcodes", s, {
      sku: "D1-PROD-B",
      barcodes: [{ barcode: "   uni-cf-001   ", location_id: null }],
    });
    assert.equal(resB3.status, 409);

    // DB Partial Unique Index bypass verification
    assert.throws(() => {
      f.db.sqlite.prepare(
        "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES('bypass-u','D1-PROD-B','uni-cf-001',NULL,'',100)",
      ).run();
    });
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 2: Branch Coexistence & Branch Uniqueness
// ---------------------------------------------------------------------
test("D1 Challenger: Same barcode coexists in different branches but rejected in same branch", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-alpha','Alpha',1,0,100,100)").run();
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-beta','Beta',1,0,100,100)").run();

    await call(f, "/api/products", s, { sku: "D1-BR-P1", name: "P1", category: "Cat", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "D1-BR-P2", name: "P2", category: "Cat", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "D1-BR-P3", name: "P3", category: "Cat", price_cents: 1000 });

    // P1 in Alpha
    const r1 = await call(f, "/api/products/barcodes", s, {
      sku: "D1-BR-P1",
      barcodes: [{ barcode: "SHARED-TAG-77", location_id: "loc-alpha", label: "Alpha Tag" }],
    });
    assert.equal(r1.status, 200);

    // P2 in Beta (Coexistence check)
    const r2 = await call(f, "/api/products/barcodes", s, {
      sku: "D1-BR-P2",
      barcodes: [{ barcode: "SHARED-TAG-77", location_id: "loc-beta", label: "Beta Tag" }],
    });
    assert.equal(r2.status, 200);

    // P3 in Alpha (Same branch collision -> 409)
    const r3Exact = await call(f, "/api/products/barcodes", s, {
      sku: "D1-BR-P3",
      barcodes: [{ barcode: "SHARED-TAG-77", location_id: "loc-alpha" }],
    });
    assert.equal(r3Exact.status, 409);
    const r3Json = await r3Exact.json();
    assert.ok(r3Json.error.includes("ya está asignado a otro producto"));

    // P3 lowercase variant in Alpha -> 409
    const r3Lower = await call(f, "/api/products/barcodes", s, {
      sku: "D1-BR-P3",
      barcodes: [{ barcode: "shared-tag-77", location_id: "loc-alpha" }],
    });
    assert.equal(r3Lower.status, 409);

    // DB Partial Unique Index bypass verification
    assert.throws(() => {
      f.db.sqlite.prepare(
        "INSERT INTO product_barcodes(id,sku,barcode,location_id,label,created_at) VALUES('bypass-b','D1-BR-P3','shared-tag-77','loc-alpha','',100)",
      ).run();
    });
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 3: Primary SKU Collision Check
// ---------------------------------------------------------------------
test("D1 Challenger: Barcode identical to product primary SKU is rejected (400)", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    await call(f, "/api/products", s, { sku: "SKU-MAIN-99", name: "Prod 99", category: "Cat", price_cents: 1000 });

    // Exact match
    const rExact = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-MAIN-99",
      barcodes: [{ barcode: "SKU-MAIN-99" }],
    });
    assert.equal(rExact.status, 400);
    const jExact = await rExact.json();
    assert.ok(jExact.error.includes("idéntico al SKU principal"));

    // Lowercase match
    const rLower = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-MAIN-99",
      barcodes: [{ barcode: "sku-main-99" }],
    });
    assert.equal(rLower.status, 400);

    // Padded match
    const rPadded = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-MAIN-99",
      barcodes: [{ barcode: "   sku-main-99   " }],
    });
    assert.equal(rPadded.status, 400);

    // During createProduct
    const rCreate = await call(f, "/api/products", s, {
      sku: "SKU-NEW-88",
      name: "Prod 88",
      category: "Cat",
      price_cents: 1000,
      barcodes: [{ barcode: "SKU-NEW-88" }],
    });
    assert.equal(rCreate.status, 400);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 4: Intra-Payload Duplicate & Ambiguity Detection
// ---------------------------------------------------------------------
test("D1 Challenger: Intra-payload duplicates and contradictory scopes rejected (400)", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-mira','Miraflores',1,0,100,100)").run();
    await call(f, "/api/products", s, { sku: "SKU-PAYLOAD-1", name: "Prod Payload", category: "Cat", price_cents: 1000 });

    // Duplicate universal
    const rDupU = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-PAYLOAD-1",
      barcodes: [
        { barcode: "DUP-U-1", location_id: null },
        { barcode: "dup-u-1", location_id: null },
      ],
    });
    assert.equal(rDupU.status, 400);
    const jDupU = await rDupU.json();
    assert.ok(jDupU.error.includes("duplicado en la lista"));

    // Duplicate branch
    const rDupB = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-PAYLOAD-1",
      barcodes: [
        { barcode: "DUP-B-1", location_id: "loc-mira" },
        { barcode: "dup-b-1", location_id: "loc-mira" },
      ],
    });
    assert.equal(rDupB.status, 400);

    // Ambiguity (Universal + Branch)
    const rAmbig = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-PAYLOAD-1",
      barcodes: [
        { barcode: "CODE-X", location_id: null },
        { barcode: "code-x", location_id: "loc-mira" },
      ],
    });
    assert.equal(rAmbig.status, 400);

    // Reversed ambiguity (Branch + Universal)
    const rAmbigRev = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-PAYLOAD-1",
      barcodes: [
        { barcode: "code-y", location_id: "loc-mira" },
        { barcode: "CODE-Y", location_id: null },
      ],
    });
    assert.equal(rAmbigRev.status, 400);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 5: Cascade Delete in Cloudflare D1
// ---------------------------------------------------------------------
test("D1 Challenger: Deleting product cascades deletion to product_barcodes table", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-x','Sede X',1,0,100,100)").run();
    await call(f, "/api/products", s, {
      sku: "SKU-CASCADE-D1",
      name: "Prod Cascade",
      category: "Cat",
      price_cents: 1000,
      barcodes: [
        { barcode: "CAS-UNI", location_id: null },
        { barcode: "CAS-LOC", location_id: "loc-x" },
      ],
    });

    const countBefore = f.db.sqlite.prepare("SELECT COUNT(*) cnt FROM product_barcodes WHERE sku='SKU-CASCADE-D1'").get().cnt;
    assert.equal(countBefore, 2);

    // Delete product from products table
    f.db.sqlite.prepare("DELETE FROM products WHERE sku='SKU-CASCADE-D1'").run();

    const countAfter = f.db.sqlite.prepare("SELECT COUNT(*) cnt FROM product_barcodes WHERE sku='SKU-CASCADE-D1'").get().cnt;
    assert.equal(countAfter, 0);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 6: Atomic Replacement & Transaction Rollback
// ---------------------------------------------------------------------
test("D1 Challenger: Atomic replacement cleanly replaces old barcodes and rolls back on failure", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    await call(f, "/api/products", s, { sku: "SKU-ATOMIC-A", name: "Prod A", category: "Cat", price_cents: 1000 });
    await call(f, "/api/products", s, { sku: "SKU-ATOMIC-B", name: "Prod B", category: "Cat", price_cents: 1000 });

    // B has universal code
    await call(f, "/api/products/barcodes", s, {
      sku: "SKU-ATOMIC-B",
      barcodes: [{ barcode: "B-UNIVERSAL" }],
    });

    // A has initial codes
    await call(f, "/api/products/barcodes", s, {
      sku: "SKU-ATOMIC-A",
      barcodes: [
        { barcode: "OLD-BC-1" },
        { barcode: "OLD-BC-2" },
      ],
    });

    // 1. Successful atomic update
    const rUpd = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-ATOMIC-A",
      barcodes: [{ barcode: "NEW-BC-1" }],
    });
    assert.equal(rUpd.status, 200);

    const rows = f.db.sqlite.prepare("SELECT barcode FROM product_barcodes WHERE sku='SKU-ATOMIC-A'").all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].barcode, "NEW-BC-1");

    // 2. Failed atomic update (collision with B) -> Must not wipe NEW-BC-1
    const rFail = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-ATOMIC-A",
      barcodes: [
        { barcode: "SHOULD-NOT-PERSIST" },
        { barcode: "B-UNIVERSAL" }, // conflict!
      ],
    });
    assert.equal(rFail.status, 409);

    const rowsAfterFail = f.db.sqlite.prepare("SELECT barcode FROM product_barcodes WHERE sku='SKU-ATOMIC-A'").all();
    assert.equal(rowsAfterFail.length, 1);
    assert.equal(rowsAfterFail[0].barcode, "NEW-BC-1");

    // 3. Wiping all barcodes via empty list
    const rClear = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-ATOMIC-A",
      barcodes: [],
    });
    assert.equal(rClear.status, 200);
    const rowsCleared = f.db.sqlite.prepare("SELECT COUNT(*) cnt FROM product_barcodes WHERE sku='SKU-ATOMIC-A'").get().cnt;
    assert.equal(rowsCleared, 0);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 7: Whitespace Trimming & Inactive Location Rejection
// ---------------------------------------------------------------------
test("D1 Challenger: Whitespace is trimmed upon storage and inactive location rejected", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-closed','Cerrada',0,0,100,100)").run();
    await call(f, "/api/products", s, { sku: "SKU-EDGE-1", name: "Prod Edge", category: "Cat", price_cents: 1000 });

    // Empty barcode -> 400
    const rEmpty = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-EDGE-1",
      barcodes: [{ barcode: "" }],
    });
    assert.equal(rEmpty.status, 400);

    // Whitespace only -> 400
    const rSpaces = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-EDGE-1",
      barcodes: [{ barcode: "    " }],
    });
    assert.equal(rSpaces.status, 400);

    // Inactive location -> 400
    const rInact = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-EDGE-1",
      barcodes: [{ barcode: "VALID-CODE", location_id: "loc-closed" }],
    });
    assert.equal(rInact.status, 400);
    const jInact = await rInact.json();
    assert.ok(jInact.error.includes("no existe o no está activa"));

    // Trimmed storage
    const rTrim = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-EDGE-1",
      barcodes: [{ barcode: "   SPACED-CODE-123   ", location_id: null }],
    });
    assert.equal(rTrim.status, 200);

    const row = f.db.sqlite.prepare("SELECT barcode FROM product_barcodes WHERE sku='SKU-EDGE-1'").get();
    assert.equal(row.barcode, "SPACED-CODE-123");
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 8: Self-Update Idempotency
// ---------------------------------------------------------------------
test("D1 Challenger: Self-update keeping existing barcodes succeeds without false collision", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite.prepare("INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-ok','Ok',1,0,100,100)").run();
    await call(f, "/api/products", s, { sku: "SKU-SELF-1", name: "Prod Self", category: "Cat", price_cents: 1000 });

    await call(f, "/api/products/barcodes", s, {
      sku: "SKU-SELF-1",
      barcodes: [
        { barcode: "UNI-SELF-99", location_id: null, label: "Initial Universal" },
        { barcode: "LOC-SELF-99", location_id: "loc-ok", label: "Initial Branch" },
      ],
    });

    // Re-save same barcodes with new labels
    const rReSave = await call(f, "/api/products/barcodes", s, {
      sku: "SKU-SELF-1",
      barcodes: [
        { barcode: "UNI-SELF-99", location_id: null, label: "Updated Universal" },
        { barcode: "LOC-SELF-99", location_id: "loc-ok", label: "Updated Branch" },
      ],
    });
    assert.equal(rReSave.status, 200);

    const rows = f.db.sqlite.prepare("SELECT barcode, label FROM product_barcodes WHERE sku='SKU-SELF-1' ORDER BY barcode").all();
    assert.equal(rows.length, 2);
    assert.equal(rows[0].barcode, "LOC-SELF-99");
    assert.equal(rows[0].label, "Updated Branch");
    assert.equal(rows[1].barcode, "UNI-SELF-99");
    assert.equal(rows[1].label, "Updated Universal");
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 9: RBAC Matrix Verification for Barcodes
// ---------------------------------------------------------------------
test("D1 Challenger: RBAC Matrix enforces owner/inventory/support access and blocks cashier", async () => {
  const f = fixture();
  try {
    const owner = await loginSession(f, "owner");
    const inventory = await loginSession(f, "inventory");
    const support = await loginSession(f, "cashier");
    f.db.sqlite.prepare("INSERT INTO user_role_overrides VALUES(?,'support')").run(support.id);
    const cashier = await loginSession(f, "cashier");

    await call(f, "/api/products", owner, { sku: "SKU-RBAC-1", name: "Prod RBAC", category: "Cat", price_cents: 1000 });

    // Cashier blocked (403)
    const rCashier = await call(f, "/api/products/barcodes", cashier, {
      sku: "SKU-RBAC-1",
      barcodes: [{ barcode: "RBAC-CASHIER" }],
    });
    assert.equal(rCashier.status, 403);

    // Support allowed (200)
    const rSupport = await call(f, "/api/products/barcodes", support, {
      sku: "SKU-RBAC-1",
      barcodes: [{ barcode: "RBAC-SUPPORT" }],
    });
    assert.equal(rSupport.status, 200);

    // Inventory allowed (200)
    const rInventory = await call(f, "/api/products/barcodes", inventory, {
      sku: "SKU-RBAC-1",
      barcodes: [{ barcode: "RBAC-INVENTORY" }],
    });
    assert.equal(rInventory.status, 200);

    // Owner allowed (200)
    const rOwner = await call(f, "/api/products/barcodes", owner, {
      sku: "SKU-RBAC-1",
      barcodes: [{ barcode: "RBAC-OWNER" }],
    });
    assert.equal(rOwner.status, 200);
  } finally {
    f.db.close();
  }
});
