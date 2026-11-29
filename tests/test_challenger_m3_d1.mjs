/**
 * Milestone 3 Cloudflare D1 / Worker Adversarial Challenger Test Suite
 * Empirical verification of Fast Inter-Branch Stock Transfers and Distribution (Requirement R3).
 * Tests concurrency races, strict overdraft prevention, reservation defense, atomic rollback,
 * aggregate stock conservation, inactive/archived guards, and transfer code collision resistance.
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
      "0012-stock-transfers.sql",
      "0013-suppliers-rating.sql",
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
  const baseRole = role === "support" ? "cashier" : role;
  const id = role === "owner" ? "owner-initial" : role + "-" + random(),
    email =
      role === "owner" ? "fabrizziopelaez91@gmail.com" : `${role}-${random()}@gmail.com`;
  if (role !== "owner")
    f.db.sqlite
      .prepare(
        "INSERT INTO users(id,email,name,role,created_at,updated_at) VALUES(?,?,?,?,?,?)",
      )
      .run(id, email, baseRole, baseRole, epoch(), epoch());
  if (role === "support") {
    f.db.sqlite
      .prepare("INSERT INTO user_role_overrides(user_id, role) VALUES(?, 'support')")
      .run(id);
  }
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
// TEST 1: High Concurrency Race Stress Test in Cloudflare D1
// ---------------------------------------------------------------------
test("D1 Challenger: 12 concurrent async transfer requests for scarce stock prevent overdraft atomically", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");

    // Setup locations
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-race-a','Sede A',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-race-b','Sede B',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-RACE-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Vestido Gala Concurrente",
      category: "Vestidos",
      price_cents: 20000,
    });

    // 10 units at loc-race-a, 0 at loc-race-b
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,10,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10",
      )
      .run(sku, "loc-race-a");

    // Fire 12 concurrent requests, 2 units each (total 24 requested vs 10 available)
    const promises = Array.from({ length: 12 }, (_, i) =>
      call(f, "/api/inventory/transfer", s, {
        sku,
        from_location_id: "loc-race-a",
        to_location_id: "loc-race-b",
        quantity: 2,
        note: `Race request ${i}`,
      }),
    );

    const responses = await Promise.all(promises);
    const successResponses = [];
    const conflictResponses = [];

    for (const r of responses) {
      if (r.status === 200) {
        successResponses.push(await r.json());
      } else if (r.status === 409) {
        conflictResponses.push(await r.json());
      } else {
        assert.fail(`Unexpected status code: ${r.status}`);
      }
    }

    // Exactly 5 should succeed (5 * 2 = 10 units), exactly 7 must fail with 409
    assert.equal(
      successResponses.length,
      5,
      `Expected exactly 5 successes, got ${successResponses.length}`,
    );
    assert.equal(
      conflictResponses.length,
      7,
      `Expected exactly 7 conflicts, got ${conflictResponses.length}`,
    );

    // Verify DB invariants
    const originStock = f.db.sqlite
      .prepare(
        "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'loc-race-a'",
      )
      .get(sku);
    const destStock = f.db.sqlite
      .prepare(
        "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'loc-race-b'",
      )
      .get(sku);
    const totalItem = f.db.sqlite
      .prepare("SELECT on_hand FROM items WHERE sku = ?")
      .get(sku);

    assert.equal(originStock.on_hand, 0, "Origin stock must be 0");
    assert.equal(destStock.on_hand, 10, "Destination stock must be 10");
    assert.equal(totalItem.on_hand, 10, "Total company on_hand must remain 10");

    const transferRecords = f.db.sqlite
      .prepare(
        "SELECT COUNT(*) as c FROM stock_transfers WHERE sku = ?",
      )
      .get(sku);
    assert.equal(transferRecords.c, 5, "Exactly 5 stock_transfers logged");
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 2: Strict Overdraft Prevention
// ---------------------------------------------------------------------
test("D1 Challenger: Overdraft and invalid quantities are strictly rejected", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-od-1','Sede 1',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-od-2','Sede 2',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-OD-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Falda Overdraft",
      category: "Faldas",
      price_cents: 12000,
    });
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 5, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-od-1', 5, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 5",
      )
      .run(sku);

    // 1. Transfer quantity > on_hand (6 > 5) -> 409 Conflict
    const r1 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-od-1",
      to_location_id: "loc-od-2",
      quantity: 6,
    });
    assert.equal(r1.status, 409);
    const j1 = await r1.json();
    assert.ok(j1.error.includes("Stock insuficiente"));

    // 2. Transfer 0 -> 400 Bad Request
    const r2 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-od-1",
      to_location_id: "loc-od-2",
      quantity: 0,
    });
    assert.equal(r2.status, 400);

    // 3. Transfer negative -> 400 Bad Request
    const r3 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-od-1",
      to_location_id: "loc-od-2",
      quantity: -3,
    });
    assert.equal(r3.status, 400);

    // 4. Same location -> 400 Bad Request
    const r4 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-od-1",
      to_location_id: "loc-od-1",
      quantity: 2,
    });
    assert.equal(r4.status, 400);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 3: Reservation Defense at Default Location (location-main)
// ---------------------------------------------------------------------
test("D1 Challenger: Default branch reservation defense preserves units for customer orders", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-res-sub','Sede Sub',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-RES-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Blusa Reservada",
      category: "Blusas",
      price_cents: 9500,
    });

    // 10 units at location-main, but 4 reserved! Available = 6
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 10, reserved = 4 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'location-main', 10, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10",
      )
      .run(sku);

    // 1. Attempt transfer of 7 units (available is 6) -> 409 Conflict
    const r1 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "location-main",
      to_location_id: "loc-res-sub",
      quantity: 7,
    });
    assert.equal(r1.status, 409);
    const j1 = await r1.json();
    assert.ok(j1.error.includes("Stock insuficiente"));

    // 2. Transfer exact available 6 units -> 200 OK
    const r2 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "location-main",
      to_location_id: "loc-res-sub",
      quantity: 6,
    });
    assert.equal(r2.status, 200);
    const j2 = await r2.json();
    assert.equal(j2.origin_stock.on_hand, 4);
    assert.equal(j2.origin_stock.reserved, 4);
    assert.equal(j2.destination_stock.on_hand, 6);

    // 3. Now available at location-main is 0. Transferring even 1 unit MUST fail with 409!
    const r3 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "location-main",
      to_location_id: "loc-res-sub",
      quantity: 1,
    });
    assert.equal(r3.status, 409);

    // DB state: 4 units remain at location-main strictly guarding the 4 reserved customer units!
    const mainRow = f.db.sqlite
      .prepare(
        "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'location-main'",
      )
      .get(sku);
    assert.equal(mainRow.on_hand, 4);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 4: Atomic Rollback on Batch Mutation Failure
// ---------------------------------------------------------------------
test("D1 Challenger: Atomic rollback when mutation guard or statement fails leaves DB pristine", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-rb-1','Sede RB 1',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-rb-2','Sede RB 2',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-RB-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Vestido Rollback",
      category: "Vestidos",
      price_cents: 30000,
    });
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 15, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-rb-1', 15, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 15",
      )
      .run(sku);

    // Add a trigger that forces an abort inside the batch during stock_transfers insert
    f.db.sqlite
      .prepare(
        "CREATE TRIGGER fail_d1_transfer BEFORE INSERT ON stock_transfers BEGIN SELECT RAISE(ABORT, 'Simulated D1 batch failure'); END;",
      )
      .run();

    const r = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-rb-1",
      to_location_id: "loc-rb-2",
      quantity: 5,
    });
    assert.equal(r.status, 409);

    // Verify pristine state: origin still 15, destination has no record, items still 15
    const originStock = f.db.sqlite
      .prepare(
        "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'loc-rb-1'",
      )
      .get(sku);
    const destStock = f.db.sqlite
      .prepare(
        "SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'loc-rb-2'",
      )
      .get(sku);
    const itemStock = f.db.sqlite
      .prepare("SELECT on_hand FROM items WHERE sku = ?")
      .get(sku);

    assert.equal(originStock.on_hand, 15);
    assert.equal(destStock?.on_hand, null);
    assert.equal(itemStock.on_hand, 15);

    const transferCount = f.db.sqlite
      .prepare(
        "SELECT COUNT(*) as c FROM stock_transfers WHERE sku = ?",
      )
      .get(sku);
    assert.equal(transferCount.c, 0);

    f.db.sqlite.prepare("DROP TRIGGER fail_d1_transfer").run();
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 5: Aggregate Stock Conservation Across Multi-Branch Cyclic Transfers
// ---------------------------------------------------------------------
test("D1 Challenger: Total company on_hand is strictly conserved across multi-branch cyclic transfers", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-c1','Sede C1',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-c2','Sede C2',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-c3','Sede C3',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-CYCLE-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Pantalón Ciclo",
      category: "Pantalones",
      price_cents: 14000,
    });

    const TOTAL_UNITS = 25;
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 25, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-c1', 15, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 15",
      )
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-c2', 10, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10",
      )
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-c3', 0, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 0",
      )
      .run(sku);

    const steps = [
      { from: "loc-c1", to: "loc-c2", qty: 5 },
      { from: "loc-c2", to: "loc-c3", qty: 8 },
      { from: "loc-c3", to: "loc-c1", qty: 4 },
      { from: "loc-c2", to: "loc-c1", qty: 3 },
      { from: "loc-c1", to: "loc-c3", qty: 6 },
      { from: "loc-c3", to: "loc-c2", qty: 5 },
    ];

    for (const step of steps) {
      const res = await call(f, "/api/inventory/transfer", s, {
        sku,
        from_location_id: step.from,
        to_location_id: step.to,
        quantity: step.qty,
      });
      assert.equal(res.status, 200);

      // Verify DB total sum
      const sumRow = f.db.sqlite
        .prepare(
          "SELECT SUM(on_hand) as sum FROM stock_levels WHERE sku = ?",
        )
        .get(sku);
      const itemRow = f.db.sqlite
        .prepare("SELECT on_hand FROM items WHERE sku = ?")
        .get(sku);

      assert.equal(sumRow.sum, TOTAL_UNITS);
      assert.equal(itemRow.on_hand, TOTAL_UNITS);
    }
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 6: Inactive Location and Archived Product Guards
// ---------------------------------------------------------------------
test("D1 Challenger: Inactive branches and archived products are rejected", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-act-x','Activa X',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-inact-y','Inactiva Y',0,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-INACT-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Prenda Inactiva",
      category: "Prendas",
      price_cents: 8000,
    });
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-act-x', 10, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10",
      )
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-inact-y', 5, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 5",
      )
      .run(sku);

    // 1. Transfer to inactive destination -> 409 Conflict
    const r1 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-act-x",
      to_location_id: "loc-inact-y",
      quantity: 1,
    });
    assert.equal(r1.status, 409);

    // 2. Transfer from inactive origin -> 409 Conflict
    const r2 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-inact-y",
      to_location_id: "loc-act-x",
      quantity: 1,
    });
    assert.equal(r2.status, 409);

    // 3. Archive product, then transfer -> 404 Not Found
    f.db.sqlite
      .prepare("UPDATE products SET archived_at = 200 WHERE sku = ?")
      .run(sku);
    const r3 = await call(f, "/api/inventory/transfer", s, {
      sku,
      from_location_id: "loc-act-x",
      to_location_id: "location-main",
      quantity: 1,
    });
    assert.equal(r3.status, 404);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 7: Role RBAC Authorization Matrix
// ---------------------------------------------------------------------
test("D1 Challenger: Role permissions strictly enforced (cashier 403, inventory/support/owner 200)", async () => {
  const f = fixture();
  try {
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-rbac-1','Sede R1',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-rbac-2','Sede R2',1,0,100,100)",
      )
      .run();

    const ownerSession = await loginSession(f, "owner");
    const sku = "D1-SKU-RBAC-01";
    await call(f, "/api/products", ownerSession, {
      sku,
      name: "Prenda Roles",
      category: "Prendas",
      price_cents: 5000,
    });
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-rbac-1', 10, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10",
      )
      .run(sku);

    const cashierSession = await loginSession(f, "cashier");
    const inventorySession = await loginSession(f, "inventory");
    const supportSession = await loginSession(f, "support");

    // Cashier transfer -> 403 Forbidden
    const rCashierTransfer = await call(f, "/api/inventory/transfer", cashierSession, {
      sku,
      from_location_id: "loc-rbac-1",
      to_location_id: "loc-rbac-2",
      quantity: 1,
    });
    assert.equal(rCashierTransfer.status, 403);

    // Cashier distribution -> 403 Forbidden
    const rCashierDist = await call(f, `/api/inventory/distribution?sku=${sku}`, cashierSession);
    assert.equal(rCashierDist.status, 403);

    // Inventory transfer -> 200 OK
    const rInvTransfer = await call(f, "/api/inventory/transfer", inventorySession, {
      sku,
      from_location_id: "loc-rbac-1",
      to_location_id: "loc-rbac-2",
      quantity: 1,
    });
    assert.equal(rInvTransfer.status, 200);

    // Support transfer -> 200 OK
    const rSuppTransfer = await call(f, "/api/inventory/transfer", supportSession, {
      sku,
      from_location_id: "loc-rbac-1",
      to_location_id: "loc-rbac-2",
      quantity: 1,
    });
    assert.equal(rSuppTransfer.status, 200);

    // Owner transfer -> 200 OK
    const rOwnerTransfer = await call(f, "/api/inventory/transfer", ownerSession, {
      sku,
      from_location_id: "loc-rbac-1",
      to_location_id: "loc-rbac-2",
      quantity: 1,
    });
    assert.equal(rOwnerTransfer.status, 200);

    // Inventory & Support distribution -> 200 OK
    const rInvDist = await call(f, `/api/inventory/distribution?sku=${sku}`, inventorySession);
    assert.equal(rInvDist.status, 200);
    const rSuppDist = await call(f, `/api/inventory/distribution?sku=${sku}`, supportSession);
    assert.equal(rSuppDist.status, 200);
  } finally {
    f.db.close();
  }
});

// ---------------------------------------------------------------------
// TEST 8: Transfer Code Format & Distribution Contract
// ---------------------------------------------------------------------
test("D1 Challenger: Transfer codes match ^TR-\\d{8}-[A-Z0-9]{6}$ and distribution contract is fulfilled", async () => {
  const f = fixture();
  try {
    const s = await loginSession(f, "inventory");
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-fmt-1','Sede Fmt 1',1,0,100,100)",
      )
      .run();
    f.db.sqlite
      .prepare(
        "INSERT INTO locations(id,name,active,is_default,created_at,updated_at) VALUES('loc-fmt-2','Sede Fmt 2',1,0,100,100)",
      )
      .run();

    const sku = "D1-SKU-FMT-01";
    await call(f, "/api/products", s, {
      sku,
      name: "Prenda Formato",
      category: "Prendas",
      price_cents: 10000,
    });
    f.db.sqlite
      .prepare("UPDATE items SET on_hand = 50, reserved = 0 WHERE sku = ?")
      .run(sku);
    f.db.sqlite
      .prepare(
        "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?, 'loc-fmt-1', 50, 100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 50",
      )
      .run(sku);

    const pattern = /^TR-\d{8}-[A-Z0-9]{6}$/;
    const seenCodes = new Set();

    for (let i = 0; i < 15; i++) {
      const res = await call(f, "/api/inventory/transfer", s, {
        sku,
        from_location_id: "loc-fmt-1",
        to_location_id: "loc-fmt-2",
        quantity: 1,
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      const code = json.transfer.transfer_code;
      assert.ok(pattern.test(code), `Code ${code} did not match pattern`);
      assert.ok(!seenCodes.has(code), `Duplicate code: ${code}`);
      seenCodes.add(code);
    }

    // Distribution contract check
    const distRes = await call(f, `/api/inventory/distribution?sku=${sku}`, s);
    assert.equal(distRes.status, 200);
    const distJson = await distRes.json();
    assert.equal(distJson.ok, true);
    assert.equal(distJson.sku, sku);
    assert.equal(distJson.total_on_hand, 50);

    // Distribution array should list location-main first (is_default = 1)
    assert.equal(distJson.distribution[0].is_default, 1);
  } finally {
    f.db.close();
  }
});
