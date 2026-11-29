"""Empaqueta únicamente los recursos de la app, manifiesto PWA, iconos y documentos de ayuda autorizados."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

text_files = {
    '/panel': ('app/index.html', 'text/html; charset=utf-8'),
    '/app.js': ('app/app.js', 'application/javascript; charset=utf-8'),
    '/styles.css': ('app/styles.css', 'text/css; charset=utf-8'),
    '/roles.css': ('app/roles.css', 'text/css; charset=utf-8'),
    '/transitions.css': ('app/transitions.css', 'text/css; charset=utf-8'),
    '/favicon.svg': ('app/favicon.svg', 'image/svg+xml'),
    '/manifest.webmanifest': ('app/manifest.webmanifest', 'application/manifest+json; charset=utf-8'),
    '/sw.js': ('app/sw.js', 'application/javascript; charset=utf-8'),
    '/site.css': ('cloudflare/worker/site.css', 'text/css; charset=utf-8'),
    '/login.js': ('cloudflare/worker/login.js', 'application/javascript; charset=utf-8'),
    '/landing.js': ('cloudflare/worker/landing.js', 'application/javascript; charset=utf-8'),
    '/citas.js': ('cloudflare/worker/citas.js', 'application/javascript; charset=utf-8'),
    '/conectar-apk.js': ('cloudflare/worker/conectar_apk.js', 'application/javascript; charset=utf-8'),
    '/docs/04-CULQI.md': ('docs/04-CULQI.md', 'text/plain; charset=utf-8'),
    '/docs/08-CLOUDFLARE-D1.md': ('docs/08-CLOUDFLARE-D1.md', 'text/plain; charset=utf-8'),
    '/docs/10-BRECHAS-SHOPIFY.md': ('docs/10-BRECHAS-SHOPIFY.md', 'text/plain; charset=utf-8'),
    '/docs/12-AUDITORIA-RENIEC-SUNAT.md': ('docs/12-AUDITORIA-RENIEC-SUNAT.md', 'text/plain; charset=utf-8'),
}

binary_files = {
    '/icons/icon-192.png': ('app/icons/icon-192.png', 'image/png'),
    '/icons/icon-512.png': ('app/icons/icon-512.png', 'image/png'),
    '/icons/icon-maskable-192.png': ('app/icons/icon-maskable-192.png', 'image/png'),
    '/icons/icon-maskable-512.png': ('app/icons/icon-maskable-512.png', 'image/png'),
    '/icons/favicon-32.png': ('app/icons/favicon-32.png', 'image/png'),
    '/icons/apple-touch-icon.png': ('app/icons/apple-touch-icon.png', 'image/png'),
    '/icons/flexcoreos-192.png': ('app/icons/flexcoreos-192.png', 'image/png'),
    '/icons/xiliana-logo.png': ('app/icons/xiliana-logo.png', 'image/png'),
    '/icons/tiktok-official.png': ('app/icons/tiktok-official.png', 'image/png'),
    '/icons/linkedin-official.png': ('app/icons/linkedin-official.png', 'image/png'),
    '/icons/yape-official.png': ('app/icons/yape-official.png', 'image/png'),
    '/screenshots/resumen.webp': ('app/screenshots/resumen.webp', 'image/webp'),
    '/screenshots/inventario.webp': ('app/screenshots/inventario.webp', 'image/webp'),
    '/screenshots/nuevo-producto.webp': ('app/screenshots/nuevo-producto.webp', 'image/webp'),
    '/screenshots/pos.webp': ('app/screenshots/pos.webp', 'image/webp'),
    '/screenshots/caja.webp': ('app/screenshots/caja.webp', 'image/webp'),
    '/screenshots/reportes.webp': ('app/screenshots/reportes.webp', 'image/webp'),
    '/screenshots/og-flexqr.jpg': ('app/screenshots/og-flexqr.jpg', 'image/jpeg'),
}

assets = {}
for route, (path, mime) in text_files.items():
    assets[route] = dict(type=mime, body=(ROOT / path).read_text(encoding='utf-8'))

for route, (path, mime) in binary_files.items():
    raw = (ROOT / path).read_bytes()
    assets[route] = dict(type=mime, base64=base64.b64encode(raw).decode('ascii'))

target = ROOT / 'cloudflare/worker/assets.mjs'
target.write_text('export const assets=' + json.dumps(assets, ensure_ascii=True, separators=(',', ':')) + ';\n', encoding='utf-8')
print(json.dumps(dict(resources=len(assets), bytes=target.stat().st_size)))
