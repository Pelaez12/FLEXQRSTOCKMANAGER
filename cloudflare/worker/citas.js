(function () {
  const WA_NUMBER = "51992272521";
  const GMAIL_TO = "fabrizziopelaez91@gmail.com";
  const TIME_SLOTS = ["09:00", "10:00", "11:00", "12:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
  const MONTHS_ES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];

  const params = new URLSearchParams(location.search);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  function firstAvailableDate() {
    const d = new Date(todayMidnight);
    if (now.getHours() >= 18) d.setDate(d.getDate() + 1);
    while (d.getDay() === 0) d.setDate(d.getDate() + 1); // Skip Sunday
    return d;
  }

  function isoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatPrettyDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "Selecciona en calendario";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} de ${MONTHS_ES[m - 1]} ${y}`;
  }

  const PLAN_DEFAULT_AMOUNTS = {
    emprendedor: 70,
    negocio: 120,
    omnicanal: 170,
    multisede: 270,
  };
  const initPlan = PLAN_DEFAULT_AMOUNTS[params.get("plan")] ? params.get("plan") : "omnicanal";
  const initDate = firstAvailableDate();
  const state = {
    viewYear: initDate.getFullYear(),
    viewMonth: initDate.getMonth(),
    date: /^\d{4}-\d{2}-\d{2}$/.test(params.get("fecha") || "") ? params.get("fecha") : isoDate(initDate),
    time: TIME_SLOTS.includes(params.get("hora") || "") ? params.get("hora") : "10:00",
    modality: params.get("modalidad") === "Presencial (Lima)" ? "Presencial (Lima)" : "Remota (Meet / Zoom)",
    budget: Math.max(69, Math.min(20000, Number(params.get("presupuesto")) || PLAN_DEFAULT_AMOUNTS[initPlan] || 170)),
    tier: initPlan,
    catalog: params.get("catalogo") || "Sí, quiero catálogo web tipo Xiliana Boutique",
    addons: [],
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // Prefill inputs from URL query params
  if (params.get("nombre") && $("#f-name")) $("#f-name").value = params.get("nombre");
  if (params.get("whatsapp") && $("#f-whatsapp")) $("#f-whatsapp").value = params.get("whatsapp");
  if (params.get("negocio") && $("#f-business")) $("#f-business").value = params.get("negocio");
  if (params.get("notas") && $("#f-notes")) $("#f-notes").value = params.get("notas");
  else if (params.get("correo") && $("#f-notes")) $("#f-notes").value = `Gmail de cuenta: ${params.get("correo")}`;
  if (params.get("rubro") && $("#f-industry")) {
    const wanted = params.get("rubro").toLowerCase();
    const opt = [...$("#f-industry").options].find((o) => o.value.toLowerCase().includes(wanted));
    if (opt) $("#f-industry").value = opt.value;
  }

  function syncBudgetUI() {
    const b = state.budget;
    if ($("#budget-slider")) $("#budget-slider").value = String(Math.min(3500, Math.max(150, b)));
    if ($("#budget-input")) $("#budget-input").value = String(b);
    if ($("#sum-budget")) $("#sum-budget").textContent = `S/ ${b.toLocaleString("es-PE")}`;

    if (b < 100) state.tier = "emprendedor";
    else if (b < 150) state.tier = "negocio";
    else if (b < 240) state.tier = "omnicanal";
    else state.tier = "multisede";

    $$("#gads-cards .gads-card").forEach((c) => {
      c.classList.toggle("is-selected", c.dataset.tier === state.tier);
    });

    const pct = Math.max(12, Math.min(100, Math.round(((b - 69) / (1500 - 69)) * 100)));
    if ($("#budget-meter")) $("#budget-meter").style.width = `${pct}%`;

    const features = [
      ["POS + Etiquetas QR + SUNAT (hasta 300 CPE/mes)", b >= 69],
      ["APK Detector Anti-Estafas Yape/Plin con Voz", b >= 119],
      ["Separados QR + Compras + Kárdex 13.1", b >= 119],
      ["Catálogo Web en vivo + 2 Sedes (tipo Xiliana)", b >= 169],
      ["3 Sedes + Geocerca GPS automática", b >= 269],
    ];
    if ($("#budget-includes")) {
      $("#budget-includes").innerHTML = features
        .map(([label, on]) => `<span class="inc-chip ${on ? "is-on" : ""}">${on ? "Incluye: " : ""}${label}</span>`)
        .join("");
    }
  }

  function syncSummary() {
    if ($("#sum-modality")) $("#sum-modality").textContent = state.modality;
    if ($("#sum-date")) $("#sum-date").textContent = formatPrettyDate(state.date);
    if ($("#sum-time")) $("#sum-time").textContent = `${state.time} (Perú)`;
    if ($("#sum-catalog")) {
      $("#sum-catalog").textContent = state.catalog.startsWith("Sí")
        ? "Sí, tipo Xiliana Boutique"
        : state.catalog.startsWith("Solo")
          ? "Solo sistema POS"
          : "Ver muestra primero";
    }
    $$("#citas-modality-row .choice-chip").forEach((b) => {
      b.classList.toggle("is-picked", b.dataset.modality === state.modality);
    });
    $$("#citas-catalog-row .choice-chip").forEach((b) => {
      b.classList.toggle("is-picked", b.dataset.catalog === state.catalog);
    });
  }

  function renderCalendar() {
    const label = $("#cal-month-label");
    const grid = $("#cal-days");
    if (!label || !grid) return;
    label.textContent = `${MONTHS_ES[state.viewMonth]} ${state.viewYear}`;
    const first = new Date(state.viewYear, state.viewMonth, 1);
    const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const todayIso = isoDate(todayMidnight);

    let html = "";
    for (let i = 0; i < startOffset; i++) html += `<span class="cal-empty"></span>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(state.viewYear, state.viewMonth, day);
      const iso = isoDate(d);
      const isPast = d < todayMidnight;
      const isSunday = d.getDay() === 0;
      const disabled = isPast || isSunday;
      const cls = [
        "cal-day",
        iso === state.date ? "is-selected" : "",
        iso === todayIso ? "is-today" : "",
      ].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-cal-date="${iso}" ${disabled ? "disabled" : ""}>${day}</button>`;
    }
    grid.innerHTML = html;
    grid.querySelectorAll("[data-cal-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.date = btn.dataset.calDate;
        renderCalendar();
        renderSlots();
        syncSummary();
      });
    });
  }

  const bookedByDate = new Map();

  async function fetchBookedSlots(iso) {
    if (!iso || bookedByDate.has(iso)) return bookedByDate.get(iso) || [];
    try {
      const r = await fetch(`/api/public/appointments/slots?date=${encodeURIComponent(iso)}`);
      const j = await r.json();
      const arr = Array.isArray(j?.booked) ? j.booked : [];
      bookedByDate.set(iso, arr);
      return arr;
    } catch {
      return [];
    }
  }

  function isSlotInPastLima(dateIso, hhmm) {
    const todayLimaIso = new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
    if (dateIso !== todayLimaIso) return false;
    const limaNow = new Date(Date.now() - 5 * 3600 * 1000);
    const nowHm = `${String(limaNow.getUTCHours()).padStart(2, "0")}:${String(limaNow.getUTCMinutes()).padStart(2, "0")}`;
    return hhmm <= nowHm;
  }

  async function renderSlots() {
    const wrap = $("#cal-slots");
    const heading = $("#slots-heading");
    if (heading) heading.textContent = `Horarios · ${formatPrettyDate(state.date)}`;
    if (!wrap) return;
    const booked = await fetchBookedSlots(state.date);
    const bookedSet = new Set(booked);
    if (bookedSet.has(state.time) || isSlotInPastLima(state.date, state.time)) {
      const firstOpen = TIME_SLOTS.find((t) => !bookedSet.has(t) && !isSlotInPastLima(state.date, t));
      if (firstOpen) {
        state.time = firstOpen;
        syncSummary();
      }
    }
    wrap.innerHTML = TIME_SLOTS.map((t) => {
      const taken = bookedSet.has(t);
      const past = isSlotInPastLima(state.date, t);
      const dis = taken || past;
      return `<button type="button" class="slot-btn ${state.time === t && !dis ? "is-selected" : ""}" data-slot="${t}" ${dis ? "disabled" : ""} title="${taken ? "Horario reservado" : past ? "Hora ya transcurrida" : "Disponible"}">${t}${taken ? " · Ocupado" : ""}</button>`;
    }).join("");
    wrap.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.time = btn.dataset.slot;
        renderSlots();
        syncSummary();
      });
    });
  }

  $$("#gads-cards .gads-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.budget = Math.round(Number(card.dataset.amount || 170));
      state.tier = card.dataset.tier || "omnicanal";
      syncBudgetUI();
    });
  });

  $$("#citas-addons-row .choice-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lbl = btn.dataset.addon;
      if (!lbl) return;
      if (state.addons.includes(lbl)) state.addons = state.addons.filter((x) => x !== lbl);
      else state.addons.push(lbl);
      btn.classList.toggle("is-picked", state.addons.includes(lbl));
    });
  });

  $("#budget-slider")?.addEventListener("input", (ev) => {
    state.budget = Number(ev.target.value || 650);
    syncBudgetUI();
  });
  $("#budget-input")?.addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v >= 150) {
      state.budget = Math.min(20000, Math.round(v));
      syncBudgetUI();
    }
  });

  $$("#citas-modality-row .choice-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.modality = btn.dataset.modality;
      syncSummary();
    });
  });
  $$("#citas-catalog-row .choice-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.catalog = btn.dataset.catalog;
      syncSummary();
    });
  });

  $("#cal-prev")?.addEventListener("click", () => {
    state.viewMonth -= 1;
    if (state.viewMonth < 0) { state.viewMonth = 11; state.viewYear -= 1; }
    renderCalendar();
  });
  $("#cal-next")?.addEventListener("click", () => {
    state.viewMonth += 1;
    if (state.viewMonth > 11) { state.viewMonth = 0; state.viewYear += 1; }
    renderCalendar();
  });

  function buildGoogleCalendarUrl(a) {
    // Convert Lima local time (UTC-5) to UTC YYYYMMDDTHHMMSSZ
    const [y, m, d] = a.appointment_date.split("-").map(Number);
    const [hh, mm] = a.appointment_time.split(":").map(Number);
    const startUtc = new Date(Date.UTC(y, m - 1, d, hh + 5, mm, 0));
    const endUtc = new Date(startUtc.getTime() + 30 * 60 * 1000);
    const fmt = (dt) =>
      dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const title = `Cita FLEXQR · ${a.business_name || a.contact_name} (${a.code})`;
    const details = [
      `Código de cita: ${a.code}`,
      `Modalidad: ${a.modality}`,
      `Presupuesto estimado: S/ ${a.budget_pen}`,
      `Catálogo Web: ${a.wants_web_catalog}`,
      `WhatsApp contacto: ${a.whatsapp}`,
      a.notes ? `Notas: ${a.notes}` : "",
    ].filter(Boolean).join("\n");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmt(startUtc)}/${fmt(endUtc)}&details=${encodeURIComponent(details)}&ctz=America/Lima`;
  }

  function buildWhatsAppText(a) {
    return [
      `Hola Fabrizzio, acabo de agendar mi cita en FLEXQR (${a.code}):`,
      `- Nombre: ${a.contact_name}`,
      a.business_name ? `- Negocio: ${a.business_name} (${a.industry})` : `- Rubro: ${a.industry}`,
      `- Fecha y hora: ${formatPrettyDate(a.appointment_date)} a las ${a.appointment_time} (hora Perú)`,
      `- Modalidad: ${a.modality}`,
      `- Presupuesto aproximado: S/ ${a.budget_pen}`,
      `- Catálogo Web: ${a.wants_web_catalog}`,
      a.notes ? `- Comentario: ${a.notes}` : "",
    ].filter(Boolean).join("\n");
  }

  $("#citas-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const statusEl = $("#citas-status");
    const btn = $("#btn-submit-cita");
    const payload = {
      contact_name: $("#f-name")?.value.trim() || "",
      whatsapp: $("#f-whatsapp")?.value.trim() || "",
      business_name: $("#f-business")?.value.trim() || "",
      industry: $("#f-industry")?.value || "Boutique / Moda",
      modality: state.modality,
      appointment_date: state.date,
      appointment_time: state.time,
      budget_pen: state.budget,
      budget_tier: state.tier,
      wants_web_catalog: state.catalog,
      notes: [$("#f-notes")?.value.trim() || "", state.addons.length ? `Add-ons: ${state.addons.join(", ")}` : ""].filter(Boolean).join(" | "),
      source: params.get("origen") || "citas-web",
    };

    if (statusEl) { statusEl.textContent = "Guardando tu reserva…"; statusEl.className = "status-msg"; }
    if (btn) btn.disabled = true;

    try {
      const res = await fetch("/api/public/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar la cita.");
      const a = data.appointment;
      const waText = buildWhatsAppText(a);
      const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText)}`;
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(GMAIL_TO)}&su=${encodeURIComponent(`[Cita FLEXQR ${a.code}] ${a.business_name || a.contact_name}`)}&body=${encodeURIComponent(waText)}`;

      if ($("#conf-code")) $("#conf-code").textContent = a.code;
      if ($("#conf-summary")) {
        $("#conf-summary").textContent =
          `${a.contact_name}, reservaste el ${formatPrettyDate(a.appointment_date)} a las ${a.appointment_time} (${a.modality}) con presupuesto de S/ ${a.budget_pen}. Toca WhatsApp para enviarnos tu ficha prellenada ahora mismo.`;
      }
      if ($("#conf-wa")) $("#conf-wa").href = waUrl;
      if ($("#conf-gcal")) $("#conf-gcal").href = buildGoogleCalendarUrl(a);
      if ($("#conf-gmail")) $("#conf-gmail").href = gmailUrl;

      $("#conf-copy")?.addEventListener("click", async () => {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(waText);
          $("#conf-copy").textContent = "Resumen copiado";
        }
      }, { once: true });

      if ($("#citas-form-col")) $("#citas-form-col").hidden = true;
      if ($("#citas-confirm-col")) $("#citas-confirm-col").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (statusEl) { statusEl.textContent = err.message; statusEl.className = "status-msg err"; }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $("#conf-new")?.addEventListener("click", () => {
    if ($("#citas-confirm-col")) $("#citas-confirm-col").hidden = true;
    if ($("#citas-form-col")) $("#citas-form-col").hidden = false;
  });

  syncBudgetUI();
  syncSummary();
  renderCalendar();
  renderSlots();
})();
