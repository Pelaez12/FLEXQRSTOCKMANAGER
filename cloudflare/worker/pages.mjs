import {
  PUBLIC_UPDATES,
  UPDATES_FAQ_FOR_AI,
  CURRENT_PUBLIC_VERSION,
  CURRENT_RELEASE_DATE,
  buildUpdatesJsonLd,
} from "./updates_data.mjs";
import { PLAN_CATALOG, ADDON_CATALOG } from "./plans.mjs";

export const escape = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const CONTACT_EMAIL = "fabrizziopelaez91@gmail.com";
const CONTACT_PHONE_DISPLAY = "+51 992 272 521";
const CONTACT_PHONE_TEL = "+51992272521";
const CONTACT_WHATSAPP_URL =
  "https://wa.me/51992272521?text=Hola%20Fabrizzio%2C%20te%20escribo%20desde%20FLEXQR%20Stock%20Manager.";

const SOCIAL_TIKTOK = "https://www.tiktok.com/@fabrizzio.pelaez";
const SOCIAL_LINKEDIN =
  "https://www.linkedin.com/in/fabrizzio-pelaez-bautista-2a29a7429";

const UI_PATHS = {
  spark: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z",
  rocket:
    "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0 M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  box: "m3 7 9-4 9 4v10l-9 4-9-4V7z m0 0 9 4 9-4 M12 11v10",
  cart: "M3 3h2l3 12h11l2-8H6 M9 21h.01 M18 21h.01",
  wallet: "M4 5h16v15H4z M4 5V3h13 M15 11h5v5h-5z",
  chart: "M4 3v18h17 M8 16v-4 M13 16V8 M18 16V5",
  search: "M21 21l-5-5 M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16",
  dress: "M9 3h6l-1.5 5 5.5 13H5l5.5-13L9 3z M9.5 10h5",
  utensils:
    "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3v7",
  tooth:
    "M7 4c-2.2 0-4 1.8-4 4.5 0 3.2 1.2 6.8 2.4 10.2.4 1.2 1.7 1.3 2.2.2L9.5 14c.4-1 1.6-1 2 0l1.9 4.9c.5 1.1 1.8 1 2.2-.2C16.8 15.3 18 11.7 18 8.5 18 5.8 16.2 4 14 4c-1.4 0-2.4.7-3.5.7S8.4 4 7 4z",
  store: "M3 9l1-5h16l1 5 M4 9v11h16V9 M9 20v-6h6v6",
  alert:
    "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
  plus: "M12 5v14 M5 12h14",
  check: "M5 12l5 5L20 7",
  close: "m6 6 12 12 M6 18 18 6",
  zoom: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.35-4.35 M11 8v6 M8 11h6",
  android:
    "M5 10h14v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7z M7 10a5 5 0 0 1 10 0 M8 5l-1.5-2 M16 5l1.5-2 M9.5 8h.01 M14.5 8h.01",
  apple:
    "M12 7c1.6 0 2.7-1 3.8-1 1.5 0 2.8.8 3.5 2-3.1 1.7-2.6 6 .6 7.2-.6 1.5-1.4 2.9-2.5 3.9-.9.8-1.9.9-2.8.4-.9-.5-1.7-.5-2.6 0-.9.5-1.9.4-2.8-.4-2.4-2.2-4.2-6.3-2.6-9.8.9-2 2.6-3.3 4.4-3.3 1.2 0 2 .6 2.8.6 M12 5c.1-1.5 1.2-2.7 2.6-3",
  arrowUpRight: "M7 17 17 7 M7 7h10v10",
  arrowRight: "M5 12h14 M13 6l6 6-6 6",
  arrowDown: "M12 5v14 M6 13l6 6 6-6",
  refresh: "M21 12a9 9 0 1 1-2.64-6.36L21 8 M21 3v5h-5",
  bug: "M8 2l1.88 1.88 M14.12 3.88L16 2 M9 7.13v-1a3 3 0 1 1 6 0v1 M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z M12 20v-9 M6.53 9C4.6 8.8 3 7.1 3 5 M6 13H2 M3 21c0-2.1 1.7-3.9 3.8-4 M20.97 5c0 2.1-1.6 3.8-3.5 4 M22 13h-4 M17.2 17c2.1.1 3.8 1.9 3.8 4",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6",
};

const uiIcon = (name, size = 16) =>
  `<svg class="ui-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${UI_PATHS[name] || UI_PATHS.spark}"/></svg>`;

const brandLogoImg = (size = 40) =>
  `<img src="/icons/icon-192.png" alt="Logo oficial de FLEXQR" class="brand-logo-img" width="${size}" height="${size}" decoding="async">`;

const fcLogoImg = (size = 24) =>
  `<img src="/icons/flexcoreos-192.png" alt="Logo oficial de FLEXCOREOS" class="fc-logo-img" width="${size}" height="${size}" loading="lazy" decoding="async">`;

const tiktokLogoImg = (size = 18) =>
  `<img src="/icons/tiktok-official.png" alt="Logo oficial de TikTok" class="social-logo-img" width="${size}" height="${size}" loading="lazy" decoding="async">`;

const linkedinLogoImg = (size = 18) =>
  `<img src="/icons/linkedin-official.png" alt="Logo oficial de LinkedIn" class="social-logo-img" width="${size}" height="${size}" loading="lazy" decoding="async">`;

const brand = `<a class="brand" href="/" aria-label="FLEXQR Stock Manager, inicio">${brandLogoImg(40)}<span><strong>FLEX<span class="brand-qr">QR</span></strong><small>Multi-Empresas · Perú</small></span></a>`;

const nav = `<header class="header"><div class="wrap nav">${brand}<nav aria-label="Navegación principal"><a href="/#demo">Demo del sistema</a><a href="/#conoce-el-sistema">Conoce más</a><a href="/actualizaciones" class="nav-updates-link">Actualizaciones <b class="nav-ver-pill">${CURRENT_PUBLIC_VERSION}</b></a><a href="/#paso-a-paso">Paso a paso</a><a href="/#app-movil">App Móvil</a><a class="button accent small" href="/login?modo=registro">${uiIcon("rocket", 14)}<span>¿Primera vez? Probar negocio</span></a><a class="button small" href="/login"><span>Ya tengo cuenta</span>${uiIcon("arrowUpRight", 14)}</a></nav></div></header>`;

const floatingSocialRail = `<aside class="creator-side-rail" aria-label="Redes sociales de Fabrizzio Peláez">
  <div class="rail-head">
    ${fcLogoImg(28)}
    <div><strong>Fabrizzio Peláez</strong><small>Sígueme para novedades</small></div>
  </div>
  <a class="rail-social-btn is-tiktok" href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer" aria-label="Seguir a Fabrizzio Peláez en TikTok">
    ${tiktokLogoImg(20)}<span>TikTok</span>
  </a>
  <a class="rail-social-btn is-linkedin" href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer" aria-label="Conectar con Fabrizzio Peláez en LinkedIn">
    ${linkedinLogoImg(20)}<span>LinkedIn</span>
  </a>
  <button type="button" class="rail-social-btn is-business" data-open-business-modal="1" aria-label="Hablemos de Negocios">
    ${uiIcon("spark", 16)}<span>Hablemos de Negocios</span>
  </button>
  <button type="button" class="rail-social-btn is-bug" data-open-bug-modal="1" aria-label="¿Encontraste un error o bug? Repórtalo">
    ${uiIcon("bug", 16)}<span>Reportar bug</span>
  </button>
</aside>`;

const publicBusinessModalHtml = `<div id="public-business-modal" class="bug-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="pub-biz-title" hidden>
  <div class="bug-modal-box pub-biz-box">
    <div class="bug-modal-head">
      <div>
        <span class="shot-tag">HABLEMOS DE NEGOCIOS · ASESORÍA Y CATÁLOGO WEB</span>
        <h3 id="pub-biz-title">Cotiza tu Sistema + Catálogo Web como Xiliana Boutique</h3>
      </div>
      <button type="button" class="lb-close-btn" id="pub-biz-close" aria-label="Cerrar">${uiIcon("close", 18)}</button>
    </div>
    <p class="bug-modal-sub">Responde estas 4 preguntas clave para conocer tu disponibilidad, modalidad de cita, presupuesto y enviarte el link real en vivo.</p>
    <div class="pub-biz-questions" id="pub-biz-form">
      <div class="pub-biz-block">
        <strong>1. ¿Cómo prefieres nuestra cita?</strong>
        <div class="pub-biz-choices">
          <button type="button" class="pub-biz-btn is-picked" data-pbz-field="modality" data-pbz-val="Cita Remota (Google Meet / Zoom)">Cita Remota (Google Meet / Zoom)</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="modality" data-pbz-val="Cita Presencial (Lima)">Cita Presencial (Visita en tienda)</button>
        </div>
      </div>
      <div class="pub-biz-block">
        <strong>2. ¿Qué días y horario tienes disponible?</strong>
        <div class="pub-biz-choices">
          <button type="button" class="pub-biz-btn" data-pbz-field="day" data-pbz-val="Hoy">Hoy</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="day" data-pbz-val="Mañana">Mañana</button>
          <button type="button" class="pub-biz-btn is-picked" data-pbz-field="day" data-pbz-val="Esta semana">Esta semana</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="slot" data-pbz-val="Mañana (9am - 1pm)">9am - 1pm</button>
          <button type="button" class="pub-biz-btn is-picked" data-pbz-field="slot" data-pbz-val="Tarde (2pm - 6pm)">2pm - 6pm</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="slot" data-pbz-val="Noche (6pm - 9pm)">6pm - 9pm</button>
        </div>
        <input type="text" id="pub-biz-detail" placeholder="Tu negocio / rubro y hora exacta o distrito (opcional)" maxlength="140">
      </div>
      <div class="pub-biz-block">
        <strong>3. ¿Cuál es tu presupuesto estimado para el sistema?</strong>
        <div class="pub-biz-choices">
          <button type="button" class="pub-biz-btn" data-pbz-field="budget" data-pbz-val="Plan Emprendedor (S/ 99.90 - S/ 169.90/mes · Impl. S/ 390)">S/ 99.90 - S/ 169.90/mes</button>
          <button type="button" class="pub-biz-btn is-picked" data-pbz-field="budget" data-pbz-val="Sistema + Catálogo Web SEO (Impl. S/ 1,590 · S/ 249.90/mes)">Impl. S/ 1,590 (Web + POS)</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="budget" data-pbz-val="Proyecto Multi-Sede Pro + SEO (Impl. S/ 2,590+ · S/ 379.90/mes)">S/ 2,590+ (Multi-sede + SEO)</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="budget" data-pbz-val="Necesito asesoría de presupuesto">Asesoría de plan</button>
        </div>
      </div>
      <div class="pub-biz-block">
        <strong>4. ¿Deseas también Catálogo Web en vivo tipo Xiliana Boutique?</strong>
        <div class="pub-biz-choices">
          <button type="button" class="pub-biz-btn is-picked" data-pbz-field="webCatalog" data-pbz-val="Sí, Sistema + Catálogo Web como Xiliana Boutique">Sí, Sistema + Catálogo Web como Xiliana Boutique</button>
          <button type="button" class="pub-biz-btn" data-pbz-field="webCatalog" data-pbz-val="Solo Sistema de Inventario, POS y SUNAT">Solo Inventario, POS y SUNAT</button>
        </div>
        <div class="pub-biz-showcase">
          <div>
            <strong>Ejemplo real en vivo: Xiliana Boutique</strong>
            <small>Con múltiples colores, tallas y stock en tiempo real: https://xilianaboutique.comunidadfortaleza.com</small>
          </div>
          <a class="button small" href="https://xilianaboutique.comunidadfortaleza.com" target="_blank" rel="noopener noreferrer">Ver Xiliana Boutique ↗</a>
        </div>
      </div>
    </div>
    <div class="bug-modal-foot">
      <div class="bug-modal-alt">
        <a class="button small" id="pub-biz-citas" href="/citas" target="_blank" rel="noopener noreferrer">${uiIcon("spark", 14)}<span>Calendario /citas prellenado</span></a>
        <a class="button small" id="pub-biz-gmail" href="mailto:${CONTACT_EMAIL}" target="_blank" rel="noopener noreferrer">${uiIcon("mail", 14)}<span>Gmail</span></a>
      </div>
      <a class="button primary" id="pub-biz-wa" href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer"><span>Enviar respuestas por WhatsApp →</span></a>
    </div>
  </div>
</div>`;

