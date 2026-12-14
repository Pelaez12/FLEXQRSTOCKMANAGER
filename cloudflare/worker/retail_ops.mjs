import { epoch, fail, DEFAULT_COMPANY_ID } from "./auth.mjs";
import { all, first, mutate, companyOf, hasMultiCompany, resolveCompanyLocationId, cashSession, sale } from "./db.mjs";
import { getTaxConfig, transmitCreditNoteToSunat, validateDni, validateRuc } from "./sunat.mjs";
import { computeLayawaySigHmac, computeVoucherSigHmac } from "./qr_voucher.mjs";
import { getCompanySubscription, assertFeatureUnlocked } from "./plans.mjs";

const _retailSchemaChecked = new WeakSet();

export async function ensureRetailSchema(db) {
  if (!db || typeof db !== "object") return;
  const cacheKey = db._rawDb || db;
  if (_retailSchemaChecked.has(cacheKey)) return;
  try {
    const checkTable = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='supplier_purchases'")
      .first();
    if (!checkTable?.ok) {
      const ddl = [
        `CREATE TABLE IF NOT EXISTS supplier_purchases (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          purchase_code TEXT NOT NULL,
          supplier_id TEXT,
          location_id TEXT NOT NULL,
          doc_type TEXT NOT NULL DEFAULT '00',
          doc_serie TEXT NOT NULL DEFAULT '',
          doc_number TEXT NOT NULL DEFAULT '',
          payment_condition TEXT NOT NULL DEFAULT 'cash',
          payment_status TEXT NOT NULL DEFAULT 'paid',
          subtotal_cents INTEGER NOT NULL DEFAULT 0,
          igv_cents INTEGER NOT NULL DEFAULT 0,
          freight_cents INTEGER NOT NULL DEFAULT 0,
          total_cents INTEGER NOT NULL DEFAULT 0,
          paid_cents INTEGER NOT NULL DEFAULT 0,
          due_date TEXT,
          note TEXT,
          created_by TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS supplier_purchase_lines (
          id TEXT PRIMARY KEY,
          purchase_id TEXT NOT NULL,
          sku TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_cost_cents INTEGER NOT NULL,
          freight_unit_cents INTEGER NOT NULL DEFAULT 0,
          effective_unit_cost_cents INTEGER NOT NULL,
          prev_stock INTEGER NOT NULL DEFAULT 0,
          prev_cost_cents INTEGER NOT NULL DEFAULT 0,
          new_avg_cost_cents INTEGER NOT NULL DEFAULT 0
        )`,
        `CREATE TABLE IF NOT EXISTS inventory_adjustments (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          sku TEXT NOT NULL,
          location_id TEXT NOT NULL,
          reason_code TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_cost_cents INTEGER NOT NULL DEFAULT 0,
          note TEXT NOT NULL,
          created_by TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS kardex_ledger (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          sku TEXT NOT NULL,
          location_id TEXT NOT NULL,
          op_type TEXT NOT NULL,
          direction TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_cost_cents INTEGER NOT NULL DEFAULT 0,
          total_cost_cents INTEGER NOT NULL DEFAULT 0,
          balance_qty INTEGER NOT NULL DEFAULT 0,
          avg_cost_cents INTEGER NOT NULL DEFAULT 0,
          balance_value_cents INTEGER NOT NULL DEFAULT 0,
          doc_type TEXT NOT NULL DEFAULT '00',
          doc_serie TEXT NOT NULL DEFAULT '',
          doc_number TEXT NOT NULL DEFAULT '',
          reference_id TEXT,
          note TEXT,
          actor_id TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS credit_notes (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          order_id TEXT NOT NULL,
          original_doc_type TEXT NOT NULL,
          original_number TEXT NOT NULL,
          doc_type TEXT NOT NULL DEFAULT '07',
          serie TEXT NOT NULL,
          correlativo INTEGER NOT NULL,
          number_formatted TEXT NOT NULL,
          environment TEXT NOT NULL DEFAULT 'test',
          issuer_ruc TEXT NOT NULL,
          customer_doc_type TEXT NOT NULL,
          customer_doc_number TEXT NOT NULL,
          customer_name TEXT NOT NULL,
          reason_code TEXT NOT NULL DEFAULT '01',
          reason_text TEXT NOT NULL,
          refund_method TEXT NOT NULL DEFAULT 'cash',
          subtotal_cents INTEGER NOT NULL,
          igv_cents INTEGER NOT NULL,
          total_cents INTEGER NOT NULL,
          restock_items_json TEXT NOT NULL DEFAULT '[]',
          sunat_status TEXT NOT NULL DEFAULT 'internal',
          sunat_code TEXT,
          sunat_description TEXT,
          digest_value TEXT,
          xml_signed TEXT,
          cdr_xml TEXT,
          created_by TEXT,
          created_at INTEGER NOT NULL,
          sent_at INTEGER
        )`,
      ];
      for (const sql of ddl) {
        await db.prepare(sql).run();
      }
      try {
        await db.prepare("ALTER TABLE sale_meta ADD COLUMN split_payments_json TEXT").run();
      } catch {
        // Column already exists
      }
    }
    const checkLayaway = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='layaway_accounts'")
      .first();
    if (!checkLayaway?.ok) {
      const layawayDdl = [
        `CREATE TABLE IF NOT EXISTS layaway_accounts (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          location_id TEXT NOT NULL,
          code TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'layaway' CHECK (kind IN ('layaway', 'credit')),
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
          customer_id TEXT,
          customer_name TEXT NOT NULL,
          customer_doc_type TEXT NOT NULL DEFAULT '1',
          customer_doc_number TEXT NOT NULL DEFAULT '',
          customer_phone TEXT NOT NULL DEFAULT '',
          total_cents INTEGER NOT NULL CHECK (total_cents > 0),
          paid_cents INTEGER NOT NULL DEFAULT 0 CHECK (paid_cents >= 0),
          balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
          due_date TEXT,
          doc_preference TEXT NOT NULL DEFAULT '03',
          sale_id TEXT,
          notes TEXT NOT NULL DEFAULT '',
          created_by TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          completed_at INTEGER,
          cancelled_at INTEGER,
          cancel_reason TEXT
        )`,
        `CREATE TABLE IF NOT EXISTS layaway_lines (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          layaway_id TEXT NOT NULL REFERENCES layaway_accounts(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          sku TEXT NOT NULL,
          product_name TEXT NOT NULL,
          size TEXT NOT NULL DEFAULT '',
          color TEXT NOT NULL DEFAULT '',
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
          line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
        )`,
        `CREATE TABLE IF NOT EXISTS layaway_payments (
          id TEXT PRIMARY KEY,
          layaway_id TEXT NOT NULL REFERENCES layaway_accounts(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL DEFAULT 'company-xiliana',
          location_id TEXT NOT NULL,
          session_id TEXT,
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          provider TEXT NOT NULL DEFAULT 'cash',
          reference TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          created_by TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE INDEX IF NOT EXISTS idx_layaway_accounts_company_status ON layaway_accounts(company_id, status, created_at DESC)`,
        `CREATE INDEX IF NOT EXISTS idx_layaway_lines_layaway ON layaway_lines(layaway_id)`,
        `CREATE INDEX IF NOT EXISTS idx_layaway_payments_layaway ON layaway_payments(layaway_id, created_at ASC)`,
      ];
      for (const sql of layawayDdl) {
        await db.prepare(sql).run();
      }
    }
    const hasReservedCol = await db
      .prepare("SELECT 1 AS ok FROM pragma_table_info('stock_levels') WHERE name='reserved'")
      .first()
      .then((r) => Boolean(r?.ok))
      .catch(() => false);
    if (!hasReservedCol) {
      await db.prepare("ALTER TABLE stock_levels ADD COLUMN reserved INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
    }
    _retailSchemaChecked.add(cacheKey);
  } catch {
    // Non-fatal fallback
  }
}

const cleanText = (v, max = 140) => String(v ?? "").trim().slice(0, max);
const posInt = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 9999999) fail(400, "Cantidad inválida.");
  return n;
};
const moneyInt = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 999999999) fail(400, "Importe inválido.");
  return n;
};

export const ADJUSTMENT_REASONS = {
  "13": "Merma o deterioro en tienda (Tabla 12 · Cód. 13)",
  "14": "Desmedro / Prenda con falla de origen (Tabla 12 · Cód. 14)",
  "06": "Devolución entregada a proveedor (Tabla 12 · Cód. 06)",
  "99_robo": "Faltante o pérdida detectada (Tabla 12 · Cód. 99)",
  "99_interno": "Uso interno, exhibición o cortesía (Tabla 12 · Cód. 99)",
};

export const CREDIT_NOTE_REASONS = {
  "01": "Anulación de la operación",
  "06": "Devolución total de prendas",
  "07": "Devolución parcial o cambio de talla / modelo",
};

// ============================================================================
// 1. Compras Híbridas en 2 Velocidades (Boutiques / Calzado / Retail General)
// ============================================================================
export function purchaseListQuerySpec(companyId = DEFAULT_COMPANY_ID) {
  const cid = companyOf(companyId);
  return {
    sql: `SELECT sp.*, COALESCE(s.display_name, s.name, 'Compra directa / Sin proveedor') AS supplier_name,
            COALESCE(l.display_name, l.name, 'Sede principal') AS location_name
     FROM supplier_purchases sp
     LEFT JOIN suppliers s ON s.id = sp.supplier_id
     LEFT JOIN locations l ON l.id = sp.location_id
     WHERE sp.company_id = ?
     ORDER BY sp.created_at DESC, sp.id DESC
     LIMIT 200`,
    params: [cid],
    optional: true,
  };
}

export function purchaseLinesQuerySpec(rows) {
  if (!rows || !rows.length) return null;
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => "?").join(",");
  return {
    sql: `SELECT pl.*, p.name, p.size, p.color, p.category, i.price_cents
     FROM supplier_purchase_lines pl
     LEFT JOIN products p ON p.sku = pl.sku
     LEFT JOIN items i ON i.sku = pl.sku
     WHERE pl.purchase_id IN (${ph})`,
    params: ids,
    optional: true,
  };
}

export function formatPurchasesRows(rows, lines) {
  if (!rows || !rows.length) return [];
  const byPurchase = new Map();
  for (const ln of lines || []) {
    let arr = byPurchase.get(ln.purchase_id);
    if (!arr) {
      arr = [];
      byPurchase.set(ln.purchase_id, arr);
    }
    arr.push(ln);
  }
  return rows.map((r) => {
    const pLines = byPurchase.get(r.id) || [];
    return {
      ...r,
      balance_due_cents: Math.max(0, r.total_cents - (r.paid_cents || 0)),
      units: pLines.reduce((acc, x) => acc + x.quantity, 0),
      lines: pLines,
    };
  });
}

export async function listPurchases(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const spec = purchaseListQuerySpec(companyId);
  const rows = await all(db, spec.sql, ...spec.params).catch(() => []);
  const lineSpec = purchaseLinesQuerySpec(rows);
  if (!lineSpec) return [];
  const lines = await all(db, lineSpec.sql, ...lineSpec.params).catch(() => []);
  return formatPurchasesRows(rows, lines);
}

