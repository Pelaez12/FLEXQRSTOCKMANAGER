import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

const ROOT = new URL("../../", import.meta.url);

export const MIGRATIONS = [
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
  "0015-performance-indexes.sql",
  "0016-speed-indexes.sql",
  "0017-suppliers-rating-1-to-3.sql",
  "0018-multi-company.sql",
  "0019-purchases-kardex-returns.sql",
  "0020-layaways-and-credits.sql",
  "0021-payment-push-verifier.sql",
  "0022-security-citas-and-heartbeat.sql",
  "0023-plans-trials-and-addons.sql",
  "0024-multi-company-tax-series.sql",
];

export class D1 {
  constructor(migrations = MIGRATIONS) {
    this.sqlite = new DatabaseSync(":memory:");
    this.sqlite.exec("PRAGMA foreign_keys=ON");
    for (const file of migrations) {
      this.sqlite.exec(readFileSync(new URL("cloudflare/" + file, ROOT), "utf8"));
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

export function createD1(migrations = MIGRATIONS) {
  return new D1(migrations);
}
