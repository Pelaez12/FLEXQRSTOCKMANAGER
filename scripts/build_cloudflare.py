"""Empaqueta únicamente los recursos de la app, manifiesto PWA, iconos y documentos de ayuda autorizados."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def compact_css(css: str) -> str:
    """Safely compact CSS by removing comments and redundant whitespace outside quoted strings."""
    tokens = []
    i = 0
    n = len(css)
    while i < n:
        ch = css[i]
        if ch in ('"', "'"):
            quote = ch
            j = i + 1
            while j < n:
                if css[j] == "\\" and j + 1 < n:
                    j += 2
                    continue
                if css[j] == quote:
                    j += 1
                    break
                j += 1
            tokens.append(("STR", css[i:j]))
            i = j
            continue
        if ch == "/" and i + 1 < n and css[i + 1] == "*":
            end = css.find("*/", i + 2)
            if end == -1:
                break
            tokens.append(("WS", " "))
            i = end + 2
            continue
        if ch.isspace():
            j = i + 1
            while j < n and css[j].isspace():
                j += 1
            tokens.append(("WS", " "))
            i = j
            continue
        j = i + 1
        while j < n and css[j] not in ('"', "'", " ", "\t", "\r", "\n", "\f") and not (css[j] == "/" and j + 1 < n and css[j + 1] == "*"):
            j += 1
        tokens.append(("CODE", css[i:j]))
        i = j

    out = []
    for kind, val in tokens:
        if kind == "WS":
            if out and out[-1][0] == "WS":
                continue
            out.append(("WS", " "))
        else:
            out.append((kind, val))

    parts = []
    for idx, (kind, val) in enumerate(out):
        if kind == "STR":
            parts.append(val)
        elif kind == "WS":
            prev_val = out[idx - 1][1] if idx > 0 else ""
            next_val = out[idx + 1][1] if idx + 1 < len(out) else ""
            prev_kind = out[idx - 1][0] if idx > 0 else ""
            next_kind = out[idx + 1][0] if idx + 1 < len(out) else ""
            if not prev_val or not next_val:
                continue
            if prev_kind == "CODE" and prev_val[-1] in ("{", "}", ";", ","):
                continue
            if next_kind == "CODE" and next_val[0] in ("{", "}", ";", ","):
                continue
            parts.append(" ")
        else:
            val = re.sub(r"\s*([{};,])\s*", r"\1", val)
            val = re.sub(r";\}", "}", val)
            parts.append(val)

    compact = "".join(parts).strip()
    compact = re.sub(r"\s*([{};,])\s*", r"\1", compact)
    # Remove space after ':' inside declaration blocks except before 'min(' or inside '@media (...)'
    res = []
    in_media_header = False
    paren_depth = 0
    k = 0
    m = len(compact)
    while k < m:
        c = compact[k]
        if c in ('"', "'"):
            quote = c
            j = k + 1
            while j < m:
                if compact[j] == "\\" and j + 1 < m:
                    j += 2
                    continue
                if compact[j] == quote:
                    j += 1
                    break
                j += 1
            res.append(compact[k:j])
            k = j
            continue
        if compact.startswith("@media", k):
            in_media_header = True
            res.append("@media")
            k += 6
            continue
        if in_media_header:
            if c == "(":
                paren_depth += 1
            elif c == ")" and paren_depth > 0:
                paren_depth -= 1
            elif c == "{" and paren_depth == 0:
                in_media_header = False
            res.append(c)
            k += 1
            continue
        if c == ":" and k + 1 < m and compact[k + 1] == " ":
            if not compact.startswith("min(", k + 2):
                res.append(":")
                k += 2
                continue
        res.append(c)
        k += 1
    return re.sub(r";\}", "}", "".join(res)).strip()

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
    '/voucher-print.js': ('cloudflare/worker/voucher_print.js', 'application/javascript; charset=utf-8'),
    '/docs/04-CULQI.md': ('docs/04-CULQI.md', 'text/plain; charset=utf-8'),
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
    content = (ROOT / path).read_text(encoding='utf-8')
    if route.endswith('.css'):
        content = compact_css(content)
    assets[route] = dict(type=mime, body=content)

for route, (path, mime) in binary_files.items():
    raw = (ROOT / path).read_bytes()
    assets[route] = dict(type=mime, base64=base64.b64encode(raw).decode('ascii'))

target = ROOT / 'cloudflare/worker/assets.mjs'
target.write_text('export const assets=' + json.dumps(assets, ensure_ascii=True, separators=(',', ':')) + ';\n', encoding='utf-8')
print(json.dumps(dict(resources=len(assets), bytes=target.stat().st_size)))