export async function createPurchase(env, user, payload) {
  if (!["owner", "inventory", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede registrar compras de mercadería.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  if (mc) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "purchases_kardex", "El módulo de Compras a Proveedores y Kárdex 13.1 pertenece al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const locationId = mc
    ? await resolveCompanyLocationId(db, cid, payload.location_id)
    : cleanText(payload.location_id, 80) || "location-main";

  const supplierId = cleanText(payload.supplier_id, 80) || null;
  if (supplierId) {
    const sup = await first(
      db,
      mc ? "SELECT id FROM suppliers WHERE id=? AND company_id=?" : "SELECT id FROM suppliers WHERE id=?",
      ...(mc ? [supplierId, cid] : [supplierId]),
    );
    if (!sup) fail(400, "Selecciona un proveedor válido de esta empresa.");
  }

  const rawLines = Array.isArray(payload.items) ? payload.items : [];
  if (!rawLines.length || rawLines.length > 120) {
    fail(400, "Agrega al menos una prenda o producto al ingreso de mercadería.");
  }

  // Consolidate repeated SKUs
  const grouped = new Map();
  for (const raw of rawLines) {
    const sku = cleanText(raw.sku, 80);
    const qty = posInt(raw.quantity);
    const unitCost = moneyInt(raw.unit_cost_cents);
    if (!sku || qty <= 0) fail(400, "Revisa el código SKU y la cantidad mayor a cero en cada fila.");
    const prev = grouped.get(sku);
    if (prev) {
      const nextQty = prev.quantity + qty;
      prev.unit_cost_cents = Math.round((prev.quantity * prev.unit_cost_cents + qty * unitCost) / nextQty);
      prev.quantity = nextQty;
    } else {
      grouped.set(sku, {
        sku,
        quantity: qty,
        unit_cost_cents: unitCost,
        new_sale_price_cents:
          raw.new_sale_price_cents !== undefined && raw.new_sale_price_cents !== null && raw.new_sale_price_cents !== ""
            ? moneyInt(raw.new_sale_price_cents)
            : null,
      });
    }
  }

  const skus = [...grouped.keys()];
  const ph = skus.map(() => "?").join(",");
  const prodRows = await all(
    db,
    mc
      ? `SELECT p.sku, p.name, p.size, p.color, p.cost_cents, p.supplier_id, i.price_cents, i.on_hand AS total_on_hand, sl.on_hand AS branch_on_hand
         FROM products p
         JOIN items i USING(sku)
         LEFT JOIN stock_levels sl ON sl.sku = p.sku AND sl.location_id = ?
         WHERE p.company_id = ? AND p.sku IN (${ph})`
      : `SELECT p.sku, p.name, p.size, p.color, p.cost_cents, p.supplier_id, i.price_cents, i.on_hand AS total_on_hand, sl.on_hand AS branch_on_hand
         FROM products p
         JOIN items i USING(sku)
         LEFT JOIN stock_levels sl ON sl.sku = p.sku AND sl.location_id = ?
         WHERE p.sku IN (${ph})`,
    locationId,
    ...(mc ? [cid] : []),
    ...skus,
  );
  const prodMap = new Map((prodRows || []).map((r) => [r.sku, r]));
  for (const sku of skus) {
    if (!prodMap.has(sku)) fail(404, `El producto ${sku} no existe en el catálogo activo.`);
  }

  const freightCents = moneyInt(payload.freight_cents || 0);
  const itemsGrossSubtotal = [...grouped.values()].reduce((acc, it) => acc + it.quantity * it.unit_cost_cents, 0);
  const totalUnits = [...grouped.values()].reduce((acc, it) => acc + it.quantity, 0);
  const docType = ["00", "01", "03", "09"].includes(String(payload.doc_type || "00"))
    ? String(payload.doc_type || "00")
    : "00";
  const docSerie = cleanText(payload.doc_serie, 12).toUpperCase();
  const docNumber = cleanText(payload.doc_number, 24);
  if (docType === "01" && (!docSerie || !docNumber)) {
    fail(400, "Para registrar una Factura de proveedor ingresa la serie (ej. F001) y el número.");
  }

  const totalCents = itemsGrossSubtotal + freightCents;
  const subtotalCents = docType === "01" || docType === "03" ? Math.round(totalCents / 1.18) : totalCents;
  const igvCents = totalCents - subtotalCents;

  const paymentCondition = payload.payment_condition === "credit" ? "credit" : "cash";
  const rawPaid =
    paymentCondition === "cash"
      ? totalCents
      : payload.paid_cents !== undefined && payload.paid_cents !== null && payload.paid_cents !== ""
        ? Math.min(totalCents, moneyInt(payload.paid_cents))
        : 0;
  const paymentStatus = rawPaid >= totalCents ? "paid" : rawPaid > 0 ? "partial" : "pending";
  const dueDate = paymentCondition === "credit" ? cleanText(payload.due_date, 16) || null : null;
  const note = cleanText(payload.note, 300) || null;
  const now = epoch();

  const countRow = await first(db, "SELECT COUNT(*) AS n FROM supplier_purchases WHERE company_id=?", cid).catch(() => ({ n: 0 }));
  const purchaseId = crypto.randomUUID();
  const purchaseCode = `CMP-${String((countRow?.n || 0) + 1).padStart(4, "0")}`;

  const statements = [
    db
      .prepare(
        `INSERT INTO supplier_purchases(id,company_id,purchase_code,supplier_id,location_id,doc_type,doc_serie,doc_number,payment_condition,payment_status,subtotal_cents,igv_cents,freight_cents,total_cents,paid_cents,due_date,note,created_by,created_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .bind(
        purchaseId,
        cid,
        purchaseCode,
        supplierId,
        locationId,
        docType,
        docSerie,
        docNumber,
        paymentCondition,
        paymentStatus,
        subtotalCents,
        igvCents,
        freightCents,
        totalCents,
        rawPaid,
        dueDate,
        note,
        user.id,
        now,
      ),
  ];

  const labelItems = [];
  for (const item of grouped.values()) {
    const prod = prodMap.get(item.sku);
    // Prorate freight by value if subtotal > 0, else evenly by units
    const lineWeight =
      itemsGrossSubtotal > 0
        ? (item.quantity * item.unit_cost_cents) / itemsGrossSubtotal
        : item.quantity / Math.max(1, totalUnits);
    const lineFreightTotal = Math.round(freightCents * lineWeight);
    const freightUnitCents = Math.round(lineFreightTotal / item.quantity);
    const effectiveUnitCost = item.unit_cost_cents + freightUnitCents;

    const prevTotalStock = Math.max(0, Number(prod.total_on_hand || 0));
    const prevBranchStock = Math.max(0, Number(prod.branch_on_hand || 0));
    const prevCost = prod.cost_cents !== null && prod.cost_cents !== undefined ? Number(prod.cost_cents) : effectiveUnitCost;
    const newAvgCost =
      prevTotalStock + item.quantity > 0
        ? Math.round((prevTotalStock * prevCost + item.quantity * effectiveUnitCost) / (prevTotalStock + item.quantity))
        : effectiveUnitCost;
    const nextBranchStock = prevBranchStock + item.quantity;

    statements.push(
      db
        .prepare(
          `INSERT INTO supplier_purchase_lines(id,purchase_id,sku,quantity,unit_cost_cents,freight_unit_cents,effective_unit_cost_cents,prev_stock,prev_cost_cents,new_avg_cost_cents)
           VALUES(?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          crypto.randomUUID(),
          purchaseId,
          item.sku,
          item.quantity,
          item.unit_cost_cents,
          freightUnitCents,
          effectiveUnitCost,
          prevBranchStock,
          prevCost,
          newAvgCost,
        ),
      db
        .prepare(
          `INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?)
           ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=COALESCE(stock_levels.on_hand,0)+excluded.on_hand, updated_at=excluded.updated_at`,
        )
        .bind(item.sku, locationId, item.quantity, now),
      db
        .prepare("UPDATE items SET on_hand=(SELECT COALESCE(SUM(on_hand),0) FROM stock_levels WHERE sku=?) WHERE sku=?")
        .bind(item.sku, item.sku),
      ...(item.new_sale_price_cents !== null && item.new_sale_price_cents > 0
        ? [db.prepare("UPDATE items SET price_cents=? WHERE sku=?").bind(item.new_sale_price_cents, item.sku)]
        : []),
      db
        .prepare(
          "UPDATE products SET cost_cents=?, supplier_id=COALESCE(?, supplier_id), archived_at=NULL, version=version+1 WHERE sku=?",
        )
        .bind(newAvgCost, supplierId, item.sku),
      db
        .prepare(
          `INSERT INTO kardex_ledger(id,company_id,sku,location_id,op_type,direction,quantity,unit_cost_cents,total_cost_cents,balance_qty,avg_cost_cents,balance_value_cents,doc_type,doc_serie,doc_number,reference_id,note,actor_id,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          crypto.randomUUID(),
          cid,
          item.sku,
          locationId,
          "02",
          "in",
          item.quantity,
          effectiveUnitCost,
          item.quantity * effectiveUnitCost,
          nextBranchStock,
          newAvgCost,
          nextBranchStock * newAvgCost,
          docType,
          docSerie || "CMP",
          docNumber || purchaseCode,
          purchaseId,
          note || `Ingreso de compra ${purchaseCode}`,
          user.id,
          now,
        ),
    );

    labelItems.push({
      sku: item.sku,
      name: prod.name,
      size: prod.size || "",
      color: prod.color || "",
      price_cents: item.new_sale_price_cents && item.new_sale_price_cents > 0 ? item.new_sale_price_cents : prod.price_cents,
      copies: item.quantity,
    });
  }

  await mutate(
    env,
    user,
    "purchase.create",
    "purchase",
    purchaseCode,
    null,
    { purchase_code: purchaseCode, total_cents: totalCents, units: totalUnits, payment_status: paymentStatus },
    statements,
  );

  return {
    ok: true,
    id: purchaseId,
    purchase_code: purchaseCode,
    total_cents: totalCents,
    units: totalUnits,
    label_items: labelItems,
    message: `Ingreso ${purchaseCode} registrado: +${totalUnits} ${totalUnits === 1 ? "unidad sumada" : "unidades sumadas"} y costo promedio actualizado.`,
  };
}

export async function paySupplierPurchase(env, user, payload) {
  if (!["owner", "support"].includes(user.role)) {
    fail(403, "Solo el propietario o soporte pueden registrar pagos a proveedores.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const cid = companyOf(user);
  if (await hasMultiCompany(db)) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "purchases_kardex", "El módulo de Compras a Proveedores pertenece al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const id = cleanText(payload.purchase_id, 80);
  const amountAdd = moneyInt(payload.amount_cents);
  if (!id || amountAdd <= 0) fail(400, "Ingresa un monto válido a abonar.");

  const row = await first(db, "SELECT * FROM supplier_purchases WHERE id=? AND company_id=?", id, cid);
  if (!row) fail(404, "Compra no encontrada.");
  const remaining = Math.max(0, row.total_cents - (row.paid_cents || 0));
  if (remaining <= 0) fail(400, "Esta compra ya se encuentra pagada en su totalidad.");

  const applied = Math.min(remaining, amountAdd);
  const nextPaid = (row.paid_cents || 0) + applied;
  const nextStatus = nextPaid >= row.total_cents ? "paid" : "partial";

  await mutate(
    env,
    user,
    "purchase.payment",
    "purchase",
    row.purchase_code,
    { paid_cents: row.paid_cents, payment_status: row.payment_status },
    { paid_cents: nextPaid, payment_status: nextStatus },
    [
      db
        .prepare("UPDATE supplier_purchases SET paid_cents=?, payment_status=? WHERE id=?")
        .bind(nextPaid, nextStatus, id),
    ],
  );
  return {
    ok: true,
    paid_cents: nextPaid,
    payment_status: nextStatus,
    message:
      nextStatus === "paid"
        ? `Deuda de ${row.purchase_code} cancelada al 100%.`
        : `Abono registrado en ${row.purchase_code}. Saldo pendiente actualizado.`,
  };
}

// ============================================================================
// 2. Ajustes Tipificados de Inventario (Mermas / Desmedros / Bajas) y Conteo Ráfaga
// ============================================================================
export async function listAdjustments(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const cid = companyOf(companyId);
  return all(
    db,
    `SELECT a.*, p.name AS product_name, COALESCE(l.display_name, l.name, 'Sede principal') AS location_name
     FROM inventory_adjustments a
     LEFT JOIN products p ON p.sku = a.sku
     LEFT JOIN locations l ON l.id = a.location_id
     WHERE a.company_id = ?
     ORDER BY a.created_at DESC
     LIMIT 150`,
    cid,
  ).catch(() => []);
}

export async function createInventoryAdjustment(env, user, payload) {
  if (!["owner", "inventory", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede registrar bajas o mermas de inventario.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const sku = cleanText(payload.sku, 80);
  const locationId = mc
    ? await resolveCompanyLocationId(db, cid, payload.location_id)
    : cleanText(payload.location_id, 80) || "location-main";
  const reasonCode = String(payload.reason_code || "13");
  if (!ADJUSTMENT_REASONS[reasonCode]) fail(400, "Selecciona un motivo válido de ajuste.");
  const qty = posInt(payload.quantity);
  if (qty <= 0) fail(400, "La cantidad a dar de baja debe ser al menos 1 unidad.");
  const note = cleanText(payload.note, 240);
  if (!note) fail(400, "Describe brevemente el motivo de la merma o salida.");

  const prod = await first(
    db,
    mc
      ? `SELECT p.sku, p.name, p.cost_cents, i.price_cents, i.reserved, sl.on_hand, COALESCE(sl.reserved, 0) AS loc_reserved,
                COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = p.sku), 0) AS sum_loc_reserved,
                l.is_default, COALESCE(l.display_name,l.name) AS location_name
         FROM products p
         JOIN items i USING(sku)
         JOIN stock_levels sl ON sl.sku = p.sku AND sl.location_id = ?
         JOIN locations l ON l.id = sl.location_id
         WHERE p.company_id = ? AND l.company_id = ? AND p.sku = ?`
      : `SELECT p.sku, p.name, p.cost_cents, i.price_cents, i.reserved, sl.on_hand, COALESCE(sl.reserved, 0) AS loc_reserved,
                COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = p.sku), 0) AS sum_loc_reserved,
                l.is_default, l.name AS location_name
         FROM products p
         JOIN items i USING(sku)
         JOIN stock_levels sl ON sl.sku = p.sku AND sl.location_id = ?
         JOIN locations l ON l.id = sl.location_id
         WHERE p.sku = ?`,
    locationId,
    ...(mc ? [cid, cid, sku] : [sku]),
  );
  if (!prod || prod.on_hand === null) {
    fail(400, "Primero confirma el stock físico de esta prenda en la sede antes de registrar una merma.");
  }
  const legacyRem = prod.is_default
    ? Math.max(0, Number(prod.reserved || 0) - Number(prod.sum_loc_reserved || 0))
    : 0;
  const avail = prod.on_hand - (Number(prod.loc_reserved || 0) + legacyRem);
  if (qty > avail) {
    fail(409, `Solo hay ${avail} unidades disponibles en ${prod.location_name} para dar de baja.`);
  }

  const now = epoch();
  const unitCost = Number(prod.cost_cents || 0);
  const nextBranchQty = prod.on_hand - qty;
  const opType = reasonCode.startsWith("99") ? "99" : reasonCode;
  const adjId = crypto.randomUUID();

  await mutate(
    env,
    user,
    "inventory.adjustment",
    "product",
    sku,
    { on_hand: prod.on_hand },
    { on_hand: nextBranchQty, reason_code: reasonCode, quantity: qty, note },
    [
      db.prepare("UPDATE stock_levels SET on_hand=on_hand-?, updated_at=? WHERE sku=? AND location_id=?").bind(qty, now, sku, locationId),
      db.prepare("UPDATE items SET on_hand=(SELECT COALESCE(SUM(on_hand),0) FROM stock_levels WHERE sku=?) WHERE sku=?").bind(sku, sku),
      db.prepare("UPDATE products SET version=version+1 WHERE sku=?").bind(sku),
      db
        .prepare("INSERT INTO inventory_adjustments(id,company_id,sku,location_id,reason_code,quantity,unit_cost_cents,note,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
        .bind(adjId, cid, sku, locationId, reasonCode, qty, unitCost, note, user.id, now),
      db
        .prepare("INSERT INTO inventory_audit(id,sku,old_quantity,new_quantity,note,created_at) VALUES(?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), sku, prod.on_hand, nextBranchQty, `[${ADJUSTMENT_REASONS[reasonCode]}] ${note}`, now),
      db
        .prepare(
          `INSERT INTO kardex_ledger(id,company_id,sku,location_id,op_type,direction,quantity,unit_cost_cents,total_cost_cents,balance_qty,avg_cost_cents,balance_value_cents,doc_type,doc_serie,doc_number,reference_id,note,actor_id,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          crypto.randomUUID(),
          cid,
          sku,
          locationId,
          opType,
          "out",
          qty,
          unitCost,
          qty * unitCost,
          nextBranchQty,
          unitCost,
          nextBranchQty * unitCost,
          "00",
          "AJU",
          adjId.slice(0, 8).toUpperCase(),
          adjId,
          `${ADJUSTMENT_REASONS[reasonCode]}: ${note}`,
          user.id,
          now,
        ),
    ],
    "EXISTS(SELECT 1 FROM stock_levels WHERE sku=? AND location_id=? AND on_hand - COALESCE(reserved, 0) >= ?)",
    [sku, locationId, qty],
  );

  return {
    ok: true,
    message: `Baja registrada (-${qty} unid. de ${prod.name}) en Kárdex y auditoría.`,
  };
}