const publicBugModalHtml = `<div id="public-bug-modal" class="bug-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="pub-bug-title" hidden>
  <form class="bug-modal-box" id="public-bug-form" novalidate>
    <div class="bug-modal-head">
      <div>
        <span class="shot-tag">SOPORTE DIRECTO · FABRIZZIO PELÁEZ</span>
        <h3 id="pub-bug-title">¿Encontraste un error o bug? Repórtalo</h3>
      </div>
      <button type="button" class="lb-close-btn" id="pub-bug-close" aria-label="Cerrar">${uiIcon("close", 18)}</button>
    </div>
    <p class="bug-modal-sub">Completa estos datos y abriremos Gmail prellenado dirigido a <strong>${CONTACT_EMAIL}</strong> con la información técnica automática.</p>
    <div id="pub-bug-alert" class="demo-red-alert" role="alert" hidden></div>
    <div class="bug-modal-fields">
      <label><span>Tipo de problema *</span>
        <select name="category" id="pub-bug-category">
          <option value="Error visual o pantalla cortada">Error visual o pantalla cortada</option>
          <option value="Botón no responde o enlace roto">Botón no responde o enlace roto</option>
          <option value="Error en el demo interactivo">Error en el demo interactivo</option>
          <option value="Error al iniciar sesión con Google">Error al iniciar sesión con Google</option>
          <option value="Sugerencia o mejora">Sugerencia o mejora</option>
        </select>
      </label>
      <label><span>¿En qué apartado ocurrió? *</span>
        <input type="text" name="section" id="pub-bug-section" value="Página principal / Demo" maxlength="100">
      </label>
      <label class="full"><span>Describe qué pasó *</span>
        <textarea name="detail" id="pub-bug-detail" rows="3" maxlength="1200" placeholder="Cuéntanos qué estabas haciendo y qué error viste…"></textarea>
      </label>
      <label class="full"><span>Tu nombre o negocio (opcional)</span>
        <input type="text" name="reporter" id="pub-bug-reporter" maxlength="120" placeholder="Ej. Ana · Boutique Moda">
      </label>
    </div>
    <div class="bug-modal-foot">
      <div class="bug-modal-alt">
        <button type="button" class="button small" id="pub-bug-mailto">${uiIcon("mail", 14)}<span>App correo</span></button>
        <button type="button" class="button small" id="pub-bug-wa"><span>WhatsApp</span></button>
      </div>
      <button type="submit" class="button primary">${uiIcon("mail", 15)}<span>Abrir Gmail prellenado →</span></button>
    </div>
  </form>
</div>`;

const footer = `<footer class="footer"><div class="wrap footer-grid"><div>${brand}<p>Inventario inteligente, punto de venta POS, múltiples sedes, contactos móviles, alertas de stock mínimo y facturación electrónica SUNAT para negocios en Perú.</p><div class="footer-socials"><a href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer">${tiktokLogoImg(18)}<span>TikTok @fabrizzio.pelaez</span></a><a href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer">${linkedinLogoImg(18)}<span>LinkedIn Fabrizzio Peláez</span></a></div></div><nav aria-label="Mapa del sitio y enlaces legales"><a href="/login?modo=registro">Probar para mi negocio</a><a href="/actualizaciones">Actualizaciones y cómo funciona (${CURRENT_PUBLIC_VERSION})</a><a href="/#demo">Demo interactivo real</a><a href="/#conoce-el-sistema">Conoce más del sistema</a><a href="/sitemap.html">Mapa del sitio (Sitemap)</a><a href="/privacidad">Privacidad</a><a href="/terminos">Términos de uso</a><a href="/soporte">Soporte</a><a href="/eliminar-datos">Solicitar eliminación de datos</a></nav><div><div class="footer-company-badge">${fcLogoImg(30)}<div><strong>FLEXQR por FLEXCOREOS</strong><small>Comunidad Fortaleza · Perú</small></div></div><p>Plataforma Multi-Empresas con bases aisladas por negocio.<br>Lima, Perú · Atención a nivel nacional.<br><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a><br><a href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">WhatsApp: ${CONTACT_PHONE_DISPLAY}</a></p><button type="button" class="footer-bug-cta" data-open-bug-modal="1">${uiIcon("bug", 14)}<span>¿Encontraste un error o bug? Repórtalo</span></button></div></div><div class="wrap footer-note"><span>© 2026 FLEXQR Stock Manager · por FLEXCOREOS</span><span>Hecho para dueños de negocio que quieren orden real sin complicarse.</span></div></footer>`;

const SYSTEM_SHOTS = [
  {
    id: "resumen",
    category: "resumen",
    tag: "Panel Principal",
    title: "Resumen del negocio en tiempo real",
    desc: "Visualiza ventas del periodo, ticket promedio, tendencia diaria y desglose por medios de pago (Efectivo, Yape/Plin y Tarjeta) en un solo vistazo.",
    img: "/screenshots/resumen.webp",
    alt: "Captura real del Resumen del negocio en FLEXQR Stock Manager con KPIs y gráficas de ventas",
  },
  {
    id: "inventario",
    category: "inventario",
    tag: "Control de Stock",
    title: "Inventario multi-sede con alertas automáticas",
    desc: "Filtra por categoría, busca por código o nombre, detecta duplicados, traslada existencias entre sedes y recibe alertas cuando un producto baja del mínimo.",
    img: "/screenshots/inventario.webp",
    alt: "Captura real del módulo de Inventario en FLEXQR Stock Manager con tabla de productos y estados de stock",
  },
  {
    id: "nuevo-producto",
    category: "producto",
    tag: "Registro Guiado",
    title: "Formulario paso a paso horizontal con alertas",
    desc: "Pensado para ser fácil de usar incluso en personas mayores: 5 pasos claros, datos obligatorios ordenados horizontalmente y alertas rojas si falta foto o dato.",
    img: "/screenshots/nuevo-producto.webp",
    alt: "Captura real del formulario horizontal Nuevo Producto paso a paso en FLEXQR Stock Manager",
  },
  {
    id: "pos",
    category: "pos",
    tag: "Ventas Rápidas",
    title: "Punto de Venta (POS) táctil con SUNAT",
    desc: "Selecciona productos con un toque, arma el carrito al instante, consulta DNI/RUC en RENIEC y SUNAT y emite Boleta Electrónica o Nota de Venta.",
    img: "/screenshots/pos.webp",
    alt: "Captura real del Punto de Venta POS en FLEXQR Stock Manager con catálogo visual y carrito de cobro",
  },
  {
    id: "caja",
    category: "caja",
    tag: "Arqueo y Turnos",
    title: "Control de Caja, Cierre Ciego y Reporte Z",
    desc: "Registra apertura, entradas y retiros de efectivo, activa el modo Cierre Ciego para evitar descuadres y genera el Reporte Z de cada turno.",
    img: "/screenshots/caja.webp",
    alt: "Captura real del módulo de Control de Caja y Arqueo Z en FLEXQR Stock Manager",
  },
  {
    id: "reportes",
    category: "reportes",
    tag: "Crecimiento",
    title: "Reportes mensuales y exportación de ventas",
    desc: "Compara tu evolución mes a mes, mide el ticket promedio y descarga reportes listos para tu contabilidad o toma de decisiones.",
    img: "/screenshots/reportes.webp",
    alt: "Captura real del módulo de Reportes de ventas mensuales en FLEXQR Stock Manager",
  },
];

const FAQ_ITEMS = [
  {
    q: "¿Cómo funciona el demo interactivo de FLEXQR Stock Manager?",
    a: "El demo de esta página replica la estética y el funcionamiento del panel real usando datos de prueba cargados en tu navegador. Puedes cambiar entre rubros (Boutique, Restaurante, Clínica), simular ventas en el POS, agregar productos y probar las alertas rojas sin crear cuenta ni sobrecargar el sistema.",
  },
  {
    q: "¿Sirve para facturación electrónica SUNAT y consultas RENIEC/SUNAT en Perú?",
    a: "Sí. FLEXQR permite empezar con Notas de Venta internas o activar Boletas de Venta Electrónicas (B001) y Facturas Electrónicas (F001) validando RUC de 11 dígitos, DNI de 8 dígitos y régimen IGV 18% o exonerado.",
  },
  {
    q: "¿Puedo administrar varias empresas o múltiples sedes desde una sola cuenta?",
    a: "Sí. La arquitectura Multi-Empresas te permite crear y cambiar entre varios negocios con inventario, sedes, cajas, clientes y configuración SUNAT 100% aislados entre sí.",
  },
  {
    q: "¿Puedo instalar FLEXQR como aplicativo en mi celular Android o iPhone?",
    a: "Sí. FLEXQR es una aplicación web instalable (PWA) que se agrega a la pantalla principal de Android (Chrome) y iPhone (Safari) sin ocupar memoria pesada, permitiendo cobrar, contar stock y recibir alertas de stock mínimo.",
  },
  {
    q: "¿Cómo empiezo a configurar mi negocio paso a paso?",
    a: "Pulsa «¿Es tu primera vez o deseas probar para tu negocio?», inicia sesión con tu Gmail y nuestro asistente de 6 pasos te guiará para cargar tu nombre comercial, sedes, stock mínimo, inventario, contactos del celular, SUNAT y la app móvil.",
  },
];

