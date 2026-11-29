"""Automatiza la auditoria SEO en vivo y el envio inmediato a IndexNow (Bing/ChatGPT/DuckDuckGo/Yandex).

Uso:
  python scripts/seo_submit.py
"""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ORIGIN = "https://stock.comunidadfortaleza.com"
HOST = "stock.comunidadfortaleza.com"
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
USER_AGENT = "FLEXQR-SEO-Bot/1.0 (+https://stock.comunidadfortaleza.com)"


def load_wrangler_vars() -> dict[str, str]:
    config_path = Path(__file__).resolve().parents[1] / "wrangler.jsonc"
    data = json.loads(config_path.read_text(encoding="utf-8"))
    return data.get("vars", {})


def fetch_text(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.status, resp.read().decode("utf-8", errors="replace")


def extract_sitemap_urls(xml_text: str) -> list[str]:
    root = ET.fromstring(xml_text)
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    return [el.text.strip() for el in root.findall("sm:url/sm:loc", ns) if el.text]


def submit_indexnow(key: str, urls: list[str]) -> tuple[int, str]:
    payload = json.dumps(
        {
            "host": HOST,
            "key": key,
            "keyLocation": f"{ORIGIN}/{key}.txt",
            "urlList": urls,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        INDEXNOW_ENDPOINT,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": USER_AGENT,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8", errors="replace")


def main() -> int:
    vars_cfg = load_wrangler_vars()
    gsc_token = vars_cfg.get("GOOGLE_SITE_VERIFICATION", "")
    indexnow_key = vars_cfg.get("INDEXNOW_KEY", "")

    st_home, home_html = fetch_text(f"{ORIGIN}/")
    st_robots, robots_txt = fetch_text(f"{ORIGIN}/robots.txt")
    st_sm, sm_xml = fetch_text(f"{ORIGIN}/sitemap.xml")
    urls = extract_sitemap_urls(sm_xml)

    checks = {
        "home_200": st_home == 200,
        "gsc_meta_present": bool(gsc_token) and gsc_token in home_html,
        "robots_sitemap_present": st_robots == 200 and f"Sitemap: {ORIGIN}/sitemap.xml" in robots_txt,
        "sitemap_urls_count": len(urls),
    }

    if indexnow_key:
        st_key, key_body = fetch_text(f"{ORIGIN}/{indexnow_key}.txt")
        checks["indexnow_key_verified"] = st_key == 200 and key_body.strip() == indexnow_key
        in_status, in_body = submit_indexnow(indexnow_key, urls)
        checks["indexnow_submit_status"] = in_status
        checks["indexnow_submit_ok"] = in_status in (200, 202)
        if not checks["indexnow_submit_ok"]:
            checks["indexnow_error"] = in_body[:200]

    print(json.dumps(checks, indent=2, ensure_ascii=False))
    print("\nURLs enviadas a IndexNow:")
    for u in urls:
        print(" -", u)
    print("\nGoogle Search Console (1 clic para enviar sitemap):")
    print(
        "  https://search.google.com/search-console/sitemaps?resource_id=sc-domain:comunidadfortaleza.com"
    )
    return 0 if checks.get("home_200") and checks.get("indexnow_submit_ok", True) else 1


if __name__ == "__main__":
    sys.exit(main())
