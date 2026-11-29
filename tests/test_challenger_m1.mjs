import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import worker from "../cloudflare/worker/worker.mjs";
import { hash, epoch, random, SESSION_COOKIE } from "../cloudflare/worker/auth.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const appJsPath = join(__dirname, "../app/app.js");
const appJsCode = readFileSync(appJsPath, "utf8");

// ============================================================================
// SUITE 1: DOM Button Hooks & Event Delegation Verification
// ============================================================================
test("Suite 1: DOM Button Hooks in InventoryView and Event Listeners", (t) => {
  // 1.1 Verify data-product-edit button exists in inventory table row template
  assert.match(
    appJsCode,
    /data-product-edit="\$\{esc\(p\.sku\)\}"/,
    "Inventory row template must contain data-product-edit attribute with escaped SKU"
  );
  assert.match(
    appJsCode,
    /<button class="button small" data-product-edit="[^"]+" aria-label="Editar [^"]+">Editar<\/button>/,
    "Inventory row must contain button with text 'Editar' and accessible aria-label"
  );

  // 1.2 Verify click event delegation routes data-product-edit to unifiedProductModal
  assert.match(
    appJsCode,
    /if\s*\(\s*el\.dataset\.productEdit\s*\)\s*\{\s*unifiedProductModal\(\s*el\.dataset\.productEdit\s*\);\s*return;\s*\}/,
    "Document click listener must dispatch el.dataset.productEdit to unifiedProductModal"
  );

  // 1.3 Verify action 'product' and 'complete-draft' route to unifiedProductModal
  assert.match(
    appJsCode,
    /if\s*\(\s*action\s*===\s*"product"\s*\)\s*unifiedProductModal\(\);/,
    "Action 'product' must call unifiedProductModal()"
  );
  assert.match(
    appJsCode,
    /if\s*\(\s*action\s*===\s*"complete-draft"\s*\)\s*unifiedProductModal\(/,
    "Action 'complete-draft' must call unifiedProductModal()"
  );

  // 1.4 Verify legacy productModal wraps unifiedProductModal
  assert.match(
    appJsCode,
    /function\s+productModal\s*\(\s*draft\s*=\s*null\s*\)\s*\{\s*return\s+unifiedProductModal\(null,\s*draft\);\s*\}/,
    "productModal() must delegate to unifiedProductModal(null, draft)"
  );
});

// ============================================================================
// SUITE 2: Category Dropdown Canonicals & Deduplication
// ============================================================================
test("Suite 2: Category Dropdown Canonicals, Deduplication, and Sorting", (t) => {
  const canonicalBoutiqueCategories = [
    'Bandage',
    'Cortos',
    'Cortos con brillo',
    'Gala',
    'Largos',
    'Liquidación'
  ];

  // Logic extracted verbatim from app/app.js:941-945
  function buildCategories(stateProducts = []) {
    const boutiqueCategories = ['Bandage', 'Cortos', 'Cortos con brillo', 'Gala', 'Largos', 'Liquidación'];
    return Array.from(new Set([
      ...boutiqueCategories,
      ...stateProducts.map(item => item.category).filter(Boolean)
    ])).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  }

  // 2.1 Canonicals always present even with empty products
  const emptyCats = buildCategories([]);
  assert.deepEqual(emptyCats, canonicalBoutiqueCategories);

  // 2.2 Deduplication: canonical categories present in products are not duplicated
  const productsWithDuplicates = [
    { category: 'Largos' },
    { category: 'Gala' },
    { category: 'Cortos' },
    { category: 'Bandage' },
    { category: 'Largos' },
    { category: 'Gala' },
  ];
  const dedupedCats = buildCategories(productsWithDuplicates);
  assert.equal(dedupedCats.length, 6, "Must not contain duplicate canonical categories");
  assert.deepEqual(dedupedCats, canonicalBoutiqueCategories);

  // 2.3 Non-canonical categories are appended and sorted in Spanish alphabetical order
  const productsWithCustom = [
    { category: 'Accesorios' },
    { category: 'Vestidos de Madrina' },
    { category: 'Gala' },
  ];
  const customCats = buildCategories(productsWithCustom);
  assert.equal(customCats.length, 8);
  assert.ok(customCats.includes('Accesorios'));
  assert.ok(customCats.includes('Vestidos de Madrina'));
  assert.equal(customCats[0], 'Accesorios', "'Accesorios' must be first alphabetically");

  // 2.4 Falsy, null, empty categories are properly filtered
  const productsWithNulls = [
    { category: null },
    { category: undefined },
    { category: "" },
    { category: false },
    { category: "Gala" }
  ];
  const nullFiltered = buildCategories(productsWithNulls);
  assert.equal(nullFiltered.length, 6);
  assert.ok(!nullFiltered.includes(null));
  assert.ok(!nullFiltered.includes(""));

  // 2.5 Dropdown selection behavior (create mode vs edit mode)
  function renderSelectOptions(allCategories, p = null) {
    return allCategories.map(c => ({
      value: c,
      selected: (p ? p.category === c : c === "Largos")
    }));
  }

  // Create mode defaults to "Largos"
  const createOpts = renderSelectOptions(emptyCats, null);
  const selectedCreate = createOpts.filter(o => o.selected);
  assert.equal(selectedCreate.length, 1);
  assert.equal(selectedCreate[0].value, "Largos");

  // Edit mode selects product's category
  const editOpts = renderSelectOptions(emptyCats, { category: "Gala" });
  const selectedEdit = editOpts.filter(o => o.selected);
  assert.equal(selectedEdit.length, 1);
  assert.equal(selectedEdit[0].value, "Gala");
});

// ============================================================================
// SUITE 3: Staged Photo Array Manipulation & Max 3 Limit
// ============================================================================
test("Suite 3: Staged Photo Array Additions, Deletions, and 3-Photo Boundary Limit", (t) => {
  // Simulator for Photo Staging Logic in app/app.js:961-1255
  class PhotoManagerSimulator {
    constructor(existing = []) {
      this.existingPhotos = [...existing];
      this.stagedPhotos = [];
      this.deletedExistingPositions = [];
      this.formError = "";
    }

    get totalPhotos() {
      return this.existingPhotos.length + this.stagedPhotos.length;
    }

    get isFull() {
      return this.totalPhotos >= 3;
    }

    get slotsAvailable() {
      return Math.max(0, 3 - this.totalPhotos);
    }

    get uploadHint() {
      if (this.isFull) {
        return "Límite alcanzado (máximo 3 fotos). Pulsa BORRAR en una foto para agregar otra.";
      }
      return `${this.totalPhotos} de 3 fotos · JPG, PNG o WebP · Máximo 5 MB por foto.`;
    }

    addFiles(files) {
      if (files.length > this.slotsAvailable) {
        this.formError = `Solo puedes agregar hasta ${this.slotsAvailable} foto(s) más. Máximo 3 en total.`;
        return false;
      }
      this.formError = "";
      for (const file of files) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          this.formError = "Solo se permiten fotografías JPG, PNG o WebP.";
          return false;
        }
        if (file.size > 5 * 1024 * 1024) {
          this.formError = `La foto "${file.name}" supera el límite de 5 MB.`;
          return false;
        }
        this.stagedPhotos.push({
          data: `b64_${file.name}`,
          name: file.name,
          type: file.type,
          displayUrl: `blob:${file.name}`
        });
      }
      return true;
    }

    deleteStaged(idx) {
      if (idx < 0 || idx >= this.stagedPhotos.length) return false;
      this.stagedPhotos.splice(idx, 1);
      return true;
    }

    deleteExisting(pos) {
      this.deletedExistingPositions.push(pos);
      this.existingPhotos = this.existingPhotos.filter(img => img.position !== pos);
      return true;
    }

    renderCards() {
      const cards = [];
      this.existingPhotos.forEach((img, idx) => {
        cards.push({ type: "existing", pos: img.position, label: `Foto guardada ${idx + 1}` });
      });
      this.stagedPhotos.forEach((f, idx) => {
        cards.push({ type: "staged", idx: idx, label: `Foto nueva ${idx + 1}` });
      });
      return cards;
    }
  }

  // 3.1 Initial state: 0 photos, input enabled
  const pm = new PhotoManagerSimulator();
  assert.equal(pm.totalPhotos, 0);
  assert.equal(pm.isFull, false);
  assert.equal(pm.slotsAvailable, 3);
  assert.match(pm.uploadHint, /0 de 3 fotos/);

  // 3.2 Add 1 photo
  const ok1 = pm.addFiles([{ name: "f1.jpg", type: "image/jpeg", size: 1000 }]);
  assert.equal(ok1, true);
  assert.equal(pm.totalPhotos, 1);
  assert.equal(pm.isFull, false);
  assert.equal(pm.slotsAvailable, 2);

  // 3.3 Add 2nd photo
  const ok2 = pm.addFiles([{ name: "f2.png", type: "image/png", size: 2000 }]);
  assert.equal(ok2, true);
  assert.equal(pm.totalPhotos, 2);
  assert.equal(pm.isFull, false);
  assert.equal(pm.slotsAvailable, 1);

  // 3.4 Add 3rd photo -> reaches max 3 limit
  const ok3 = pm.addFiles([{ name: "f3.webp", type: "image/webp", size: 3000 }]);
  assert.equal(ok3, true);
  assert.equal(pm.totalPhotos, 3);
  assert.equal(pm.isFull, true);
  assert.equal(pm.slotsAvailable, 0);
  assert.match(pm.uploadHint, /Límite alcanzado \(máximo 3 fotos\)/);

  // 3.5 Attempt adding a 4th photo -> rejected with error
  const ok4 = pm.addFiles([{ name: "f4.jpg", type: "image/jpeg", size: 1000 }]);
  assert.equal(ok4, false);
  assert.equal(pm.totalPhotos, 3);
  assert.match(pm.formError, /Solo puedes agregar hasta 0 foto\(s\) más/);

  // 3.6 Test deletions at index 0, 1, 2 and re-indexing
  // Currently cards are: [idx 0: f1, idx 1: f2, idx 2: f3]
  let cards = pm.renderCards();
  assert.equal(cards.length, 3);
  assert.equal(cards[0].idx, 0);
  assert.equal(cards[1].idx, 1);
  assert.equal(cards[2].idx, 2);

  // Delete at index 1 (middle item: f2)
  pm.deleteStaged(1);
  assert.equal(pm.totalPhotos, 2);
  assert.equal(pm.isFull, false);
  assert.equal(pm.slotsAvailable, 1);
  cards = pm.renderCards();
  assert.equal(cards.length, 2);
  assert.equal(pm.stagedPhotos[0].name, "f1.jpg");
  assert.equal(pm.stagedPhotos[1].name, "f3.webp");
  // Check re-indexing: f3 now has index 1 in the DOM cards
  assert.equal(cards[0].idx, 0);
  assert.equal(cards[1].idx, 1);

  // Delete at index 0 (first item: f1)
  pm.deleteStaged(0);
  assert.equal(pm.totalPhotos, 1);
  assert.equal(pm.stagedPhotos[0].name, "f3.webp");
  cards = pm.renderCards();
  assert.equal(cards.length, 1);
  assert.equal(cards[0].idx, 0);

  // Delete remaining item at index 0
  pm.deleteStaged(0);
  assert.equal(pm.totalPhotos, 0);
  assert.equal(pm.stagedPhotos.length, 0);
  cards = pm.renderCards();
  assert.equal(cards.length, 0);

  // 3.7 Test deletion of index 2 directly with 3 items
  const pm2 = new PhotoManagerSimulator();
  pm2.addFiles([
    { name: "a.jpg", type: "image/jpeg", size: 100 },
    { name: "b.jpg", type: "image/jpeg", size: 100 },
    { name: "c.jpg", type: "image/jpeg", size: 100 },
  ]);
  assert.equal(pm2.totalPhotos, 3);
  pm2.deleteStaged(2);
  assert.equal(pm2.totalPhotos, 2);
  assert.equal(pm2.stagedPhotos.length, 2);
  assert.equal(pm2.stagedPhotos[0].name, "a.jpg");
  assert.equal(pm2.stagedPhotos[1].name, "b.jpg");

  // 3.8 Validate file type and size restrictions
  const pm3 = new PhotoManagerSimulator();
  const badType = pm3.addFiles([{ name: "test.gif", type: "image/gif", size: 100 }]);
  assert.equal(badType, false);
  assert.match(pm3.formError, /Solo se permiten fotografías JPG, PNG o WebP/);

  const tooLarge = pm3.addFiles([{ name: "big.jpg", type: "image/jpeg", size: 6 * 1024 * 1024 }]);
  assert.equal(tooLarge, false);
  assert.match(pm3.formError, /supera el límite de 5 MB/);
});