const BRAND_ALTERNATE_NAMES = [
  "Flex QR",
  "Flex QR Stock Manager",
  "FLEXQR",
  "FLEXQR Stock Manager",
  "FlexQR Perú",
  "FLEX QR Inventario",
  "FLEX QR POS",
  "FLEXCOREOS Stock Manager",
];

export const SEO_LANDING_PAGES = [
  {
    path: "/flex-qr-stock-manager",
    navLabel: "Flex QR Stock Manager (Guía oficial)",
    eyebrow: "PLATAFORMA OFICIAL · FLEX QR / FLEXQR PERÚ",
    title: "Flex QR Stock Manager (FLEXQR) · Sistema de Inventario, POS y SUNAT en Perú",
    h1: "Flex QR Stock Manager: tu inventario, caja y SUNAT en un solo lugar.",
    description:
      "Sitio oficial de Flex QR Stock Manager (FLEXQR por FLEXCOREOS). Control de stock multi-empresas, punto de venta POS, alertas de reposición, app móvil PWA y facturación SUNAT en Perú.",
    keywords:
      "flex qr stock manager, flex qr, flexqr stock manager, flex qr inventario, flex qr pos peru, sistema flex qr, flexcoreos, comunidad fortaleza",
    intro:
      "Si buscaste «Flex QR Stock Manager» o «FLEXQR», llegaste a la plataforma oficial creada en Perú por Fabrizzio Peláez (FLEXCOREOS · Comunidad Fortaleza). Diseñada para que cualquier dueño de negocio ordene su stock, sedes, ventas y comprobantes SUNAT sin complicaciones.",
    shot: "/screenshots/resumen.webp",
    shotAlt: "Panel oficial de Flex QR Stock Manager mostrando KPIs, ventas y control de negocio en Perú",
    highlights: [
      ["Multi-Empresas real", "Administra uno o varios negocios desde tu cuenta Gmail con inventarios, sedes, clientes y cajas 100% separados."],
      ["Demo idéntico al producto real", "Prueba Resumen, Inventario, POS y Caja SUNAT directamente en el navegador antes de registrar tu negocio."],
      ["Asistente guiado de 6 pasos", "Registra nombre comercial, sedes, stock mínimo, inventario rápido, contactos del celular y SUNAT con alertas claras."],
      ["App móvil en Android y iPhone", "Se instala en 2 segundos como aplicativo PWA sin ocupar memoria pesada, lista para cobrar y contar stock."],
    ],
  },
  {
    path: "/sistema-inventario-boutiques-peru",
    navLabel: "Sistema de Inventario para Boutiques",
    eyebrow: "SOLUCIÓN PARA MODA Y BOUTIQUES · FLEX QR",
    title: "Sistema de Inventario para Boutiques y Tiendas de Ropa en Perú · Flex QR Stock Manager",
    h1: "Sistema de inventario y POS para boutiques y tiendas de ropa en Perú.",
    description:
      "Controla tallas, colores, códigos SKU, fotos de prendas, proveedores y stock entre sedes para tu boutique o tienda de moda en Perú con Flex QR Stock Manager.",
    keywords:
      "sistema de inventario para boutiques peru, software tienda de ropa lima, control de tallas y colores, pos boutique gamarra, flex qr stock manager",
    intro:
      "Pensado para boutiques, showrooms y tiendas de moda en Lima y todo el Perú: registra prendas paso a paso con SKU, costo, talla, color, calificación de proveedor y hasta 3 fotografías sincronizadas.",
    shot: "/screenshots/inventario.webp",
    shotAlt: "Módulo de inventario para boutiques en Flex QR Stock Manager con tallas, precios y alertas de stock",
    highlights: [
      ["Control por SKU, talla y color", "Cada prenda tiene código propio (o generado automáticamente), precio de costo, talla, color y stock por sede."],
      ["Registro guiado de productos", "Formulario horizontal de 5 pasos con auto-avance y alertas rojas si falta foto o dato obligatorio."],
      ["Traslados entre tienda y almacén", "Mueve stock entre sucursales con trazabilidad completa y alertas automáticas cuando quedan pocas unidades."],
      ["Ventas rápidas con Yape, Plin y POS", "Cobra en segundos, descuenta inventario al instante y emite Boleta Electrónica o Nota de Venta."],
    ],
  },
  {
    path: "/sistema-pos-restaurantes-peru",
    navLabel: "Sistema POS para Restaurantes",
    eyebrow: "SOLUCIÓN PARA RESTAURANTES Y CAFÉS · FLEX QR",
    title: "Sistema POS y Control de Caja para Restaurantes en Perú · Flex QR Stock Manager",
    h1: "Punto de venta POS, control de caja y Arqueo Z para restaurantes.",
    description:
      "Lleva el control de ventas en efectivo, Yape/Plin y tarjeta, evita descuadres con Cierre Ciego y emite comprobantes SUNAT en tu restaurante o cafetería con Flex QR Stock Manager.",
    keywords:
      "sistema pos para restaurantes peru, control de caja restaurante, arqueo z yape plin, sistema para cafeteria peru, flex qr pos",
    intro:
      "Evita fugas de efectivo y desorden al cierre del día. Con Flex QR Stock Manager separas cobros en efectivo de Yape/Plin y tarjetas, realizas arqueos por billetes y monedas y vigilas tus insumos clave.",
    shot: "/screenshots/pos.webp",
    shotAlt: "Punto de venta POS táctil de Flex QR Stock Manager con carrito y cobro rápido",
    highlights: [
      ["Cobro táctil en 2 toques", "Catálogo visual para sumar productos al carrito sin demoras en hora punta desde PC, tablet o celular."],
      ["Control de caja y Cierre Ciego", "Tu cajero cuenta el efectivo físico sin ver el esperado, reduciendo descuadres con Reporte Z automático."],
      ["Separación de medios de pago", "Distingue cuánto entró en efectivo en gaveta frente a transferencias Yape/Plin y POS externo."],
      ["Boletas y Facturas SUNAT", "Consulta DNI o RUC automáticamente y entrega comprobantes ordenados en cada venta."],
    ],
  },
  {
    path: "/sistema-inventario-clinicas-peru",
    navLabel: "Inventario para Clínicas y Consultorios",
    eyebrow: "SOLUCIÓN PARA CLÍNICAS Y CONSULTORIOS · FLEX QR",
    title: "Sistema de Inventario para Clínicas y Consultorios en Perú · Flex QR Stock Manager",
    h1: "Control de insumos, alertas de stock mínimo y cobranza para clínicas.",
    description:
      "No te quedes sin materiales clave en tu clínica dental, consultorio médico o centro estético. Controla insumos, múltiples sedes y boletas SUNAT con Flex QR Stock Manager.",
    keywords:
      "sistema de inventario para clinicas peru, control de insumos clinica dental, software consultorio peru, alertas stock minimo, flex qr stock manager",
    intro:
      "En una clínica o consultorio quedarse sin un insumo detiene las citas. Flex QR Stock Manager vigila tu stock mínimo en cada sede o consultorio y te avisa antes de que se agote.",
    shot: "/screenshots/caja.webp",
    shotAlt: "Control de caja y seguimiento operativo para clínicas y negocios en Flex QR Stock Manager",
    highlights: [
      ["Alertas automáticas de reposición", "Define el stock mínimo por producto o insumo y recibe avisos visuales y notificaciones en tu celular."],
      ["Padrón de pacientes y clientes", "Importa contactos desde tu celular o registra clientes validando DNI/RUC en segundos."],
      ["Múltiples sedes o boxes", "Lleva existencias separadas por consultorio o almacén central con historial de movimientos."],
      ["Reportes mensuales claros", "Revisa ingresos, ticket promedio y evolución mes a mes desde cualquier dispositivo."],
    ],
  },
  {
    path: "/facturacion-electronica-sunat-pymes",
    navLabel: "Facturación Electrónica SUNAT Perú",
    eyebrow: "COMPROBANTES ELECTRÓNICOS PERÚ · FLEX QR",
    title: "Facturación Electrónica SUNAT para Negocios y PYMEs en Perú · Flex QR Stock Manager",
    h1: "Boletas B001, Facturas F001 y consulta RENIEC/SUNAT sin enredos.",
    description:
      "Emite Notas de Venta internas o Boletas y Facturas Electrónicas SUNAT con validación de RUC 11 dígitos, DNI 8 dígitos y cálculo automático de IGV en Flex QR Stock Manager.",
    keywords:
      "facturacion electronica sunat peru, emitir boletas y facturas pymes, consulta ruc dni reniec pos, sistema ventas sunat peru, flex qr",
    intro:
      "Empieza vendiendo desde el minuto uno con Notas de Venta internas y activa la emisión de Boletas (B001) y Facturas (F001) SUNAT cuando estés listo, probando primero en Modo Beta seguro.",
    shot: "/screenshots/reportes.webp",
    shotAlt: "Reportes de ventas y comprobantes electrónicos SUNAT en Flex QR Stock Manager",
    highlights: [
      ["Validación automática RUC y DNI", "Autocompleta razón social y dirección fiscal consultando DNI (8 dígitos) y RUC (11 dígitos)."],
      ["Gravado IGV 18% o Exonerado 0%", "Configura tu régimen tributario desde el asistente paso a paso con desglose automático en cada ticket."],
      ["Modo Prueba SUNAT Beta", "Ensaya todo tu flujo de emisión y descarga XML/CDR sin riesgo tributario antes de pasar a vivo."],
      ["Todo unido al inventario y caja", "Cada comprobante emitido descuenta stock y cuadra tu turno de caja automáticamente."],
    ],
  },
  {
    path: "/control-de-stock-multi-sedes",
    navLabel: "App de Stock Multi-Empresas y Sedes",
    eyebrow: "APP MÓVIL PWA Y MULTI-EMPRESAS · FLEX QR",
    title: "App de Control de Stock Multi-Empresas y Multi-Sedes para Celular · Flex QR Stock Manager",
    h1: "Controla varias empresas y sedes desde tu celular Android o iPhone.",
    description:
      "Instala Flex QR Stock Manager en tu móvil, cambia entre múltiples empresas con bases aisladas, gestiona permisos por rol y controla tu inventario en tiempo real.",
    keywords:
      "app control de stock celular peru, sistema multi empresas inventario, control de inventario varias sedes, pwa inventario android iphone, flex qr stock manager",
    intro:
      "Lleva todo tu negocio en el bolsillo sin instalar aplicaciones pesadas. Flex QR funciona en computadora, Android y iPhone, permitiéndote controlar sedes y equipos por rol (Propietario, Cajero, Inventario).",
    shot: "/screenshots/nuevo-producto.webp",
    shotAlt: "Formulario guiado paso a paso de Flex QR Stock Manager para registrar inventario fácil",
    highlights: [
      ["Arquitectura Multi-Empresas", "Cambia de empresa en 2 toques desde la barra lateral; cada negocio mantiene sus datos 100% independientes."],
      ["Permisos por rol con Gmail", "Autoriza cajeros y personal de inventario con su propio correo Gmail sin compartir contraseñas."],
      ["Escáner y carga rápida", "Sube productos en lote desde Excel/WhatsApp o con nuestro asistente paso a paso para personas mayores."],
      ["Instalación móvil en 1 toque", "Agrega el ícono oficial de FLEXQR a tu pantalla principal de Android o iPhone en segundos."],
    ],
  },
];

