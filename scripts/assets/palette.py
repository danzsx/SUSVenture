#!/usr/bin/env python3
"""
Paleta Brasil Solar v2 + utilitários autorais de pixel art.
Todas as cores vêm estritamente de content/palette.json (zero #000000 / #ffffff).
"""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
PALETTE_PATH = ROOT / "content" / "palette.json"

Color = tuple[int, int, int, int]
TRANS: Color = (0, 0, 0, 0)


def hex_to_rgba(h: str, a: int = 255) -> Color:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def load_palette() -> dict[str, Color]:
    data = json.loads(PALETTE_PATH.read_text(encoding="utf-8"))
    swatches: dict[str, Color] = {}
    for ramp in data["ramps"]:
        rid = ramp["id"]
        for idx, col in enumerate(ramp["colors"]):
            swatches[f"{rid}_{idx}"] = hex_to_rgba(col)
    return swatches


P = load_palette()

# Contornos & sombras hue-shifted (índigo/roxo profundo)
OUT0 = P["outline_shadow_0"]  # #1b1624
OUT1 = P["outline_shadow_1"]  # #261f33
OUT2 = P["outline_shadow_2"]  # #382e47
OUT3 = P["outline_shadow_3"]  # #4d415c
OUT4 = P["outline_shadow_4"]  # #665878

# Terra & Telha Barro (8 tons ricos)
TER0 = P["earth_terracotta_0"]  # #4a251d
TER1 = P["earth_terracotta_1"]  # #703828
TER2 = P["earth_terracotta_2"]  # #853d27
TER3 = P["earth_terracotta_3"]  # #9e5236
TER4 = P["earth_terracotta_4"]  # #c97449
TER5 = P["earth_terracotta_5"]  # #db8758
TER6 = P["earth_terracotta_6"]  # #e69c6c
TER7 = P["earth_terracotta_7"]  # #f2bc91

# Asfalto & Concreto (7 tons)
ASP0 = P["asphalt_concrete_0"]  # #292c38
ASP1 = P["asphalt_concrete_1"]  # #353845
ASP2 = P["asphalt_concrete_2"]  # #4d5263
ASP3 = P["asphalt_concrete_3"]  # #6b7285
ASP4 = P["asphalt_concrete_4"]  # #8f97ab
ASP5 = P["asphalt_concrete_5"]  # #b8bfd1
ASP6 = P["asphalt_concrete_6"]  # #d6dce8

# Grama & Folhagem Tropical (10 tons exuberantes!)
GRN0 = P["tropical_foliage_0"]  # #152e22
GRN1 = P["tropical_foliage_1"]  # #1e402c
GRN2 = P["tropical_foliage_2"]  # #2d5e39
GRN3 = P["tropical_foliage_3"]  # #356e3f
GRN4 = P["tropical_foliage_4"]  # #458546
GRN5 = P["tropical_foliage_5"]  # #56994d
GRN6 = P["tropical_foliage_6"]  # #6aab52
GRN7 = P["tropical_foliage_7"]  # #83bf5c
GRN8 = P["tropical_foliage_8"]  # #9cd169
GRN9 = P["tropical_foliage_9"]  # #bde384

# Ipê & Sol Brasileiro (7 tons dourados)
IPE0 = P["ipe_sun_0"]  # #7a3214
IPE1 = P["ipe_sun_1"]  # #9e471c
IPE2 = P["ipe_sun_2"]  # #d47524
IPE3 = P["ipe_sun_3"]  # #f2a638
IPE4 = P["ipe_sun_4"]  # #ffd15c
IPE5 = P["ipe_sun_5"]  # #ffe68a
IPE6 = P["ipe_sun_6"]  # #fff0a6

# Reboco, Calçada & Pergaminho (10 tons quentes)
PLS0 = P["plaster_walls_0"]  # #735648
PLS1 = P["plaster_walls_1"]  # #8c6d5e
PLS2 = P["plaster_walls_2"]  # #a88774
PLS3 = P["plaster_walls_3"]  # #b89580
PLS4 = P["plaster_walls_4"]  # #c9ab93
PLS5 = P["plaster_walls_5"]  # #d9bca3
PLS6 = P["plaster_walls_6"]  # #e6cfad
PLS7 = P["plaster_walls_7"]  # #f0dcc5
PLS8 = P["plaster_walls_8"]  # #f7efe1
PLS9 = P["plaster_walls_9"]  # #faf4e8

