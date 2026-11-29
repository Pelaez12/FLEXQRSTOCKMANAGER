/**
 * Empirical Verification Test Suite for Cloudflare D1 (db.mjs)
 * teamwork_challenger_m1_4
 */
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as dbMethods from "../cloudflare/worker/db.mjs";

const root = path.resolve("c:/Users/USER/OneDrive/Documentos/ChatGPT/FLEXQR-DEMO/03-CLIENTES-BOUTIQUE/XILIANA/FLEXQR STOCK MANAGER");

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
      this.sqlite.exec(readFileSync(path.join(root, "cloudflare", file), "utf8"));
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

function createEnv() {
  const db = new D1();
  const files = new Map();
  const env = {
    APP_ORIGIN: "https://stock.comunidadfortaleza.com",
    GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
    SUNAT_MOCK: "1",
    XILIANA_DB: db,
    PRODUCT_MEDIA: {
      async put(key, data, options) {
        files.set(key, { body: data, httpMetadata: options.httpMetadata });
      },
      async get(key) {
        return files.get(key);
      },
      async delete(key) {
        files.delete(key);
      },
    },
  };
  return { db, env, files };
}

const ownerUser = {
  id: "user-owner-test",
  email: "owner@xiliana.com",
  role: "owner",
  active: 1,
  version: 0,
};

