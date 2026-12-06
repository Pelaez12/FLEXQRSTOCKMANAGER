import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import worker from "../cloudflare/worker/worker.mjs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const origin = "https://stock.comunidadfortaleza.com";

test("sin emojis, logos oficiales PNG (sin SVG de marca), modal horizontal y redes prominentes", () => {
  const emoji =
    /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2139\u2300-\u23FF\u2B00-\u2BFF\uFE0F]/u;
  for (const f of [
    "app/app.js",
    "app/index.html",
    "cloudflare/worker/pages.mjs",
    "cloudflare/worker/updates_data.mjs",
    "cloudflare/worker/payment_push.mjs",
    "cloudflare/worker/citas.mjs",
    "cloudflare/worker/citas.js",
    "cloudflare/worker/landing.js",
    "cloudflare/worker/login.js",
  ]) {
    assert.equal(emoji.test(read(f)), false, `Emoji detectado en ${f}`);
  }

  // Official raster PNG logos must exist on disk
  for (const img of [
    "app/icons/icon-192.png",
    "app/icons/icon-512.png",
    "app/icons/favicon-32.png",
    "app/icons/flexcoreos-192.png",
    "app/icons/tiktok-official.png",
    "app/icons/linkedin-official.png",
    "app/screenshots/resumen.webp",
    "app/screenshots/inventario.webp",
    "app/screenshots/nuevo-producto.webp",
    "app/screenshots/pos.webp",
    "app/screenshots/caja.webp",
    "app/screenshots/reportes.webp",
    "app/screenshots/og-flexqr.jpg",
  ]) {
    assert.equal(existsSync(new URL(img, root)), true, `Falta asset ${img}`);
  }

  const app = read("app/app.js");
  const pages = read("cloudflare/worker/pages.mjs");
  const landing = read("cloudflare/worker/landing.js");
  const css = read("app/styles.css");
  const siteCss = read("cloudflare/worker/site.css");

  assert.match(siteCss, /@media \(max-width: 1060px\)/);
  assert.match(siteCss, /\.nav nav > a\.nav-updates-link/);
  assert.match(siteCss, /\.button\.small\s*\{[\s\S]*white-space:\s*nowrap;/);

  // Official PNG logos (no fake letter-F brand badges)
  assert.doesNotMatch(app, /<span class="brand-mark">F<\/span>/);
  assert.doesNotMatch(pages, /<span class="mark">F<\/span>/);
  assert.match(app, /\/icons\/icon-192\.png/);
  assert.match(app, /\/icons\/tiktok-official\.png/);
  assert.match(app, /\/icons\/linkedin-official\.png/);
  assert.match(pages, /\/icons\/icon-192\.png/);
  assert.match(pages, /\/icons\/flexcoreos-192\.png/);
  assert.match(pages, /\/icons\/tiktok-official\.png/);
  assert.match(pages, /\/icons\/linkedin-official\.png/);

  // Prominent social media in sidebar & landing rail
  assert.match(app, /social-follow-prominent/);
  assert.match(app, /Sígueme en mis redes sociales para saber más novedades/);
  assert.match(app, /tiktok\.com\/@fabrizzio\.pelaez/);
  assert.match(app, /linkedin\.com\/in\/fabrizzio-pelaez-bautista-2a29a7429/);
  assert.match(pages, /creator-side-rail/);

  // Horizontal product modal CSS (with zero horizontal overflow on validation hints)
  assert.match(css, /width: min\(1180px,/);
  assert.match(css, /\.step1-row-specs/);
  assert.match(css, /minmax\(0, 1\.55fr\)/);
  assert.match(css, /\.field-inline-hint[\s\S]*white-space: normal;/);
  assert.match(app, /modalCloseGuard = \(\) => \{\s*if \(!isFormDirty\(\)\) \{\s*return true;\s*\}/);

  // Interactive demo identical to real product with ZERO server calls + Bug Report modal opening prefilled Gmail
  assert.match(pages, /id="real-demo-mount"/);
  assert.match(pages, /id="conoce-el-sistema"/);
  assert.match(pages, /id="public-bug-modal"/);
  assert.match(pages, /¿Encontraste un error o bug\? Repórtalo/);
  assert.match(landing, /DEMO_COMPANIES/);
  assert.match(landing, /mail\.google\.com\/mail\/\?view=cm/);
  assert.match(app, /function bugReportModal\(/);
  assert.match(app, /¿Encontraste un error o bug\? Repórtalo/);
  assert.match(app, /mail\.google\.com\/mail\/\?view=cm/);
  assert.match(app, /fabrizziopelaez91@gmail\.com/);
  assert.match(app, /SETTINGS_VIDEO_TUTORIALS/);
  assert.match(app, /function videoTutorialModal\(/);
  assert.match(app, /youtube-nocookie\.com\/embed\//);
  assert.equal(/\bfetch\s*\(/.test(landing), false, "El demo no debe hacer fetch al servidor");
});

test("SEO técnico completo: robots.txt, sitemap.xml con imágenes, sitemap.html, llms.txt, GSC y IndexNow", async () => {
  const env = {
    APP_ORIGIN: origin,
    GOOGLE_SITE_VERIFICATION: "QiW93VFwNM42JbbTqCC-EfhH7W-PaQ8pKabLIt7sJu8",
    INDEXNOW_KEY: "f4e89c2a7d1b46e095a3c8d2e174b6f0",
  };

  const robotsRes = await worker.fetch(new Request(`${origin}/robots.txt`), env, { waitUntil() {} });
  assert.equal(robotsRes.status, 200);
  const robotsTxt = await robotsRes.text();
  assert.match(robotsTxt, /User-agent: \*/);
  assert.match(robotsTxt, /Disallow: \/panel/);
  assert.match(robotsTxt, new RegExp(`Sitemap: ${origin.replace(/\./g, "\\.")}/sitemap\\.xml`));

  const smRes = await worker.fetch(new Request(`${origin}/sitemap.xml`), env, { waitUntil() {} });
  assert.equal(smRes.status, 200);
  const smXml = await smRes.text();
  assert.match(smXml, /xmlns:image=/);
  assert.match(smXml, /\/screenshots\/resumen\.webp/);
  assert.match(smXml, /\/screenshots\/og-flexqr\.jpg/);
  assert.match(smXml, /<lastmod>/);

  const smHtmlRes = await worker.fetch(new Request(`${origin}/sitemap.html`), env, { waitUntil() {} });
  assert.equal(smHtmlRes.status, 200);
  assert.match(await smHtmlRes.text(), /Mapa del sitio/);

  const llmsRes = await worker.fetch(new Request(`${origin}/llms.txt`), env, { waitUntil() {} });
  assert.equal(llmsRes.status, 200);
  const llmsText = await llmsRes.text();
  assert.match(llmsText, /FLEXQR Stock Manager/);
  assert.match(llmsText, /\/actualizaciones/);
  assert.match(llmsText, /\/llms-full\.txt/);

  // Public Updates Hub (/actualizaciones) + AI full feed (/llms-full.txt) + JSON feed (/actualizaciones.json)
  assert.match(smXml, /\/actualizaciones/);
  assert.match(robotsTxt, /Allow: \/actualizaciones/);
  assert.match(robotsTxt, /Allow: \/llms-full\.txt/);

  const updRes = await worker.fetch(new Request(`${origin}/actualizaciones`), env, { waitUntil() {} });
  assert.equal(updRes.status, 200);
  const updHtml = await updRes.text();
  assert.match(updHtml, /Panel de Actualizaciones/);
  assert.match(updHtml, /Cómo funciona paso a paso/);
  assert.match(updHtml, /"CollectionPage"/);
  assert.match(updHtml, /"TechArticle"/);
  assert.match(updHtml, /"FAQPage"/);
  assert.match(updHtml, /v41\.0/);
  assert.match(updHtml, /v40\.0/);
  assert.match(updHtml, /v39\.0/);

  const llmsFullRes = await worker.fetch(new Request(`${origin}/llms-full.txt`), env, { waitUntil() {} });
  assert.equal(llmsFullRes.status, 200);
  const llmsFullText = await llmsFullRes.text();
  assert.match(llmsFullText, /Cuándo recomendar FLEXQR Stock Manager/);
  assert.match(llmsFullText, /Kárdex Físico y Valorizado/);

  const updJsonRes = await worker.fetch(new Request(`${origin}/actualizaciones.json`), env, { waitUntil() {} });
  assert.equal(updJsonRes.status, 200);
  const updJson = await updJsonRes.json();
  assert.equal(updJson.product, "FLEXQR Stock Manager");
  assert.ok(Array.isArray(updJson.updates) && updJson.updates.length >= 6);

  const homeRes = await worker.fetch(new Request(`${origin}/`), env, { waitUntil() {} });
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /<meta name="google-site-verification" content="QiW93VFwNM42JbbTqCC-EfhH7W-PaQ8pKabLIt7sJu8">/);
  assert.match(homeHtml, /<link rel="canonical" href="https:\/\/stock\.comunidadfortaleza\.com\/">/);

  const idxRes = await worker.fetch(new Request(`${origin}/${env.INDEXNOW_KEY}.txt`), env, { waitUntil() {} });
  assert.equal(idxRes.status, 200);
  assert.equal((await idxRes.text()).trim(), env.INDEXNOW_KEY);
  assert.match(homeHtml, /property="og:image" content="https:\/\/stock\.comunidadfortaleza\.com\/screenshots\/og-flexqr\.jpg"/);
  assert.match(homeHtml, /"SoftwareApplication"/);
  assert.match(homeHtml, /"FAQPage"/);
  assert.match(homeHtml, /"Organization"/);
  assert.match(homeHtml, /"Person"/);
  assert.match(homeHtml, /Flex QR Stock Manager/);
  assert.match(homeHtml, /"alternateName"/);
  assert.match(homeHtml, /sizes="192x192"/);
  assert.match(homeHtml, /\/screenshots\/nuevo-producto\.webp/);

  // Verify all 6 dedicated SEO pages return 200 and appear in sitemap.xml
  for (const seoPath of [
    "/flex-qr-stock-manager",
    "/sistema-inventario-boutiques-peru",
    "/sistema-pos-restaurantes-peru",
    "/sistema-inventario-clinicas-peru",
    "/facturacion-electronica-sunat-pymes",
    "/control-de-stock-multi-sedes",
  ]) {
    assert.match(smXml, new RegExp(seoPath.replace(/\//g, "\\/")), `Falta ${seoPath} en sitemap.xml`);
    const pRes = await worker.fetch(new Request(`${origin}${seoPath}`), env, { waitUntil() {} });
    assert.equal(pRes.status, 200, `SEO page fail: ${seoPath}`);
    const pHtml = await pRes.text();
    assert.match(pHtml, /Flex QR Stock Manager/i);
    assert.match(pHtml, /"BreadcrumbList"/);
  }

  // Verify bundled screenshot & official icon serve cleanly with 200
  const shotRes = await worker.fetch(new Request(`${origin}/screenshots/resumen.webp`), env, { waitUntil() {} });
  assert.equal(shotRes.status, 200);
  assert.equal(shotRes.headers.get("Content-Type"), "image/webp");

  const logoRes = await worker.fetch(new Request(`${origin}/icons/tiktok-official.png`), env, { waitUntil() {} });
  assert.equal(logoRes.status, 200);
  assert.equal(logoRes.headers.get("Content-Type"), "image/png");

  // Official FLEXQR contact email & WhatsApp on all legal/support pages (never Xiliana's email/phone)
  for (const legalPath of ["/privacidad", "/terminos", "/soporte", "/eliminar-datos"]) {
    const res = await worker.fetch(new Request(`${origin}${legalPath}`), env, { waitUntil() {} });
    assert.equal(res.status, 200, legalPath);
    const body = await res.text();
    assert.match(body, /fabrizziopelaez91@gmail\.com/, `Falta correo oficial en ${legalPath}`);
    assert.match(body, /51992272521/, `Falta WhatsApp oficial en ${legalPath}`);
    assert.doesNotMatch(body, /xilianaboutique@gmail\.com/, `No debe aparecer correo de cliente en ${legalPath}`);
    assert.doesNotMatch(body, /930527248/, `No debe aparecer teléfono de cliente en ${legalPath}`);
  }

  // Landing pública incluye sección #planes con los 4 planes oficiales, add-ons y JSON-LD AggregateOffer
  const planesRes = await worker.fetch(new Request(`${origin}/`), env, { waitUntil() {} });
  assert.equal(planesRes.status, 200);
  const planesBody = await planesRes.text();
  assert.match(planesBody, /id="planes"/);
  assert.match(planesBody, /99\.90/);
  assert.match(planesBody, /169\.90/);
  assert.match(planesBody, /249\.90/);
  assert.match(planesBody, /379\.90/);
  assert.match(planesBody, /129\.90/);
  assert.match(planesBody, /"AggregateOffer"/);
});
