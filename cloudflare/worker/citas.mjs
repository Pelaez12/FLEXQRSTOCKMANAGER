// Página pública dedicada /citas ("Hablemos de Negocios"):
// - Calendario interactivo estilo Calendly (fecha + horarios Perú UTC-5)
// - Selector de presupuesto interactivo estilo Google Ads (tarjetas recomendadas + slider + alcance)
// - Prellenado automático vía query params (?negocio=&rubro=&modalidad=&presupuesto=&catalogo=&nombre=&whatsapp=)
// Regla estricta: CERO emojis Unicode en este archivo.

import { hash, fail, isSuperAdminUser } from "./auth.mjs";

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const cleanStr = (v, max = 180) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const _apptSchemaChecked = new WeakSet();

async function ensureAppointmentsSchema(db) {
  const cacheKey = db?._rawDb || db;
  if (!cacheKey || typeof db !== "object" || _apptSchemaChecked.has(cacheKey)) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS business_appointments (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL,
          contact_name TEXT NOT NULL,
          whatsapp TEXT NOT NULL,
          business_name TEXT NOT NULL DEFAULT '',
          industry TEXT NOT NULL DEFAULT 'Boutique / Moda',
          modality TEXT NOT NULL DEFAULT 'Remota (Meet / Zoom)',
          appointment_date TEXT NOT NULL,
          appointment_time TEXT NOT NULL,
          budget_pen INTEGER NOT NULL DEFAULT 650,
          budget_tier TEXT NOT NULL DEFAULT 'negocio-web',
          wants_web_catalog TEXT NOT NULL DEFAULT 'Sí, quiero catálogo web tipo Xiliana Boutique',
          notes TEXT NOT NULL DEFAULT '',
          source TEXT NOT NULL DEFAULT 'citas-web',
          status TEXT NOT NULL DEFAULT 'pending',
          ip_hash TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        )`,
      )
      .run();
    const cols = (await db.prepare("SELECT name FROM pragma_table_info('business_appointments')").all())?.results || [];
    const colSet = new Set(cols.map((c) => c.name));
    if (!colSet.has("status")) {
      await db.prepare("ALTER TABLE business_appointments ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'").run().catch(() => {});
    }
    if (!colSet.has("ip_hash")) {
      await db.prepare("ALTER TABLE business_appointments ADD COLUMN ip_hash TEXT NOT NULL DEFAULT ''").run().catch(() => {});
    }
    await db
      .prepare("CREATE INDEX IF NOT EXISTS idx_bapp_date_time ON business_appointments(appointment_date, appointment_time)")
      .run();
    await db
      .prepare("CREATE INDEX IF NOT EXISTS idx_business_appointments_created ON business_appointments(created_at DESC)")
      .run();
    _apptSchemaChecked.add(cacheKey);
  } catch {
    // non-fatal
  }
}

export async function getBookedAppointmentSlots(env, dateStr = "") {
  const appointmentDate = cleanStr(dateStr, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) return { date: appointmentDate, booked: [] };
  const db = env?.XILIANA_DB;
  if (!db) return { date: appointmentDate, booked: [] };
  await ensureAppointmentsSchema(db);
  const res = await db
    .prepare("SELECT appointment_time FROM business_appointments WHERE appointment_date=? AND COALESCE(status,'pending')<>'cancelled'")
    .bind(appointmentDate)
    .all();
  const booked = [...new Set((res?.results || []).map((r) => r.appointment_time).filter(Boolean))];
  return { date: appointmentDate, booked };
}

export async function listAppointments(env, user) {
  if (!isSuperAdminUser(user)) fail(403, "Acceso restringido a superadministrador.");
  const db = env.XILIANA_DB;
  await ensureAppointmentsSchema(db);
  const rows = await db
    .prepare("SELECT id,code,contact_name,whatsapp,business_name,industry,modality,appointment_date,appointment_time,budget_pen,budget_tier,wants_web_catalog,notes,source,COALESCE(status,'pending') AS status,created_at FROM business_appointments ORDER BY appointment_date DESC, appointment_time DESC, created_at DESC LIMIT 200")
    .all();
  return { appointments: rows?.results || [] };
}

export async function updateAppointmentStatus(env, user, p = {}) {
  if (!isSuperAdminUser(user)) fail(403, "Acceso restringido a superadministrador.");
  const db = env.XILIANA_DB;
  await ensureAppointmentsSchema(db);
  const id = cleanStr(p.id, 80);
  const status = cleanStr(p.status, 24);
  if (!id || !["pending", "attended", "cancelled"].includes(status)) fail(400, "Datos de cita inválidos.");
  await db.prepare("UPDATE business_appointments SET status=? WHERE id=?").bind(status, id).run();
  return { ok: true, id, status };
}

export async function handleCreateAppointment(env, p = {}, request = null) {
  const contactName = cleanStr(p.contact_name || p.nombre, 100);
  const whatsapp = cleanStr(p.whatsapp || p.phone, 32);
  const businessName = cleanStr(p.business_name || p.negocio, 120);
  const industry = cleanStr(p.industry || p.rubro || "Boutique / Moda", 60);
  const modality = cleanStr(p.modality || p.modalidad || "Remota (Meet / Zoom)", 60);
  const appointmentDate = cleanStr(p.appointment_date || p.fecha, 20);
  const appointmentTime = cleanStr(p.appointment_time || p.hora, 16);
  const budgetPen = Math.max(50, Math.min(20000, Math.round(Number(p.budget_pen || p.presupuesto || 170) || 170)));
  const budgetTier = cleanStr(p.budget_tier || "negocio-web", 40);
  const wantsWebCatalog = cleanStr(p.wants_web_catalog || p.catalogo || "Sí, quiero catálogo web tipo Xiliana Boutique", 120);
  const notes = cleanStr(p.notes || p.notas, 500);
  const source = cleanStr(p.source || "citas-web", 60);

  if (contactName.length < 2) {
    return { status: 400, data: { error: "Escribe tu nombre para reservar la cita." } };
  }
  if (whatsapp.replace(/\D/g, "").length < 7) {
    return { status: 400, data: { error: "Ingresa un número de WhatsApp válido (ej. 992 272 521)." } };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
    return { status: 400, data: { error: "Selecciona una fecha en el calendario." } };
  }
  if (!/^\d{2}:\d{2}$/.test(appointmentTime)) {
    return { status: 400, data: { error: "Selecciona una hora disponible." } };
  }

  const id = crypto.randomUUID();
  const code = "CITA-" + String(Math.floor(1000 + Math.random() * 9000));
  const now = Math.floor(Date.now() / 1000);
  const rawIp = request?.headers?.get?.("CF-Connecting-IP") || request?.headers?.get?.("X-Forwarded-For") || "local";
  const ipHash = rawIp ? await hash(`citas:${rawIp}`) : "local";

  if (env?.XILIANA_DB) {
    await ensureAppointmentsSchema(env.XILIANA_DB);
    const rateRow = await env.XILIANA_DB.prepare(
      "SELECT COUNT(*) AS cnt FROM business_appointments WHERE ip_hash=? AND created_at>?",
    )
      .bind(ipHash, now - 3600)
      .first();
    if (Number(rateRow?.cnt || 0) >= 5) {
      return { status: 429, data: { error: "Has enviado demasiadas solicitudes en la última hora. Escríbenos por WhatsApp directo o intenta más tarde." } };
    }

    const dupSlot = await env.XILIANA_DB.prepare(
      "SELECT id FROM business_appointments WHERE appointment_date=? AND appointment_time=? AND COALESCE(status,'pending')<>'cancelled' LIMIT 1",
    )
      .bind(appointmentDate, appointmentTime)
      .first();
    if (dupSlot) {
      return { status: 409, data: { error: "Ese horario acaba de ser reservado. Por favor elige otro horario disponible." } };
    }

    await env.XILIANA_DB.prepare(
      `INSERT INTO business_appointments(
        id, code, contact_name, whatsapp, business_name, industry, modality,
        appointment_date, appointment_time, budget_pen, budget_tier, wants_web_catalog, notes, source, status, ip_hash, created_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?)`,
    )
      .bind(
        id,
        code,
        contactName,
        whatsapp,
        businessName,
        industry,
        modality,
        appointmentDate,
        appointmentTime,
        budgetPen,
        budgetTier,
        wantsWebCatalog,
        notes,
        source,
        ipHash,
        now,
      )
      .run();
  }

  return {
    status: 200,
    data: {
      ok: true,
      appointment: {
        id,
        code,
        contact_name: contactName,
        whatsapp,
        business_name: businessName,
        industry,
        modality,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        budget_pen: budgetPen,
        budget_tier: budgetTier,
        wants_web_catalog: wantsWebCatalog,
        notes,
        created_at: now,
      },
    },
  };
}

export async function notifyLeadAlert(env, eventType, payload = {}) {
  try {
    const hasTelegram = Boolean(env?.TELEGRAM_BOT_TOKEN && env?.TELEGRAM_CHAT_ID);
    const hasWebhook = Boolean(env?.LEAD_ALERT_WEBHOOK_URL);
    if (!hasTelegram && !hasWebhook) return { sent: false };

    let text = "";
    if (eventType === "appointment") {
      const waDigits = cleanStr(payload.whatsapp || "", 32).replace(/\D/g, "");
      const waUrl = waDigits ? `https://wa.me/${waDigits.startsWith("51") ? waDigits : "51" + waDigits}` : "";
      text = [
        `NUEVA CITA FLEXQR (${cleanStr(payload.code || "CITA", 24)})`,
        `Contacto: ${cleanStr(payload.contact_name || "", 100)}`,
        `WhatsApp: ${cleanStr(payload.whatsapp || "", 32)}${waUrl ? " -> " + waUrl : ""}`,
        payload.business_name ? `Negocio: ${cleanStr(payload.business_name, 120)} (${cleanStr(payload.industry || "", 60)})` : `Rubro: ${cleanStr(payload.industry || "", 60)}`,
        `Fecha y hora (Peru): ${cleanStr(payload.appointment_date || "", 20)} ${cleanStr(payload.appointment_time || "", 16)} (${cleanStr(payload.modality || "", 60)})`,
        `Presupuesto mensual aprox: S/ ${Number(payload.budget_pen || 170)}/mes (Plan: ${cleanStr(payload.budget_tier || "omnicanal", 40)})`,
        payload.notes ? `Notas: ${cleanStr(payload.notes, 300)}` : "",
      ].filter(Boolean).join("\n");
    } else if (eventType === "trial_signup") {
      text = [
        "NUEVA CUENTA DE PRUEBA (3 DIAS) - FLEXQR",
        `Nombre: ${cleanStr(payload.name || "", 100)}`,
        `Correo Gmail: ${cleanStr(payload.email || "", 140)}`,
        `Empresa creada: ${cleanStr(payload.company_name || "", 120)}`,
        `ID empresa: ${cleanStr(payload.company_id || "", 80)}`,
      ].join("\n");
    } else {
      text = `EVENTO FLEXQR (${cleanStr(eventType, 40)}): ${cleanStr(JSON.stringify(payload), 400)}`;
    }

    const tasks = [];
    if (hasTelegram) {
      tasks.push(
        fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
            disable_web_page_preview: true,
          }),
        }).catch(() => null),
      );
    }
    if (hasWebhook) {
      tasks.push(
        fetch(env.LEAD_ALERT_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: eventType,
            created_at: Math.floor(Date.now() / 1000),
            text,
            data: payload,
          }),
        }).catch(() => null),
      );
    }
    await Promise.all(tasks);
    return { sent: true };
  } catch {
    return { sent: false };
  }
}

