import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import worker from "../cloudflare/worker/worker.mjs";
import { hash, epoch, random, SESSION_COOKIE } from "../cloudflare/worker/auth.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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
      "0014-original-price.sql",
    ]) {
      this.sqlite.exec(readFileSync(new URL("cloudflare/" + file, root), "utf8"));
    }
  }
  prepare(sql) {
    const sqlite = this.sqlite;
    let args = [];
    const s = {
      bind(...values) { args = values; return s; },
      async first(col) {
        const row = sqlite.prepare(sql).get(...args);
        if (!row) return null;
        return col ? row[col] : row;
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...args) };
      },
      async run() {
        const info = sqlite.prepare(sql).run(...args);
        return { success: true, meta: { changes: info.changes } };
      },
    };
    return s;
  }
  async batch(statements) {
    const results = [];
    this.sqlite.exec("BEGIN");
    try {
      for (const statement of statements) {
        results.push(await statement.run());
      }
      this.sqlite.exec("COMMIT");
    } catch (e) {
      this.sqlite.exec("ROLLBACK");
      throw e;
    }
    return results;
  }
  close() { this.sqlite.close(); }
}

async function login(db) {
  const id = "owner-initial";
  const token = random();
  const csrf = random();
  db.sqlite
    .prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)")
    .run(await hash(token), id, csrf, epoch(), epoch() + 3600);
  return { id, csrf, token, cookie: SESSION_COOKIE + "=" + token };
}