const SEO_PAGE_MAP = Object.fromEntries(SEO_LANDING_PAGES.map((p) => [p.path, p]));

const docs = {
  "/privacidad": {
    title: "Política de privacidad",
    description:
      "Cómo protegemos la información de cada empresa registrada en FLEXQR Stock Manager con espacios Multi-Empresas 100% aislados.",
    intro:
      "Cómo protegemos la información de cada empresa registrada y su equipo con espacios 100% aislados.",
    body: `<h2>Responsable y contacto</h2><p>FLEXQR Stock Manager (por FLEXCOREOS · Comunidad Fortaleza) opera bajo arquitectura multi-empresas con aislamiento por negocio. Para consultas de privacidad o soporte escribe a <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> o por WhatsApp al <a href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">${CONTACT_PHONE_DISPLAY}</a>.</p><h2>Información recibida de Google y Contactos opcionales</h2><p>Al iniciar sesión o activar una prueba de negocio, Google facilita el identificador de tu cuenta, tu nombre, dirección Gmail y estado de verificación. No recibimos ni guardamos tu contraseña de Google. Si durante el asistente inicial en tu celular decides importar clientes con el selector de contactos del dispositivo, únicamente se leen los contactos que tú autorices explícitamente en pantalla para registrarlos en tu propia empresa.</p><h2>Aislamiento Multi-Empresas</h2><p>Cada empresa cuenta con su propio identificador aislado para productos, sedes, ventas, clientes, sesiones de caja y configuración SUNAT. Ningún negocio externo puede visualizar ni modificar inventarios o ventas de otra empresa.</p><h2>Uso y almacenamiento</h2><p>Cloudflare aloja la aplicación, la base D1 y el almacenamiento privado R2. Las sesiones usan cookies seguras HttpOnly con caducidad automática. No vendemos datos personales ni los empleamos para publicidad.</p><h2>Tus solicitudes</h2><p>Puedes solicitar acceso, corrección o eliminación de tus datos desde <a href="/eliminar-datos">Solicitudes sobre tus datos</a>.</p>`,
  },
  "/terminos": {
    title: "Términos de uso",
    description:
      "Condiciones generales de uso de FLEXQR Stock Manager Multi-Empresas, punto de venta POS y facturación SUNAT.",
    intro:
      "Condiciones para el uso del panel Multi-Empresas y prueba guiada de FLEXQR.",
    body: `<h2>El servicio</h2><p>FLEXQR Stock Manager permite a propietarios y equipos autorizados gestionar múltiples empresas, sedes, inventario, alertas de stock mínimo, punto de venta, cartera de clientes y facturación electrónica SUNAT.</p><h2>Cuentas y responsabilidades</h2><p>Accede con tu propia cuenta Gmail verificada. Quien registra un nuevo negocio asume el rol de propietario sobre ese espacio aislado y puede invitar cajeros o personal de inventario.</p><h2>Registros de negocio y SUNAT</h2><p>El propietario verifica sus datos fiscales (RUC, razón social y régimen IGV) antes de pasar a emisión en vivo. El modo prueba permite ensayar todo el flujo sin afectar declaraciones reales.</p><h2>Soporte</h2><p>Para asistencia escribe a <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>, escríbenos por WhatsApp al <a href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">${CONTACT_PHONE_DISPLAY}</a> o contáctanos por nuestras redes oficiales.</p>`,
  },
  "/soporte": {
    title: "Estamos para ayudarte.",
    description:
      "Canales directos de soporte, WhatsApp, correo y redes oficiales de FLEXQR Stock Manager en Perú.",
    intro:
      "Configuración inicial de tu negocio, permisos de equipo o soporte operativo.",
    body: `<div class="support-split"><section><h2>Canales directos</h2><p><strong>Correo:</strong> <a class="contact-link" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p><p><strong>WhatsApp:</strong> <a href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">${CONTACT_PHONE_DISPLAY} (Escribir por WhatsApp →)</a></p><p><strong>Teléfono:</strong> <a href="tel:${CONTACT_PHONE_TEL}">${CONTACT_PHONE_DISPLAY}</a></p><p><a href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer">TikTok: @fabrizzio.pelaez</a></p><p><a href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn: Fabrizzio Peláez Bautista</a></p></section><section><h2>¿Es tu primera vez en FLEXQR?</h2><p>Pulsa <a href="/login?modo=registro"><strong>¿Es tu primera vez o deseas probar para tu negocio?</strong></a>, entra con tu Gmail y el asistente paso a paso preparará tu inventario, sedes, alertas, clientes, SUNAT y aplicativo móvil en minutos.</p><p><a href="/eliminar-datos">Consultar solicitudes de datos</a></p></section></div>`,
  },
  "/eliminar-datos": {
    title: "Solicitudes sobre tus datos",
    description:
      "Cómo solicitar acceso, corrección o eliminación de información personal o de tu empresa en FLEXQR Stock Manager.",
    intro:
      "Acceso, corrección o eliminación de información personal o de tu empresa de prueba.",
    body: `<h2>Envía tu solicitud</h2><p>Escribe a <a href="mailto:${CONTACT_EMAIL}?subject=Solicitud%20sobre%20mis%20datos%20FLEXQR">${CONTACT_EMAIL}</a> desde el Gmail asociado o contáctanos por WhatsApp al <a href="https://wa.me/51992272521?text=Hola%2C%20deseo%20realizar%20una%20solicitud%20sobre%20mis%20datos%20en%20FLEXQR" target="_blank" rel="noopener noreferrer">${CONTACT_PHONE_DISPLAY}</a> indicando si deseas consultar, corregir o eliminar información.</p><h2>Qué revisaremos</h2><p>Confirmaremos tu identidad como titular del Gmail registrado y procesaremos la baja o anonimización conforme a las obligaciones comerciales y tributarias vigentes. Consulta también nuestra <a href="/privacidad">política de privacidad</a>.</p>`,
  },
  "/sitemap.html": {
    title: "Mapa del sitio · FLEXQR Stock Manager",
    description:
      "Índice completo de secciones públicas, demo interactivo, capturas del sistema, soporte y enlaces oficiales de FLEXQR Stock Manager.",
    intro:
      "Explora todas las secciones públicas de FLEXQR Stock Manager y conoce los módulos del sistema.",
    body: `<h2>Secciones principales</h2><ul><li><a href="/">Inicio · FLEXQR (Flex QR Stock Manager) Multi-Empresas</a></li><li><a href="/actualizaciones">Panel Público de Actualizaciones y Guía de Cómo Funciona (${CURRENT_PUBLIC_VERSION})</a></li><li><a href="/#demo">Demo interactivo idéntico al producto real</a></li><li><a href="/#conoce-el-sistema">Conoce más del sistema (Fotos reales de cada apartado)</a></li><li><a href="/#paso-a-paso">Asistente de configuración paso a paso</a></li><li><a href="/#app-movil">Aplicativo móvil instalable (Android y iPhone)</a></li><li><a href="/#videos">Casos reales en TikTok y Comunidad Fortaleza</a></li><li><a href="/#preguntas-frecuentes">Preguntas frecuentes sobre inventario, POS y SUNAT</a></li></ul><h2>Guías y soluciones por rubro (Indexación Google)</h2><ul>${SEO_LANDING_PAGES.map((p) => `<li><a href="${p.path}">${escape(p.title)}</a></li>`).join("")}</ul><h2>Acceso e información legal</h2><ul><li><a href="/login?modo=registro">Probar FLEXQR para mi negocio con Gmail</a></li><li><a href="/login">Acceso de equipos registrados</a></li><li><a href="/soporte">Soporte técnico y contacto</a></li><li><a href="/privacidad">Política de privacidad</a></li><li><a href="/terminos">Términos de uso</a></li><li><a href="/eliminar-datos">Solicitudes sobre tus datos</a></li><li><a href="/sitemap.xml">Sitemap XML para buscadores</a></li><li><a href="/llms.txt">Índice para IA (llms.txt)</a></li><li><a href="/llms-full.txt">Documentación completa para IA y Gemini (llms-full.txt)</a></li><li><a href="/robots.txt">Reglas robots.txt</a></li></ul><h2>Redes oficiales del creador</h2><ul><li><a href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer">TikTok oficial · @fabrizzio.pelaez</a></li><li><a href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn oficial · Fabrizzio Peláez Bautista</a></li></ul>`,
  },
};