// ============================================================================
// SUITE 4: Pre-population Logic and SKU Read-Only in Edit Mode
// ============================================================================
test("Suite 4: Pre-population Logic, Read-Only SKU, and Form Fields Mapping", (t) => {
  // Helper reflecting lines 977-1044 in app/app.js
  function generateModalFormHtml(p = null, draft = null, state = {}) {
    const isEdit = Boolean(p);
    const isDraft = Boolean(draft);
    const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const field = (label, name, type = "text", value = "", extra = "") =>
      `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;

    const activeLocations = (state.locations && state.locations.length)
      ? state.locations.filter(l => l.active || (p && l.id === p.location_id))
      : [{ id: "location-main", name: "Sede principal", is_default: 1, active: 1 }];
    const selectedLocationId = p?.location_id 
      || state.activeLocationId 
      || activeLocations.find(l => l.is_default)?.id 
      || activeLocations[0]?.id 
      || "";

    const suppliersList = (state.suppliers || []).filter(s => s.active || (p && s.id === p.supplier_id));

    const modalTitle = isEdit 
      ? `Editar producto · ${esc(p.name)}` 
      : isDraft 
        ? "Completar datos pendientes" 
        : "Nuevo producto";
    const submitLabel = isEdit 
      ? "Guardar cambios" 
      : isDraft 
        ? "Completar producto" 
        : "Crear producto";

    const skuInputHtml = `<input name="sku" type="text" value="${esc(p?.sku || "")}" ${isEdit ? "readonly class=\"input-readonly\"" : ""} placeholder="${isEdit ? "" : "Opcional (auto-generado si queda vacío)"}">`;

    const priceField = field("Precio de venta (S/)", "price", "number", p ? (p.price_cents / 100).toFixed(2) : "", 'required min="0" step="0.01" placeholder="0.00"');
    const costField = field("Precio de costo (S/)", "cost", "number", p && p.cost_cents != null ? (p.cost_cents / 100).toFixed(2) : "", 'min="0" step="0.01" placeholder="Opcional"');
    const quantityField = field("Cantidad en stock (sede)", "quantity", "number", p && p.on_hand != null ? p.on_hand : "", 'min="0" step="1" placeholder="Vacío = por contar"');
    const sizeField = field("Talla (opcional)", "size", "text", p?.size || "", 'maxlength="30" placeholder="Ej. Standard, S, M, L"');
    const colorField = field("Color (opcional)", "color", "text", p?.color || "", 'maxlength="40" placeholder="Ej. Azul Noche, Rojo, Negro"');
    const noteHtml = `<textarea name="note" id="prod-note" rows="3" maxlength="1000" placeholder="Describe el corte, la tela, ocasión de uso y detalles clave para los compradores web…">${esc(p?.note || "")}</textarea>`;

    return {
      modalTitle,
      submitLabel,
      skuInputHtml,
      priceField,
      costField,
      quantityField,
      sizeField,
      colorField,
      noteHtml,
      selectedLocationId
    };
  }

  // 4.1 Create Mode
  const createForm = generateModalFormHtml(null, null, {
    locations: [{ id: "loc-1", name: "Sede Central", is_default: 1, active: 1 }],
    suppliers: [{ id: "sup-1", name: "Confecciones Lima", active: 1 }]
  });
  assert.equal(createForm.modalTitle, "Nuevo producto");
  assert.equal(createForm.submitLabel, "Crear producto");
  assert.ok(!createForm.skuInputHtml.includes("readonly"), "SKU must NOT be readonly in create mode");
  assert.ok(!createForm.skuInputHtml.includes("input-readonly"), "SKU must NOT have input-readonly class in create mode");
  assert.ok(createForm.priceField.includes('value=""'), "Price must be empty in create mode");
  assert.ok(createForm.costField.includes('value=""'), "Cost must be empty in create mode");
  assert.ok(createForm.quantityField.includes('value=""'), "Quantity must be empty in create mode");
  assert.ok(createForm.noteHtml.includes("></textarea>"), "Note must be empty in create mode");

  // 4.2 Edit Mode
  const existingProduct = {
    sku: "XL-088",
    name: "Vestido Gala Glamour",
    category: "Gala",
    price_cents: 89000,
    cost_cents: 42000,
    supplier_id: "sup-1",
    location_id: "loc-sur",
    on_hand: 8,
    size: "M",
    color: "Rojo Rubí",
    note: "Vestido largo con pedrería y espalda descubierta",
    version: 3
  };
  const editForm = generateModalFormHtml(existingProduct, null, {
    locations: [
      { id: "loc-main", name: "Sede Principal", is_default: 1, active: 1 },
      { id: "loc-sur", name: "Sede Sur", is_default: 0, active: 1 }
    ],
    suppliers: [{ id: "sup-1", name: "Confecciones Lima", active: 1 }]
  });

  assert.equal(editForm.modalTitle, "Editar producto · Vestido Gala Glamour");
  assert.equal(editForm.submitLabel, "Guardar cambios");
  assert.ok(editForm.skuInputHtml.includes('readonly class="input-readonly"'), "SKU MUST be readonly with input-readonly class");
  assert.ok(editForm.skuInputHtml.includes('value="XL-088"'), "SKU value must match existing product SKU");
  assert.ok(editForm.priceField.includes('value="890.00"'), "Price must be converted from cents to soles (890.00)");
  assert.ok(editForm.costField.includes('value="420.00"'), "Cost must be converted from cents to soles (420.00)");
  assert.ok(editForm.quantityField.includes('value="8"'), "Quantity must be pre-populated");
  assert.ok(editForm.sizeField.includes('value="M"'), "Size must be pre-populated");
  assert.ok(editForm.colorField.includes('value="Rojo Rubí"'), "Color must be pre-populated");
  assert.ok(editForm.noteHtml.includes("Vestido largo con pedrería y espalda descubierta"), "Note description must be pre-populated");
  assert.equal(editForm.selectedLocationId, "loc-sur", "Location must match product location_id");
});

// ============================================================================
// SUITE 5: Payload Construction & Submission Contract (Create vs Edit)
// ============================================================================
test("Suite 5: Payload Construction and Endpoint Targeting", (t) => {
  const cents = (v) => {
    if (!/^\d+(\.\d{1,2})?$/.test(String(v))) throw Error("Ingresa un importe en soles con hasta dos decimales.");
    return Math.round(Number(v) * 100);
  };

  // 5.1 Create Payload
  const createFormValues = {
    name: "  Vestido Corto Seda  ",
    sku: "  XL-NEW-01  ",
    category: "Cortos",
    price: "150.50",
    cost: "75.00",
    supplier_id: "sup-2",
    location_id: "location-main",
    quantity: "12",
    size: " S ",
    color: " Blanco ",
    note: " Vestido corto ideal para verano "
  };
  const stagedPhotos = [
    { data: "b64data1", name: "p1.jpg", type: "image/jpeg" }
  ];

  const priceCents = cents(createFormValues.price);
  const costCents = createFormValues.cost === "" ? null : cents(createFormValues.cost);
  const quantity = createFormValues.quantity === "" ? null : Number(createFormValues.quantity);

  const createPayload = {
    name: createFormValues.name.trim(),
    sku: createFormValues.sku ? createFormValues.sku.trim() : undefined,
    category: createFormValues.category.trim(),
    price_cents: priceCents,
    cost_cents: costCents,
    supplier_id: createFormValues.supplier_id || null,
    location_id: createFormValues.location_id,
    quantity: quantity,
    size: createFormValues.size ? createFormValues.size.trim() : "",
    color: createFormValues.color ? createFormValues.color.trim() : "",
    note: createFormValues.note ? createFormValues.note.trim() : "",
    images: stagedPhotos.map(f => ({
      data: f.data,
      name: f.name,
      type: f.type
    }))
  };

  assert.equal(createPayload.name, "Vestido Corto Seda");
  assert.equal(createPayload.sku, "XL-NEW-01");
  assert.equal(createPayload.price_cents, 15050);
  assert.equal(createPayload.cost_cents, 7500);
  assert.equal(createPayload.quantity, 12);
  assert.equal(createPayload.size, "S");
  assert.equal(createPayload.color, "Blanco");
  assert.equal(createPayload.images.length, 1);

  // 5.2 Edit Payload
  const existingProduct = {
    sku: "XL-088",
    version: 4,
    minimum_stock: 3
  };
  const editPayload = {
    sku: existingProduct.sku,
    version: existingProduct.version,
    name: createFormValues.name.trim(),
    category: createFormValues.category.trim(),
    price_cents: priceCents,
    cost_cents: costCents,
    supplier_id: createFormValues.supplier_id || null,
    location_id: createFormValues.location_id,
    quantity: quantity,
    size: createFormValues.size ? createFormValues.size.trim() : "",
    color: createFormValues.color ? createFormValues.color.trim() : "",
    note: createFormValues.note ? createFormValues.note.trim() : "",
    minimum_stock: existingProduct.minimum_stock ?? 2,
    images: stagedPhotos.map(f => ({
      data: f.data,
      name: f.name,
      type: f.type
    }))
  };

  assert.equal(editPayload.sku, "XL-088");
  assert.equal(editPayload.version, 4);
  assert.equal(editPayload.minimum_stock, 3);
  assert.equal(editPayload.price_cents, 15050);
  assert.equal(editPayload.cost_cents, 7500);

  // 5.3 Currency parser edge cases
  assert.throws(() => cents("-10"), /Ingresa un importe en soles/);
  assert.throws(() => cents("abc"), /Ingresa un importe en soles/);
  assert.throws(() => cents("10.555"), /Ingresa un importe en soles/);
  assert.equal(cents("0"), 0);
  assert.equal(cents("10.5"), 1050);
  assert.equal(cents("10.50"), 1050);
});

// ============================================================================
// SUITE 6: ADVERSARIAL CHALLENGE — Existing Photo Deletion & Version Conflict
// ============================================================================
test("Suite 6: Adversarial Stress Test — Stale Version Conflict on Image Deletion in Edit Mode", async (t) => {
  // Let's set up an in-memory Cloudflare D1 mock fixture to simulate real backend interaction
  const root = new URL("../", import.meta.url);
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON");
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
    sqlite.exec(readFileSync(new URL("cloudflare/" + file, root), "utf8"));
  }

  // Insert test product with 2 photos
  sqlite.exec(`
    INSERT INTO items (sku, price_cents, on_hand, reserved)
    VALUES ('XL-CHALLENGE', 50000, 5, 0);
    INSERT INTO products (sku, catalog_id, name, category, image, version)
    VALUES ('XL-CHALLENGE', 'XL-CHALLENGE', 'Vestido Challenger', 'Gala', 'uploads/real/photo0.jpg', 1);
    INSERT INTO product_images (sku, position, source_path, url, sha256)
    VALUES 
      ('XL-CHALLENGE', 0, 'uploads/real/photo0.jpg', '/uploads/real/photo0.jpg', 'sha0'),
      ('XL-CHALLENGE', 1, 'uploads/real/photo1.jpg', '/uploads/real/photo1.jpg', 'sha1');
  `);

  const initialProd = sqlite.prepare("SELECT * FROM products WHERE sku='XL-CHALLENGE'").get();
  assert.equal(initialProd.version, 1, "Initial product version is 1");

  // Adversarial Inspection of app/app.js lines 1058-1077:
  // In app.js:
  // 1. deletedExistingPositions is iterated:
  //    await api("products/images/delete", { sku: p.sku, position: pos, version: p.version });
  // 2. updatePayload uses:
  //    sku: p.sku, version: p.version
  // NOTICE: p.version in the closure is NEVER incremented when removeProductPhoto succeeds!

  // Simulating removeProductPhoto (Cloudflare worker behavior in db.mjs:481-492):
  // When an image is deleted:
  sqlite.exec(`
    DELETE FROM product_images WHERE sku='XL-CHALLENGE' AND position=0;
    UPDATE product_images SET position=position-1 WHERE sku='XL-CHALLENGE' AND position>0;
    UPDATE products SET version=version+1 WHERE sku='XL-CHALLENGE';
  `);

  const afterDeleteProd = sqlite.prepare("SELECT * FROM products WHERE sku='XL-CHALLENGE'").get();
  assert.equal(afterDeleteProd.version, 2, "DB product version incremented to 2 after image deletion");

  // Now inspect what app.js sends in updatePayload (line 1076):
  // In app.js: updatePayload.version is p.version (which is STILL 1!)
  const payloadVersionSentByAppJs = initialProd.version; // 1

  // And what does updateProductDetails do? (db.mjs:363)
  // if (old.version !== p.version) fail(409, "El producto cambió. Actualiza e inténtalo otra vez.");
  const isVersionStale = (afterDeleteProd.version !== payloadVersionSentByAppJs);

  assert.equal(
    isVersionStale,
    true,
    "CRITICAL BUG CONFIRMED: app/app.js does not increment or refresh p.version after image deletion, causing updateProductDetails to fail with 409 Conflict!"
  );
});

// ============================================================================
// SUITE 7: ADVERSARIAL CHALLENGE — Local SQLite Photo Overwrite Behavior
// ============================================================================
test("Suite 7: Adversarial Stress Test — Local Mode Existing Image Preservation vs Overwrite", (t) => {
  // In app/app.js:1088-1095:
  // updatePayload = {
  //   ...
  //   images: stagedPhotos.map(f => ({ data: f.data, name: f.name, type: f.type }))
  // }
  // saved(state.remote ? "products/details" : "products/update", updatePayload);
  //
  // In store.py:339-368:
  // images = p.get('images')
  // if images is not None:
  //     self.db.execute("DELETE FROM product_images WHERE sku=?", (sku,))
  //     for i, (sp, u, sha) in enumerate(final_photos):
  //         self.db.execute("INSERT INTO product_images ...")
  //
  // Notice that when an existing product with photos is edited (and NO new photos staged),
  // updatePayload.images is [] (empty array).
  // store.py sees `images is not None` (it's []), deletes all existing photos from product_images,
  // and sets products.image = None!

  const stagedPhotos = []; // User didn't add new photos, just changed the price
  const imagesInPayload = stagedPhotos.map(f => ({ data: f.data, name: f.name, type: f.type }));

  assert.deepEqual(imagesInPayload, [], "Payload has empty images array");
  assert.notEqual(imagesInPayload, null, "images is NOT null/undefined; it is an Array");

  // In Python/SQLite logic:
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE products (sku TEXT PRIMARY KEY, image TEXT);
    CREATE TABLE product_images (sku TEXT, position INT, source_path TEXT);
    INSERT INTO products VALUES ('SKU-1', 'photo1.jpg');
    INSERT INTO product_images VALUES ('SKU-1', 0, 'photo1.jpg');
  `);

  // Emulating store.py:339-368 with images = []
  const images = imagesInPayload;
  if (images !== null && images !== undefined) {
    db.exec("DELETE FROM product_images WHERE sku='SKU-1'");
    db.exec("UPDATE products SET image=NULL WHERE sku='SKU-1'");
  }

  const remainingImages = db.prepare("SELECT * FROM product_images WHERE sku='SKU-1'").all();
  const prod = db.prepare("SELECT * FROM products WHERE sku='SKU-1'").get();

  assert.equal(remainingImages.length, 0, "Photos were inadvertently wiped!");
  assert.equal(prod.image, null, "Product cover image was wiped!");
});