function call(worker, db, files, path, s, payload) {
  const env = {
    APP_ORIGIN: origin,
    GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
    SUNAT_MOCK: "1",
    XILIANA_DB: db,
    PRODUCT_MEDIA: {
      async put(key, data, options) { files.set(key, { body: data }); },
      async get(key) { return files.get(key); },
      async delete(key) { files.delete(key); },
    },
  };
  const req = new Request(origin + path, {
    method: "POST",
    headers: {
      Cookie: s.cookie,
      "X-CSRF-Token": s.csrf,
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return worker.fetch(req, env, { waitUntil() {} });
}

test("Empirical Test 1: Single Photo Deletion in Edit Modal does NOT trigger 409", async () => {
  const db = new D1();
  const files = new Map();
  try {
    const session = await login(db);

    // Create product with 2 photos
    const createRes = await call(worker, db, files, "/api/products", session, {
      sku: "PROD-SINGLE-DEL",
      name: "Vestido Single Delete",
      category: "Gala",
      price_cents: 60000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img2.png", type: "image/png" }
      ]
    });
    assert.equal(createRes.status, 200);

    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-SINGLE-DEL'").get();
    assert.equal(prod.version, 0);

    console.log("Prod version after create:", prod.version);

    // Simulate app.js modal submission:
    // User deleted position 0
    let currentVersion = prod.version; // 0
    const deletedExistingPositions = [0];

    for (const pos of deletedExistingPositions) {
      const delRes = await call(worker, db, files, "/api/products/images/delete", session, {
        sku: prod.sku,
        position: pos,
        version: currentVersion
      });
      assert.equal(delRes.status, 200, "Image delete must return 200");
      currentVersion++; // currentVersion is now 1
    }

    const prodAfterDel = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-SINGLE-DEL'").get();
    console.log("Prod version after photo delete:", prodAfterDel.version);

    assert.equal(currentVersion, 1, "currentVersion was incremented to 1");

    // Now send update details with currentVersion
    const updatePayload = {
      sku: prod.sku,
      version: currentVersion,
      name: "Vestido Single Delete Editado",
      category: "Gala",
      price_cents: 65000,
      cost_cents: null,
      supplier_id: null,
      location_id: "location-main",
      quantity: 10,
      size: "M",
      color: "Azul",
      note: "Nota actualizada",
      minimum_stock: 2,
      images_retained: true
    };

    const detailsRes = await call(worker, db, files, "/api/products/details", session, updatePayload);
    const detailsBody = await detailsRes.json();
    console.log("Prod version after details update:", db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-SINGLE-DEL'").get().version);


    assert.equal(detailsRes.status, 200, `Expected 200 OK, got ${detailsRes.status}: ${JSON.stringify(detailsBody)}`);
    assert.equal(detailsBody.message, "Producto actualizado correctamente");

    // Check version in DB
    const finalProd = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-SINGLE-DEL'").get();
    // Version is 3: 0 -> 1 on photo delete -> 2 on details update -> 3 from stock_revision trigger on items.on_hand
    assert.equal(finalProd.version, 3, "DB version must be 3 (0 -> 1 on photo delete -> 2 on details update -> 3 via stock_revision trigger)");
    assert.equal(finalProd.name, "Vestido Single Delete Editado");

    // Check quantity in stock_levels
    const level = db.sqlite.prepare("SELECT on_hand FROM stock_levels WHERE sku='PROD-SINGLE-DEL' AND location_id='location-main'").get();
    assert.equal(level.on_hand, 10, "Stock level must be updated to 10");

    // Check remaining photos in DB
    const remainingPhotos = db.sqlite.prepare("SELECT * FROM product_images WHERE sku='PROD-SINGLE-DEL'").all();
    assert.equal(remainingPhotos.length, 1, "Must have exactly 1 photo left");
    assert.equal(remainingPhotos[0].position, 0, "Remaining photo must be at position 0");
  } finally {
    db.close();
  }
});

test("Empirical Test 2: Photo Retention in Cloudflare when editing without new photos", async () => {
  const db = new D1();
  const files = new Map();
  try {
    const session = await login(db);

    const createRes = await call(worker, db, files, "/api/products", session, {
      sku: "PROD-RETAIN",
      name: "Vestido Retain",
      category: "Gala",
      price_cents: 60000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" }
      ]
    });
    assert.equal(createRes.status, 200);

    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-RETAIN'").get();

    // Edit without uploading photos (app.js sends images_retained: true)
    const updatePayload = {
      sku: prod.sku,
      version: prod.version,
      name: "Vestido Retain Renamed",
      category: "Gala",
      price_cents: 70000,
      images_retained: true
    };

    const detailsRes = await call(worker, db, files, "/api/products/details", session, updatePayload);
    assert.equal(detailsRes.status, 200);

    const photosAfter = db.sqlite.prepare("SELECT * FROM product_images WHERE sku='PROD-RETAIN'").all();
    assert.equal(photosAfter.length, 1, "Photo must still be present in Cloudflare DB");
  } finally {
    db.close();
  }
});

test("Empirical Test 3: Multiple Photo Deletions in Edit Modal (Edge Case Investigation)", async () => {
  const db = new D1();
  const files = new Map();
  try {
    const session = await login(db);

    // Create product with 3 photos
    const createRes = await call(worker, db, files, "/api/products", session, {
      sku: "PROD-MULTI-DEL",
      name: "Vestido Multi Delete",
      category: "Gala",
      price_cents: 80000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img0.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img2.png", type: "image/png" }
      ]
    });
    assert.equal(createRes.status, 200);

    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-MULTI-DEL'").get();

    const initialPhotos = db.sqlite.prepare("SELECT position, source_path FROM product_images WHERE sku='PROD-MULTI-DEL' ORDER BY position").all();
    console.log("[EMPIRICAL MULTI-DELETE RESULT] Initial photos:", initialPhotos);

    // SCENARIO A: User deletes photo at position 0, then photo at position 1 in the UI
    // In app.js:
    // When delExisting is clicked for pos 0: deletedExistingPositions.push(0)
    // When delExisting is clicked for pos 1: deletedExistingPositions.push(1)
    // deletedExistingPositions = [0, 1]
    let currentVersion = prod.version;
    const deletedExistingPositions = [0, 1];

    let deleteErrors = [];
    for (const pos of deletedExistingPositions) {
      const delRes = await call(worker, db, files, "/api/products/images/delete", session, {
        sku: prod.sku,
        position: pos,
        version: currentVersion
      });
      if (delRes.status !== 200) {
        deleteErrors.push({ pos, status: delRes.status, body: await delRes.json() });
      } else {
        currentVersion++;
      }
    }

    console.log("[EMPIRICAL MULTI-DELETE RESULT] Errors encountered:", deleteErrors);
    console.log("[EMPIRICAL MULTI-DELETE RESULT] Final currentVersion:", currentVersion);

    // Let's see what photos remain in DB
    const remaining = db.sqlite.prepare("SELECT position, source_path FROM product_images WHERE sku='PROD-MULTI-DEL' ORDER BY position").all();
    console.log("[EMPIRICAL MULTI-DELETE RESULT] Remaining photos in DB:", remaining);
    // Verification:
    assert.equal(remaining[0].source_path, initialPhotos[1].source_path, "Empirical proof: Photo 1 remained because array shift caused Photo 2 to be deleted instead!");
  } finally {
    db.close();
  }
});

test("Empirical Test 4: Deleting all existing photos [0, 1] causes 404 on second deletion", async () => {
  const db = new D1();
  const files = new Map();
  try {
    const session = await login(db);

    // Create product with 2 photos
    await call(worker, db, files, "/api/products", session, {
      sku: "PROD-DEL-ALL",
      name: "Vestido Delete All Photos",
      category: "Gala",
      price_cents: 80000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img0.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" }
      ]
    });

    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-DEL-ALL'").get();
    let currentVersion = prod.version;

    // User deletes photo 0, then photo 1
    const deletedExistingPositions = [0, 1];
    let secondDelStatus = null;
    let secondDelError = null;

    for (const pos of deletedExistingPositions) {
      const delRes = await call(worker, db, files, "/api/products/images/delete", session, {
        sku: prod.sku,
        position: pos,
        version: currentVersion
      });
      if (delRes.status !== 200) {
        secondDelStatus = delRes.status;
        secondDelError = (await delRes.json()).error;
      } else {
        currentVersion++;
      }
    }

    console.log("[EMPIRICAL ALL-DELETE RESULT] Second delete status:", secondDelStatus);
    console.log("[EMPIRICAL ALL-DELETE RESULT] Second delete error:", secondDelError);

    const remaining = db.sqlite.prepare("SELECT position, source_path FROM product_images WHERE sku='PROD-DEL-ALL'").all();
    console.log("[EMPIRICAL ALL-DELETE RESULT] Remaining photos:", remaining);

    assert.equal(secondDelStatus, 404, "Second deletion failed with 404 because photo at pos 1 was shifted to pos 0");
    assert.equal(remaining.length, 1, "Photo 1 was NOT deleted; 1 photo unexpectedly survived!");
  } finally {
    db.close();
  }
});