# Madeira & Café (11 tons ricos estilo Travellers Rest!)
WOD0 = P["wood_coffee_0"]   # #2b1812
WOD1 = P["wood_coffee_1"]   # #3d2419
WOD2 = P["wood_coffee_2"]   # #4f2d1d
WOD3 = P["wood_coffee_3"]   # #5c3724
WOD4 = P["wood_coffee_4"]   # #6e4229
WOD5 = P["wood_coffee_5"]   # #825033
WOD6 = P["wood_coffee_6"]   # #945f3d
WOD7 = P["wood_coffee_7"]   # #a86d48
WOD8 = P["wood_coffee_8"]   # #bd8157
WOD9 = P["wood_coffee_9"]   # #cc9266
WOD10 = P["wood_coffee_10"] # #deb085

# Azul SUS, Água & Céu (10 tons)
BLU0 = P["sus_blue_0"]  # #122a47
BLU1 = P["sus_blue_1"]  # #17385c
BLU2 = P["sus_blue_2"]  # #235a8c
BLU3 = P["sus_blue_3"]  # #2c71a6
BLU4 = P["sus_blue_4"]  # #3684bd
BLU5 = P["sus_blue_5"]  # #4ca0d4
BLU6 = P["sus_blue_6"]  # #5cb2e0
BLU7 = P["sus_blue_7"]  # #82ccf0
BLU8 = P["sus_blue_8"]  # #9ee0f7
BLU9 = P["sus_blue_9"]  # #c9f0fc

# Verde Saúde, Azulejo & Horta (8 tons)
HLT0 = P["health_green_0"]  # #133833
HLT1 = P["health_green_1"]  # #194d44
HLT2 = P["health_green_2"]  # #267361
HLT3 = P["health_green_3"]  # #338c74
HLT4 = P["health_green_4"]  # #3fa382
HLT5 = P["health_green_5"]  # #59ba94
HLT6 = P["health_green_6"]  # #72cf9f
HLT7 = P["health_green_7"]  # #a3e6c2

# Fachadas Brasileiras & Bougainvillea / Ipê Roxo (11 tons)
BOUG0 = P["brazilian_facades_0"]  # #8f3348
BOUG1 = P["brazilian_facades_1"]  # #c43b6b
BOUG2 = P["brazilian_facades_2"]  # #e86a92
BOUG3 = P["brazilian_facades_3"]  # #f5a2bc
PURP0 = P["brazilian_facades_4"]  # #5a3275
PURP1 = P["brazilian_facades_5"]  # #8a52ad
PURP2 = P["brazilian_facades_6"]  # #b882d6
SALM0 = P["brazilian_facades_7"]  # #d97c66
SALM1 = P["brazilian_facades_8"]  # #f0a38e
MINT0 = P["brazilian_facades_9"]  # #529980
MINT1 = P["brazilian_facades_10"] # #7ec4a8

# Acentos & UI
ACC0 = P["ui_accents_0"]  # #731d2b
ACC1 = P["ui_accents_1"]  # #b83242
ACC2 = P["ui_accents_2"]  # #eb5e65
ACC3 = P["ui_accents_3"]  # #ff8f94
ACC4 = P["ui_accents_4"]  # #6b3b75
ACC5 = P["ui_accents_5"]  # #a85cb3

# Peles Brasileiras (4 rampas ricas de 4 tons: shadow_deep, shadow, mid, highlight)
SKINS: dict[str, tuple[Color, Color, Color, Color]] = {
    "negra_01": (P["skin_tones_0"], P["skin_tones_1"], P["skin_tones_2"], P["skin_tones_3"]),
    "negra_02": (P["skin_tones_1"], P["skin_tones_2"], P["skin_tones_3"], P["skin_tones_4"]),
    "parda_02": (P["skin_tones_5"], P["skin_tones_6"], P["skin_tones_7"], P["skin_tones_8"]),
    "parda_01": (P["skin_tones_7"], P["skin_tones_8"], P["skin_tones_9"], P["skin_tones_10"]),
    "clara_02": (P["skin_tones_11"], P["skin_tones_12"], P["skin_tones_13"], P["skin_tones_14"]),
    "clara_01": (P["skin_tones_12"], P["skin_tones_13"], P["skin_tones_14"], P["skin_tones_15"]),
}


