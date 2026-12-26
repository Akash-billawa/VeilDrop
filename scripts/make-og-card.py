#!/usr/bin/env python3
"""Render the social preview card (Open Graph / Twitter) from the source logo.

Writes frontend/img-src/og-card.png (1200x630). The frontend build copies it to
frontend/img/og-card.<hash>.png and puts the absolute URL into index.html.

Usage:
    python scripts/make-og-card.py
"""

from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
LOGO = ROOT / "frontend" / "img-src" / "logo.png"
OUT = ROOT / "frontend" / "img-src" / "og-card.png"

W, H = 1200, 630
BG_TOP = (8, 14, 28)
BG_BOTTOM = (23, 48, 130)
ACCENT = (98, 132, 255)
TEXT = (240, 244, 255)
MUTED = (170, 184, 214)

FONT_CANDIDATES = {
    "bold": ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
    "regular": ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],
}


def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_CANDIDATES[kind]:
        if pathlib.Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default(size=size)


def background() -> Image.Image:
    top = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / (H - 1)
        top.putpixel(
            (0, y),
            tuple(round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM, strict=True)),
        )
    img = top.resize((W, H))

    glow = Image.new("RGB", (W, H), (0, 0, 0))
    draw = ImageDraw.Draw(glow)
    draw.ellipse((W // 2 - 320, -180, W // 2 + 320, 320), fill=(46, 84, 190))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    return Image.blend(img, glow, 0.45)


def draw_centered(draw: ImageDraw.ImageDraw, text: str, y: int, f: ImageFont.FreeTypeFont, fill: tuple[int, int, int]) -> None:
    box = draw.textbbox((0, 0), text, font=f)
    draw.text(((W - (box[2] - box[0])) // 2 - box[0], y), text, font=f, fill=fill)


def main() -> None:
    img = background().convert("RGB")
    draw = ImageDraw.Draw(img)

    logo = Image.open(LOGO).convert("RGBA").resize((170, 170), Image.LANCZOS)
    img.paste(logo, ((W - 170) // 2, 74), logo)

    draw_centered(draw, "VeilDrop", 288, font("bold", 96), TEXT)
    draw_centered(draw, "Confidential reporting and evidence,", 416, font("regular", 38), MUTED)
    draw_centered(draw, "sealed in your browser.", 466, font("regular", 38), MUTED)

    draw.line((W // 2 - 60, 556, W // 2 + 60, 556), fill=ACCENT, width=3)
    draw_centered(draw, "Hybrid post-quantum encryption  ·  no account required", 578, font("regular", 27), MUTED)

    img.save(OUT, "PNG", optimize=True)
    print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB, {W}x{H})")


if __name__ == "__main__":
    main()
