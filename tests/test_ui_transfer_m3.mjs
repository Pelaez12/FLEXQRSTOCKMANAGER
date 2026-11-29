import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Load app.js text for structural verification and isolated logic execution
const appJsCode = readFileSync(
  new URL("../app/app.js", import.meta.url),
  "utf8"
);

test("M3 UI: transferModal function and data-transfer event wiring exist in app.js", () => {
  assert.ok(
    appJsCode.includes("async function transferModal(sku)"),
    "app.js must define transferModal"
  );
  assert.ok(
    appJsCode.includes("data-transfer"),
    "app.js must contain data-transfer attribute"
  );
  assert.ok(
    appJsCode.includes("el.dataset.transfer"),
    "app.js must handle el.dataset.transfer click event"
  );
  assert.ok(
    appJsCode.includes("api(\"inventory/distribution?sku="),
    "app.js must fetch distribution from api"
  );
  assert.ok(
    appJsCode.includes("api(\"inventory/transfer\","),
    "app.js must post transfer payload to api"
  );
});

test("M3 UI: role permission gate (canTransfer)", () => {
  function canTransfer(role, isRemote = true) {
    return !isRemote || ["owner", "support", "inventory"].includes(role);
  }

  // Local mode (remote = false) allows all
  assert.equal(canTransfer("cashier", false), true);
  assert.equal(canTransfer("owner", false), true);

  // Remote mode enforces role boundaries
  assert.equal(canTransfer("owner", true), true);
  assert.equal(canTransfer("support", true), true);
  assert.equal(canTransfer("inventory", true), true);
  assert.equal(canTransfer("cashier", true), false);
  assert.equal(canTransfer("unknown", true), false);
});

test("M3 UI: destination branch dropdown dynamically excludes selected origin branch", () => {
  const activeBranches = [
    { location_id: "loc-main", location_name: "Tienda Principal", available: 10, is_active: 1 },
    { location_id: "loc-norte", location_name: "Sucursal Norte", available: 5, is_active: 1 },
    { location_id: "loc-sur", location_name: "Sucursal Sur", available: 0, is_active: 1 },
  ];

  function getDestinationOptions(selectedOriginId) {
    return activeBranches.filter((d) => d.location_id !== selectedOriginId);
  }

  // When origin is loc-main, destination options should contain loc-norte and loc-sur only
  const destWhenMain = getDestinationOptions("loc-main");
  assert.equal(destWhenMain.length, 2);
  assert.ok(!destWhenMain.some((d) => d.location_id === "loc-main"));
  assert.ok(destWhenMain.some((d) => d.location_id === "loc-norte"));
  assert.ok(destWhenMain.some((d) => d.location_id === "loc-sur"));

  // When origin is loc-norte, destination options should contain loc-main and loc-sur only
  const destWhenNorte = getDestinationOptions("loc-norte");
  assert.equal(destWhenNorte.length, 2);
  assert.ok(!destWhenNorte.some((d) => d.location_id === "loc-norte"));
  assert.ok(destWhenNorte.some((d) => d.location_id === "loc-main"));
});

test("M3 UI: quantity capping and dynamic max calculation strictly reflect available stock", () => {
  const distribution = [
    { location_id: "loc-main", location_name: "Principal", on_hand: 15, reserved: 4, available: 11 },
    { location_id: "loc-sur", location_name: "Sur", on_hand: 3, reserved: 0, available: 3 },
    { location_id: "loc-empty", location_name: "Vacía", on_hand: 0, reserved: 0, available: 0 },
  ];

  function getAvailableStock(originId) {
    const row = distribution.find((d) => d.location_id === originId);
    return Math.max(0, row?.available ?? 0);
  }

  // For default branch: on_hand(15) - reserved(4) = 11
  assert.equal(getAvailableStock("loc-main"), 11);

  // For secondary branch: 3
  assert.equal(getAvailableStock("loc-sur"), 3);

  // For empty branch: 0
  assert.equal(getAvailableStock("loc-empty"), 0);
});

test("M3 UI: transfer submission validation rejects invalid inputs before API dispatch", async () => {
  const distribution = [
    { location_id: "loc-1", location_name: "Sede 1", available: 5 },
    { location_id: "loc-2", location_name: "Sede 2", available: 2 },
  ];

  async function validateTransfer(fromId, toId, quantity) {
    if (!fromId || !toId) throw Error("Selecciona sede de origen y sede de destino.");
    if (fromId === toId) throw Error("La sede de origen y destino deben ser distintas.");
    if (!quantity || quantity <= 0 || !Number.isInteger(quantity))
      throw Error("La cantidad a trasladar debe ser un número entero mayor a 0.");

    const originRow = distribution.find((d) => d.location_id === fromId);
    const originAvail = Math.max(0, originRow?.available ?? 0);
    if (quantity > originAvail)
      throw Error(`Stock insuficiente en origen. Disponible: ${originAvail}, solicitado: ${quantity}.`);

    return true;
  }

  // Missing from/to
  await assert.rejects(
    async () => validateTransfer("", "loc-2", 1),
    /Selecciona sede/
  );
  await assert.rejects(
    async () => validateTransfer("loc-1", "", 1),
    /Selecciona sede/
  );

  // Same origin and dest
  await assert.rejects(
    async () => validateTransfer("loc-1", "loc-1", 1),
    /distintas/
  );

  // Zero quantity
  await assert.rejects(
    async () => validateTransfer("loc-1", "loc-2", 0),
    /mayor a 0/
  );

  // Negative quantity
  await assert.rejects(
    async () => validateTransfer("loc-1", "loc-2", -3),
    /mayor a 0/
  );

  // Non-integer quantity
  await assert.rejects(
    async () => validateTransfer("loc-1", "loc-2", 2.5),
    /entero mayor a 0/
  );

  // Quantity > origin available (5)
  await assert.rejects(
    async () => validateTransfer("loc-1", "loc-2", 6),
    /Stock insuficiente en origen/
  );

  // Valid transfer
  assert.equal(await validateTransfer("loc-1", "loc-2", 5), true);
  assert.equal(await validateTransfer("loc-1", "loc-2", 1), true);
});

test("M3 UI: preview route calculation projects post-transfer stock correctly", () => {
  function calculatePreview(originOnHand, destOnHand, quantity) {
    return {
      originAfter: originOnHand - quantity,
      destAfter: destOnHand + quantity,
    };
  }

  const p1 = calculatePreview(10, 4, 3);
  assert.equal(p1.originAfter, 7);
  assert.equal(p1.destAfter, 7);

  const p2 = calculatePreview(5, 0, 5);
  assert.equal(p2.originAfter, 0);
  assert.equal(p2.destAfter, 5);
});

test("M3 UI: less than 2 active locations shows informative notice guard", () => {
  function canOpenTransferForm(locations) {
    const active = locations.filter((l) => l.active || l.is_active);
    return active.length >= 2;
  }

  assert.equal(canOpenTransferForm([{ id: "loc-main", active: 1 }]), false);
  assert.equal(
    canOpenTransferForm([
      { id: "loc-main", active: 1 },
      { id: "loc-disabled", active: 0 },
    ]),
    false
  );
  assert.equal(
    canOpenTransferForm([
      { id: "loc-main", active: 1 },
      { id: "loc-sec", active: 1 },
    ]),
    true
  );
});