export function renderCitasPageHtml(origin = "https://stock.comunidadfortaleza.com") {
  const canonical = `${origin}/citas`;
  return `<!doctype html>
<html lang="es-PE">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Agenda tu Cita y Presupuesto · Hablemos de Negocios | FLEXQR Perú</title>
  <meta name="description" content="Reserva en 1 minuto tu asesoría comercial gratuita de FLEXQR Stock Manager + Catálogo Web tipo Xiliana Boutique. Elige tu presupuesto al instante y agenda tu día y hora.">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
  <meta property="og:title" content="Hablemos de Negocios · Agenda tu Cita y Presupuesto | FLEXQR">
  <meta property="og:description" content="Elige tu presupuesto, día y hora (remota o presencial) para implementar FLEXQR Stock Manager + Facturación SUNAT + Catálogo Web.">
  <meta property="og:image" content="${esc(origin)}/screenshots/og-flexqr.jpg">
  <style>
    :root {
      --bg: #f3f7f6;
      --surface: #ffffff;
      --ink: #0f2421;
      --muted: #526763;
      --line: #d8e5e2;
      --primary: #0a6d62;
      --primary-soft: #e6f6f2;
      --accent: #1a73e8;
      --accent-soft: #e8f0fe;
      --radius: 16px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.45;
    }
    a { color: var(--primary); }
    .citas-topbar {
      background: #fff;
      border-bottom: 1px solid var(--line);
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .citas-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--ink);
      font-weight: 800;
      font-size: 15px;
    }
    .citas-brand img { width: 32px; height: 32px; border-radius: 8px; }
    .citas-top-links { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 10px 16px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      text-decoration: none;
      transition: transform .12s ease, background .15s ease, border-color .15s ease;
    }
    .btn:hover { background: #f6fbfa; border-color: #aac8c1; }
    .btn.primary { background: var(--primary); border-color: var(--primary); color: #fff; }
    .btn.primary:hover { background: #08584f; }
    .btn.whatsapp { background: #16a34a; border-color: #16a34a; color: #fff; }
    .btn.whatsapp:hover { background: #15803d; }
    .btn.gcal { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn.full { width: 100%; padding: 13px 18px; font-size: 15px; }

    .citas-shell {
      max-width: 1180px;
      margin: 24px auto 48px;
      padding: 0 18px;
      display: grid;
      grid-template-columns: 340px minmax(0, 1fr);
      gap: 22px;
      align-items: start;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 20px;
      box-shadow: 0 10px 28px rgba(10, 45, 40, 0.05);
    }
    .host-panel { position: sticky; top: 76px; display: flex; flex-direction: column; gap: 16px; }
    .host-head { display: flex; align-items: center; gap: 12px; }
    .host-avatar {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: var(--primary-soft);
      border: 1px solid #bfe3da;
      display: grid;
      place-items: center;
      overflow: hidden;
      flex-shrink: 0;
    }
    .host-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: var(--primary);
      background: var(--primary-soft);
      padding: 3px 9px;
      border-radius: 999px;
    }
    .host-panel h1 { font-size: 21px; margin: 6px 0 4px; line-height: 1.2; }
    .muted { color: var(--muted); font-size: 13px; margin: 0; }

    .summary-box {
      background: #f7fbfa;
      border: 1px solid #d2e7e2;
      border-radius: 12px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      font-size: 13px;
    }
    .summary-row { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
    .summary-row span { color: var(--muted); }
    .summary-row strong { text-align: right; color: var(--ink); }
    .summary-budget { font-size: 18px; color: var(--primary); }

    .xiliana-pill {
      display: block;
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px dashed #9ccbc0;
      background: #fff;
      text-decoration: none;
      font-size: 12px;
      color: var(--ink);
    }
    .xiliana-pill strong { color: var(--primary); display: block; margin-bottom: 2px; }

    .main-col { display: flex; flex-direction: column; gap: 20px; }
    .step-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .step-title { display: flex; align-items: center; gap: 10px; }
    .step-num {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      font-weight: 800;
      font-size: 13px;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
    }
    .step-head h2 { margin: 0; font-size: 17px; }

    /* Google Ads inspired Budget Cards + Slider */
    .gads-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }
    .gads-card {
      position: relative;
      text-align: left;
      border: 2px solid var(--line);
      border-radius: 14px;
      padding: 14px;
      background: #fff;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 5px;
      transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
    }
    .gads-card:hover { border-color: #93c5bd; }
    .gads-card.is-selected {
      border-color: var(--accent);
      background: #f5f9ff;
      box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.12);
    }
    .gads-rec {
      position: absolute;
      top: -10px;
      right: 12px;
      background: var(--accent);
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .gads-price { font-size: 20px; font-weight: 800; color: var(--ink); }
    .gads-name { font-size: 13px; font-weight: 700; color: var(--primary); }
    .gads-desc { font-size: 12px; color: var(--muted); }

    .gads-custom-box {
      border: 1px solid #d5e2f5;
      background: #fafcff;
      border-radius: 13px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gads-slider-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .gads-slider-row input[type="range"] { flex: 1 1 220px; accent-color: var(--accent); height: 6px; }
    .gads-amount-input {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1.5px solid #aac2ea;
      background: #fff;
      border-radius: 10px;
      padding: 6px 10px;
      font-weight: 800;
      font-size: 15px;
    }
    .gads-amount-input input {
      border: 0;
      outline: none;
      width: 78px;
      font-size: 16px;
      font-weight: 800;
      color: var(--ink);
    }
    .gads-meter-track {
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }
    .gads-meter-fill {
      height: 100%;
      background: linear-gradient(90deg, #0a6d62, #1a73e8);
      border-radius: 999px;
      transition: width .2s ease;
    }
    .gads-includes {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .inc-chip {
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      background: #eef3f2;
      color: #6b7f7b;
      font-weight: 600;
    }
    .inc-chip.is-on {
      background: var(--primary-soft);
      color: var(--primary);
    }

    /* Calendly inspired Calendar + Time Slots */
    .cal-grid-wrap {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(210px, 0.85fr);
      gap: 18px;
      align-items: start;
    }
    .cal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .cal-month-label { font-weight: 800; font-size: 15px; text-transform: capitalize; }
    .cal-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      text-align: center;
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .cal-days {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 6px;
    }
    .cal-day {
      aspect-ratio: 1 / 1;
      border-radius: 999px;
      border: 1px solid transparent;
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      display: grid;
      place-items: center;
      transition: background .12s ease, color .12s ease;
    }
    .cal-day:hover:not(:disabled) { background: #d2e3fc; }
    .cal-day.is-selected { background: var(--accent); color: #fff; }
    .cal-day.is-today { border-color: var(--accent); }
    .cal-day:disabled { background: transparent; color: #b5c3c0; cursor: not-allowed; font-weight: 500; }
    .cal-empty { aspect-ratio: 1 / 1; }

    .slots-col h3 { margin: 0 0 8px; font-size: 14px; }
    .slots-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .slot-btn {
      padding: 10px 8px;
      border-radius: 10px;
      border: 1.5px solid #bdd4f7;
      background: #fff;
      color: var(--accent);
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
      transition: all .12s ease;
    }
    .slot-btn:hover { background: var(--accent-soft); }
    .slot-btn.is-selected { background: var(--accent); border-color: var(--accent); color: #fff; }

    .choice-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .choice-chip {
      border: 1.5px solid var(--line);
      background: #fff;
      color: var(--ink);
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .choice-chip.is-picked {
      border-color: var(--primary);
      background: var(--primary-soft);
      color: var(--primary);
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .field { display: flex; flex-direction: column; gap: 5px; font-size: 13px; }
    .field.full { grid-column: 1 / -1; }
    .field span { font-weight: 700; color: var(--ink); }
    .field input, .field textarea, .field select {
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1.5px solid var(--line);
      font-family: inherit;
      font-size: 14px;
      background: #fff;
      color: var(--ink);
    }
    .field input:focus, .field textarea:focus { outline: none; border-color: var(--primary); }

    .status-msg { font-size: 13px; font-weight: 700; margin-top: 8px; }
    .status-msg.err { color: #c62828; }
    .status-msg.ok { color: var(--primary); }

    .confirm-box {
      text-align: center;
      padding: 26px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .confirm-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 15px;
      font-weight: 800;
      background: var(--primary-soft);
      color: var(--primary);
      padding: 6px 14px;
      border-radius: 999px;
    }
    .confirm-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: center;
      width: 100%;
      margin-top: 6px;
    }

    @media (max-width: 920px) {
      .citas-shell { grid-template-columns: 1fr; }
      .host-panel { position: static; }
      .gads-grid { grid-template-columns: 1fr; }
      .cal-grid-wrap { grid-template-columns: 1fr; }
      .form-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="citas-topbar">
    <a class="citas-brand" href="/">
      <img src="/icons/icon-192.png" alt="FLEXQR">
      <span>FLEXQR · Hablemos de Negocios</span>
    </a>
    <div class="citas-top-links">
      <a class="btn" href="https://xilianaboutique.comunidadfortaleza.com" target="_blank" rel="noopener">Ver ejemplo Catálogo Web</a>
      <a class="btn" href="/">Volver a FLEXQR</a>
    </div>
  </header>

  <main class="citas-shell" id="citas-root">
    <aside class="card host-panel">
      <div class="host-head">
        <div class="host-avatar"><img src="/icons/icon-192.png" alt="FLEXQR"></div>
        <div>
          <span class="eyebrow">Asesoría gratuita · 30 min</span>
          <h1>Agenda tu demo y cotización</h1>
        </div>
      </div>
      <p class="muted">Con <strong>Fabrizzio Peláez (FLEXQR Perú)</strong>. Elige tu presupuesto, fecha y hora: todo se prellena automáticamente para atenderte sin vueltas.</p>

      <div>
        <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Modalidad de la cita</div>
        <div class="choice-row" id="citas-modality-row">
          <button type="button" class="choice-chip is-picked" data-modality="Remota (Meet / Zoom)">Remota (Meet / Zoom)</button>
          <button type="button" class="choice-chip" data-modality="Presencial (Lima)">Presencial (Lima)</button>
        </div>
      </div>

      <div class="summary-box" aria-live="polite">
        <div class="summary-row"><span>Modalidad</span><strong id="sum-modality">Remota (Meet / Zoom)</strong></div>
        <div class="summary-row"><span>Día elegido</span><strong id="sum-date">Selecciona en calendario</strong></div>
        <div class="summary-row"><span>Hora (Perú)</span><strong id="sum-time">10:00</strong></div>
        <div class="summary-row"><span>Mensualidad estimada</span><strong class="summary-budget" id="sum-budget">S/ 249.90/mes</strong></div>
        <div class="summary-row"><span>Implementación única</span><strong id="sum-setup">S/ 1,590 (pago único)</strong></div>
        <div class="summary-row"><span>Catálogo Web</span><strong id="sum-catalog">Sí, tipo Xiliana Boutique</strong></div>
      </div>

      <a class="xiliana-pill" href="https://xilianaboutique.comunidadfortaleza.com" target="_blank" rel="noopener">
        <strong>Mira un catálogo web real en vivo</strong>
        <span>xilianaboutique.comunidadfortaleza.com (colores, tallas y stock conectados al POS)</span>
      </a>
    </aside>

    <section class="main-col" id="citas-form-col">
      <!-- PASO 1: PRESUPUESTO ESTILO GOOGLE ADS -->
      <article class="card">
        <div class="step-head">
          <div class="step-title">
            <span class="step-num">1</span>
            <h2>Elige tu presupuesto aproximado</h2>
          </div>
          <span class="muted">Pago transparente · Sin sorpresas</span>
        </div>

        <div class="gads-grid" id="gads-cards">
          <button type="button" class="gads-card" data-tier="emprendedor" data-amount="99.90" data-setup="390">
            <span class="gads-name">Emprendedor QR</span>
            <span class="gads-price">S/ 99.90/mes</span>
            <span class="gads-desc">1 sede · 2 usuarios · POS, QR, Caja Ciega y hasta 300 CPE SUNAT/mes (Impl. S/ 390).</span>
          </button>
          <button type="button" class="gads-card" data-tier="negocio" data-amount="169.90" data-setup="790">
            <span class="gads-name">Negocio Anti-Estafas</span>
            <span class="gads-price">S/ 169.90/mes</span>
            <span class="gads-desc">APK Yape/Plin con Voz + Arqueo Z Anti-Robo, Separados QR y Kárdex 13.1 (Impl. S/ 790).</span>
          </button>
          <button type="button" class="gads-card is-selected" data-tier="omnicanal" data-amount="249.90" data-setup="1590">
            <span class="gads-rec">Recomendado</span>
            <span class="gads-name">Omnicanal + Catálogo Web</span>
            <span class="gads-price">S/ 249.90/mes</span>
            <span class="gads-desc">Hasta 2 sedes + Catálogo Web SEO a medida sincronizado al stock tipo Xiliana (Impl. S/ 1,590).</span>
          </button>
          <button type="button" class="gads-card" data-tier="multisede" data-amount="379.90" data-setup="2590">
            <span class="gads-name">Multi-Sede Pro + GPS</span>
            <span class="gads-price">S/ 379.90/mes</span>
            <span class="gads-desc">3 sedes incluidas con Geocerca GPS automática, SEO Pro y soporte prioritario (Impl. S/ 2,590).</span>
          </button>
        </div>

        <div style="margin-top:12px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:7px;">Complementos opcionales (Add-ons):</div>
          <div class="choice-row" id="citas-addons-row">
            <button type="button" class="choice-chip" data-addon="Bot WhatsApp IA (+S/ 129.90/mes)" data-addon-monthly="129.90">Bot WhatsApp IA (+S/ 129.90/mes)</button>
            <button type="button" class="choice-chip" data-addon="Sede Adicional (+S/ 79.90/mes)" data-addon-monthly="79.90">Sede extra (+S/ 79.90/mes)</button>
            <button type="button" class="choice-chip" data-addon="Empresa/RUC Extra (+S/ 99.90/mes)" data-addon-monthly="99.90">Empresa / RUC extra (+S/ 99.90/mes)</button>
          </div>
        </div>

        <div class="gads-custom-box">
          <div class="gads-slider-row">
            <strong style="font-size:13px;">O ajusta tu mensualidad estimada (S/):</strong>
            <input type="range" id="budget-slider" min="99" max="900" step="10" value="250">
            <label class="gads-amount-input">
              <span>S/</span>
              <input type="number" id="budget-input" min="99" max="20000" step="10" value="250" aria-label="Presupuesto mensual en soles">
            </label>
          </div>
          <div class="gads-meter-track"><div class="gads-meter-fill" id="budget-meter" style="width:45%;"></div></div>
          <div style="font-size:12px;font-weight:700;color:var(--muted);">Alcance incluido según tu presupuesto mensual:</div>
          <div class="gads-includes" id="budget-includes"></div>
        </div>

        <div style="margin-top:14px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:7px;">¿Deseas también Catálogo Web conectado tipo Xiliana Boutique?</div>
          <div class="choice-row" id="citas-catalog-row">
            <button type="button" class="choice-chip is-picked" data-catalog="Sí, quiero catálogo web tipo Xiliana Boutique">Sí, quiero catálogo web</button>
            <button type="button" class="choice-chip" data-catalog="Solo sistema POS e inventario por ahora">Solo sistema POS</button>
            <button type="button" class="choice-chip" data-catalog="Quiero ver la muestra de Xiliana primero">Ver muestra primero</button>
          </div>
        </div>
      </article>

      <!-- PASO 2: CALENDARIO ESTILO CALENDLY -->
      <article class="card">
        <div class="step-head">
          <div class="step-title">
            <span class="step-num">2</span>
            <h2>Selecciona el día y la hora (Perú UTC-5)</h2>
          </div>
          <span class="muted">Lunes a Sábado</span>
        </div>

        <div class="cal-grid-wrap">
          <div>
            <div class="cal-header">
              <button type="button" class="btn" id="cal-prev" aria-label="Mes anterior">&lt;</button>
              <span class="cal-month-label" id="cal-month-label">Noviembre 2026</span>
              <button type="button" class="btn" id="cal-next" aria-label="Mes siguiente">&gt;</button>
            </div>
            <div class="cal-weekdays">
              <span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span>
            </div>
            <div class="cal-days" id="cal-days"></div>
          </div>

          <div class="slots-col">
            <h3 id="slots-heading">Horarios disponibles</h3>
            <div class="slots-grid" id="cal-slots"></div>
          </div>
        </div>
      </article>

      <!-- PASO 3: DATOS PRELLENADOS + CONFIRMACIÓN -->
      <article class="card">
        <div class="step-head">
          <div class="step-title">
            <span class="step-num">3</span>
            <h2>Tus datos para confirmar la cita</h2>
          </div>
          <span class="muted">Se prellena WhatsApp y Google Calendar</span>
        </div>

        <form id="citas-form">
          <div class="form-grid">
            <label class="field">
              <span>Tu nombre *</span>
              <input type="text" id="f-name" name="contact_name" placeholder="Ej. María Quispe" required>
            </label>
            <label class="field">
              <span>Tu WhatsApp *</span>
              <input type="tel" id="f-whatsapp" name="whatsapp" placeholder="Ej. 992 272 521" required>
            </label>
            <label class="field">
              <span>Nombre de tu negocio</span>
              <input type="text" id="f-business" name="business_name" placeholder="Ej. Xiliana Boutique / Botica Salud">
            </label>
            <label class="field">
              <span>Rubro del negocio</span>
              <select id="f-industry" name="industry">
                <option value="Boutique / Moda">Boutique / Ropa / Calzado</option>
                <option value="Botica / Farmacia">Botica / Farmacia</option>
                <option value="Restaurante / Café">Restaurante / Café</option>
                <option value="Clínica / Consultorio">Clínica / Consultorio</option>
                <option value="Bodega / Minimarket / Retail">Bodega / Minimarket / Retail</option>
                <option value="Otro negocio">Otro negocio</option>
              </select>
            </label>
            <label class="field full">
              <span>¿Algún detalle adicional? (opcional)</span>
              <textarea id="f-notes" name="notes" rows="2" placeholder="Ej. Tengo 2 sedes, quiero migrar mi Excel de 400 productos y conectar Yape anti-estafas..."></textarea>
            </label>
          </div>
          <div id="citas-status" class="status-msg" aria-live="polite"></div>
          <div style="margin-top:14px;">
            <button type="submit" class="btn primary full" id="btn-submit-cita">Confirmar cita y generar WhatsApp prellenado</button>
          </div>
        </form>
      </article>
    </section>

    <section class="card confirm-box" id="citas-confirm-col" hidden>
      <span class="eyebrow">CITA RESERVADA CON ÉXITO</span>
      <div class="confirm-code" id="conf-code">CITA-0000</div>
      <h2 style="margin:4px 0;">¡Tu espacio está separado!</h2>
      <p class="muted" id="conf-summary" style="max-width:520px;"></p>
      <div class="confirm-actions">
        <a class="btn whatsapp" id="conf-wa" href="#" target="_blank" rel="noopener">Abrir WhatsApp prellenado</a>
        <a class="btn gcal" id="conf-gcal" href="#" target="_blank" rel="noopener">Agregar a Google Calendar</a>
        <a class="btn" id="conf-gmail" href="#" target="_blank" rel="noopener">Enviar también por Gmail</a>
        <button type="button" class="btn" id="conf-copy">Copiar resumen</button>
      </div>
      <button type="button" class="btn" id="conf-new" style="margin-top:8px;">Modificar o agendar otra cita</button>
    </section>
  </main>

  <script src="/citas.js" defer></script>
</body>
</html>`;
}