export async function batchBurstCount(env, user, payload) {
  if (!["owner", "inventory", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede realizar conteos masivos.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  const locationId = mc
    ? await resolveCompanyLocationId(db, cid, payload.location_id)
    : cleanText(payload.location_id, 80) || "location-main";
  const note = cleanText(payload.note, 200) || "Auditoría en Modo Ráfaga QR/Cámara";
  const entries = Array.isArray(payload.counts) ? payload.counts : [];
  if (!entries.length || entries.length > 300) {
    fail(400, "Escanea al menos un producto para confirmar el conteo en ráfaga.");
  }

  const bySku = new Map();
  for (const e of entries) {
    const sku = cleanText(e.sku, 80);
    const qty = posInt(e.quantity);
    if (!sku) continue;
    bySku.set(sku, qty);
  }
  if (!bySku.size) fail(400, "No hay códigos válidos para contar.");

  const skus = [...bySku.keys()];
  const ph = skus.map(() => "?").join(",");
  const rows = await all(
    db,
    mc
      ? `SELECT p.sku, p.cost_cents, i.reserved, sl.on_hand, COALESCE(sl.reserved, 0) AS loc_reserved
         FROM products p
         JOIN items i USING(sku)
         LEFT JOIN stock_levels sl ON sl.sku=p.sku AND sl.location_id=?
         WHERE p.company_id=? AND p.archived_at IS NULL AND p.sku IN (${ph})`
      : `SELECT p.sku, p.cost_cents, i.reserved, sl.on_hand, COALESCE(sl.reserved, 0) AS loc_reserved
         FROM products p
         JOIN items i USING(sku)
         LEFT JOIN stock_levels sl ON sl.sku=p.sku AND sl.location_id=?
         WHERE p.archived_at IS NULL AND p.sku IN (${ph})`,
    locationId,
    ...(mc ? [cid] : []),
    ...skus,
  );
  const map = new Map((rows || []).map((r) => [r.sku, r]));
  const now = epoch();
  const statements = [];
  let updated = 0;

  for (const [sku, qty] of bySku.entries()) {
    const cur = map.get(sku);
    if (!cur) continue;
    const locReserved = Number(cur.loc_reserved || 0);
    if (qty < locReserved) {
      fail(409, `La prenda ${sku} tiene ${locReserved} unidad(es) apartadas en esta sede; el conteo no puede ser menor a ${locReserved}.`);
    }
    const prevQty = cur.on_hand === null || cur.on_hand === undefined ? 0 : Number(cur.on_hand);
    const unitCost = Number(cur.cost_cents || 0);
    const diff = qty - prevQty;
    statements.push(
      db
        .prepare(
          `INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?)
           ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand, updated_at=excluded.updated_at`,
        )
        .bind(sku, locationId, qty, now),
      db.prepare("UPDATE items SET on_hand=(SELECT COALESCE(SUM(on_hand),0) FROM stock_levels WHERE sku=?) WHERE sku=?").bind(sku, sku),
      db.prepare("UPDATE products SET version=version+1 WHERE sku=?").bind(sku),
      db
        .prepare("INSERT INTO inventory_audit(id,sku,old_quantity,new_quantity,note,created_at) VALUES(?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), sku, cur.on_hand ?? null, qty, note, now),
      db
        .prepare(
          `INSERT INTO kardex_ledger(id,company_id,sku,location_id,op_type,direction,quantity,unit_cost_cents,total_cost_cents,balance_qty,avg_cost_cents,balance_value_cents,doc_type,doc_serie,doc_number,reference_id,note,actor_id,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(
          crypto.randomUUID(),
          cid,
          sku,
          locationId,
          "16",
          diff >= 0 ? "in" : "out",
          Math.abs(diff),
          unitCost,
          Math.abs(diff) * unitCost,
          qty,
          unitCost,
          qty * unitCost,
          "00",
          "RAF",
          String(now).slice(-6),
          null,
          note,
          user.id,
          now,
        ),
    );
    updated++;
  }

  if (!statements.length) fail(400, "Ninguno de los códigos escaneados pertenece al catálogo activo.");
  await mutate(env, user, "inventory.burst_count", "inventory", locationId, null, { updated, note }, statements);
  return {
    ok: true,
    updated,
    message: `Conteo en ráfaga confirmado: ${updated} ${updated === 1 ? "prenda verificada" : "prendas verificadas"} en sede.`,
  };
}

// ============================================================================
// 3. Notas de Crédito UBL 2.1 (07) Directas a SUNAT y Cambios / Devoluciones
// ============================================================================
export function creditNoteListQuerySpec(companyId = DEFAULT_COMPANY_ID) {
  const cid = companyOf(companyId);
  return {
    sql: `SELECT id,company_id,order_id,original_doc_type,original_number,doc_type,serie,correlativo,number_formatted,
            customer_doc_type,customer_doc_number,customer_name,reason_code,reason_text,refund_method,
            subtotal_cents,igv_cents,total_cents,restock_items_json,sunat_status,sunat_code,sunat_description,
            digest_value,created_at,sent_at,
            CASE WHEN xml_signed IS NOT NULL AND xml_signed<>'' THEN 1 ELSE 0 END AS has_xml,
            CASE WHEN cdr_xml IS NOT NULL AND cdr_xml<>'' THEN 1 ELSE 0 END AS has_cdr
     FROM credit_notes
     WHERE company_id = ?
     ORDER BY created_at DESC
     LIMIT 200`,
    params: [cid],
    optional: true,
  };
}

export function formatCreditNotesRows(rows) {
  return (rows || []).map((r) => {
    let items = [];
    try { items = JSON.parse(r.restock_items_json || "[]"); } catch {}
    return { ...r, items };
  });
}

export async function listCreditNotes(env, companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const spec = creditNoteListQuerySpec(companyId);
  const rows = await all(db, spec.sql, ...spec.params).catch(() => []);
  return formatCreditNotesRows(rows);
}

export async function getCreditNoteXml(env, creditNoteId, kind = "xml", companyId = DEFAULT_COMPANY_ID) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const row = mc
    ? await first(
        db,
        "SELECT number_formatted, issuer_ruc, doc_type, xml_signed, cdr_xml FROM credit_notes WHERE id=? AND COALESCE(company_id, 'company-xiliana')=?",
        cleanText(creditNoteId, 80),
        cid,
      )
    : await first(
        db,
        "SELECT number_formatted, issuer_ruc, doc_type, xml_signed, cdr_xml FROM credit_notes WHERE id=?",
        cleanText(creditNoteId, 80),
      );
  if (!row) fail(404, "Nota de Crédito no encontrada.");
  const content = kind === "cdr" ? row.cdr_xml : row.xml_signed;
  if (!content) fail(404, kind === "cdr" ? "El CDR de la Nota de Crédito no está disponible." : "El XML firmado no está disponible.");
  const prefix = kind === "cdr" ? "R-" : "";
  return {
    fileName: `${prefix}${row.issuer_ruc}-${row.doc_type}-${row.number_formatted}.xml`,
    content,
  };
}

export async function createCreditNoteOrReturn(env, user, payload) {
  if (!["owner", "cashier", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede emitir Notas de Crédito o devoluciones.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  if (mc) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "credit_notes", "Las Notas de Crédito electrónicas y devoluciones pertenecen al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const orderId = cleanText(payload.order_id, 80);
  if (!orderId) fail(400, "Selecciona la venta original.");

  const [orderRow, orderLines, priorNotes, taxConfig] = await Promise.all([
    first(
      db,
      `SELECT o.id, o.total_cents, o.state, m.customer, m.method, m.location_id, m.session_id, m.company_id,
              t.doc_type AS orig_doc_type, t.serie AS orig_serie, t.correlativo AS orig_correlativo, t.number_formatted AS orig_number,
              t.customer_doc_type, t.customer_doc_number, t.customer_name, t.tax_mode, t.environment
       FROM orders o
       LEFT JOIN sale_meta m ON m.order_id = o.id
       LEFT JOIN tax_documents t ON t.order_id = o.id
       WHERE o.id = ?`,
      orderId,
    ),
    all(
      db,
      `SELECT l.sku, l.quantity, l.unit_price_cents, p.name, p.cost_cents
       FROM order_lines l
       JOIN products p USING(sku)
       WHERE l.order_id = ?`,
      orderId,
    ),
    all(db, "SELECT restock_items_json, total_cents FROM credit_notes WHERE order_id = ?", orderId).catch(() => []),
    getTaxConfig(env, cid),
  ]);

  if (!orderRow || (mc && (orderRow.company_id || DEFAULT_COMPANY_ID) !== cid)) {
    fail(404, "No se encontró la venta original en esta empresa.");
  }

  // Compute already-returned quantities per SKU
  const alreadyReturned = new Map();
  for (const pn of priorNotes) {
    try {
      for (const it of JSON.parse(pn.restock_items_json || "[]")) {
        alreadyReturned.set(it.sku, (alreadyReturned.get(it.sku) || 0) + Number(it.quantity || 0));
      }
    } catch {}
  }

  const lineBySku = new Map((orderLines || []).map((l) => [l.sku, l]));
  const reqItems = Array.isArray(payload.items) && payload.items.length
    ? payload.items
    : (orderLines || []).map((l) => ({
        sku: l.sku,
        quantity: Math.max(0, l.quantity - (alreadyReturned.get(l.sku) || 0)),
      }));

  const returnLines = [];
  let totalRefundCents = 0;
  for (const req of reqItems) {
    const sku = cleanText(req.sku, 80);
    const qty = posInt(req.quantity);
    if (!qty) continue;
    const origLine = lineBySku.get(sku);
    if (!origLine) fail(400, `La prenda ${sku} no pertenece a esta venta.`);
    const maxReturnable = origLine.quantity - (alreadyReturned.get(sku) || 0);
    if (qty > maxReturnable) {
      fail(409, `Solo quedan ${maxReturnable} unidad(es) disponibles para devolver de ${origLine.name}.`);
    }
    returnLines.push({
      sku,
      name: origLine.name,
      quantity: qty,
      unit_price_cents: origLine.unit_price_cents,
      cost_cents: Number(origLine.cost_cents || 0),
    });
    totalRefundCents += qty * origLine.unit_price_cents;
  }

  if (!returnLines.length || totalRefundCents <= 0) {
    fail(400, "Esta venta ya fue devuelta en su totalidad o no seleccionaste unidades a devolver.");
  }

  const reasonCode = CREDIT_NOTE_REASONS[payload.reason_code] ? String(payload.reason_code) : "06";
  const reasonText = cleanText(payload.reason_text, 200) || CREDIT_NOTE_REASONS[reasonCode];
  const refundMethod = ["cash", "transfer", "terminal", "exchange"].includes(payload.refund_method)
    ? payload.refund_method
    : "exchange";
  const restockInventory = payload.restock !== false;

  const origDocType = orderRow.orig_doc_type || "NV";
  const isSunatNote = origDocType === "01" || origDocType === "03";
  const noteDocType = isSunatNote ? "07" : "NV_RET";
  const serie = origDocType === "01" ? "FC01" : origDocType === "03" ? "BC01" : "NC01";

  const maxCorrRow = await first(
    db,
    "SELECT COALESCE(MAX(correlativo), 0) AS max_c FROM credit_notes WHERE company_id=? AND serie=?",
    cid,
    serie,
  );
  const correlativo = Number(maxCorrRow?.max_c || 0) + 1;
  const numberFormatted = `${serie}-${String(correlativo).padStart(8, "0")}`;
  const taxMode = orderRow.tax_mode || taxConfig.tax_mode || "igv18";
  const subtotalCents = taxMode === "exonerated" ? totalRefundCents : Math.round(totalRefundCents / 1.18);
  const igvCents = totalRefundCents - subtotalCents;
  const now = epoch();
  const locationId = orderRow.location_id || "location-main";

  // Match exact UBL ReferenceID sent originally in <cbc:ID>${orig_serie}-${orig_correlativo}</cbc:ID>
  const refUblId = orderRow.orig_serie && orderRow.orig_correlativo
    ? `${orderRow.orig_serie}-${orderRow.orig_correlativo}`
    : (orderRow.orig_number || "B001-1");

  const noteDraft = {
    id: crypto.randomUUID(),
    company_id: cid,
    order_id: orderId,
    original_doc_type: origDocType,
    original_number: orderRow.orig_number || orderId.slice(-8),
    ref_ubl_id: refUblId,
    doc_type: noteDocType,
    serie,
    correlativo,
    number_formatted: numberFormatted,
    environment: orderRow.environment || taxConfig.environment || "test",
    issuer_ruc: taxConfig.ruc || "20000000001",
    customer_doc_type: orderRow.customer_doc_type || (origDocType === "01" ? "6" : "0"),
    customer_doc_number: orderRow.customer_doc_number || "00000000",
    customer_name: orderRow.customer_name || orderRow.customer || "Cliente general",
    reason_code: reasonCode,
    reason_text: reasonText,
    refund_method: refundMethod,
    tax_mode: taxMode,
    subtotal_cents: subtotalCents,
    igv_cents: igvCents,
    total_cents: totalRefundCents,
    issued_at: now,
  };

  const sunatRes = await transmitCreditNoteToSunat(env, noteDraft, returnLines, taxConfig);

  const statements = [
    db
      .prepare(
        `INSERT INTO credit_notes(id,company_id,order_id,original_doc_type,original_number,doc_type,serie,correlativo,number_formatted,environment,issuer_ruc,customer_doc_type,customer_doc_number,customer_name,reason_code,reason_text,refund_method,subtotal_cents,igv_cents,total_cents,restock_items_json,sunat_status,sunat_code,sunat_description,digest_value,xml_signed,cdr_xml,created_by,created_at,sent_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .bind(
        noteDraft.id,
        cid,
        orderId,
        noteDraft.original_doc_type,
        noteDraft.original_number,
        noteDraft.doc_type,
        serie,
        correlativo,
        numberFormatted,
        noteDraft.environment,
        noteDraft.issuer_ruc,
        noteDraft.customer_doc_type,
        noteDraft.customer_doc_number,
        noteDraft.customer_name,
        reasonCode,
        reasonText,
        refundMethod,
        subtotalCents,
        igvCents,
        totalRefundCents,
        JSON.stringify(returnLines),
        sunatRes.sunat_status,
        sunatRes.sunat_code,
        sunatRes.sunat_description,
        sunatRes.digest_value,
        sunatRes.xml_signed,
        sunatRes.cdr_xml,
        user.id,
        now,
        sunatRes.sent_at,
      ),
  ];

  if (restockInventory && returnLines.length) {
    const skus = returnLines.map((rl) => rl.sku);
    const ph = skus.map(() => "?").join(",");
    const lvlRows = await all(
      db,
      `SELECT sku, on_hand FROM stock_levels WHERE location_id=? AND sku IN (${ph})`,
      locationId,
      ...skus,
    );
    const lvlMap = new Map((lvlRows || []).map((r) => [r.sku, r.on_hand]));
    for (const rl of returnLines) {
      const curOnHand = lvlMap.get(rl.sku);
      const nextQty = Number(curOnHand || 0) + rl.quantity;
      statements.push(
        db
          .prepare(
            `INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,?,?,?)
             ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=COALESCE(stock_levels.on_hand,0)+excluded.on_hand, updated_at=excluded.updated_at`,
          )
          .bind(rl.sku, locationId, rl.quantity, now),
        db.prepare("UPDATE items SET on_hand=(SELECT COALESCE(SUM(on_hand),0) FROM stock_levels WHERE sku=?) WHERE sku=?").bind(rl.sku, rl.sku),
        db.prepare("UPDATE products SET version=version+1 WHERE sku=?").bind(rl.sku),
        db
          .prepare(
            `INSERT INTO kardex_ledger(id,company_id,sku,location_id,op_type,direction,quantity,unit_cost_cents,total_cost_cents,balance_qty,avg_cost_cents,balance_value_cents,doc_type,doc_serie,doc_number,reference_id,note,actor_id,created_at)
             VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          )
          .bind(
            crypto.randomUUID(),
            cid,
            rl.sku,
            locationId,
            "05",
            "in",
            rl.quantity,
            rl.cost_cents,
            rl.quantity * rl.cost_cents,
            nextQty,
            rl.cost_cents,
            nextQty * rl.cost_cents,
            isSunatNote ? "07" : "00",
            serie,
            String(correlativo).padStart(8, "0"),
            noteDraft.id,
            `Devolución / ${numberFormatted}: ${reasonText}`,
            user.id,
            now,
          ),
      );
    }
  }

  // Si se devuelve efectivo físico en turno abierto, registrar salida de gaveta automática
  if (refundMethod === "cash") {
    const openCash = await first(
      db,
      mc
        ? "SELECT id FROM cash_sessions WHERE location_id=? AND company_id=? AND closed_at IS NULL"
        : "SELECT id FROM cash_sessions WHERE location_id=? AND closed_at IS NULL",
      ...(mc ? [locationId, cid] : [locationId]),
    );
    if (openCash) {
      statements.push(
        db
          .prepare("INSERT INTO cash_movements(id,session_id,amount_cents,note,created_at) VALUES(?,?,?,?,?)")
          .bind(crypto.randomUUID(), openCash.id, -totalRefundCents, `Devolución ${numberFormatted} (${noteDraft.original_number})`, now),
      );
    }
  }

  await mutate(
    env,
    user,
    "credit_note.create",
    "credit_note",
    numberFormatted,
    { order_id: orderId },
    { number_formatted: numberFormatted, total_cents: totalRefundCents, sunat_status: sunatRes.sunat_status },
    statements,
    "COALESCE((SELECT SUM(total_cents) FROM credit_notes WHERE order_id=?), 0) + ? <= (SELECT total_cents FROM orders WHERE id=?)",
    [orderId, totalRefundCents, orderId],
  );

  return {
    ok: true,
    credit_note: {
      ...noteDraft,
      items: returnLines,
      sunat_status: sunatRes.sunat_status,
      sunat_code: sunatRes.sunat_code,
      sunat_description: sunatRes.sunat_description,
      digest_value: sunatRes.digest_value,
      has_xml: Boolean(sunatRes.xml_signed),
      has_cdr: Boolean(sunatRes.cdr_xml),
    },
    message:
      sunatRes.sunat_status === "accepted"
        ? `Nota de Crédito ${numberFormatted} aceptada directo por SUNAT y stock reingresado.`
        : `Devolución ${numberFormatted} registrada y prendas reingresadas al stock.`,
  };
}

// ============================================================================
// 4. Kárdex Valorizado SUNAT (Formato 13.1), Utilidad Bruta Real y Rotación
// ============================================================================
function parseKardexDateBound(raw, isEnd = false) {
  if (raw === undefined || raw === null || raw === "") return 0;
  const num = Number(raw);
  if (Number.isFinite(num) && num > 0) return Math.floor(num);
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const ms = Date.parse(`${s}T${isEnd ? "23:59:59" : "00:00:00"}-05:00`);
    return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
  }
  return 0;
}

export async function getKardexAndProfitReport(env, user, opts = {}) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(user);
  if (mc) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "purchases_kardex", "El Kárdex Valorizado SUNAT 13.1 y Reporte de Utilidad pertenecen al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const includeFinancials = ["owner", "support"].includes(user.role);
  const filterSku = cleanText(opts.sku, 80);
  const filterLoc = cleanText(opts.location_id, 80);
  const daysNum = Number(opts.days || 0);
  let fromTs = parseKardexDateBound(opts.from_ts ?? opts.from ?? opts.start_at, false);
  const toTs = parseKardexDateBound(opts.to_ts ?? opts.to ?? opts.end_at, true);
  if (!fromTs && Number.isFinite(daysNum) && daysNum > 0) {
    fromTs = epoch() - Math.floor(daysNum * 86400);
  }

  const ledgerWhere = ["k.company_id = ?"];
  const ledgerParams = [cid];
  if (filterSku) {
    ledgerWhere.push("k.sku = ?");
    ledgerParams.push(filterSku);
  }
  if (filterLoc) {
    ledgerWhere.push("k.location_id = ?");
    ledgerParams.push(filterLoc);
  }
  if (fromTs > 0) {
    ledgerWhere.push("k.created_at >= ?");
    ledgerParams.push(fromTs);
  }
  if (toTs > 0) {
    ledgerWhere.push("k.created_at <= ?");
    ledgerParams.push(toTs);
  }

  const salesWhere = ["o.state = 'paid'"];
  const salesParams = [];
  if (mc) {
    salesWhere.push("p.company_id = ?");
    salesParams.push(cid);
    salesWhere.push("COALESCE(m.company_id, 'company-xiliana') = ?");
    salesParams.push(cid);
  }
  if (fromTs > 0) {
    salesWhere.push("o.paid_at >= ?");
    salesParams.push(fromTs);
  }
  if (toTs > 0) {
    salesWhere.push("o.paid_at <= ?");
    salesParams.push(toTs);
  }

  const companyWindowWhere = (col) => {
    const parts = ["company_id = ?"];
    const params = [cid];
    if (fromTs > 0) {
      parts.push(`${col} >= ?`);
      params.push(fromTs);
    }
    if (toTs > 0) {
      parts.push(`${col} <= ?`);
      params.push(toTs);
    }
    return { sql: parts.join(" AND "), params };
  };
  const creditFilter = companyWindowWhere("created_at");
  const adjFilter = companyWindowWhere("created_at");
  const purchaseFilter = companyWindowWhere("created_at");

  const [ledgerRows, salesRows, creditRows, adjRows, purchaseSummary, productRows] = await Promise.all([
    all(
      db,
      `SELECT k.*, p.name AS product_name, p.category, COALESCE(l.display_name, l.name, 'Sede principal') AS location_name
       FROM kardex_ledger k
       LEFT JOIN products p ON p.sku = k.sku${mc ? " AND p.company_id = k.company_id" : ""}
       LEFT JOIN locations l ON l.id = k.location_id${mc ? " AND l.company_id = k.company_id" : ""}
       WHERE ${ledgerWhere.join(" AND ")}
       ORDER BY k.created_at DESC, k.rowid DESC
       LIMIT 400`,
      ...ledgerParams,
    ).catch(() => []),
    includeFinancials
      ? all(
          db,
          `SELECT o.id, o.paid_at, o.total_cents, l.sku, l.quantity, l.unit_price_cents, p.name, p.category, COALESCE(p.cost_cents, 0) AS cost_cents,
                  t.doc_type, t.serie, t.correlativo, m.location_id
           FROM orders o
           JOIN order_lines l ON l.order_id = o.id
           JOIN products p ON p.sku = l.sku
           LEFT JOIN sale_meta m ON m.order_id = o.id
           LEFT JOIN tax_documents t ON t.order_id = o.id
           WHERE ${salesWhere.join(" AND ")}
           ORDER BY o.paid_at DESC`,
          ...salesParams,
        ).catch(() => [])
      : Promise.resolve([]),
    includeFinancials
      ? all(db, `SELECT total_cents, restock_items_json, created_at FROM credit_notes WHERE ${creditFilter.sql}`, ...creditFilter.params).catch(() => [])
      : Promise.resolve([]),
    includeFinancials
      ? all(db, `SELECT quantity, unit_cost_cents, created_at FROM inventory_adjustments WHERE ${adjFilter.sql}`, ...adjFilter.params).catch(() => [])
      : Promise.resolve([]),
    includeFinancials
      ? first(
          db,
          `SELECT COUNT(*) AS count,
                  COALESCE(SUM(total_cents), 0) AS total_purchased_cents,
                  COALESCE(SUM(total_cents - paid_cents), 0) AS payable_cents
           FROM supplier_purchases
           WHERE ${purchaseFilter.sql}`,
          ...purchaseFilter.params,
        ).catch(() => ({ count: 0, total_purchased_cents: 0, payable_cents: 0 }))
      : Promise.resolve({ count: 0, total_purchased_cents: 0, payable_cents: 0 }),
    all(
      db,
      mc
        ? `SELECT p.sku, p.name, p.category, p.size, p.color, COALESCE(p.cost_cents, 0) AS cost_cents,
                  i.price_cents, COALESCE(i.on_hand, 0) AS on_hand
           FROM products p JOIN items i USING(sku)
           WHERE p.company_id = ? AND p.archived_at IS NULL`
        : `SELECT p.sku, p.name, p.category, p.size, p.color, COALESCE(p.cost_cents, 0) AS cost_cents,
                  i.price_cents, COALESCE(i.on_hand, 0) AS on_hand
           FROM products p JOIN items i USING(sku)
           WHERE p.archived_at IS NULL`,
      ...(mc ? [cid] : []),
    ).catch(() => []),
  ]);

  // Also synthesize historical sales not yet in kardex_ledger so Kardex is never empty for past orders
  const ledgerOrderRefs = new Set(ledgerRows.filter((r) => r.op_type === "01" && r.reference_id).map((r) => `${r.reference_id}:${r.sku}`));
  const syntheticSalesKardex = [];
  for (const sr of salesRows) {
    if (filterSku && sr.sku !== filterSku) continue;
    if (filterLoc && sr.location_id !== filterLoc) continue;
    if (ledgerOrderRefs.has(`${sr.id}:${sr.sku}`)) continue;
    syntheticSalesKardex.push({
      id: `hist-${sr.id}-${sr.sku}`,
      sku: sr.sku,
      product_name: sr.name,
      category: sr.category,
      location_id: sr.location_id || "location-main",
      location_name: "Tienda",
      op_type: "01",
      direction: "out",
      quantity: sr.quantity,
      unit_cost_cents: sr.cost_cents,
      total_cost_cents: sr.quantity * sr.cost_cents,
      balance_qty: null,
      avg_cost_cents: sr.cost_cents,
      balance_value_cents: null,
      doc_type: sr.doc_type || "03",
      doc_serie: sr.serie || "POS",
      doc_number: sr.correlativo ? String(sr.correlativo).padStart(8, "0") : sr.id.slice(-6),
      reference_id: sr.id,
      note: "Venta registrada en POS",
      created_at: sr.paid_at,
    });
  }

  const kardex = [...ledgerRows, ...syntheticSalesKardex]
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
    .slice(0, 400);

  if (!includeFinancials) {
    return { kardex, financials: null };
  }

  // Compute real Gross Profit, Margin, Monthly Profit & Slow-Moving Stock
  let grossRevenueCents = 0;
  let cogsCents = 0;
  const lastSaleBySku = new Map();
  const byProductProfit = new Map();
  const byMonth = new Map();

  for (const sr of salesRows) {
    const rev = sr.quantity * sr.unit_price_cents;
    const cost = sr.quantity * sr.cost_cents;
    grossRevenueCents += rev;
    cogsCents += cost;
    if (!lastSaleBySku.has(sr.sku) || sr.paid_at > lastSaleBySku.get(sr.sku)) {
      lastSaleBySku.set(sr.sku, sr.paid_at);
    }
    const pAgg = byProductProfit.get(sr.sku) || {
      sku: sr.sku,
      name: sr.name,
      category: sr.category,
      units_sold: 0,
      revenue_cents: 0,
      cogs_cents: 0,
      profit_cents: 0,
    };
    pAgg.units_sold += sr.quantity;
    pAgg.revenue_cents += rev;
    pAgg.cogs_cents += cost;
    pAgg.profit_cents += rev - cost;
    byProductProfit.set(sr.sku, pAgg);

    const monthKey = new Date(sr.paid_at * 1000).toLocaleDateString("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
    });
    const mRow = byMonth.get(monthKey) || {
      month: monthKey,
      revenue_cents: 0,
      cogs_cents: 0,
      returns_cents: 0,
      shrinkage_cents: 0,
      profit_cents: 0,
      units: 0,
    };
    mRow.revenue_cents += rev;
    mRow.cogs_cents += cost;
    mRow.units += sr.quantity;
    byMonth.set(monthKey, mRow);
  }

  let totalReturnsCents = 0;
  let returnedCogsCents = 0;
  for (const cn of creditRows) {
    totalReturnsCents += Number(cn.total_cents || 0);
    let cnCost = 0;
    try {
      for (const it of JSON.parse(cn.restock_items_json || "[]")) {
        cnCost += Number(it.quantity || 0) * Number(it.cost_cents || 0);
      }
    } catch {}
    returnedCogsCents += cnCost;
    const mKey = new Date((cn.created_at || epoch()) * 1000).toLocaleDateString("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
    });
    const mRow = byMonth.get(mKey) || {
      month: mKey,
      revenue_cents: 0,
      cogs_cents: 0,
      returns_cents: 0,
      shrinkage_cents: 0,
      profit_cents: 0,
      units: 0,
    };
    mRow.returns_cents += Number(cn.total_cents || 0);
    mRow.cogs_cents = Math.max(0, mRow.cogs_cents - cnCost);
    byMonth.set(mKey, mRow);
  }

  let shrinkageLossCents = 0;
  for (const adj of adjRows) {
    const loss = Number(adj.quantity || 0) * Number(adj.unit_cost_cents || 0);
    shrinkageLossCents += loss;
    const mKey = new Date((adj.created_at || epoch()) * 1000).toLocaleDateString("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
    });
    const mRow = byMonth.get(mKey) || {
      month: mKey,
      revenue_cents: 0,
      cogs_cents: 0,
      returns_cents: 0,
      shrinkage_cents: 0,
      profit_cents: 0,
      units: 0,
    };
    mRow.shrinkage_cents += loss;
    byMonth.set(mKey, mRow);
  }

  for (const mRow of byMonth.values()) {
    mRow.profit_cents = mRow.revenue_cents - mRow.returns_cents - mRow.cogs_cents - mRow.shrinkage_cents;
  }

  const netRevenueCents = grossRevenueCents - totalReturnsCents;
  const netCogsCents = Math.max(0, cogsCents - returnedCogsCents);
  const netGrossProfitCents = netRevenueCents - netCogsCents - shrinkageLossCents;
  const marginPct = netRevenueCents > 0 ? Math.round((netGrossProfitCents / netRevenueCents) * 1000) / 10 : 0;

  const inventoryCostValueCents = productRows.reduce((acc, p) => acc + p.on_hand * p.cost_cents, 0);
  const inventoryRetailValueCents = productRows.reduce((acc, p) => acc + p.on_hand * p.price_cents, 0);

  const cutoffSlow = epoch() - 45 * 86400;
  const slowMoving = productRows
    .filter((p) => p.on_hand > 0 && (!lastSaleBySku.has(p.sku) || lastSaleBySku.get(p.sku) < cutoffSlow))
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      on_hand: p.on_hand,
      cost_cents: p.cost_cents,
      price_cents: p.price_cents,
      tied_capital_cents: p.on_hand * p.cost_cents,
      last_sold_at: lastSaleBySku.get(p.sku) || null,
    }))
    .sort((a, b) => b.tied_capital_cents - a.tied_capital_cents)
    .slice(0, 25);

  return {
    kardex,
    financials: {
      gross_revenue_cents: grossRevenueCents,
      returns_cents: totalReturnsCents,
      net_revenue_cents: netRevenueCents,
      cogs_cents: netCogsCents,
      shrinkage_loss_cents: shrinkageLossCents,
      net_profit_cents: netGrossProfitCents,
      margin_pct: marginPct,
      inventory_cost_value_cents: inventoryCostValueCents,
      inventory_retail_value_cents: inventoryRetailValueCents,
      potential_profit_cents: Math.max(0, inventoryRetailValueCents - inventoryCostValueCents),
      purchases_count: Number(purchaseSummary?.count || 0),
      total_purchased_cents: Number(purchaseSummary?.total_purchased_cents || 0),
      supplier_payable_cents: Number(purchaseSummary?.payable_cents || 0),
      monthly: [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)),
      top_profitable: [...byProductProfit.values()].sort((a, b) => b.profit_cents - a.profit_cents).slice(0, 15),
      slow_moving: slowMoving,
    },
  };
}

// ============================================================================
// 5. Separados / Preventas + Ventas al Crédito (Reservas, Abonos y QR)
// ============================================================================
const LAYAWAY_PROVIDERS = new Set(["cash", "yape", "plin", "transfer", "card"]);

const mapProviderToSaleMethod = (prov) => {
  if (prov === "cash") return "cash";
  if (prov === "card") return "terminal";
  return "transfer";
};

function todayLimaIsoDate() {
  return new Date((epoch() - 18000) * 1000).toISOString().slice(0, 10);
}

export function layawayListQuerySpec(companyId = DEFAULT_COMPANY_ID, mc = true, opts = {}) {
  const cid = companyOf(companyId);
  const statusFilter = opts.status && ["active", "completed", "cancelled"].includes(opts.status) ? opts.status : "";
  const locationFilter = opts.locationId ? cleanText(opts.locationId, 80) : "";

  const whereParts = ["a.company_id = ?"];
  const params = [cid];
  if (statusFilter) {
    whereParts.push("a.status = ?");
    params.push(statusFilter);
  }
  if (locationFilter) {
    whereParts.push("a.location_id = ?");
    params.push(locationFilter);
  }
  return {
    sql: `SELECT a.*, ${mc ? "COALESCE(l.display_name, l.name)" : "l.name"} AS location_name,
            o.paid_at AS sale_paid_at, o.total_cents AS sale_total_cents, td.number_formatted AS sale_number_formatted
     FROM layaway_accounts a
     LEFT JOIN locations l ON l.id = a.location_id
     LEFT JOIN orders o ON o.id = a.sale_id
     LEFT JOIN tax_documents td ON td.order_id = a.sale_id
     WHERE ${whereParts.join(" AND ")}
     ORDER BY CASE WHEN a.status = 'active' THEN 0 ELSE 1 END, a.created_at DESC
     LIMIT 250`,
    params,
    optional: true,
  };
}

export function layawayDetailQuerySpecs(rows) {
  if (!rows || !rows.length) return null;
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => "?").join(",");
  return {
    lines: {
      sql: `SELECT * FROM layaway_lines WHERE layaway_id IN (${ph}) ORDER BY id ASC`,
      params: ids,
      optional: true,
    },
    payments: {
      sql: `SELECT * FROM layaway_payments WHERE layaway_id IN (${ph}) ORDER BY created_at ASC`,
      params: ids,
      optional: true,
    },
  };
}

export async function formatLayawaysData(env, rows, lineRows, payRows) {
  if (!rows || !rows.length) {
    return {
      accounts: [],
      summary: {
        active_layaways_count: 0,
        active_credits_count: 0,
        receivable_cents: 0,
        overdue_count: 0,
        reserved_units: 0,
      },
    };
  }
  const linesByAcct = new Map();
  for (const ln of lineRows || []) {
    if (!linesByAcct.has(ln.layaway_id)) linesByAcct.set(ln.layaway_id, []);
    linesByAcct.get(ln.layaway_id).push(ln);
  }
  const paysByAcct = new Map();
  for (const pm of payRows || []) {
    if (!paysByAcct.has(pm.layaway_id)) paysByAcct.set(pm.layaway_id, []);
    paysByAcct.get(pm.layaway_id).push(pm);
  }

  const todayIso = todayLimaIsoDate();
  const salt = env.CREDENTIAL_ENCRYPTION_KEY || "";
  let activeLayawaysCount = 0;
  let activeCreditsCount = 0;
  let receivableCents = 0;
  let overdueCount = 0;
  let reservedUnits = 0;

  const accounts = await Promise.all(rows.map(async (r) => {
    const lns = linesByAcct.get(r.id) || [];
    const pms = paysByAcct.get(r.id) || [];
    const sig = await computeLayawaySigHmac(r.id, r.created_at, r.total_cents, salt);
    const isOverdue = Boolean(r.status === "active" && r.due_date && r.due_date < todayIso);
    const saleVoucherUrl = r.sale_id && r.sale_paid_at
      ? `/comprobante/${encodeURIComponent(r.sale_id)}?sig=${encodeURIComponent(await computeVoucherSigHmac(r.sale_id, r.sale_paid_at, r.sale_total_cents, salt))}`
      : "";
    if (r.status === "active") {
      receivableCents += Number(r.balance_cents || 0);
      if (isOverdue) overdueCount++;
      if (r.kind === "credit") activeCreditsCount++;
      else {
        activeLayawaysCount++;
        reservedUnits += lns.reduce((acc, x) => acc + Number(x.quantity || 0), 0);
      }
    }
    return {
      ...r,
      is_overdue: isOverdue,
      public_sig: sig,
      public_url: `/separado/${encodeURIComponent(r.id)}?sig=${encodeURIComponent(sig)}`,
      voucher_url: saleVoucherUrl,
      lines: lns,
      payments: pms,
    };
  }));

  return {
    accounts,
    summary: {
      active_layaways_count: activeLayawaysCount,
      active_credits_count: activeCreditsCount,
      receivable_cents: receivableCents,
      overdue_count: overdueCount,
      reserved_units: reservedUnits,
    },
  };
}

export async function listLayaways(env, companyId = DEFAULT_COMPANY_ID, opts = {}) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const spec = layawayListQuerySpec(companyId, mc, opts);
  const rows = (await all(db, spec.sql, ...spec.params)) || [];
  const detailSpecs = layawayDetailQuerySpecs(rows);
  if (!detailSpecs) return formatLayawaysData(env, [], [], []);
  const [lineRows, payRows] = await Promise.all([
    all(db, detailSpecs.lines.sql, ...detailSpecs.lines.params),
    all(db, detailSpecs.payments.sql, ...detailSpecs.payments.params),
  ]);
  return formatLayawaysData(env, rows, lineRows, payRows);
}

async function getLayawayById(env, companyId, layawayId) {
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const mc = await hasMultiCompany(db);
  const cid = companyOf(companyId);
  const [row, lns, pms] = await Promise.all([
    first(
      db,
      `SELECT a.*, ${mc ? "COALESCE(l.display_name, l.name)" : "l.name"} AS location_name,
              o.paid_at AS sale_paid_at, o.total_cents AS sale_total_cents, td.number_formatted AS sale_number_formatted
       FROM layaway_accounts a
       LEFT JOIN locations l ON l.id = a.location_id
       LEFT JOIN orders o ON o.id = a.sale_id
       LEFT JOIN tax_documents td ON td.order_id = a.sale_id
       WHERE a.id = ? AND a.company_id = ? LIMIT 1`,
      layawayId,
      cid,
    ),
    all(db, "SELECT * FROM layaway_lines WHERE layaway_id = ? ORDER BY id ASC", layawayId),
    all(db, "SELECT * FROM layaway_payments WHERE layaway_id = ? ORDER BY created_at ASC", layawayId),
  ]);
  if (!row) return null;
  const todayIso = todayLimaIsoDate();
  const salt = env.CREDENTIAL_ENCRYPTION_KEY || "";
  const sig = await computeLayawaySigHmac(row.id, row.created_at, row.total_cents, salt);
  const isOverdue = Boolean(row.status === "active" && row.due_date && row.due_date < todayIso);
  const saleVoucherUrl =
    row.sale_id && row.sale_paid_at
      ? `/comprobante/${encodeURIComponent(row.sale_id)}?sig=${encodeURIComponent(await computeVoucherSigHmac(row.sale_id, row.sale_paid_at, row.sale_total_cents, salt))}`
      : "";
  return {
    ...row,
    is_overdue: isOverdue,
    public_sig: sig,
    public_url: `/separado/${encodeURIComponent(row.id)}?sig=${encodeURIComponent(sig)}`,
    voucher_url: saleVoucherUrl,
    lines: lns || [],
    payments: pms || [],
  };
}

export async function createLayaway(env, user, p = {}) {
  if (!["owner", "cashier", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede registrar separados ni créditos.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const cid = companyOf(user);
  const mc = await hasMultiCompany(db);
  if (mc) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "layaways", "Los Separados, Preventas y Créditos con QR pertenecen al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const kind = p.kind === "credit" ? "credit" : "layaway";
  const locationId = mc
    ? await resolveCompanyLocationId(db, cid, p.location_id)
    : (cleanText(p.location_id, 80) || "location-main");

  const customerName = cleanText(p.customer_name || p.customer, 150);
  if (!customerName) fail(400, "Ingresa el nombre del cliente para registrar el separado o crédito.");
  const customerDocNumber = cleanText(p.customer_doc_number, 20);
  const customerPhone = cleanText(p.customer_phone, 30);
  const customerAddress = cleanText(p.customer_address, 240);
  const docPref = ["01", "03", "NV"].includes(p.doc_preference) ? p.doc_preference : "03";
  let customerDocType = customerDocNumber.length === 11 ? "6" : customerDocNumber ? "1" : "0";
  if (customerDocNumber) {
    if (customerDocNumber.length === 11) {
      const rc = validateRuc(customerDocNumber);
      if (!rc.valid) fail(400, rc.reason);
      customerDocType = "6";
    } else if (customerDocNumber.length === 8) {
      const dc = validateDni(customerDocNumber);
      if (!dc.valid) fail(400, dc.reason);
      customerDocType = "1";
    } else {
      fail(400, "El DNI debe tener 8 dígitos o el RUC 11 dígitos.");
    }
  }
  if (docPref === "01" && customerDocType !== "6") {
    fail(400, "Para emitir Factura en esta operación, ingresa un RUC de 11 dígitos.");
  }

  const rawLines = Array.isArray(p.lines) ? p.lines : Array.isArray(p.items) ? p.items : [];
  if (!rawLines.length || rawLines.length > 50) {
    fail(400, "Agrega al menos una prenda o producto para separar o vender al crédito.");
  }
  const grouped = new Map();
  for (const row of rawLines) {
    const sku = cleanText(row?.sku, 80);
    const qty = posInt(row?.quantity);
    if (!sku || qty <= 0) fail(400, "Cada producto debe tener una cantidad mayor a 0.");
    grouped.set(sku, (grouped.get(sku) || 0) + qty);
  }
  const pairs = [...grouped.entries()];
  const skuPh = pairs.map(() => "?").join(",");

  const [locationRow, prodRows, openCash, countRow] = await Promise.all([
    mc
      ? first(db, "SELECT id, COALESCE(display_name, name) AS name, is_default FROM locations WHERE id=? AND active=1 AND company_id=?", locationId, cid)
      : first(db, "SELECT id, name, is_default FROM locations WHERE id=? AND active=1", locationId),
    all(
      db,
      `SELECT p.sku, p.name, p.size, p.color, p.archived_at, p.company_id,
              i.price_cents, i.reserved AS item_reserved,
              l.on_hand AS loc_on_hand, COALESCE(l.reserved, 0) AS loc_reserved,
              COALESCE((SELECT SUM(s2.reserved) FROM stock_levels s2 WHERE s2.sku = p.sku), 0) AS sum_loc_reserved
       FROM products p
       JOIN items i USING(sku)
       LEFT JOIN stock_levels l ON l.sku = p.sku AND l.location_id = ?
       WHERE p.sku IN (${skuPh})${mc ? " AND p.company_id = ?" : ""}`,
      locationId,
      ...pairs.map(([s]) => s),
      ...(mc ? [cid] : []),
    ),
    cashSession(env, locationId, cid),
    first(db, "SELECT COUNT(*) AS cnt FROM layaway_accounts WHERE company_id = ?", cid),
  ]);
  if (!locationRow) fail(404, "La sede seleccionada no está activa.");

  const prodMap = new Map((prodRows || []).map((r) => [r.sku, r]));
  let totalCents = 0;
  const resolvedLines = [];
  for (const [sku, qty] of pairs) {
    const pr = prodMap.get(sku);
    if (!pr || pr.archived_at) fail(409, `Producto ${sku} no disponible o archivado.`);
    if (pr.loc_on_hand === null || pr.loc_on_hand === undefined) {
      fail(409, `"${pr.name}" no tiene stock contado en ${locationRow.name}.`);
    }
    const legacyRem = Number(locationRow.is_default) === 1
      ? Math.max(0, Number(pr.item_reserved || 0) - Number(pr.sum_loc_reserved || 0))
      : 0;
    const effectiveReserved = Number(pr.loc_reserved || 0) + legacyRem;
    const available = Number(pr.loc_on_hand) - effectiveReserved;
    if (available < qty) {
      fail(409, `Stock insuficiente para "${pr.name}" en ${locationRow.name} (disponibles: ${Math.max(0, available)}, solicitados: ${qty}).`);
    }
    const unitPrice = Number(pr.price_cents || 0);
    const lineTotal = unitPrice * qty;
    totalCents += lineTotal;
    resolvedLines.push({
      sku,
      product_name: pr.name,
      size: pr.size || "",
      color: pr.color || "",
      quantity: qty,
      unit_price_cents: unitPrice,
      line_total_cents: lineTotal,
    });
  }
  if (totalCents <= 0) fail(400, "El total debe ser mayor a S/ 0.00.");

  const initialPaymentCents = p.initial_payment_cents === undefined || p.initial_payment_cents === null
    ? 0
    : moneyInt(p.initial_payment_cents);
  if (initialPaymentCents >= totalCents) {
    fail(400, "Si ya pagan el 100% hoy, cóbralo directo en el botón Cobrar del Punto de venta.");
  }
  const provider = LAYAWAY_PROVIDERS.has(p.payment_provider) ? p.payment_provider : "cash";
  const paymentRef = cleanText(p.payment_reference, 90);
  if (initialPaymentCents > 0 && provider === "cash" && !openCash) {
    fail(400, "Abre primero la caja de esta sede para recibir un adelanto en efectivo.");
  }

  const dueDate = p.due_date ? cleanText(p.due_date, 20) : null;
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    fail(400, "Fecha límite inválida (usa formato AAAA-MM-DD).");
  }

  const now = epoch();
  const seq = Number(countRow?.cnt || 0) + 1;
  const code = `${kind === "credit" ? "CRE" : "SEP"}-${String(seq).padStart(4, "0")}`;
  const layawayId = crypto.randomUUID();
  const balanceCents = totalCents - initialPaymentCents;
  const notes = cleanText(p.notes, 240);

  // Resolve or upsert customer
  let customerId = cleanText(p.customer_id, 80) || null;
  if (!customerId && customerName !== "Cliente general") {
    const existingCust = await first(
      db,
      `SELECT id, phone FROM customers WHERE ${mc ? "company_id = ? AND " : ""}((? <> '' AND doc_number = ?) OR LOWER(name) = LOWER(?)) LIMIT 1`,
      ...(mc ? [cid] : []),
      customerDocNumber,
      customerDocNumber,
      customerName,
    );
    if (existingCust) {
      customerId = existingCust.id;
      if (customerPhone && !existingCust.phone) {
        await db.prepare("UPDATE customers SET phone = ? WHERE id = ?").bind(customerPhone, customerId).run();
      }
    } else if (customerDocNumber || customerPhone) {
      customerId = crypto.randomUUID();
      if (mc) {
        await db.prepare(
          "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at,company_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ).bind(customerId, customerName, customerPhone, "", customerDocType === "6" ? "RUC" : customerDocNumber ? "DNI" : "", customerDocNumber, customerAddress, kind === "credit" ? "Crédito" : "Separado", now, cid).run();
      } else {
        await db.prepare(
          "INSERT INTO customers(id,name,phone,email,doc_type,doc_number,fiscal_address,verified_source,verified_at) VALUES(?,?,?,?,?,?,?,?,?)",
        ).bind(customerId, customerName, customerPhone, "", customerDocType === "6" ? "RUC" : customerDocNumber ? "DNI" : "", customerDocNumber, customerAddress, kind === "credit" ? "Crédito" : "Separado", now).run();
      }
    }
  }

  let linkedSale = null;
  if (kind === "credit") {
    linkedSale = await sale(
      env,
      user,
      {
        request_id: `CRE-${layawayId.replace(/-/g, "").slice(0, 20)}`,
        location_id: locationId,
        items: pairs.map(([sku, quantity]) => ({ sku, quantity })),
        method: initialPaymentCents > 0 ? mapProviderToSaleMethod(provider) : "transfer",
        doc_type: docPref,
        customer: customerName,
        customer_doc_number: customerDocNumber,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        payment_reference: paymentRef || code,
        received_cents: totalCents,
      },
      { skipCashSessionLink: true, allowCreditSettlement: true },
    );
  }

  const statements = [
    db.prepare(
      `INSERT INTO layaway_accounts(id,company_id,location_id,code,kind,status,customer_id,customer_name,customer_doc_type,customer_doc_number,customer_phone,total_cents,paid_cents,balance_cents,due_date,doc_preference,sale_id,notes,created_by,created_at,updated_at)
       VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).bind(
      layawayId,
      cid,
      locationId,
      code,
      kind,
      customerId,
      customerName,
      customerDocType,
      customerDocNumber,
      customerPhone,
      totalCents,
      initialPaymentCents,
      balanceCents,
      dueDate,
      docPref,
      linkedSale?.id || null,
      notes,
      user.email,
      now,
      now,
    ),
  ];

  for (const ln of resolvedLines) {
    statements.push(
      db.prepare(
        "INSERT INTO layaway_lines(layaway_id,company_id,sku,product_name,size,color,quantity,unit_price_cents,line_total_cents) VALUES(?,?,?,?,?,?,?,?,?)",
      ).bind(layawayId, cid, ln.sku, ln.product_name, ln.size, ln.color, ln.quantity, ln.unit_price_cents, ln.line_total_cents),
    );
    if (kind === "layaway") {
      statements.push(
        db.prepare(
          "UPDATE stock_levels SET reserved = COALESCE(reserved, 0) + ?, updated_at = ? WHERE sku = ? AND location_id = ?",
        ).bind(ln.quantity, now, ln.sku, locationId),
        db.prepare(
          "UPDATE items SET reserved = reserved + ? WHERE sku = ?",
        ).bind(ln.quantity, ln.sku),
      );
    }
  }

  if (initialPaymentCents > 0) {
    const payId = crypto.randomUUID();
    statements.push(
      db.prepare(
        "INSERT INTO layaway_payments(id,layaway_id,company_id,location_id,session_id,amount_cents,provider,reference,note,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(payId, layawayId, cid, locationId, provider === "cash" && openCash ? openCash.id : null, initialPaymentCents, provider, paymentRef, "Adelanto inicial", user.email, now),
    );
    if (provider === "cash" && openCash) {
      statements.push(
        db.prepare(
          "INSERT INTO cash_movements(id,session_id,amount_cents,note,created_at) VALUES(?,?,?,?,?)",
        ).bind(crypto.randomUUID(), openCash.id, initialPaymentCents, `Adelanto ${code} · ${customerName}`, now),
      );
    }
  }

  const layawayChecks = kind === "layaway"
    ? resolvedLines.map(() => "EXISTS(SELECT 1 FROM stock_levels WHERE sku=? AND location_id=? AND on_hand IS NOT NULL AND on_hand - COALESCE(reserved, 0) >= ?)")
    : [];
  const layawayCheckParams = kind === "layaway"
    ? resolvedLines.flatMap((ln) => [ln.sku, locationId, ln.quantity])
    : [];

  await mutate(
    env,
    user,
    `layaway.${kind}.create`,
    "layaway",
    layawayId,
    null,
    { code, kind, total_cents: totalCents, paid_cents: initialPaymentCents, balance_cents: balanceCents },
    statements,
    layawayChecks.length ? layawayChecks.join(" AND ") : "1",
    layawayCheckParams,
  );

  const created = await getLayawayById(env, cid, layawayId);
  return {
    message:
      kind === "credit"
        ? `Venta al crédito ${code} registrada (Saldo: S/ ${(balanceCents / 100).toFixed(2)})`
        : `Separado ${code} registrado · Stock apartado en ${locationRow.name}`,
    account: created,
    sale: linkedSale,
  };
}

export async function payLayawayInstallment(env, user, p = {}) {
  if (!["owner", "cashier", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede registrar abonos.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const cid = companyOf(user);
  if (await hasMultiCompany(db)) {
    assertFeatureUnlocked(await getCompanySubscription(env, cid), "layaways", "Los Separados, Preventas y Créditos con QR pertenecen al Plan Negocio (S/ 119.90/mes) o superior.");
  }
  const layawayId = cleanText(p.layaway_id, 80);
  if (!layawayId) fail(400, "Identificador de separado o crédito requerido.");

  const account = await first(
    db,
    "SELECT * FROM layaway_accounts WHERE id = ? AND company_id = ? LIMIT 1",
    layawayId,
    cid,
  );
  if (!account) fail(404, "Cuenta no encontrada.");
  if (account.status !== "active") fail(409, "Esta cuenta ya fue liquidada o anulada.");

  const amountCents = moneyInt(p.amount_cents);
  if (amountCents <= 0) fail(400, "El abono debe ser mayor a S/ 0.00.");
  if (amountCents > account.balance_cents) {
    fail(400, `El abono supera el saldo pendiente de S/ ${(account.balance_cents / 100).toFixed(2)}.`);
  }

  const provider = LAYAWAY_PROVIDERS.has(p.provider) ? p.provider : "cash";
  const paymentRef = cleanText(p.reference, 90);
  const note = cleanText(p.note, 200);
  const docType = ["01", "03", "NV"].includes(p.doc_type) ? p.doc_type : (account.doc_preference || "03");

  const openCash = provider === "cash" ? await cashSession(env, account.location_id, cid) : null;
  if (provider === "cash" && !openCash) {
    fail(400, "Abre primero la caja de esta sede para registrar un abono en efectivo.");
  }

  const now = epoch();
  const newPaid = Number(account.paid_cents) + amountCents;
  const newBalance = Number(account.balance_cents) - amountCents;
  const isCompleted = newBalance === 0;

  let settledSale = null;
  if (isCompleted && account.kind === "layaway" && !account.sale_id) {
    const lnRows = await all(db, "SELECT sku, quantity FROM layaway_lines WHERE layaway_id = ?", account.id);
    if (lnRows && lnRows.length) {
      settledSale = await sale(
        env,
        user,
        {
          request_id: `LAY-${account.id.replace(/-/g, "").slice(0, 20)}`,
          location_id: account.location_id,
          items: lnRows.map((l) => ({ sku: l.sku, quantity: l.quantity })),
          method: mapProviderToSaleMethod(provider),
          doc_type: docType,
          customer: account.customer_name,
          customer_doc_number: account.customer_doc_number || "",
          customer_phone: account.customer_phone || "",
          payment_reference: paymentRef || account.code,
          received_cents: account.total_cents,
        },
        { consumeReserved: true, skipCashSessionLink: true, allowCreditSettlement: true },
      );
    }
  }

  const statements = [
    db.prepare(
      "INSERT INTO layaway_payments(id,layaway_id,company_id,location_id,session_id,amount_cents,provider,reference,note,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    ).bind(
      crypto.randomUUID(),
      account.id,
      cid,
      account.location_id,
      provider === "cash" && openCash ? openCash.id : null,
      amountCents,
      provider,
      paymentRef,
      note || (isCompleted ? "Liquidación final" : "Abono parcial"),
      user.email,
      now,
    ),
    db.prepare(
      "UPDATE layaway_accounts SET paid_cents = ?, balance_cents = ?, status = ?, completed_at = ?, sale_id = COALESCE(sale_id, ?), updated_at = ? WHERE id = ?",
    ).bind(
      newPaid,
      newBalance,
      isCompleted ? "completed" : "active",
      isCompleted ? now : null,
      settledSale?.id || null,
      now,
      account.id,
    ),
  ];

  if (provider === "cash" && openCash) {
    statements.push(
      db.prepare(
        "INSERT INTO cash_movements(id,session_id,amount_cents,note,created_at) VALUES(?,?,?,?,?)",
      ).bind(
        crypto.randomUUID(),
        openCash.id,
        amountCents,
        `${isCompleted ? "Liquidación" : "Abono"} ${account.code} · ${account.customer_name}`,
        now,
      ),
    );
  }

  await mutate(
    env,
    user,
    "layaway.payment",
    "layaway",
    account.id,
    { paid_cents: account.paid_cents, balance_cents: account.balance_cents, status: account.status },
    { paid_cents: newPaid, balance_cents: newBalance, status: isCompleted ? "completed" : "active", sale_id: settledSale?.id || account.sale_id },
    statements,
    "EXISTS(SELECT 1 FROM layaway_accounts WHERE id=? AND company_id=? AND status='active' AND balance_cents=?)",
    [account.id, cid, account.balance_cents],
  );

  const updated = await getLayawayById(env, cid, account.id);
  return {
    message: isCompleted
      ? settledSale
        ? `Cuenta ${account.code} liquidada · Comprobante ${settledSale.number_formatted || "emitido"}`
        : `Cuenta ${account.code} liquidada al 100%`
      : `Abono de S/ ${(amountCents / 100).toFixed(2)} registrado (Saldo restante: S/ ${(newBalance / 100).toFixed(2)})`,
    account: updated,
    sale: settledSale,
  };
}

export async function cancelLayaway(env, user, p = {}) {
  if (!["owner", "cashier", "support"].includes(user.role)) {
    fail(403, "Tu rol no puede anular separados ni cuentas.");
  }
  const db = env.XILIANA_DB;
  await ensureRetailSchema(db);
  const cid = companyOf(user);
  const layawayId = cleanText(p.layaway_id, 80);
  if (!layawayId) fail(400, "Identificador de cuenta requerido.");
  const reason = cleanText(p.reason || "Plazo vencido / liberación de prenda", 200);

  const account = await first(
    db,
    "SELECT * FROM layaway_accounts WHERE id = ? AND company_id = ? LIMIT 1",
    layawayId,
    cid,
  );
  if (!account) fail(404, "Cuenta no encontrada.");
  if (account.status !== "active") fail(409, "Solo se pueden anular separados o cuentas activas.");

  const lines = await all(db, "SELECT sku, quantity FROM layaway_lines WHERE layaway_id = ?", account.id);
  const refundCash = Boolean(p.refund_cash && Number(account.paid_cents || 0) > 0);
  const openCash = refundCash ? await cashSession(env, account.location_id, cid) : null;
  if (refundCash && !openCash) {
    fail(400, "Abre primero la caja de esta sede para registrar la devolución de efectivo.");
  }

  const now = epoch();
  const statements = [
    db.prepare(
      "UPDATE layaway_accounts SET status = 'cancelled', cancelled_at = ?, cancel_reason = ?, updated_at = ? WHERE id = ?",
    ).bind(now, reason, now, account.id),
  ];

  if (account.kind === "layaway") {
    for (const ln of lines || []) {
      statements.push(
        db.prepare(
          "UPDATE stock_levels SET reserved = MAX(0, COALESCE(reserved, 0) - ?), updated_at = ? WHERE sku = ? AND location_id = ?",
        ).bind(ln.quantity, now, ln.sku, account.location_id),
        db.prepare(
          "UPDATE items SET reserved = MAX(0, reserved - ?) WHERE sku = ?",
        ).bind(ln.quantity, ln.sku),
      );
    }
  }

  if (refundCash && openCash) {
    statements.push(
      db.prepare(
        "INSERT INTO cash_movements(id,session_id,amount_cents,note,created_at) VALUES(?,?,?,?,?)",
      ).bind(
        crypto.randomUUID(),
        openCash.id,
        -Number(account.paid_cents || 0),
        `Devolución por anulación ${account.code} · ${account.customer_name}`,
        now,
      ),
    );
  }

  await mutate(
    env,
    user,
    "layaway.cancel",
    "layaway",
    account.id,
    { status: account.status },
    { status: "cancelled", cancel_reason: reason, refund_cash: refundCash },
    statements,
    "EXISTS(SELECT 1 FROM layaway_accounts WHERE id=? AND company_id=? AND status='active')",
    [account.id, cid],
  );

  const updated = await getLayawayById(env, cid, account.id);
  return {
    message:
      account.kind === "layaway"
        ? `Separado ${account.code} anulado · Stock liberado nuevamente para venta y web`
        : `Cuenta al crédito ${account.code} cerrada (${reason})`,
    account: updated,
  };
}