async function run() {
  const { db, env } = createEnv();
  db.sqlite.exec(`INSERT INTO users(id,email,name,role,active,version,created_at,updated_at) VALUES('user-owner-test','owner@xiliana.com','Owner Test','owner',1,0,1,1)`);

  const results = [];
  function record(name, condition, detail) {
    const status = condition ? "PASS" : "FAIL";
    console.log(`[${status}] ${name}: ${detail}`);
    results.push({ name, condition, detail });
  }

  try {
    // Suppliers: active & inactive
    const sAct = "sup-active-01";
    await dbMethods.saveSupplier(env, ownerUser, { id: sAct, name: "Proveedor Activo", active: true });
    const sInact = "sup-inactive-02";
    await dbMethods.saveSupplier(env, ownerUser, { id: sInact, name: "Proveedor Inactivo", active: false });

    // Locations: active & inactive
    const lAct = "loc-active-01";
    await dbMethods.saveLocation(env, ownerUser, { id: lAct, name: "Sede Activa", active: true });
    const lInact = "loc-inactive-02";
    await dbMethods.saveLocation(env, ownerUser, { id: lInact, name: "Sede Inactiva", active: false });

    // -------------------------------------------------------------
    // SECTION 1: Inactive / Non-existent Supplier Rejection in D1
    // -------------------------------------------------------------
    // 1.1 createProduct rejects inactive supplier
    let err1 = null;
    try {
      await dbMethods.createProduct(env, ownerUser, {
        name: "P Inactive Sup",
        category: "Cat",
        price_cents: 1000,
        supplier_id: sInact,
        sku: "TEST-SUP-INACT",
      });
    } catch (e) { err1 = e; }
    record("D1 createProduct rejects inactive supplier", err1 && err1.status === 400 && err1.message === "Selecciona un proveedor activo.", err1?.message);

    // 1.2 createProduct rejects non-existent supplier
    let err2 = null;
    try {
      await dbMethods.createProduct(env, ownerUser, {
        name: "P Non Sup",
        category: "Cat",
        price_cents: 1000,
        supplier_id: "non-existent-sup-999",
        sku: "TEST-SUP-NON",
      });
    } catch (e) { err2 = e; }
    record("D1 createProduct rejects non-existent supplier", err2 && err2.status === 400 && err2.message === "Selecciona un proveedor activo.", err2?.message);

    // Create valid base product
    await dbMethods.createProduct(env, ownerUser, {
      name: "D1 Base Prod",
      category: "Cat",
      price_cents: 8000,
      cost_cents: 4000,
      supplier_id: sAct,
      location_id: lAct,
      quantity: 5,
      sku: "TEST-D1-BASE",
    });
    let pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");

    // 1.3 updateProductDetails rejects inactive supplier
    let err3 = null;
    try {
      await dbMethods.updateProductDetails(env, ownerUser, {
        sku: "TEST-D1-BASE",
        supplier_id: sInact,
        version: pBase.version,
      });
    } catch (e) { err3 = e; }
    record("D1 updateProductDetails rejects inactive supplier", err3 && err3.status === 400 && err3.message === "Selecciona un proveedor activo.", err3?.message);

    // 1.4 updateProductDetails rejects non-existent supplier
    let err4 = null;
    try {
      await dbMethods.updateProductDetails(env, ownerUser, {
        sku: "TEST-D1-BASE",
        supplier_id: "non-existent-sup-999",
        version: pBase.version,
      });
    } catch (e) { err4 = e; }
    record("D1 updateProductDetails rejects non-existent supplier", err4 && err4.status === 400 && err4.message === "Selecciona un proveedor activo.", err4?.message);

    // -------------------------------------------------------------
    // SECTION 2: Inactive / Non-existent Location Rejection in D1
    // -------------------------------------------------------------
    // 2.1 createProduct rejects inactive location
    let err5 = null;
    try {
      await dbMethods.createProduct(env, ownerUser, {
        name: "P Inactive Loc",
        category: "Cat",
        price_cents: 1000,
        location_id: lInact,
        sku: "TEST-LOC-INACT",
      });
    } catch (e) { err5 = e; }
    record("D1 createProduct rejects inactive location", err5 && err5.status === 400 && err5.message === "Selecciona una sede activa.", err5?.message);

    // 2.2 createProduct rejects non-existent location
    let err6 = null;
    try {
      await dbMethods.createProduct(env, ownerUser, {
        name: "P Non Loc",
        category: "Cat",
        price_cents: 1000,
        location_id: "non-existent-loc-999",
        sku: "TEST-LOC-NON",
      });
    } catch (e) { err6 = e; }
    record("D1 createProduct rejects non-existent location", err6 && err6.status === 400 && err6.message === "Selecciona una sede activa.", err6?.message);

    // 2.3 updateProductDetails rejects inactive location
    let err7 = null;
    try {
      await dbMethods.updateProductDetails(env, ownerUser, {
        sku: "TEST-D1-BASE",
        location_id: lInact,
        quantity: 10,
        version: pBase.version,
      });
    } catch (e) { err7 = e; }
    record("D1 updateProductDetails rejects inactive location", err7 && err7.status === 400 && err7.message === "Selecciona una sede activa.", err7?.message);

    // 2.4 updateProductDetails rejects non-existent location
    let err8 = null;
    try {
      await dbMethods.updateProductDetails(env, ownerUser, {
        sku: "TEST-D1-BASE",
        location_id: "non-existent-loc-999",
        quantity: 10,
        version: pBase.version,
      });
    } catch (e) { err8 = e; }
    record("D1 updateProductDetails rejects non-existent location", err8 && err8.status === 400 && err8.message === "Selecciona una sede activa.", err8?.message);

    // 2.5 count rejects non-existent location
    let err9 = null;
    try {
      await dbMethods.count(env, ownerUser, {
        sku: "TEST-D1-BASE",
        location_id: "non-existent-loc-999",
        quantity: 10,
        version: pBase.version,
        note: "Ajuste",
      });
    } catch (e) { err9 = e; }
    record("D1 count rejects non-existent location", err9 && err9.status === 404, `Status: ${err9?.status}`);

    // -------------------------------------------------------------
    // SECTION 3: Cost Price Preservation on Partial Updates in D1
    // -------------------------------------------------------------
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 initial cost_cents is 4000", pBase.cost_cents === 4000, `cost_cents=${pBase.cost_cents}`);

    // 3.1 updateProductDetails without cost_cents in payload
    await dbMethods.updateProductDetails(env, ownerUser, {
      sku: "TEST-D1-BASE",
      name: "D1 Base Prod Renamed",
      version: pBase.version,
    });
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 updateProductDetails preserves cost_cents when omitted", pBase.cost_cents === 4000, `cost_cents=${pBase.cost_cents}`);

    // 3.2 updateProductDetails with cost_cents = 0
    await dbMethods.updateProductDetails(env, ownerUser, {
      sku: "TEST-D1-BASE",
      cost_cents: 0,
      version: pBase.version,
    });
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 updateProductDetails sets cost_cents = 0", pBase.cost_cents === 0, `cost_cents=${pBase.cost_cents}`);

    // 3.3 updateProductDetails with cost_cents = 9500
    await dbMethods.updateProductDetails(env, ownerUser, {
      sku: "TEST-D1-BASE",
      cost_cents: 9500,
      version: pBase.version,
    });
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 updateProductDetails sets cost_cents = 9500", pBase.cost_cents === 9500, `cost_cents=${pBase.cost_cents}`);

    // 3.4 updateProductDetails with cost_cents = null
    await dbMethods.updateProductDetails(env, ownerUser, {
      sku: "TEST-D1-BASE",
      cost_cents: null,
      version: pBase.version,
    });
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 updateProductDetails clears cost_cents to null", pBase.cost_cents === null, `cost_cents=${pBase.cost_cents}`);

    // 3.5 updateProductDetails preserves null cost_cents when omitted
    await dbMethods.updateProductDetails(env, ownerUser, {
      sku: "TEST-D1-BASE",
      name: "D1 Base Prod Renamed Again",
      version: pBase.version,
    });
    pBase = (await dbMethods.products(env)).find(x => x.sku === "TEST-D1-BASE");
    record("D1 updateProductDetails preserves null cost_cents", pBase.cost_cents === null, `cost_cents=${pBase.cost_cents}`);

  } finally {
    db.close();
  }

  console.log("\n--- D1 HARNESS RESULTS ---");
  const total = results.length;
  const passed = results.filter(r => r.condition).length;
  const failed = results.filter(r => !r.condition).length;
  console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

run();