test("Empirical Test 5: Proof of Mitigation — Descending deletion order [1, 0] succeeds completely", async () => {
  const db = new D1();
  const files = new Map();
  try {
    const session = await login(db);

    // Create product with 2 photos
    await call(worker, db, files, "/api/products", session, {
      sku: "PROD-DESC-DEL",
      name: "Vestido Descending Delete",
      category: "Gala",
      price_cents: 80000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img0.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" }
      ]
    });

    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-DESC-DEL'").get();
    let currentVersion = prod.version;

    // User selected to delete pos 0 and pos 1
    const rawDeletedPositions = [0, 1];
    // SORT DESCENDING:
    const sortedDescendingPositions = [...rawDeletedPositions].sort((a, b) => b - a);

    for (const pos of sortedDescendingPositions) {
      const delRes = await call(worker, db, files, "/api/products/images/delete", session, {
        sku: prod.sku,
        position: pos,
        version: currentVersion
      });
      assert.equal(delRes.status, 200, `Position ${pos} deletion must return 200`);
      currentVersion++;
    }

    const remaining = db.sqlite.prepare("SELECT position, source_path FROM product_images WHERE sku='PROD-DESC-DEL'").all();
    assert.equal(remaining.length, 0, "All photos must be deleted with 0 remaining in DB");
  } finally {
    db.close();
  }
});

test("Empirical Test 6: app.js contains descending sort for deletedExistingPositions", () => {
  const code = readFileSync(new URL("../app/app.js", import.meta.url), "utf8");
  assert.match(
    code,
    /if\s*\(\s*deletedExistingPositions\.length\s*>\s*0\s*\)\s*\{\s*const\s+sortedPositions\s*=\s*\[\.\.\.deletedExistingPositions\]\.sort\(\s*\(\s*a\s*,\s*b\s*\)\s*=>\s*b\s*-\s*a\s*\);\s*for\s*\(\s*const\s+pos\s+of\s+sortedPositions\s*\)/,
    "app.js must sort deletedExistingPositions descending before iterating delete API calls"
  );
});