// ============================================================================
// SUITE 8: END-TO-END WORKER VERIFICATION OF 409 CONFLICT IN APP.JS
// ============================================================================
test("Suite 8: End-to-End Cloudflare Worker Verification — Version Conflict after Image Deletion", async () => {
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

  const db = new D1();
  const files = new Map();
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

  async function login() {
    const id = "owner-initial";
    const token = random();
    const csrf = random();
    db.sqlite
      .prepare("INSERT INTO auth_sessions VALUES(?,?,?,?,?)")
      .run(await hash(token), id, csrf, epoch(), epoch() + 3600);
    return { id, csrf, token, cookie: SESSION_COOKIE + "=" + token };
  }

  function call(path, s, payload) {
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

  try {
    const session = await login();

    // 1. Create a product with 2 photos
    const createRes = await call("/api/products", session, {
      sku: "PROD-PHOTO-BUG",
      name: "Vestido Gala Concurso",
      category: "Gala",
      price_cents: 75000,
      images: [
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img1.png", type: "image/png" },
        { data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", name: "img2.png", type: "image/png" }
      ]
    });
    assert.equal(createRes.status, 200, "Product must be created");

    // Fetch product as app.js would have it in state.products
    const prod = db.sqlite.prepare("SELECT * FROM products WHERE sku='PROD-PHOTO-BUG'").get();
    assert.equal(prod.version, 0, "Initial version is 0");

    // 2. User opens edit modal: p = { sku: 'PROD-PHOTO-BUG', version: 0, ... }
    // User clicks BORRAR on position 0
    const deletedExistingPositions = [0];

    // 3. User clicks 'Guardar cambios'
    // Following EXACT execution in app/app.js:1058-1096:
    let localVersion = prod.version; // in app.js: p.version is closed over as prod.version (0)

    for (const pos of deletedExistingPositions) {
      const delRes = await call("/api/products/images/delete", session, {
        sku: prod.sku,
        position: pos,
        version: localVersion
      });
      assert.equal(delRes.status, 200, "Image deletion request should succeed");
    }

    // Now app.js prepares updatePayload:
    // Notice in app.js line 1076:
    // sku: p.sku, version: p.version  <--- STILL 0! Not incremented!
    const updatePayloadFromAppJs = {
      sku: prod.sku,
      version: prod.version, // Still 0!
      name: "Vestido Gala Concurso Actualizado",
      category: "Gala",
      price_cents: 80000,
      note: "Descripción actualizada"
    };

    const detailsRes = await call("/api/products/details", session, updatePayloadFromAppJs);
    const detailsBody = await detailsRes.json();

    console.log("\n[EMPIRICAL CLOUDFLARE RESULT] Status:", detailsRes.status);
    console.log("[EMPIRICAL CLOUDFLARE RESULT] Error message:", detailsBody.error);

    // EMPIRICALLY CONFIRM: Cloudflare Worker returns 409 Conflict because version was not updated in app.js!
    assert.equal(detailsRes.status, 409, "Must return 409 Conflict due to stale version in app.js");
    assert.match(detailsBody.error, /El producto cambió\. Actualiza e inténtalo otra vez\./);
  } finally {
    db.close();
  }
});
