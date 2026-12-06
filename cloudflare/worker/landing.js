(function () {
  const SOCIAL_TIKTOK = "https://www.tiktok.com/@fabrizzio.pelaez";
  const SOCIAL_LINKEDIN =
    "https://www.linkedin.com/in/fabrizzio-pelaez-bautista-2a29a7429";

  const UI_SVG = {
    grid: '<svg class="ui-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"/></svg>',
    box: '<svg class="ui-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 7 9-4 9 4v10l-9 4-9-4V7z m0 0 9 4 9-4 M12 11v10"/></svg>',
    cart: '<svg class="ui-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h2l3 12h11l2-8H6 M9 21h.01 M18 21h.01"/></svg>',
    wallet: '<svg class="ui-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v15H4z M4 5V3h13 M15 11h5v5h-5z"/></svg>',
    search: '<svg class="ui-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 21l-5-5 M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16"/></svg>',
    plus: '<svg class="ui-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14 M5 12h14"/></svg>',
    alert: '<svg class="ui-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01"/></svg>',
    check: '<svg class="ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
    close: '<svg class="ui-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12 M6 18 18 6"/></svg>',
    spark: '<svg class="ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
  };

  const DEMO_COMPANIES = {
    boutique: {
      id: "boutique",
      initials: "MA",
      name: "Moda Atelier Demo",
      tagline: "Boutique · 2 sedes",
      sede: "Sede Principal",
      openingCash: 150.0,
      items: [
        { sku: "XL-104", name: "Vestido Gala Esmeralda", category: "Gala", size: "M", color: "Esmeralda", cost: 130.0, price: 249.0, stock: 8, minStock: 2, accent: "#167e70", bg: "#e6f5f0", tag: "VG" },
        { sku: "XL-218", name: "Blusa Satén Perla", category: "Blusas", size: "S", color: "Perla", cost: 45.0, price: 89.0, stock: 12, minStock: 3, accent: "#0f766e", bg: "#f0fdfa", tag: "BS" },
        { sku: "XL-309", name: "Vestido Corto Rubí", category: "Cortos", size: "Standard", color: "Rojo Rubí", cost: 98.0, price: 189.0, stock: 2, minStock: 2, accent: "#b91c1c", bg: "#fef2f2", tag: "VR" },
        { sku: "XL-415", name: "Cartera Sobre Dorada", category: "Accesorios", size: "Única", color: "Dorado", cost: 38.0, price: 79.0, stock: 6, minStock: 2, accent: "#b45309", bg: "#fffbeb", tag: "CS" },
      ],
      sales: [
        { code: "B001-00412", customer: "Lucía Paredes", method: "Yape / Plin", total: 249.0, time: "Hoy · 10:15", status: "Aceptado SUNAT" },
        { code: "B001-00411", customer: "Camila Torres", method: "Efectivo", total: 168.0, time: "Hoy · 09:40", status: "Aceptado SUNAT" },
        { code: "B001-00410", customer: "Cliente general", method: "Tarjeta POS", total: 189.0, time: "Ayer · 18:22", status: "Aceptado SUNAT" },
      ],
    },
    restaurant: {
      id: "restaurant",
      initials: "SP",
      name: "Sabor Peruano Demo",
      tagline: "Restaurante · Salón y Delivery",
      sede: "Cocina Central",
      openingCash: 200.0,
      items: [
        { sku: "RES-208", name: "Combo Parrillero Familiar", category: "Parrillas", size: "4 pers.", color: "Caliente", cost: 32.0, price: 65.0, stock: 14, minStock: 3, accent: "#c2410c", bg: "#fff7ed", tag: "CP" },
        { sku: "RES-215", name: "Lomo Saltado Clásico", category: "Fondos", size: "Plato", color: "Fresco", cost: 16.0, price: 38.0, stock: 18, minStock: 5, accent: "#b45309", bg: "#fef3c7", tag: "LS" },
        { sku: "RES-301", name: "Limonada Frozen Jarra 1L", category: "Bebidas", size: "1 Litro", color: "Frío", cost: 5.5, price: 18.0, stock: 2, minStock: 4, accent: "#047857", bg: "#ecfdf5", tag: "LF" },
        { sku: "RES-402", name: "Cheesecake de Maracuyá", category: "Postres", size: "Porción", color: "Dulce", cost: 6.0, price: 14.0, stock: 9, minStock: 3, accent: "#a16207", bg: "#fefce8", tag: "CM" },
      ],
      sales: [
        { code: "B001-01204", customer: "Mesa 04 · Familia Ruiz", method: "Yape / Plin", total: 121.0, time: "Hoy · 13:10", status: "Aceptado SUNAT" },
        { code: "B001-01203", customer: "Pedido WhatsApp #88", method: "Efectivo", total: 83.0, time: "Hoy · 12:35", status: "Aceptado SUNAT" },
      ],
    },
    clinic: {
      id: "clinic",
      initials: "CS",
      name: "Clínica Dental Sonrisa",
      tagline: "Consultorio · 3 boxes",
      sede: "Sede Miraflores",
      openingCash: 120.0,
      items: [
        { sku: "CLI-312", name: "Kit Blanqueamiento LED", category: "Estética", size: "Kit x1", color: "Clínico", cost: 75.0, price: 180.0, stock: 2, minStock: 2, accent: "#0369a1", bg: "#f0f9ff", tag: "KB" },
        { sku: "CLI-320", name: "Profilaxis + Destartraje", category: "Preventivo", size: "Sesión", color: "Box 1", cost: 35.0, price: 120.0, stock: 25, minStock: 5, accent: "#0f766e", bg: "#f0fdfa", tag: "PD" },
        { sku: "CLI-345", name: "Resina Fotocurado 3M", category: "Insumos", size: "Jeringa", color: "A2", cost: 48.0, price: 95.0, stock: 7, minStock: 3, accent: "#1d4ed8", bg: "#eff6ff", tag: "RF" },
        { sku: "CLI-390", name: "Pack Cepillo Ortodoncia", category: "Cuidado Oral", size: "Pack", color: "Suave", cost: 11.0, price: 25.0, stock: 16, minStock: 4, accent: "#4338ca", bg: "#eef2ff", tag: "PC" },
      ],
      sales: [
        { code: "F001-00108", customer: "Paciente Andrea Soto", method: "Yape / Plin", total: 180.0, time: "Hoy · 11:00", status: "Aceptado SUNAT" },
        { code: "B001-00592", customer: "Paciente Diego Vega", method: "Tarjeta POS", total: 145.0, time: "Hoy · 09:20", status: "Aceptado SUNAT" },
      ],
    },
    retail: {
      id: "retail",
      initials: "TU",
      name: "Tienda Urbana Demo",
      tagline: "Retail · Almacén Norte",
      sede: "Almacén Norte",
      openingCash: 180.0,
      items: [
        { sku: "URB-415", name: "Zapatillas Urban Pro", category: "Calzado", size: "42", color: "Negro", cost: 82.0, price: 159.0, stock: 11, minStock: 2, accent: "#5b21b6", bg: "#f5f3ff", tag: "ZU" },
        { sku: "URB-422", name: "Mochila Impermeable 25L", category: "Accesorios", size: "25L", color: "Grafito", cost: 42.0, price: 85.0, stock: 9, minStock: 2, accent: "#1e40af", bg: "#eff6ff", tag: "MI" },
        { sku: "URB-438", name: "Audífonos Bluetooth Pro", category: "Tecnología", size: "Estándar", color: "Blanco", cost: 58.0, price: 110.0, stock: 2, minStock: 3, accent: "#0f766e", bg: "#f0fdfa", tag: "AB" },
        { sku: "URB-451", name: "Termo Acero Inox 750ml", category: "Hogar", size: "750ml", color: "Acero", cost: 20.0, price: 45.0, stock: 16, minStock: 3, accent: "#334155", bg: "#f8fafc", tag: "TA" },
      ],
      sales: [
        { code: "B001-00874", customer: "Carlos Mendoza", method: "Yape / Plin", total: 244.0, time: "Hoy · 14:05", status: "Aceptado SUNAT" },
        { code: "B001-00873", customer: "Cliente mostrador", method: "Efectivo", total: 159.0, time: "Hoy · 11:42", status: "Aceptado SUNAT" },
      ],
    },
  };

  function cloneCompany(id) {
    const src = DEMO_COMPANIES[id] || DEMO_COMPANIES.boutique;
    return {
      ...src,
      items: src.items.map((x) => ({ ...x })),
      sales: src.sales.map((x) => ({ ...x })),
    };
  }

  let state = {
    companyId: "boutique",
    company: cloneCompany("boutique"),
    tab: "inventory",
    search: "",
    statusFilter: "all",
    cart: {},
    payMethod: "Yape / Plin",
    docType: "Boleta SUNAT (B001)",
    modalOpen: false,
    modalAlert: "",
    toast: "",
    toastTone: "ok",
  };

  let toastTimer = null;
  const mount = document.querySelector("#real-demo-mount");

  function esc(v) {
    return String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
  function pen(n) {
    return "S/ " + Number(n || 0).toFixed(2);
  }
  function notify(msg, tone = "ok") {
    state.toast = msg;
    state.toastTone = tone;
    renderDemo();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toast = "";
      const t = mount?.querySelector("#rd-toast");
      if (t) t.hidden = true;
    }, 3400);
  }

  function filteredItems() {
    const q = state.search.trim().toLowerCase();
    return state.company.items.filter((it) => {
      if (state.statusFilter === "low" && it.stock > it.minStock) return false;
      if (q && !`${it.name} ${it.sku} ${it.category} ${it.color}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderMainPanel() {
    const co = state.company;
    const totalSales = co.sales.reduce((a, s) => a + s.total, 0);
    const lowItems = co.items.filter((i) => i.stock <= i.minStock);
    const totalStock = co.items.reduce((a, i) => a + i.stock, 0);
    const avgTicket = co.sales.length ? totalSales / co.sales.length : 0;

    if (state.tab === "dashboard") {
      const cashSales = co.sales.filter((s) => s.method === "Efectivo").reduce((a, s) => a + s.total, 0);
      const yapeSales = co.sales.filter((s) => s.method.includes("Yape")).reduce((a, s) => a + s.total, 0);
      const cardSales = co.sales.filter((s) => s.method.includes("Tarjeta")).reduce((a, s) => a + s.total, 0);
      const maxBar = Math.max(1, cashSales, yapeSales, cardSales);

      return `<div class="rd-head-row">
        <div>
          <span class="rd-eyebrow">${esc(co.name.toUpperCase())}</span>
          <h3>Resumen del negocio</h3>
          <p>Indicadores simulados al instante. Haz una venta en Punto de Venta para verlos cambiar en vivo.</p>
        </div>
        <div class="rd-head-actions">
          <button type="button" class="rd-btn primary" data-rd-tab="pos">${UI_SVG.plus}<span>Nueva venta</span></button>
        </div>
      </div>
      <div class="rd-kpi-grid">
        <div class="rd-kpi"><span>Ventas del periodo</span><strong>${pen(totalSales)}</strong><small>Ingresos confirmados (demo)</small></div>
        <div class="rd-kpi"><span>Ventas realizadas</span><strong>${co.sales.length}</strong><small>Comprobantes emitidos</small></div>
        <div class="rd-kpi"><span>Unidades en stock</span><strong>${totalStock}</strong><small>${co.items.length} productos activos</small></div>
        <div class="rd-kpi ${lowItems.length ? "is-warn" : ""}"><span>Alertas stock mínimo</span><strong>${lowItems.length}</strong><small>${lowItems.length ? "Requieren reposición" : "Todo abastecido"}</small></div>
      </div>
      <div class="rd-dash-split">
        <div class="rd-card">
          <div class="rd-card-head"><strong>Medios de pago (demo en vivo)</strong><small>Ticket promedio: ${pen(avgTicket)}</small></div>
          <div class="rd-bars">
            <div class="rd-bar-row"><span>Yape / Plin</span><div class="rd-bar-track"><i style="width:${Math.round((yapeSales / maxBar) * 100)}%"></i></div><b>${pen(yapeSales)}</b></div>
            <div class="rd-bar-row"><span>Efectivo</span><div class="rd-bar-track"><i style="width:${Math.round((cashSales / maxBar) * 100)}%"></i></div><b>${pen(cashSales)}</b></div>
            <div class="rd-bar-row"><span>Tarjeta POS</span><div class="rd-bar-track"><i style="width:${Math.round((cardSales / maxBar) * 100)}%"></i></div><b>${pen(cardSales)}</b></div>
          </div>
        </div>
        <div class="rd-card">
          <div class="rd-card-head"><strong>Alertas de inventario</strong><button type="button" class="rd-link-btn" data-rd-tab="inventory">Ir a Inventario →</button></div>
          ${
            lowItems.length
              ? lowItems
                  .map(
                    (it) => `<div class="rd-alert-row">
                      <div><strong>${esc(it.name)}</strong><small>${esc(it.sku)} · Mínimo: ${it.minStock}</small></div>
                      <span class="rd-badge ${it.stock === 0 ? "red" : "amber"}">${it.stock === 0 ? "Agotado" : `${it.stock} disp.`}</span>
                      <button type="button" class="rd-btn small" data-rd-restock="${esc(it.sku)}">+1 Stock</button>
                    </div>`,
                  )
                  .join("")
              : `<p class="rd-empty-ok">${UI_SVG.check} Todos los productos están por encima de su stock mínimo.</p>`
          }
        </div>
      </div>`;
    }

    if (state.tab === "pos") {
      const cartEntries = Object.entries(state.cart)
        .filter(([, q]) => q > 0)
        .map(([sku, qty]) => ({ item: co.items.find((x) => x.sku === sku), qty }))
        .filter((x) => x.item);
      const cartTotal = cartEntries.reduce((a, e) => a + e.item.price * e.qty, 0);

      return `<div class="rd-head-row">
        <div>
          <span class="rd-eyebrow">${esc(co.name.toUpperCase())}</span>
          <h3>Punto de venta (POS)</h3>
          <p>Toca cualquier producto para sumarlo al carrito y simula un cobro instantáneo con SUNAT.</p>
        </div>
        <span class="rd-badge green">Caja demo abierta</span>
      </div>
      <div class="rd-pos-grid">
        <div class="rd-pos-catalog">
          ${filteredItems()
            .map((it) => {
              const out = it.stock <= 0;
              return `<article class="rd-pos-card ${out ? "is-out" : ""}">
                <div class="rd-pos-top">
                  <span class="rd-item-swatch" style="background:${it.bg};color:${it.accent};border-color:${it.accent}33;">${esc(it.tag)}</span>
                  <span class="rd-badge ${out ? "red" : it.stock <= it.minStock ? "amber" : "green"}">${out ? "Agotado" : `${it.stock} disp.`}</span>
                </div>
                <small class="rd-sku-line">${esc(it.category)} · ${esc(it.sku)}</small>
                <strong>${esc(it.name)}</strong>
                <div class="rd-pos-foot">
                  <b>${pen(it.price)}</b>
                  <button type="button" class="rd-btn small primary" data-rd-cart-add="${esc(it.sku)}" ${out ? "disabled" : ""}>${UI_SVG.plus} Agregar</button>
                </div>
              </article>`;
            })
            .join("")}
        </div>
        <aside class="rd-pos-cart">
          <div class="rd-cart-head"><strong>Venta actual</strong><small>${cartEntries.reduce((a, e) => a + e.qty, 0)} ítems</small></div>
          <div class="rd-cart-lines">
            ${
              cartEntries.length
                ? cartEntries
                    .map(
                      ({ item, qty }) => `<div class="rd-cart-line">
                        <div><strong>${esc(item.name)}</strong><small>${pen(item.price)} c/u</small></div>
                        <div class="rd-qty-mini">
                          <button type="button" data-rd-cart-dec="${esc(item.sku)}" aria-label="Restar">−</button>
                          <span>${qty}</span>
                          <button type="button" data-rd-cart-add="${esc(item.sku)}" aria-label="Sumar">+</button>
                        </div>
                        <b>${pen(item.price * qty)}</b>
                      </div>`,
                    )
                    .join("")
                : `<p class="rd-cart-empty">Selecciona productos a la izquierda para simular una venta rápida.</p>`
            }
          </div>
          <div class="rd-cart-options">
            <label>Medio de pago
              <select id="rd-pay-method">
                ${["Yape / Plin", "Efectivo", "Tarjeta POS"].map((m) => `<option value="${m}" ${state.payMethod === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
            </label>
            <label>Comprobante
              <select id="rd-doc-type">
                ${["Boleta SUNAT (B001)", "Factura SUNAT (F001)", "Nota de Venta (NV01)"].map((d) => `<option value="${d}" ${state.docType === d ? "selected" : ""}>${d}</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="rd-cart-total"><span>Total a cobrar</span><strong>${pen(cartTotal)}</strong></div>
          <button type="button" class="rd-btn primary full" id="rd-checkout-btn" ${cartEntries.length ? "" : "disabled"}>
            ${UI_SVG.check}<span>Cobrar ${pen(cartTotal)} y emitir</span>
          </button>
        </aside>
      </div>`;
    }

    if (state.tab === "cash") {
      const cashSales = co.sales.filter((s) => s.method === "Efectivo").reduce((a, s) => a + s.total, 0);
      const expectedCash = co.openingCash + cashSales;
      return `<div class="rd-head-row">
        <div>
          <span class="rd-eyebrow">${esc(co.name.toUpperCase())}</span>
          <h3>Control de caja y comprobantes SUNAT</h3>
          <p>Efectivo esperado en gaveta y comprobantes emitidos durante tu prueba interactiva.</p>
        </div>
        <button type="button" class="rd-btn primary" data-rd-tab="pos">${UI_SVG.cart}<span>Ir a cobrar en POS</span></button>
      </div>
      <div class="rd-kpi-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="rd-kpi"><span>Fondo inicial de caja</span><strong>${pen(co.openingCash)}</strong><small>Apertura del turno</small></div>
        <div class="rd-kpi"><span>Ventas en efectivo</span><strong>${pen(cashSales)}</strong><small>Yape y tarjetas van separados</small></div>
        <div class="rd-kpi"><span>Efectivo esperado</span><strong>${pen(expectedCash)}</strong><small>Listo para Arqueo Z</small></div>
      </div>
      <div class="rd-card">
        <div class="rd-card-head"><strong>Últimos comprobantes emitidos (simulación)</strong><span class="rd-badge green">SUNAT Beta activo</span></div>
        <div class="rd-table-wrap">
          <table class="rd-table">
            <thead><tr><th>Comprobante</th><th>Cliente</th><th>Medio</th><th>Fecha</th><th>Estado</th><th>Total</th></tr></thead>
            <tbody>
              ${co.sales
                .map(
                  (s) => `<tr>
                    <td><strong>${esc(s.code)}</strong></td>
                    <td>${esc(s.customer)}</td>
                    <td>${esc(s.method)}</td>
                    <td class="rd-muted">${esc(s.time)}</td>
                    <td><span class="rd-badge green">${UI_SVG.check} ${esc(s.status)}</span></td>
                    <td><strong>${pen(s.total)}</strong></td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
    }

    // Default: Inventario (identical layout to real FLEXQR Stock Manager)
    const rows = filteredItems();
    return `<div class="rd-head-row">
      <div>
        <span class="rd-eyebrow">${esc(co.name.toUpperCase())}</span>
        <h3>Inventario</h3>
        <p>Cada producto, su código SKU, categoría y stock en vivo (datos de prueba sin carga al servidor).</p>
      </div>
      <div class="rd-head-actions">
        <button type="button" class="rd-btn primary" id="rd-open-new-prod">${UI_SVG.plus}<span>Nuevo producto</span></button>
      </div>
    </div>
    <div class="rd-card">
      <div class="rd-inv-toolbar">
        <div class="rd-tabs-pill">
          <button type="button" class="${state.statusFilter === "all" ? "active" : ""}" data-rd-status="all">Todos (${co.items.length})</button>
          <button type="button" class="${state.statusFilter === "low" ? "active" : ""}" data-rd-status="low">Stock bajo / agotado (${lowItems.length})</button>
        </div>
        <span class="rd-muted">${rows.length} productos mostrados</span>
      </div>
      <div class="rd-table-wrap">
        <table class="rd-table">
          <thead><tr><th>Producto</th><th>Acciones rápidas</th><th>Código SKU</th><th>Categoría</th><th>Precio venta</th><th>Stock en sede</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((it) => {
                      const out = it.stock <= 0;
                      const low = !out && it.stock <= it.minStock;
                      const badgeCls = out ? "red" : low ? "amber" : "green";
                      const badgeTxt = out ? "Agotado · 0" : low ? `Mínimo · ${it.stock} disp.` : `${it.stock} disponibles`;
                      return `<tr>
                        <td>
                          <div class="rd-prod-cell">
                            <span class="rd-item-swatch" style="background:${it.bg};color:${it.accent};border-color:${it.accent}33;">${esc(it.tag)}</span>
                            <div><strong>${esc(it.name)}</strong><small>${esc(it.size)} · ${esc(it.color)}</small></div>
                          </div>
                        </td>
                        <td>
                          <div class="rd-row-actions">
                            <button type="button" class="rd-btn small" data-rd-sell="${esc(it.sku)}" ${out ? "disabled" : ""}>Vender 1</button>
                            <button type="button" class="rd-btn small" data-rd-restock="${esc(it.sku)}">+1</button>
                          </div>
                        </td>
                        <td><code>${esc(it.sku)}</code></td>
                        <td>${esc(it.category)}</td>
                        <td><strong>${pen(it.price)}</strong></td>
                        <td><span class="rd-badge ${badgeCls}">${badgeTxt}</span></td>
                      </tr>`;
                    })
                    .join("")
                : `<tr><td colspan="6" style="text-align:center;padding:24px;color:#52675f;">Sin resultados para «${esc(state.search)}».</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>`;
  }

  function renderNewProductModal() {
    if (!state.modalOpen) return "";
    return `<div class="rd-modal-backdrop" id="rd-modal-backdrop">
      <form class="rd-modal-card" id="rd-new-prod-form" novalidate>
        <div class="rd-modal-head">
          <div>
            <span class="rd-step-pill">PASO 1 DE 5 · DEMO HORIZONTAL</span>
            <h4>Nuevo producto · Datos obligatorios</h4>
          </div>
          <button type="button" class="rd-icon-close" id="rd-close-modal" aria-label="Cerrar">${UI_SVG.close}</button>
        </div>
        <div class="rd-modal-alert" id="rd-modal-alert" role="alert" ${state.modalAlert ? "" : "hidden"}>
          ${UI_SVG.alert}<span>${esc(state.modalAlert)}</span>
        </div>
        <div class="rd-modal-grid">
          <label class="rd-field full"><span>Nombre del producto *</span><input type="text" name="name" placeholder="Ej. Vestido Gala Azul Noche"></label>
          <div class="rd-field-row4 full">
            <label class="rd-field">
              <div class="rd-label-row"><span>Código SKU *</span><button type="button" class="rd-gen-btn" id="rd-gen-sku">Generar</button></div>
              <input type="text" name="sku" placeholder="Ej. XL-520">
            </label>
            <label class="rd-field"><span>Precio costo (S/) *</span><input type="number" step="0.01" min="0" name="cost" placeholder="Ej. 95.00"></label>
            <label class="rd-field"><span>Talla / Presentación *</span><input type="text" name="size" placeholder="Ej. M / Standard"></label>
            <label class="rd-field"><span>Color / Detalle *</span><input type="text" name="color" placeholder="Ej. Azul Noche"></label>
          </div>
          <div class="rd-field-row3 full">
            <label class="rd-field"><span>Precio de venta (S/) *</span><input type="number" step="0.01" min="0" name="price" placeholder="Ej. 199.00"></label>
            <label class="rd-field"><span>Stock inicial *</span><input type="number" step="1" min="0" name="stock" placeholder="Ej. 10"></label>
            <label class="rd-field"><span>Stock mínimo alerta *</span><input type="number" step="1" min="0" name="minStock" placeholder="Ej. 2" value="2"></label>
          </div>
        </div>
        <div class="rd-modal-foot">
          <small>Intenta pulsar «Crear producto» dejando un campo vacío para ver la alerta roja guiada.</small>
          <div class="rd-head-actions">
            <button type="button" class="rd-btn" id="rd-cancel-modal">Cancelar</button>
            <button type="submit" class="rd-btn primary">${UI_SVG.plus}<span>Crear producto en demo</span></button>
          </div>
        </div>
      </form>
    </div>`;
  }

  function renderDemo() {
    if (!mount) return;
    const co = state.company;
    const routeNames = {
      dashboard: "Resumen",
      inventory: "Inventario",
      pos: "Punto de venta",
      cash: "Caja y SUNAT",
    };

    mount.innerHTML = `<div class="rd-shell">
      <aside class="rd-sidebar" aria-label="Barra lateral del demo">
        <div class="rd-brand">
          <img src="/icons/icon-192.png" alt="Logo oficial FLEXQR" width="34" height="34">
          <div><strong>FLEX<span class="brand-qr">QR</span></strong><small>STOCK MANAGER</small></div>
        </div>

        <div class="rd-company-box">
          <label for="rd-company-select">EMPRESA DEMO (MULTI-EMPRESAS)</label>
          <select id="rd-company-select" aria-label="Cambiar empresa de prueba">
            <option value="boutique" ${state.companyId === "boutique" ? "selected" : ""}>Moda Atelier Demo (Boutique)</option>
            <option value="restaurant" ${state.companyId === "restaurant" ? "selected" : ""}>Sabor Peruano Demo (Restaurante)</option>
            <option value="clinic" ${state.companyId === "clinic" ? "selected" : ""}>Clínica Dental Sonrisa (Clínica)</option>
            <option value="retail" ${state.companyId === "retail" ? "selected" : ""}>Tienda Urbana Demo (Retail)</option>
          </select>
        </div>

        <div class="rd-social-box">
          <div class="rd-social-head">
            <img src="/icons/flexcoreos-192.png" alt="FLEXCOREOS" width="22" height="22">
            <div><strong>Fabrizzio Peláez</strong><small>Sígueme para novedades</small></div>
          </div>
          <div class="rd-social-links">
            <a href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer"><img src="/icons/tiktok-official.png" alt="TikTok" width="15" height="15"><span>TikTok</span></a>
            <a href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer"><img src="/icons/linkedin-official.png" alt="LinkedIn" width="15" height="15"><span>LinkedIn</span></a>
          </div>
        </div>

        <p class="rd-nav-label">OPERACIÓN</p>
        <nav class="rd-nav">
          <button type="button" class="rd-nav-item ${state.tab === "dashboard" ? "active" : ""}" data-rd-tab="dashboard">${UI_SVG.grid}<span>Resumen</span></button>
          <button type="button" class="rd-nav-item ${state.tab === "pos" ? "active" : ""}" data-rd-tab="pos">${UI_SVG.cart}<span>Punto de venta</span></button>
          <button type="button" class="rd-nav-item ${state.tab === "inventory" ? "active" : ""}" data-rd-tab="inventory">${UI_SVG.box}<span>Inventario</span><b>${co.items.length}</b></button>
          <button type="button" class="rd-nav-item ${state.tab === "cash" ? "active" : ""}" data-rd-tab="cash">${UI_SVG.wallet}<span>Caja y SUNAT</span></button>
        </nav>

        <div class="rd-side-cta">
          <a href="/login?modo=registro" class="rd-btn primary full">Crear mi espacio real →</a>
          <button type="button" class="rd-btn full" data-open-business-modal="1" style="margin-top:6px;">${UI_SVG.spark}<span>Hablemos de Negocios</span></button>
        </div>
      </aside>

      <div class="rd-main">
        <header class="rd-topbar">
          <div class="rd-crumbs">Mi negocio <span>/</span> <strong>${routeNames[state.tab]}</strong></div>
          <div class="rd-search-box">${UI_SVG.search}<input type="search" id="rd-global-search" value="${esc(state.search)}" placeholder="Buscar producto o código…" aria-label="Buscar en demo"></div>
          <span class="rd-demo-pill">${UI_SVG.spark} Demostración local</span>
          <button type="button" class="rd-btn small" id="rd-reset-btn">Reiniciar</button>
        </header>

        <div class="rd-notice">
          <span>${UI_SVG.spark} <strong>Entorno de demostración interactivo.</strong> Idéntico al producto real con datos de prueba locales para que pruebes libremente.</span>
          <a href="/login?modo=registro">Usar con mi negocio →</a>
        </div>

        <div id="rd-toast" class="rd-toast" data-tone="${state.toastTone}" ${state.toast ? "" : "hidden"}>${esc(state.toast)}</div>

        <div class="rd-content">
          ${renderMainPanel()}
        </div>
      </div>
      ${renderNewProductModal()}
    </div>`;

    bindDemoEvents();
  }

  function bindDemoEvents() {
    if (!mount) return;
    const co = state.company;

    mount.querySelectorAll("[data-rd-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.rdTab;
        renderDemo();
      });
    });

    const compSel = mount.querySelector("#rd-company-select");
    if (compSel) {
      compSel.addEventListener("change", () => {
        state.companyId = compSel.value;
        state.company = cloneCompany(compSel.value);
        state.cart = {};
        state.search = "";
        state.statusFilter = "all";
        notify(`Espacio cambiado a ${state.company.name} (Multi-Empresas)`, "ok");
      });
    }

    const searchInp = mount.querySelector("#rd-global-search");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        const pos = searchInp.selectionStart || 0;
        state.search = searchInp.value;
        renderDemo();
        const nextInp = mount.querySelector("#rd-global-search");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    mount.querySelectorAll("[data-rd-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.statusFilter = btn.dataset.rdStatus;
        renderDemo();
      });
    });

    mount.querySelectorAll("[data-rd-sell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = co.items.find((x) => x.sku === btn.dataset.rdSell);
        if (!item || item.stock <= 0) return;
        item.stock -= 1;
        const seq = String(413 + co.sales.length).padStart(5, "0");
        co.sales.unshift({
          code: `B001-${seq}`,
          customer: "Cliente mostrador",
          method: "Yape / Plin",
          total: item.price,
          time: "Ahora mismo",
          status: "Aceptado SUNAT",
        });
        const warn =
          item.stock === 0
            ? ` · ALERTA: ${item.name} se agotó`
            : item.stock <= item.minStock
              ? ` · ALERTA: llegó a stock mínimo (${item.stock})`
              : "";
        notify(`Venta rápida registrada: +${pen(item.price)} (${item.name})${warn}`, item.stock <= item.minStock ? "warn" : "ok");
      });
    });

    mount.querySelectorAll("[data-rd-restock]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = co.items.find((x) => x.sku === btn.dataset.rdRestock);
        if (!item) return;
        item.stock += 1;
        notify(`Stock actualizado: ${item.name} ahora tiene ${item.stock} disponibles`, "ok");
      });
    });

    mount.querySelectorAll("[data-rd-cart-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sku = btn.dataset.rdCartAdd;
        const item = co.items.find((x) => x.sku === sku);
        if (!item) return;
        const cur = state.cart[sku] || 0;
        if (cur >= item.stock) {
          notify(`Stock máximo alcanzado para ${item.name} (${item.stock} disp.)`, "warn");
          return;
        }
        state.cart[sku] = cur + 1;
        renderDemo();
      });
    });

    mount.querySelectorAll("[data-rd-cart-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sku = btn.dataset.rdCartDec;
        const cur = state.cart[sku] || 0;
        if (cur <= 1) delete state.cart[sku];
        else state.cart[sku] = cur - 1;
        renderDemo();
      });
    });

    const paySel = mount.querySelector("#rd-pay-method");
    if (paySel) paySel.addEventListener("change", () => (state.payMethod = paySel.value));
    const docSel = mount.querySelector("#rd-doc-type");
    if (docSel) docSel.addEventListener("change", () => (state.docType = docSel.value));

    const checkoutBtn = mount.querySelector("#rd-checkout-btn");
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", () => {
        const entries = Object.entries(state.cart).filter(([, q]) => q > 0);
        if (!entries.length) return;
        let total = 0;
        let lowWarn = false;
        entries.forEach(([sku, qty]) => {
          const item = co.items.find((x) => x.sku === sku);
          if (item) {
            item.stock = Math.max(0, item.stock - qty);
            total += item.price * qty;
            if (item.stock <= item.minStock) lowWarn = true;
          }
        });
        const prefix = state.docType.includes("Factura") ? "F001" : state.docType.includes("Nota") ? "NV01" : "B001";
        const code = `${prefix}-${String(420 + co.sales.length).padStart(5, "0")}`;
        co.sales.unshift({
          code,
          customer: "Cliente Demo POS",
          method: state.payMethod,
          total,
          time: "Ahora mismo",
          status: prefix === "NV01" ? "Emitida" : "Aceptado SUNAT",
        });
        state.cart = {};
        notify(
          `Cobro registrado (${code}): +${pen(total)} vía ${state.payMethod}${lowWarn ? " · Alerta de stock mínimo activada" : ""}`,
          lowWarn ? "warn" : "ok",
        );
      });
    }

    const resetBtn = mount.querySelector("#rd-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.company = cloneCompany(state.companyId);
        state.cart = {};
        state.search = "";
        state.statusFilter = "all";
        notify("Demo reiniciado con los datos de prueba originales.", "ok");
      });
    }

    const openModalBtn = mount.querySelector("#rd-open-new-prod");
    if (openModalBtn) {
      openModalBtn.addEventListener("click", () => {
        state.modalOpen = true;
        state.modalAlert = "";
        renderDemo();
      });
    }

    const closeModal = () => {
      state.modalOpen = false;
      state.modalAlert = "";
      renderDemo();
    };
    mount.querySelector("#rd-close-modal")?.addEventListener("click", closeModal);
    mount.querySelector("#rd-cancel-modal")?.addEventListener("click", closeModal);
    mount.querySelector("#rd-modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "rd-modal-backdrop") closeModal();
    });

    const genBtn = mount.querySelector("#rd-gen-sku");
    if (genBtn) {
      genBtn.addEventListener("click", () => {
        const skuInp = mount.querySelector("#rd-new-prod-form [name='sku']");
        if (skuInp) skuInp.value = `DEM-${Math.floor(500 + Math.random() * 490)}`;
      });
    }

    const prodForm = mount.querySelector("#rd-new-prod-form");
    if (prodForm) {
      prodForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(prodForm);
        const name = String(fd.get("name") || "").trim();
        const sku = String(fd.get("sku") || "").trim();
        const costRaw = String(fd.get("cost") || "").trim();
        const size = String(fd.get("size") || "").trim();
        const color = String(fd.get("color") || "").trim();
        const priceRaw = String(fd.get("price") || "").trim();
        const stockRaw = String(fd.get("stock") || "").trim();
        const minRaw = String(fd.get("minStock") || "").trim();

        const failField = (fieldName, msg) => {
          const alertEl = mount.querySelector("#rd-modal-alert");
          if (alertEl) {
            alertEl.innerHTML = `${UI_SVG.alert}<span>${esc(msg)}</span>`;
            alertEl.hidden = false;
          }
          prodForm.querySelectorAll(".input-missing").forEach((el) => el.classList.remove("input-missing"));
          const inp = prodForm.querySelector(`[name='${fieldName}']`);
          if (inp) {
            inp.classList.add("input-missing");
            inp.focus();
          }
        };

        if (!name) return failField("name", "ALERTA: Te falta ingresar el nombre del producto.");
        if (!sku) return failField("sku", "ALERTA: Te falta ingresar el código SKU (o pulsa Generar).");
        if (costRaw === "" || Number(costRaw) < 0) return failField("cost", "ALERTA: Te falta ingresar el precio de costo.");
        if (!size) return failField("size", "ALERTA: Te falta ingresar la talla o presentación.");
        if (!color) return failField("color", "ALERTA: Te falta ingresar el color o detalle.");
        if (priceRaw === "" || Number(priceRaw) <= 0) return failField("price", "ALERTA: Te falta ingresar el precio de venta mayor a S/ 0.");
        if (stockRaw === "" || Number(stockRaw) < 0) return failField("stock", "ALERTA: Te falta ingresar el stock inicial.");
        if (minRaw === "" || Number(minRaw) < 0) return failField("minStock", "ALERTA: Te falta ingresar el stock mínimo de alerta.");

        co.items.unshift({
          sku: sku.toUpperCase(),
          name,
          category: "Nuevo",
          size,
          color,
          cost: Number(costRaw),
          price: Number(priceRaw),
          stock: Math.floor(Number(stockRaw)),
          minStock: Math.floor(Number(minRaw)),
          accent: "#167e70",
          bg: "#ecfdf5",
          tag: name.slice(0, 2).toUpperCase(),
        });
        state.modalOpen = false;
        state.modalAlert = "";
        notify(`Producto «${name}» agregado al inventario demo.`, "ok");
      });
    }
  }

  // Real System Screenshots Gallery ("Conoce más del sistema") + Lightbox
  const shotCards = Array.from(document.querySelectorAll("#system-shots-grid .shot-card"));
  const shotFilterBtns = document.querySelectorAll("[data-shot-filter]");
  const lightbox = document.querySelector("#shot-lightbox");
  const lbImg = document.querySelector("#lb-img");
  const lbTag = document.querySelector("#lb-tag");
  const lbTitle = document.querySelector("#lb-title");
  const lbDesc = document.querySelector("#lb-desc");
  let activeShotIndex = 0;

  const shotData = shotCards.map((card) => ({
    src: card.querySelector("img")?.getAttribute("src") || "",
    alt: card.querySelector("img")?.getAttribute("alt") || "",
    tag: card.querySelector(".shot-tag")?.textContent || "",
    title: card.querySelector("h3")?.textContent || "",
    desc: card.querySelector("p")?.textContent || "",
  }));

  shotFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.shotFilter || "all";
      shotFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      shotCards.forEach((card) => {
        card.hidden = cat !== "all" && card.dataset.shotCat !== cat;
      });
    });
  });

  function showLightbox(idx) {
    if (!lightbox || !shotData.length) return;
    activeShotIndex = (idx + shotData.length) % shotData.length;
    const item = shotData[activeShotIndex];
    if (lbImg) {
      lbImg.src = item.src;
      lbImg.alt = item.alt;
    }
    if (lbTag) lbTag.textContent = item.tag;
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbDesc) lbDesc.textContent = item.desc;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-lightbox]").forEach((btn) => {
    btn.addEventListener("click", () => showLightbox(Number(btn.dataset.openLightbox || 0)));
  });
  document.querySelector("#lb-close")?.addEventListener("click", closeLightbox);
  document.querySelector("#lb-prev")?.addEventListener("click", () => showLightbox(activeShotIndex - 1));
  document.querySelector("#lb-next")?.addEventListener("click", () => showLightbox(activeShotIndex + 1));
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showLightbox(activeShotIndex - 1);
      if (e.key === "ArrowRight") showLightbox(activeShotIndex + 1);
    }
  });

  // OS tabs for Mobile App guide
  const osTabs = document.querySelectorAll("[data-os-tab]");
  const osPanels = document.querySelectorAll("[data-os-panel]");
  osTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.osTab;
      osTabs.forEach((t) => {
        const isAct = t === tab;
        t.classList.toggle("active", isAct);
        t.setAttribute("aria-selected", String(isAct));
      });
      osPanels.forEach((p) => {
        p.hidden = p.dataset.osPanel !== target;
      });
    });
  });

  // Public Bug Report Modal (Gmail prefilled to fabrizziopelaez91@gmail.com)
  const bugModal = document.querySelector("#public-bug-modal");
  const bugForm = document.querySelector("#public-bug-form");
  const bugAlert = document.querySelector("#pub-bug-alert");

  function buildPublicBugUrls() {
    const category = document.querySelector("#pub-bug-category")?.value || "Error o bug";
    const section = document.querySelector("#pub-bug-section")?.value || "Web pública";
    const detail = (document.querySelector("#pub-bug-detail")?.value || "").trim();
    const reporter = (document.querySelector("#pub-bug-reporter")?.value || "").trim();
    const nowLima = new Date().toLocaleString("es-PE", {
      timeZone: "America/Lima",
      dateStyle: "short",
      timeStyle: "short",
    });
    const subject = `[FLEXQR Bug Web] ${category} · ${section}`;
    const body = [
      "Hola Fabrizzio,",
      "",
      "Quiero reportar un error o bug en FLEXQR Stock Manager:",
      "",
      `• Tipo de reporte: ${category}`,
      `• Apartado: ${section}`,
      `• Qué ocurrió: ${detail}`,
      ...(reporter ? [`• Reportado por: ${reporter}`] : []),
      "",
      "--- Datos automáticos ---",
      `• Pantalla: ${window.innerWidth}x${window.innerHeight}`,
      `• Fecha Lima: ${nowLima}`,
      `• URL: ${location.href}`,
      `• Navegador: ${navigator.userAgent}`,
    ].join("\n");
    const email = "fabrizziopelaez91@gmail.com";
    return {
      detail,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      mailtoUrl: `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      waUrl: `https://wa.me/51992272521?text=${encodeURIComponent(`${subject}\n\n${body}`)}`,
    };
  }

  function closePublicBugModal() {
    if (!bugModal) return;
    bugModal.hidden = true;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-bug-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!bugModal) return;
      if (bugAlert) bugAlert.hidden = true;
      bugModal.hidden = false;
      document.body.style.overflow = "hidden";
      document.querySelector("#pub-bug-detail")?.focus();
    });
  });

  document.querySelector("#pub-bug-close")?.addEventListener("click", closePublicBugModal);
  bugModal?.addEventListener("click", (e) => {
    if (e.target === bugModal) closePublicBugModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bugModal && !bugModal.hidden) closePublicBugModal();
  });

  const validatePublicBug = () => {
    const data = buildPublicBugUrls();
    if (!data.detail) {
      if (bugAlert) {
        bugAlert.textContent = "ALERTA: Por favor describe brevemente el error o bug encontrado.";
        bugAlert.hidden = false;
      }
      document.querySelector("#pub-bug-detail")?.focus();
      return null;
    }
    if (bugAlert) bugAlert.hidden = true;
    return data;
  };

  bugForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = validatePublicBug();
    if (!data) return;
    window.open(data.gmailUrl, "_blank", "noopener,noreferrer");
    closePublicBugModal();
  });

  document.querySelector("#pub-bug-mailto")?.addEventListener("click", () => {
    const data = validatePublicBug();
    if (data) location.href = data.mailtoUrl;
  });

  document.querySelector("#pub-bug-wa")?.addEventListener("click", () => {
    const data = validatePublicBug();
    if (data) window.open(data.waUrl, "_blank", "noopener,noreferrer");
  });

  // Public "Hablemos de Negocios" commercial modal (0 fetch calls, 0 emojis)
  const bizModal = document.querySelector("#public-business-modal");
  const bizState = {
    modality: "Cita Remota (Google Meet / Zoom)",
    day: "Esta semana",
    slot: "Tarde (2pm - 6pm)",
    detail: "",
    budget: "Sistema + Catálogo Web SEO (Impl. S/ 1,590 · S/ 249.90/mes)",
    webCatalog: "Sí, Sistema + Catálogo Web como Xiliana Boutique",
  };
  function syncPublicBizLinks() {
    const detail = (document.querySelector("#pub-biz-detail")?.value || "").trim();
    const lines = [
      "Hola Fabrizzio, quiero conversar sobre FLEXQR para mi negocio:",
      "",
      `1. Modalidad preferida: ${bizState.modality}`,
      `2. Disponibilidad: ${bizState.day} · ${bizState.slot}${detail ? ` (${detail})` : ""}`,
      `3. Presupuesto estimado: ${bizState.budget}`,
      `4. Catálogo Web: ${bizState.webCatalog}`,
      ...(bizState.webCatalog.includes("Xiliana")
        ? ["• Ejemplo en vivo visto: https://xilianaboutique.comunidadfortaleza.com"]
        : []),
    ];
    const body = lines.join("\n");
    const waEl = document.querySelector("#pub-biz-wa");
    const gmEl = document.querySelector("#pub-biz-gmail");
    const ciEl = document.querySelector("#pub-biz-citas");
    if (waEl) waEl.href = `https://wa.me/51992272521?text=${encodeURIComponent(body)}`;
    if (gmEl) {
      gmEl.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent("fabrizziopelaez91@gmail.com")}&su=${encodeURIComponent(`[Hablemos de Negocios · FLEXQR] ${bizState.modality}`)}&body=${encodeURIComponent(body)}`;
    }
    if (ciEl) {
      const bNum = bizState.budget.includes("2,590") ? "380" : bizState.budget.includes("99.90") ? "100" : "250";
      const qs = new URLSearchParams({
        modalidad: bizState.modality.includes("Presencial") ? "Presencial (Lima)" : "Remota (Meet / Zoom)",
        presupuesto: bNum,
        catalogo: bizState.webCatalog.includes("Solo")
          ? "Solo sistema POS e inventario por ahora"
          : "Sí, quiero catálogo web tipo Xiliana Boutique",
        notas: detail,
        origen: "landing-demo",
      });
      ciEl.href = `/citas?${qs.toString()}`;
    }
  }
  function closePublicBizModal() {
    if (!bizModal) return;
    bizModal.hidden = true;
    document.body.style.overflow = "";
  }
  document.addEventListener("click", (e) => {
    const trigger = e.target?.closest?.("[data-open-business-modal]");
    if (!trigger || !bizModal) return;
    bizModal.hidden = false;
    document.body.style.overflow = "hidden";
    syncPublicBizLinks();
  });
  document.querySelector("#pub-biz-close")?.addEventListener("click", closePublicBizModal);
  bizModal?.addEventListener("click", (e) => {
    if (e.target === bizModal) closePublicBizModal();
  });
  document.querySelectorAll("[data-pbz-field]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.pbzField;
      bizState[f] = btn.dataset.pbzVal;
      document.querySelectorAll(`[data-pbz-field="${f}"]`).forEach((b) => b.classList.toggle("is-picked", b === btn));
      syncPublicBizLinks();
    });
  });
  document.querySelector("#pub-biz-detail")?.addEventListener("input", syncPublicBizLinks);
  syncPublicBizLinks();

  // Filtro instantáneo por categoría y búsqueda en /actualizaciones (100% cliente, 0 llamadas red)
  const updateChips = Array.from(document.querySelectorAll("[data-update-filter]"));
  const updateCards = Array.from(document.querySelectorAll(".update-release-card"));
  const updateSearchInput = document.querySelector("#updates-search-input");
  const updatesEmptyMsg = document.querySelector("#updates-empty-msg");
  let activeUpdateCat = "all";

  function applyUpdatesFilter() {
    if (!updateCards.length) return;
    const q = (updateSearchInput?.value || "").trim().toLowerCase();
    let visible = 0;
    updateCards.forEach((card) => {
      const catOk = activeUpdateCat === "all" || card.dataset.updateCat === activeUpdateCat;
      const txtOk = !q || (card.textContent || "").toLowerCase().includes(q);
      const show = catOk && txtOk;
      card.hidden = !show;
      if (show) visible++;
    });
    if (updatesEmptyMsg) updatesEmptyMsg.hidden = visible > 0;
  }

  updateChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeUpdateCat = chip.dataset.updateFilter || "all";
      updateChips.forEach((c) => c.classList.toggle("active", c === chip));
      applyUpdatesFilter();
    });
  });
  updateSearchInput?.addEventListener("input", applyUpdatesFilter);

  renderDemo();
})();
