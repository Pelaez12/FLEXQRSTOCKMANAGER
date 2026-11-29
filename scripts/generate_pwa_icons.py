"""Genera los iconos PWA (192x192 y 512x512, regular y maskable) para FLEXQR Stock Manager."""
import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ICONS_DIR = ROOT / "app" / "icons"
ICONS_DIR.mkdir(parents=True, exist_ok=True)

BRAND_TEAL = (22, 126, 112)       # #167e70
BRAND_MINT = (182, 233, 180)     # #b6e9b4
WHITE = (255, 255, 255)

def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if maskable:
        # Maskable icon has full bleed background with no corner radius
        draw.rectangle([0, 0, size, size], fill=BRAND_TEAL)
        # Safe zone is center 80% (scale 0.8)
        content_scale = 0.72
    else:
        # Standard icon with rounded corners
        corner_radius = int(size * 0.22)
        draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=corner_radius, fill=BRAND_TEAL)
        content_scale = 0.82

    # Draw the stylized 'F' mark
    # Original SVG viewBox: 0 0 64 64
    # path d="M18 15h29v9H28v9h16v9H28v12H18z" fill="white"
    # rect x="36" y="46" width="11" height="9" rx="2" fill="#b6e9b4"
    cx, cy = size / 2, size / 2
    s = (size / 64.0) * content_scale
    offset_x = cx - (32 * s)
    offset_y = cy - (32 * s)

    def tx(x, y):
        return (offset_x + x * s, offset_y + y * s)

    # Polygon points for letter 'F'
    # M18 15 h29 (-> 47,15) v9 (-> 47,24) H28 (-> 28,24) v9 (-> 28,33) h16 (-> 44,33) v9 (-> 44,42) H28 (-> 28,42) v12 (-> 28,54) H18 (-> 18,54) z
    f_points = [
        tx(18, 15),
        tx(47, 15),
        tx(47, 24),
        tx(28, 24),
        tx(28, 33),
        tx(44, 33),
        tx(44, 42),
        tx(28, 42),
        tx(28, 54),
        tx(18, 54),
    ]
    draw.polygon(f_points, fill=WHITE)

    # Mint accent rectangle (x=36, y=46, w=11, h=9, rx=2)
    x1, y1 = tx(36, 46)
    x2, y2 = tx(47, 55)
    rx = max(2, int(2 * s))
    draw.rounded_rectangle([x1, y1, x2, y2], radius=rx, fill=BRAND_MINT)

    return img

def main():
    sizes = [192, 512]
    for sz in sizes:
        # Standard icon
        img = draw_icon(sz, maskable=False)
        p = ICONS_DIR / f"icon-{sz}.png"
        img.save(p, "PNG", optimize=True)
        print(f"Generated {p.relative_to(ROOT)} ({sz}x{sz})")

        # Maskable icon
        img_m = draw_icon(sz, maskable=True)
        pm = ICONS_DIR / f"icon-maskable-{sz}.png"
        img_m.save(pm, "PNG", optimize=True)
        print(f"Generated {pm.relative_to(ROOT)} ({sz}x{sz} maskable)")

if __name__ == "__main__":
    main()