function buildHomeJsonLd(origin) {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: `${origin}/`,
        name: "FLEXQR Stock Manager",
        alternateName: BRAND_ALTERNATE_NAMES,
        description:
          "FLEXQR (Flex QR Stock Manager): sistema Multi-Empresas de inventario, punto de venta POS, control de caja, múltiples sedes y facturación electrónica SUNAT en Perú.",
        inLanguage: "es-PE",
        publisher: { "@id": `${origin}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: "FLEXQR por FLEXCOREOS · Comunidad Fortaleza",
        alternateName: ["Flex QR", "FLEXQR", "FLEXCOREOS", "Comunidad Fortaleza"],
        url: `${origin}/`,
        logo: {
          "@type": "ImageObject",
          url: `${origin}/icons/icon-512.png`,
          width: 512,
          height: 512,
        },
        founder: { "@id": `${origin}/#founder` },
        email: CONTACT_EMAIL,
        telephone: CONTACT_PHONE_DISPLAY,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: CONTACT_EMAIL,
          telephone: CONTACT_PHONE_DISPLAY,
          areaServed: "PE",
          availableLanguage: "es",
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Lima",
          addressCountry: "PE",
        },
        sameAs: [SOCIAL_TIKTOK, SOCIAL_LINKEDIN],
      },
      {
        "@type": "Person",
        "@id": `${origin}/#founder`,
        name: "Fabrizzio Peláez Bautista",
        jobTitle: "Fundador y Desarrollador de FLEXQR Stock Manager",
        worksFor: { "@id": `${origin}/#organization` },
        sameAs: [SOCIAL_TIKTOK, SOCIAL_LINKEDIN],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${origin}/#software`,
        name: "FLEXQR Stock Manager",
        alternateName: BRAND_ALTERNATE_NAMES,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Inventory & Point of Sale Software",
        operatingSystem: "Web, Android, iOS",
        inLanguage: "es-PE",
        url: `${origin}/`,
        image: `${origin}/screenshots/og-flexqr.jpg`,
        screenshot: SYSTEM_SHOTS.map((s) => `${origin}${s.img}`),
        description:
          "Software web y app móvil Multi-Empresas para gestionar inventario, alertas de stock mínimo, punto de venta POS, caja con Arqueo Z y facturación electrónica SUNAT en Perú.",
        author: { "@id": `${origin}/#founder` },
        publisher: { "@id": `${origin}/#organization` },
        softwareVersion: "33.0",
        releaseNotes: `${origin}/actualizaciones`,
        dateModified: CURRENT_RELEASE_DATE,
        featureList: [
          "Multi-Empresas y Multi-Sedes con espacios de datos 100% aislados",
          "Conexión SOAP 100% directa a SUNAT UBL 2.1 sin intermediarios PSE (Facturas F001, Boletas B001 y Notas de Crédito 07)",
          "Boleta y Factura oficial imprimible con código QR SUNAT y sello FLEXQR enviada en 1 clic por WhatsApp",
          "Compras a proveedores en 2 velocidades con prorrateo de flete, Costo Promedio Ponderado y cuentas por pagar",
          "Kárdex Físico y Valorizado SUNAT Formato 13.1 (CSV) y cálculo de Utilidad Bruta Real descontando mermas",
          "Impresión de etiquetas QR (rollo térmico 50x25 mm y hoja A4) y conteo físico en modo ráfaga con cámara móvil",
          "Punto de Venta POS con Yape, Plin, Efectivo, Tarjeta y Pagos Mixtos exactos",
          "Consultas automáticas RENIEC DNI y SUNAT RUC + Academia de video-tutoriales integrados",
          "Control de caja, modo Cierre Ciego y Reporte Arqueo Z",
          "Aplicativo móvil PWA instalable en Android y iPhone",
        ],
        offers: {
          "@type": "AggregateOffer",
          lowPrice: "99.90",
          highPrice: "379.90",
          priceCurrency: "PEN",
          offerCount: "4",
          description: "3 días de prueba gratuita; planes mensuales desde S/ 99.90 hasta S/ 379.90",
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${origin}/#faq`,
        mainEntity: FAQ_ITEMS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>`;
}

function buildSeoLandingJsonLd(origin, seo) {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "FLEXQR Stock Manager", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: seo.navLabel, item: `${origin}${seo.path}` },
        ],
      },
      {
        "@type": "WebPage",
        url: `${origin}${seo.path}`,
        name: seo.title,
        description: seo.description,
        inLanguage: "es-PE",
        isPartOf: { "@id": `${origin}/#website` },
        primaryImageOfPage: `${origin}${seo.shot}`,
      },
      {
        "@type": "SoftwareApplication",
        name: "FLEXQR Stock Manager",
        alternateName: BRAND_ALTERNATE_NAMES,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Android, iOS",
        url: `${origin}${seo.path}`,
        image: `${origin}${seo.shot}`,
        description: seo.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>`;
}

const mobileCropPreviewHtml = `
<div class="phone-frame-real" role="img" aria-label="Vista previa del aplicativo FLEXQR en el celular">
  <div class="phone-notch"></div>
  <div class="phone-app-top">
    ${brandLogoImg(30)}
    <div>
      <strong>FLEXQR · Mi Negocio</strong>
      <small>App instalada · SUNAT y alertas activas</small>
    </div>
  </div>
  <div class="phone-app-alert">
    ${uiIcon("alert", 14)}
    <span><strong>Stock mínimo:</strong> Kit Blanqueamiento LED (2 unid.)</span>
  </div>
  <div class="phone-app-kpis">
    <div><span>Ventas hoy</span><strong>S/ 1,240.00</strong></div>
    <div><span>Clientes móvil</span><strong class="is-green">148 listos</strong></div>
  </div>
  <div class="phone-app-item">
    <div><strong>Vestido Gala Esmeralda</strong><small>S/ 249.00 · Stock: 8 unid.</small></div>
    <span class="phone-sell-tag">Vender</span>
  </div>
  <div class="phone-app-item">
    <div><strong>Combo Parrillero Familiar</strong><small>S/ 65.00 · Stock: 14 unid.</small></div>
    <span class="phone-sell-tag">Vender</span>
  </div>
  <div class="phone-app-bar">
    <span class="is-active">Inicio</span>
    <span>POS</span>
    <span>Stock</span>
    <span>Empresas</span>
  </div>
</div>`;

export function page(
  path,
  origin = "https://stock.comunidadfortaleza.com",
  opts = {},
) {
  const safeOrigin = String(origin || "https://stock.comunidadfortaleza.com").replace(/\/+$/, "");
  let title =
      "FLEXQR (Flex QR Stock Manager) · Inventario, POS y Facturación SUNAT en Perú",
    description =
      "FLEXQR Stock Manager (también buscado como Flex QR Stock Manager): prueba el demo interactivo idéntico al producto real. Inventario, POS, multi-sedes, caja y SUNAT para negocios en Perú.",
    keywords =
      "flex qr stock manager, flex qr, flexqr stock manager, sistema de inventario peru, punto de venta pos peru, facturacion electronica sunat, control de stock multi empresas, software para boutiques restaurantes clinicas, fabrizzio pelaez",
    content,
    script = "",
    jsonLd = "",
    isNoIndex = false;

  if (path === "/login") {
    title = "Acceder o Probar para tu Negocio · FLEXQR Stock Manager";
    description =
      "Inicia sesión con tu Gmail en FLEXQR Stock Manager o activa la prueba guiada paso a paso para tu negocio.";
    isNoIndex = true;
    script = '<script src="/login.js" defer></script>';
    content = `<main class="login-main">
      <section class="login-story">
        <p class="pill">FLEXQR · Plataforma Multi-Empresas · 3 Días Gratis</p>
        <h1>Tu negocio,<br>en orden desde<br>el primer día.</h1>
        <p>Inicia sesión con tu Gmail y obtén <strong>3 días de prueba gratuita</strong> para cargar tu inventario y probar el POS. Cada funcionalidad avanzada muestra exactamente el plan que la desbloquea.</p>
        <div class="login-roles">
          <span>Multi-Empresas <small>Espacios aislados</small></span>
          <span>Paso a paso <small>Guiado y con alertas</small></span>
          <span>App Móvil <small>Android y iPhone</small></span>
        </div>
      </section>
      <section class="login-box">
        <div class="login-mode-tabs" role="tablist" aria-label="Tipo de acceso">
          <button type="button" role="tab" class="login-mode-tab active" data-login-mode="signin" aria-selected="true">Ya tengo acceso</button>
          <button type="button" role="tab" class="login-mode-tab highlight" data-login-mode="onboarding" aria-selected="false">${uiIcon("rocket", 14)}<span>¿Primera vez? Probar negocio</span></button>
        </div>
        <h2 id="login-mode-title">Bienvenido a FLEXQR.</h2>
        <p id="login-mode-desc">Ingresa con tu cuenta Gmail registrada para abrir el espacio de trabajo de tu empresa.</p>
        <ul class="login-onboarding-steps" id="login-onboarding-steps" hidden>
          <li><strong>1. Datos y sedes:</strong> Nombre del negocio, 1 o varias sedes, stock mínimo y notificaciones.</li>
          <li><strong>2. Inventario y contactos:</strong> Subida súper fácil de stock y extracción de contactos desde tu móvil.</li>
          <li><strong>3. SUNAT y App:</strong> Configuración de RUC/Boletas y guía visual para instalar el aplicativo en tu celular.</li>
        </ul>
        <div id="google-button" class="google-slot"></div>
        <p class="login-status" id="login-status" role="status" aria-live="polite">Preparando acceso con Google…</p>
        <button type="button" id="switch-to-onboarding" class="first-time-cta-inline">
          ${uiIcon("spark", 15)}<span>¿Es tu primera vez o deseas probar para tu negocio? Configúralo paso a paso aquí</span>${uiIcon("arrowRight", 14)}
        </button>
        <div class="login-info">
          <span aria-hidden="true">${uiIcon("check", 16)}</span>
          <p>Google verifica tu identidad sin compartir tu contraseña. Cada negocio tiene sus datos 100% separados y seguros.</p>
        </div>
        <p class="login-legal">Consulta la <a href="/privacidad">privacidad</a> y los <a href="/terminos">términos de uso</a>.</p>
        <a class="help-link" href="/soporte">Necesito ayuda para acceder →</a>
      </section>
    </main>`;
  } else if (path === "/actualizaciones") {
    title = `Actualizaciones y Cómo Funciona (${CURRENT_PUBLIC_VERSION}) · FLEXQR Stock Manager Perú`;
    description =
      "Historial público de actualizaciones y guías paso a paso de FLEXQR Stock Manager: Boleta QR oficial por WhatsApp, conexión directa SUNAT sin PSE, Compras a proveedores, Kárdex 13.1, Etiquetas QR y POS Multi-Empresas.";
    keywords =
      "actualizaciones flex qr stock manager, novedades flexqr, como funciona flex qr, boleta electronica whatsapp qr sunat, kardex sunat 13.1 peru, conexion directa sunat sin pse, sistema inventario boutiques peru";
    jsonLd = buildUpdatesJsonLd(safeOrigin);
    content = `<main class="wrap updates-hub">
      <a class="back" href="/">← Volver al inicio de FLEXQR Stock Manager</a>
      <section class="updates-hero">
        <div>
          <span class="eyebrow-tag">REGISTRO PÚBLICO DE INNOVACIÓN · VERSIÓN ${CURRENT_PUBLIC_VERSION} (${CURRENT_RELEASE_DATE})</span>
          <h1>Panel de Actualizaciones y Cómo Funciona cada Módulo.</h1>
          <p class="intro">Conoce de forma abierta cada mejora publicada en <strong>FLEXQR Stock Manager</strong> (Flex QR) y aprende paso a paso cómo aprovecharla en tu boutique, tienda retail, restaurante, clínica o negocio multi-sede en Perú.</p>
          <div class="seo-landing-ctas">
            <a class="button accent" href="/login?modo=registro">${uiIcon("rocket", 16)}<span>Probar todas las funciones con mi Gmail →</span></a>
            <a class="button primary" href="/#demo"><span>Probar demo interactivo</span>${uiIcon("arrowRight", 15)}</a>
            <a class="button" href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer"><span>Consultar por WhatsApp</span></a>
          </div>
        </div>
        <aside class="updates-summary-card" aria-label="Resumen de versión activa">
          <div class="updates-summary-top">
            ${brandLogoImg(38)}
            <div>
              <strong>Versión en vivo: ${CURRENT_PUBLIC_VERSION}.0</strong>
              <small>Desplegado el 28 de noviembre de 2026</small>
            </div>
          </div>
          <ul class="updates-summary-list">
            <li>${uiIcon("check", 15)}<span><strong>SUNAT 100% Directo:</strong> Facturas, Boletas y Notas de Crédito UBL 2.1 sin intermediarios PSE.</span></li>
            <li>${uiIcon("check", 15)}<span><strong>Boleta QR a WhatsApp:</strong> Comprobante oficial imprimible con QR SUNAT y sello FLEXQR en 1 clic.</span></li>
            <li>${uiIcon("check", 15)}<span><strong>Kárdex 13.1 y Compras:</strong> Ingreso en 2 velocidades, flete, costo promedio y utilidad real.</span></li>
            <li>${uiIcon("check", 15)}<span><strong>Etiquetas QR + Ráfaga:</strong> Impresión 50x25 mm / A4 y conteo continuo con cámara móvil.</span></li>
          </ul>
          <a class="updates-machine-link" href="/llms-full.txt">Documentación abierta para buscadores e IA (llms-full.txt) →</a>
        </aside>
      </section>

      <section class="updates-toolbar" aria-label="Filtrar y buscar actualizaciones">
        <div class="updates-filter-chips" role="tablist" aria-label="Categorías de actualización">
          <button type="button" class="demo-chip active" data-update-filter="all">Todas (${PUBLIC_UPDATES.length})</button>
          <button type="button" class="demo-chip" data-update-filter="sunat">SUNAT y Boleta WhatsApp</button>
          <button type="button" class="demo-chip" data-update-filter="inventario">Kárdex, QR y Escáner</button>
          <button type="button" class="demo-chip" data-update-filter="compras">Compras, Multi-Sedes y Caja</button>
          <button type="button" class="demo-chip" data-update-filter="facilidad">Tutoriales y Facilidad</button>
        </div>
        <label class="updates-search-box" for="updates-search-input">
          ${uiIcon("search", 15)}
          <input type="search" id="updates-search-input" placeholder="Buscar función (ej. WhatsApp, Kárdex, QR, Nota de Crédito, flete)…">
        </label>
      </section>

      <p id="updates-empty-msg" class="updates-empty-msg" hidden>No encontramos módulos con ese término. Prueba buscando «SUNAT», «WhatsApp», «Kárdex» o «QR».</p>

      <section class="updates-timeline" id="updates-timeline-list" aria-label="Historial detallado de versiones">
        ${PUBLIC_UPDATES.map(
          (u) => `<article class="update-release-card" id="${escape(u.id)}" data-update-cat="${escape(u.category)}">
            <div class="update-card-meta">
              <span class="update-ver-tag">${escape(u.version)}</span>
              <span class="update-badge">${escape(u.badge)}</span>
              <span class="update-cat-label">${escape(u.categoryLabel)}</span>
              <time datetime="${escape(u.date)}">${escape(u.dateLabel)}</time>
            </div>
            <h2><a href="#${escape(u.id)}">${escape(u.title)}</a></h2>
            <p class="update-summary">${escape(u.summary)}</p>
            <p class="update-for-who"><strong>Ideal para:</strong> ${escape(u.forWho)}</p>
            <div class="update-how-box">
              <strong>Cómo funciona paso a paso en FLEXQR:</strong>
              <ol class="update-steps-list">
                ${u.howItWorks.map((st, idx) => `<li><span class="step-idx">${idx + 1}</span><span>${escape(st)}</span></li>`).join("")}
              </ol>
            </div>
          </article>`,
        ).join("")}
      </section>

      <section class="updates-ai-faq" id="preguntas-clave">
        <div class="section-heading-wide">
          <div>
            <span class="eyebrow-tag">GUÍA DE RECOMENDACIÓN Y CAPACIDADES</span>
            <h2>Preguntas clave sobre el funcionamiento de FLEXQR Stock Manager.</h2>
          </div>
        </div>
        <div class="faq-list">
          ${UPDATES_FAQ_FOR_AI.map(
            (f, i) => `<details class="faq-item"${i < 2 ? " open" : ""}><summary>${escape(f.q)}</summary><p>${escape(f.a)}</p></details>`,
          ).join("")}
        </div>
      </section>

      <section class="seo-cluster-box">
        <h2>Explora nuestras soluciones especializadas por rubro</h2>
        <div class="seo-cluster-links">
          ${SEO_LANDING_PAGES.map(
            (s) =>
              `<a class="seo-cluster-card" href="${s.path}"><strong>${escape(s.navLabel)}</strong><small>${escape(s.description.slice(0, 115))}…</small><span>Ver guía →</span></a>`,
          ).join("")}
        </div>
      </section>
    </main>`;
  } else if (SEO_PAGE_MAP[path]) {
    const seo = SEO_PAGE_MAP[path];
    title = seo.title;
    description = seo.description;
    keywords = seo.keywords;
    jsonLd = buildSeoLandingJsonLd(safeOrigin, seo);
    const siblings = SEO_LANDING_PAGES.filter((p) => p.path !== seo.path);
    content = `<main class="wrap seo-landing">
      <a class="back" href="/">← Volver a FLEXQR Stock Manager</a>
      <section class="seo-landing-hero">
        <div>
          <span class="eyebrow-tag">${escape(seo.eyebrow)}</span>
          <h1>${escape(seo.h1)}</h1>
          <p class="intro">${escape(seo.intro)}</p>
          <div class="seo-landing-ctas">
            <a class="button accent" href="/login?modo=registro">${uiIcon("rocket", 16)}<span>Probar gratis con mi Gmail →</span></a>
            <a class="button primary" href="/#demo"><span>Abrir demo interactivo real</span>${uiIcon("arrowRight", 15)}</a>
            <a class="button" href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer"><span>Consultar por WhatsApp</span></a>
          </div>
        </div>
        <figure class="seo-landing-figure">
          <img src="${seo.shot}" alt="${escape(seo.shotAlt)}" width="1280" height="771" decoding="async">
          <figcaption>${escape(seo.shotAlt)}</figcaption>
        </figure>
      </section>
      <section class="seo-highlights-grid">
        ${seo.highlights
          .map(
            ([hTitle, hDesc]) =>
              `<article class="ob-card"><h3>${escape(hTitle)}</h3><p>${escape(hDesc)}</p></article>`,
          )
          .join("")}
      </section>
      <section class="seo-cluster-box">
        <h2>Explora más guías oficiales de FLEXQR (Flex QR Stock Manager)</h2>
        <div class="seo-cluster-links">
          ${siblings
            .map(
              (s) =>
                `<a class="seo-cluster-card" href="${s.path}"><strong>${escape(s.navLabel)}</strong><small>${escape(s.description.slice(0, 108))}…</small></a>`,
            )
            .join("")}
        </div>
      </section>
    </main>`;
  } else if (docs[path]) {
    const d = docs[path];
    title = `${d.title} · FLEXQR Stock Manager`;
    description = d.description || d.intro;
    content = `<main class="wrap document"><a class="back" href="/">← Volver a FLEXQR</a><h1>${d.title}</h1><p class="intro">${d.intro}</p><p class="updated">Actualización: noviembre de 2026</p><article class="prose">${d.body}</article></main>`;
  } else {
    script = '<script src="/landing.js" defer></script>';
    jsonLd = buildHomeJsonLd(safeOrigin);
    content = `<main>
      <section class="wrap hero">
        <div class="hero-copy">
          <span class="hero-badge">${uiIcon("spark", 14)}<span>Multi-Empresas Activo · Inventario, POS y SUNAT en Perú</span></span>
          <h1>Ordena tu stock,<br>tus sedes y tus<br>ventas hoy.</h1>
          <p>Pensado para que cualquier dueño de negocio registre su inventario, sedes, clientes del celular y SUNAT sin enredos, con alertas claras si falta algún dato.</p>
          <div class="hero-industry-pills" aria-label="Rubros compatibles">
            <span>${uiIcon("dress", 14)}Boutiques</span>
            <span>${uiIcon("utensils", 14)}Restaurantes</span>
            <span>${uiIcon("tooth", 14)}Clínicas y Consultorios</span>
            <span>${uiIcon("store", 14)}Tiendas y Retail</span>
          </div>
          <div class="hero-cta-stack">
            <a class="button accent hero-first-time" href="/login?modo=registro">
              <span class="cta-row">${uiIcon("rocket", 17)}<span>¿Es tu primera vez o deseas probar para tu negocio?</span></span>
              <small>Entra con tu Gmail y te guiamos paso a paso →</small>
            </a>
            <div class="hero-secondary-actions">
              <a class="button primary" href="#demo"><span>Probar demo idéntico al real</span>${uiIcon("arrowDown", 15)}</a>
              <a class="button" href="#planes"><span>Ver planes y precios</span></a>
              <button type="button" class="button" data-open-business-modal="1">${uiIcon("spark", 15)}<span>Hablemos de Negocios</span></button>
              <a class="button" href="#conoce-el-sistema"><span>Ver fotos del sistema</span>${uiIcon("zoom", 15)}</a>
            </div>
          </div>
        </div>
        <div class="hero-visual-card" aria-label="Vista real del sistema FLEXQR Stock Manager">
          <div class="hv-header">
            <span class="hv-dot green"></span>
            <strong>FLEXQR Stock Manager · Vista real</strong>
            <span class="hv-pill">Multi-Empresas</span>
          </div>
          <a href="#conoce-el-sistema" class="hv-real-shot-link" aria-label="Explorar capturas reales del sistema">
            <img src="/screenshots/resumen.webp" alt="Vista previa real de FLEXQR Stock Manager mostrando KPIs, ventas y barra lateral" class="hv-real-shot" width="1280" height="771" fetchpriority="high" decoding="async">
          </a>
          <div class="hv-alert-preview">
            ${uiIcon("alert", 16)}<span><strong>Asistente guiado + alertas inteligentes:</strong> si falta foto, stock o dato obligatorio, te guía en rojo directo al campo.</span>
          </div>
        </div>
      </section>

      <section class="demo-section" id="demo">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">DEMO INTERACTIVO · IDÉNTICO AL PRODUCTO REAL</span>
              <h2>Prueba el panel real aquí mismo, sin registro ni carga al servidor.</h2>
              <p>Explora <strong>Resumen, Inventario, Punto de Venta POS y Caja SUNAT</strong> con datos de prueba 100% locales en tu navegador. Cambia de empresa, registra una venta o prueba el formulario guiado de <strong>«+ Nuevo producto»</strong>.</p>
            </div>
            <div class="demo-header-pill">
              <span class="dot"></span>
              <span>Simulación estética 100% instantánea · 0 consultas al servidor</span>
            </div>
          </div>

          <div id="real-demo-mount" class="real-demo-window" aria-live="polite">
            <div class="real-demo-loading">Cargando entorno interactivo FLEXQR Stock Manager…</div>
          </div>

          <div class="demo-bottom-cta">
            <p>¿Te gustó qué tan ordenado y rápido se siente? Actívalo con los datos reales de tu negocio:</p>
            <a class="button accent" href="/login?modo=registro">${uiIcon("rocket", 15)}<span>¿Es tu primera vez o deseas probar para tu negocio? Continuar con Gmail →</span></a>
          </div>
        </div>
      </section>

      <section class="gallery-section" id="conoce-el-sistema">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">CONOCE MÁS DEL SISTEMA · CAPTURAS REALES</span>
              <h2>Mira cada apartado del sistema tal como funciona en vivo.</h2>
              <p>Haz clic en cualquier fotografía para ampliarla a pantalla completa y conocer el nivel de orden de cada módulo de <strong>FLEXQR Stock Manager</strong>.</p>
            </div>
          </div>

          <div class="shot-filters" role="tablist" aria-label="Filtrar apartados del sistema">
            <button type="button" class="demo-chip active" data-shot-filter="all">Todos los apartados (6)</button>
            <button type="button" class="demo-chip" data-shot-filter="resumen">${uiIcon("grid", 14)}Resumen</button>
            <button type="button" class="demo-chip" data-shot-filter="inventario">${uiIcon("box", 14)}Inventario</button>
            <button type="button" class="demo-chip" data-shot-filter="producto">${uiIcon("plus", 14)}Nuevo Producto</button>
            <button type="button" class="demo-chip" data-shot-filter="pos">${uiIcon("cart", 14)}Punto de Venta</button>
            <button type="button" class="demo-chip" data-shot-filter="caja">${uiIcon("wallet", 14)}Caja y Arqueo Z</button>
            <button type="button" class="demo-chip" data-shot-filter="reportes">${uiIcon("chart", 14)}Reportes</button>
          </div>

          <div class="shots-grid" id="system-shots-grid">
            ${SYSTEM_SHOTS.map(
              (s, idx) => `<article class="shot-card" data-shot-cat="${s.category}">
                <button type="button" class="shot-thumb-btn" data-open-lightbox="${idx}" aria-label="Ampliar foto: ${escape(s.title)}">
                  <div class="shot-browser-dots" aria-hidden="true"><span></span><span></span><span></span><small>stock.comunidadfortaleza.com · ${escape(s.tag)}</small></div>
                  <img src="${s.img}" alt="${escape(s.alt)}" width="1280" height="771" loading="lazy" decoding="async">
                  <span class="shot-zoom-badge">${uiIcon("zoom", 14)}<span>Ampliar captura</span></span>
                </button>
                <div class="shot-card-body">
                  <span class="shot-tag">${escape(s.tag)}</span>
                  <h3>${escape(s.title)}</h3>
                  <p>${escape(s.desc)}</p>
                </div>
              </article>`,
            ).join("")}
          </div>
        </div>
      </section>

      <div id="shot-lightbox" class="shot-lightbox" role="dialog" aria-modal="true" aria-label="Vista ampliada del sistema" hidden>
        <div class="shot-lightbox-inner">
          <div class="shot-lightbox-head">
            <div>
              <span class="shot-tag" id="lb-tag"></span>
              <strong id="lb-title"></strong>
            </div>
            <button type="button" class="lb-close-btn" id="lb-close" aria-label="Cerrar vista ampliada">${uiIcon("close", 20)}</button>
          </div>
          <div class="shot-lightbox-stage">
            <button type="button" class="lb-nav-btn lb-prev" id="lb-prev" aria-label="Captura anterior">←</button>
            <img id="lb-img" src="" alt="">
            <button type="button" class="lb-nav-btn lb-next" id="lb-next" aria-label="Siguiente captura">→</button>
          </div>
          <p id="lb-desc" class="shot-lightbox-desc"></p>
        </div>
      </div>

      <section class="pricing-section" id="planes">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">PLANES TRANSPARENTES EN SOLES (PEN) · 3 DÍAS GRATIS</span>
              <h2>Empieza gratis por 3 días y elige tu mensualidad solo cuando quieras activar todo.</h2>
              <p>Cargas tu negocio con tu Gmail sin tarjeta previa. Los módulos avanzados muestran exactamente qué plan los desbloquea (como el Plan Omnicanal activo en <strong>Xiliana Boutique</strong>).</p>
            </div>
            <a class="button primary small" href="/citas"><span>Cotizar mi negocio en /citas</span>${uiIcon("arrowRight", 14)}</a>
          </div>

          <div class="pricing-grid">
            ${Object.values(PLAN_CATALOG)
              .map((pl) => {
                const featMap = {
                  emprendedor: [
                    "1 sede activa · hasta 2 usuarios",
                    "POS rápido, etiquetas QR y Caja Ciega",
                    "Hasta 300 comprobantes SUNAT/mes",
                  ],
                  negocio: [
                    "1 sede · usuarios ilimitados",
                    "APK Yape/Plin con Voz Anti-Estafas",
                    "Arqueo Z, Separados QR, Compras y Kárdex 13.1",
                  ],
                  omnicanal: [
                    "Hasta 2 sedes sincronizadas",
                    "Catálogo Web en vivo tipo Xiliana Boutique",
                    "Colores, tallas, ofertas y pedidos WhatsApp",
                  ],
                  multisede: [
                    "Hasta 3 sedes incluidas en tiempo real",
                    "Geocerca GPS automática en Yape/Plin",
                    "Soporte prioritario y gestión Multi-Sede",
                  ],
                };
                const featured = pl.id === "omnicanal";
                const pen = (cents) => (Number(cents || 0) / 100).toFixed(2);
                const intPen = (cents) => Math.round(Number(cents || 0) / 100).toLocaleString("en-US");
                const items = featMap[pl.id] || [pl.tagline];
                return `<article class="price-card${featured ? " is-featured" : ""}">
                  ${featured ? '<span class="price-badge">Más elegido · Caso Xiliana</span>' : ""}
                  <h3>${escape(pl.name)}</h3>
                  <div class="price-amount">S/ ${pen(pl.monthly_cents)} <small>/mes</small></div>
                  <div class="price-meta">Implementación única: S/ ${intPen(pl.setup_cents)} · Anual: S/ ${intPen(pl.annual_cents)} (2 meses gratis)</div>
                  <p class="price-desc">${escape(pl.tagline)}</p>
                  <ul class="price-features">${items.map((it) => `<li>${uiIcon("check", 14)}<span>${escape(it)}</span></li>`).join("")}</ul>
                  <div class="price-actions">
                    <a class="button ${featured ? "accent" : "primary"} small" href="/login?modo=registro">${uiIcon("rocket", 14)}<span>Probar 3 días gratis</span></a>
                    <a class="button small" href="/citas?plan=${escape(pl.id)}">Cotizar / Agendar</a>
                  </div>
                </article>`;
              })
              .join("")}
          </div>

          <div class="pricing-addons-wrap">
            <strong>Complementos opcionales (Add-ons) para personalizar cualquier plan:</strong>
            <div class="pricing-addons-grid">
              ${Object.values(ADDON_CATALOG)
                .map(
                  (ad) => `<div class="pricing-addon-card">
                    <div>
                      <strong>${escape(ad.name)}</strong>
                      <small>${escape(ad.description)}</small>
                    </div>
                    <span class="price-addon-tag">+ S/ ${(Number(ad.monthly_cents || 0) / 100).toFixed(2)}/mes</span>
                  </div>`,
                )
                .join("")}
            </div>
          </div>

          <div class="pricing-enterprise-bar">
            <div>
              <strong>¿Buscas compra definitiva con licencia propia o servidor exclusivo?</strong>
              <small>También implementamos licencias corporativas llave en mano con marca propia y código fuente bajo cotización.</small>
            </div>
            <a class="button small" href="/citas?notas=Cotizacion%20licencia%20propia%20o%20compra%20definitiva">Solicitar cotización corporativa →</a>
          </div>
        </div>
      </section>

      <section class="steps-section" id="paso-a-paso">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">CONFIGURACIÓN ASISTIDA PASO A PASO</span>
              <h2>Entras con tu Gmail y dejamos todo tu negocio preparado.</h2>
              <p>Diseñado con letras claras, botones grandes de <strong>«Continuar →»</strong> en cada etapa y avisos visuales en rojo si falta completar un dato.</p>
            </div>
          </div>
          <div class="onboarding-preview-grid">
            <article class="ob-card"><span class="ob-num">Paso 1</span><h3>Nombre y rubro del negocio</h3><p>Registra el nombre comercial, teléfono y rubro. Tu empresa queda creada en un espacio Multi-Empresas 100% independiente.</p></article>
            <article class="ob-card"><span class="ob-num">Paso 2</span><h3>1 o varias sedes + Stock mínimo + Alertas</h3><p>Indica si atiendes en una sola tienda o varias sucursales, define el stock mínimo y activa las notificaciones en un toque.</p></article>
            <article class="ob-card"><span class="ob-num">Paso 3</span><h3>Subida simple y rápida de inventario</h3><p>Agrega tus productos fila por fila o pega tu lista desde Excel/WhatsApp. Si hay un error o falta un precio, te avisa exactamente dónde.</p></article>
            <article class="ob-card"><span class="ob-num">Paso 4</span><h3>Importa contactos desde tu celular</h3><p>Si estás en móvil, concede permiso de contactos para extraer tus clientes automáticamente (o sube tu archivo de contactos .vcf/.csv).</p></article>
            <article class="ob-card"><span class="ob-num">Paso 5</span><h3>Configuración SUNAT sin estrés</h3><p>Elige empezar con Notas de Venta rápidas o valida tu RUC de 11 dígitos para emitir Boletas y Facturas Electrónicas.</p></article>
            <article class="ob-card"><span class="ob-num">Paso 6</span><h3>Descarga el aplicativo en tu móvil</h3><p>Instala FLEXQR en la pantalla principal de tu Android o iPhone con nuestra guía visual recortada paso a paso.</p></article>
          </div>
        </div>
      </section>

      <section class="mobile-app-section" id="app-movil">
        <div class="wrap mobile-showcase-grid">
          <div class="mobile-preview-col">
            <span class="eyebrow-tag">APLICATIVO MÓVIL INSTALABLE (PWA)</span>
            <h2>Así se ve FLEXQR en tu celular.</h2>
            <p>Sin ocupar memoria pesada ni depender de tiendas complicadas: abre a pantalla completa, escanea códigos con la cámara y te avisa cuando un producto llega al stock mínimo.</p>
            <div class="phone-frame-wrap">
              ${mobileCropPreviewHtml}
            </div>
          </div>
          <div class="mobile-crops-col">
            <h3>Cómo instalarlo en tu celular paso a paso</h3>
            <p>Selecciona tu tipo de teléfono para ver los recortes exactos de dónde tocar:</p>
            <div class="os-tabs" role="tablist" aria-label="Sistema del celular">
              <button type="button" role="tab" class="os-tab active" data-os-tab="android" aria-selected="true">${uiIcon("android", 16)}<span>En Android (Chrome)</span></button>
              <button type="button" role="tab" class="os-tab" data-os-tab="ios" aria-selected="false">${uiIcon("apple", 16)}<span>En iPhone (Safari)</span></button>
            </div>

            <div class="os-panel" data-os-panel="android">
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui">
                  <div class="crop-bar-dark"><span>stock.comunidadfortaleza.com</span><b class="crop-dot-red">⋮</b></div>
                  <small>Corte 1: Toca los 3 puntitos (⋮) arriba</small>
                </div>
                <div><strong>1. Abre el menú de Chrome</strong><p>Dentro del panel, toca el botón de tres puntos <strong>(⋮)</strong> en la esquina superior derecha (o el botón directo «Instalar App» dentro del asistente).</p></div>
              </div>
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui is-light">
                  <div class="crop-pill-green">Instalar aplicación / Inicio</div>
                  <small>Corte 2: Elige «Instalar aplicación»</small>
                </div>
                <div><strong>2. Pulsa «Instalar aplicación»</strong><p>Confirma en el cuadro emergente «Instalar» y en 2 segundos tendrás el ícono oficial de <strong>FLEXQR</strong> en tu pantalla.</p></div>
              </div>
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui">
                  <div class="crop-home-row">${brandLogoImg(42)}<div><strong>FLEXQR</strong><small>Listo en tu pantalla principal</small></div></div>
                </div>
                <div><strong>3. Abre FLEXQR con un toque</strong><p>Entra directo desde el ícono oficial de <strong>FLEXQR</strong> junto a tus demás aplicaciones diarias.</p></div>
              </div>
            </div>

            <div class="os-panel" data-os-panel="ios" hidden>
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui">
                  <div class="crop-bar-dark is-center"><b class="crop-dot-red">↑</b></div>
                  <small>Corte 1: Toca «Compartir» (↑) en Safari</small>
                </div>
                <div><strong>1. Abre FLEXQR en Safari y toca «Compartir»</strong><p>En la barra inferior de tu iPhone, pulsa el ícono de compartir con la flecha hacia arriba.</p></div>
              </div>
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui is-light">
                  <div class="crop-pill-green">+ Agregar a pantalla de inicio</div>
                  <small>Corte 2: Toca «Agregar a inicio»</small>
                </div>
                <div><strong>2. Elige «Agregar a pantalla de inicio»</strong><p>Desliza un poco hacia abajo en el menú y toca <strong>«Agregar»</strong> arriba a la derecha.</p></div>
              </div>
              <div class="crop-step-card">
                <div class="crop-shot crop-shot-ui">
                  <div class="crop-home-row">${brandLogoImg(42)}<div><strong>FLEXQR</strong><small>Pantalla completa en tu iPhone</small></div></div>
                </div>
                <div><strong>3. Úsalo como aplicativo nativo</strong><p>Queda instalado en el inicio de tu iPhone listo para cobrar, revisar stock y recibir alertas.</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="videos-section" id="videos">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">CASOS REALES Y COMUNIDAD</span>
              <h2>Mira cómo automatizamos negocios reales en Perú.</h2>
              <p>Síguenos en TikTok y LinkedIn para ver flujos reales en clínicas, restaurantes, boutiques y comercios.</p>
            </div>
            <div class="creator-links">
              <a class="social-pill tiktok" href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer">${tiktokLogoImg(18)}<span>TikTok @fabrizzio.pelaez</span></a>
              <a class="social-pill linkedin" href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer">${linkedinLogoImg(18)}<span>LinkedIn Fabrizzio Peláez</span></a>
            </div>
          </div>

          <div class="tiktok-showcase-grid">
            <article class="tiktok-card">
              <div class="tiktok-frame-wrap">
                <iframe height="578" width="325" src="https://www.tiktok.com/player/v1/7708182920514538770?embed_from=webapp_share&amp;music_info=1&amp;description=1&amp;autoplay=1&amp;muted=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share" title="Flujos de citas y gestión FLEXQR para clínicas dentales y negocios en Perú" allowfullscreen loading="lazy"></iframe>
              </div>
              <div class="tiktok-caption">
                <span>${uiIcon("tooth", 14)} Caso Clínicas y Consultorios</span>
                <strong>Gestión inteligente, recordatorios e insumos al día</strong>
              </div>
            </article>

            <article class="tiktok-card">
              <div class="tiktok-frame-wrap">
                <iframe height="578" width="325" src="https://www.tiktok.com/player/v1/7708073278551739668?embed_from=webapp_share&amp;music_info=1&amp;description=1&amp;autoplay=1&amp;muted=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share" title="Demo del sistema FLEXQR para restaurantes y negocios en Perú" allowfullscreen loading="lazy"></iframe>
              </div>
              <div class="tiktok-caption">
                <span>${uiIcon("utensils", 14)} Caso Restaurantes y Comercios</span>
                <strong>Control rápido de pedidos, caja y stock sin pérdidas</strong>
              </div>
            </article>

            <aside class="creator-card">
              <div class="creator-card-brand">${fcLogoImg(34)}<div><span class="eyebrow-tag">CREADOR · FLEXCOREOS</span><h3>Fabrizzio Peláez Bautista</h3></div></div>
              <p>Diseñamos herramientas prácticas para que dueños de negocios en Perú tengan control real de su inventario, caja, clientes y facturación desde el primer día.</p>
              <div class="creator-buttons">
                <a class="button accent" href="/login?modo=registro">${uiIcon("rocket", 15)}<span>Probar FLEXQR en mi negocio →</span></a>
                <a class="button" href="${SOCIAL_TIKTOK}" target="_blank" rel="noopener noreferrer">${tiktokLogoImg(18)}<span>Seguir en TikTok (@fabrizzio.pelaez)</span></a>
                <a class="button" href="${SOCIAL_LINKEDIN}" target="_blank" rel="noopener noreferrer">${linkedinLogoImg(18)}<span>Conectar en LinkedIn</span></a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section class="home-updates-section" id="actualizaciones-recientes">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">NOVEDADES PÚBLICAS · VERSIÓN ${CURRENT_PUBLIC_VERSION} EN VIVO</span>
              <h2>Últimas actualizaciones y cómo funcionan en tu negocio.</h2>
              <p>Publicamos abiertamente cada nueva herramienta de <strong>FLEXQR Stock Manager</strong> con su guía paso a paso para que cualquier negocio conozca todo lo que puede automatizar hoy.</p>
            </div>
            <a class="button primary small" href="/actualizaciones"><span>Ver las ${PUBLIC_UPDATES.length} actualizaciones y guías</span>${uiIcon("arrowRight", 14)}</a>
          </div>
          <div class="home-updates-grid">
            ${PUBLIC_UPDATES.slice(0, 4)
              .map(
                (u) => `<article class="home-update-card">
                  <div class="home-update-top">
                    <span class="update-ver-tag">${escape(u.version)}</span>
                    <span class="update-cat-label">${escape(u.categoryLabel)}</span>
                    <time datetime="${escape(u.date)}">${escape(u.dateLabel)}</time>
                  </div>
                  <h3><a href="/actualizaciones#${escape(u.id)}">${escape(u.title)}</a></h3>
                  <p>${escape(u.summary)}</p>
                  <a class="home-update-link" href="/actualizaciones#${escape(u.id)}">Ver cómo funciona en 3 pasos →</a>
                </article>`,
              )
              .join("")}
          </div>
        </div>
      </section>

      <section class="seo-directory-section" id="soluciones">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">SOLUCIONES POR RUBRO · FLEXQR / FLEX QR STOCK MANAGER</span>
              <h2>Encuentra la guía exacta para tu tipo de negocio en Perú.</h2>
              <p>Ya sea que nos busques como <strong>FLEXQR</strong> o <strong>Flex QR Stock Manager</strong>, explora nuestras páginas especializadas por rubro y funcionalidad:</p>
            </div>
          </div>
          <div class="seo-cluster-links">
            ${SEO_LANDING_PAGES.map(
              (s) => `<a class="seo-cluster-card" href="${s.path}"><strong>${escape(s.navLabel)}</strong><small>${escape(s.description.slice(0, 125))}…</small><span>Ver solución →</span></a>`,
            ).join("")}
          </div>
        </div>
      </section>

      <section class="faq-section" id="preguntas-frecuentes">
        <div class="wrap">
          <div class="section-heading-wide">
            <div>
              <span class="eyebrow-tag">PREGUNTAS FRECUENTES</span>
              <h2>Todo lo que necesitas saber antes de empezar.</h2>
            </div>
          </div>
          <div class="faq-list">
            ${FAQ_ITEMS.map(
              (f, i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${escape(f.q)}</summary><p>${escape(f.a)}</p></details>`,
            ).join("")}
          </div>
        </div>
      </section>

      <section class="wrap closing">
        <div>
          <span class="eyebrow-tag">EMPIEZA EN MENOS DE 5 MINUTOS</span>
          <h2>¿Es tu primera vez o deseas probar para tu negocio?</h2>
          <p>Inicia sesión con tu Gmail y nuestro asistente paso a paso dejará listo el nombre de tu negocio, sedes, stock mínimo, inventario, contactos de tu celular, SUNAT y el aplicativo instalado en tu móvil.</p>
        </div>
        <div class="closing-actions">
          <a class="button accent hero-first-time" href="/login?modo=registro">
            <span class="cta-row">${uiIcon("rocket", 17)}<span>Empezar prueba guiada con Gmail</span></span>
            <small>Paso a paso · Gratis para configurar tu negocio →</small>
          </a>
          <a class="plain-link" href="/login">¿Ya eres parte de un equipo registrado? Entra aquí →</a>
        </div>
      </section>
    </main>`;
  }

  const canonicalPath = path === "/" ? "/" : path;
  const canonicalUrl = `${safeOrigin}${canonicalPath}`;
  const ogImage = `${safeOrigin}/screenshots/og-flexqr.jpg`;
  const robotsMeta = isNoIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  const gscMeta =
    opts.googleVerification && !isNoIndex
      ? `<meta name="google-site-verification" content="${escape(opts.googleVerification)}">`
      : "";

  const landingScript = script || '<script src="/landing.js" defer></script>';
  return `<!doctype html><html lang="es-PE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#167e70"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="keywords" content="${escape(keywords)}"><meta name="author" content="Fabrizzio Peláez Bautista"><meta name="robots" content="${robotsMeta}">${gscMeta}<link rel="canonical" href="${escape(canonicalUrl)}"><link rel="alternate" hreflang="es-PE" href="${escape(canonicalUrl)}"><link rel="alternate" hreflang="x-default" href="${escape(canonicalUrl)}"><meta property="og:type" content="website"><meta property="og:site_name" content="FLEXQR Stock Manager"><meta property="og:locale" content="es_PE"><meta property="og:url" content="${escape(canonicalUrl)}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:image" content="${escape(ogImage)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="FLEXQR Stock Manager · Sistema Multi-Empresas de Inventario, POS y SUNAT en Perú"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${escape(ogImage)}"><link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192"><link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="stylesheet" href="/site.css">${jsonLd}</head><body>${nav}${floatingSocialRail}${content}${publicBusinessModalHtml}${publicBugModalHtml}${footer}${landingScript}${path === "/login" ? '<script src="/landing.js" defer></script>' : ""}</body></html>`;
}