def px(img: Image.Image, x: int, y: int, c: Color) -> None:
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), c)


def get_px(img: Image.Image, x: int, y: int) -> Color:
    if 0 <= x < img.width and 0 <= y < img.height:
        return img.getpixel((x, y))  # type: ignore[return-value]
    return TRANS


def rect(
    img: Image.Image,
    x: int,
    y: int,
    w: int,
    h: int,
    fill: Color,
    outline: Color | None = None,
) -> None:
    if w <= 0 or h <= 0:
        return
    d = ImageDraw.Draw(img)
    if outline is not None:
        d.rectangle([x, y, x + w - 1, y + h - 1], fill=fill, outline=outline)
    else:
        d.rectangle([x, y, x + w - 1, y + h - 1], fill=fill)


def hline(img: Image.Image, x0: int, x1: int, y: int, c: Color) -> None:
    for x in range(min(x0, x1), max(x0, x1) + 1):
        px(img, x, y, c)


def vline(img: Image.Image, x: int, y0: int, y1: int, c: Color) -> None:
    for y in range(min(y0, y1), max(y0, y1) + 1):
        px(img, x, y, c)


def ellipse(
    img: Image.Image,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    fill: Color,
) -> None:
    x0 = max(0, int(cx - rx - 1))
    x1 = min(img.width - 1, int(cx + rx + 1))
    y0 = max(0, int(cy - ry - 1))
    y1 = min(img.height - 1, int(cy + ry + 1))
    for y in range(y0, y1 + 1):
        dy = (y - cy) / max(0.001, ry)
        for x in range(x0, x1 + 1):
            dx = (x - cx) / max(0.001, rx)
            if dx * dx + dy * dy <= 1.0:
                px(img, x, y, fill)


def add_selout(
    img: Image.Image,
    dark_col: Color,
    light_col: Color | None = None,
    skip_bottom: bool = False,
) -> None:
    """Adiciona contorno colorido (sel-out) sem preto puro ao redor de pixels opacos."""
    w, h = img.size
    src = img.copy()
    for y in range(h):
        for x in range(w):
            if get_px(src, x, y)[3] != 0:
                continue
            neighbors = [
                (x, y - 1, "top"),
                (x, y + 1, "bot"),
                (x - 1, y, "left"),
                (x + 1, y, "right"),
            ]
            hit_top_left = False
            hit_any = False
            for nx, ny, side in neighbors:
                if 0 <= nx < w and 0 <= ny < h and get_px(src, nx, ny)[3] > 0:
                    hit_any = True
                    if side in ("bot", "right"):
                        hit_top_left = True
            if hit_any:
                if skip_bottom and y == h - 1:
                    continue
                if light_col is not None and hit_top_left:
                    px(img, x, y, light_col)
                else:
                    px(img, x, y, dark_col)


def draw_leaf_cluster(
    img: Image.Image,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    c_deep: Color,
    c_mid: Color,
    c_light: Color,
    c_hi: Color,
    seed: int = 0,
) -> None:
    """Desenha tufo orgânico de folhagem com iluminação top-left e reentrâncias de folhas."""
    x0 = max(0, int(cx - rx - 1))
    x1 = min(img.width - 1, int(cx + rx + 1))
    y0 = max(0, int(cy - ry - 1))
    y1 = min(img.height - 1, int(cy + ry + 1))
    for y in range(y0, y1 + 1):
        dy = (y - cy) / max(0.001, ry)
        for x in range(x0, x1 + 1):
            dx = (x - cx) / max(0.001, rx)
            # Leve irregularidade orgânica nas bordas
            n = ((x * 17 + y * 31 + seed * 13) % 11) / 11.0
            dist = dx * dx + dy * dy + (n - 0.5) * 0.16
            if dist <= 1.0:
                light_val = -dx * 0.45 - dy * 0.65 + (n - 0.5) * 0.28
                if light_val > 0.38:
                    px(img, x, y, c_hi)
                elif light_val > 0.05:
                    px(img, x, y, c_light)
                elif light_val > -0.30:
                    px(img, x, y, c_mid)
                else:
                    px(img, x, y, c_deep)


def hash_val(x: int, y: int, seed: int = 0) -> int:
    v = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return (v ^ (v >> 16)) & 0xFF
