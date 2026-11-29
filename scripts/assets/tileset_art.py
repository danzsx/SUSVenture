#!/usr/bin/env python3
"""
Tileset autoral pixel-art 16x16 de SUSventure (256x256, 16x16 = 256 tiles).
Direção artística: Travellers Rest / Stardew Valley / Graveyard Keeper
traduzida para o Brasil urbano acolhedor ("Brasil Solar").

Regras aplicadas em cada tile:
- Projeção 3/4 oblíqua consistente (topo + face frontal com volume).
- Iluminação direcional quente (topo-esquerda) e sombras frias hue-shifted.
- Contorno colorido (sel-out) sem preto puro (#000000) nem branco puro (#ffffff).
- Texturas orgânicas sem padrões repetitivos artificiais.
"""

from __future__ import annotations

from PIL import Image
from palette import (
    ACC0, ACC1, ACC2, ACC3, ACC4, ACC5,
    ASP0, ASP1, ASP2, ASP3, ASP4, ASP5, ASP6,
    BLU0, BLU1, BLU2, BLU3, BLU4, BLU5, BLU6, BLU7, BLU8, BLU9,
    BOUG0, BOUG1, BOUG2, BOUG3,
    GRN0, GRN1, GRN2, GRN3, GRN4, GRN5, GRN6, GRN7, GRN8, GRN9,
    HLT0, HLT1, HLT2, HLT3, HLT4, HLT5, HLT6, HLT7,
    IPE0, IPE1, IPE2, IPE3, IPE4, IPE5, IPE6,
    MINT0, MINT1,
    OUT0, OUT1, OUT2, OUT3, OUT4,
    PLS0, PLS1, PLS2, PLS3, PLS4, PLS5, PLS6, PLS7, PLS8, PLS9,
    PURP0, PURP1, PURP2,
    SALM0, SALM1,
    TER0, TER1, TER2, TER3, TER4, TER5, TER6, TER7,
    TRANS,
    WOD0, WOD1, WOD2, WOD3, WOD4, WOD5, WOD6, WOD7, WOD8, WOD9, WOD10,
    Color,
    add_selout,
    draw_leaf_cluster,
    ellipse,
    hash_val,
    hline,
    px,
    rect,
    vline,
)


def new_tile() -> Image.Image:
    return Image.new("RGBA", (16, 16), TRANS)


def draw_blade_tuft(img: Image.Image, x: int, y: int, dark: Color, mid: Color, hi: Color) -> None:
    px(img, x, y, dark)
    px(img, x + 1, y, dark)
    px(img, x - 1, y - 1, mid)
    px(img, x, y - 1, hi)
    px(img, x + 1, y - 1, mid)
    px(img, x + 2, y - 2, hi)
    px(img, x - 1, y - 2, mid)


def draw_stucco(
    t: Image.Image,
    c_base: Color,
    c_hi: Color,
    c_sh: Color,
    seed: int = 1,
    with_base: bool = False,
    eave_shadow: bool = False,
) -> None:
    rect(t, 0, 0, 16, 16, c_base)
    # Soft organic plaster mottling (subtle patches, never harsh speckles)
    for y in range(16):
        for x in range(16):
            h = hash_val(x // 2, y // 2, seed)
            if h < 34:
                px(t, x, y, c_hi)
            elif h > 224:
                px(t, x, y, c_sh)
    # Subtle micro-cracks / stucco character
    if seed % 2 == 0:
        px(t, 3, 5, c_sh)
        px(t, 4, 6, c_sh)
        px(t, 12, 10, c_hi)
    if eave_shadow:
        hline(t, 0, 15, 0, OUT2)
        hline(t, 0, 15, 1, c_sh)
        for x in range(0, 16, 2):
            px(t, x, 2, c_sh)
    if with_base:
        # Concrete Brazilian foundation plinth (barra impermeável)
        hline(t, 0, 15, 11, c_sh)
        rect(t, 0, 12, 16, 3, ASP4)
        hline(t, 0, 15, 12, ASP5)
        for x in range(1, 16, 4):
            px(t, x, 13, ASP3)
            px(t, x + 1, 14, ASP3)
        hline(t, 0, 15, 15, ASP2)


def draw_wood_planks(t: Image.Image, seed: int = 10) -> None:
    """Tábuas de peroba/madeira quente suaves e aconchegantes (estilo Travellers Rest!)."""
    plank_colors = [
        (WOD7, WOD8, WOD6, WOD5),
        (WOD7, WOD8, WOD6, WOD5),
        (WOD8, WOD9, WOD7, WOD5),
        (WOD7, WOD8, WOD6, WOD5),
    ]
    for row in range(4):
        y0 = row * 4
        base, hi, sh, seam = plank_colors[(row + seed) % 4]
        rect(t, 0, y0, 16, 4, base)
        hline(t, 0, 15, y0, hi)
        hline(t, 0, 15, y0 + 3, seam)
        # Subtle organic grain streaks (calm, cohesive!)
        for x in range(16):
            hv = hash_val(x, y0, seed + row * 7)
            if hv < 28:
                px(t, x, y0 + 1, hi)
            elif hv > 224:
                px(t, x, y0 + 2, sh)
        # Staggered vertical plank joints
        jx = (row * 7 + seed * 3) % 14 + 1
        vline(t, jx, y0, y0 + 3, WOD5)
        px(t, (jx + 1) % 16, y0 + 1, WOD6)


def draw_barrel_roof(t: Image.Image, row_type: str = "mid") -> None:
    """Telha colonial brasileira (barro curvo com calha, relevo e sombra profunda)."""
    # 4 barrel columns per 16px tile (each 4px wide: shadow, mid, highlight, groove)
    for col in range(4):
        bx = col * 4
        for y in range(16):
            # Scalloped horizontal overlap every 8px
            local_y = y % 8
            if row_type == "ridge" and y < 5:
                continue
            if local_y == 7:
                # Curved bottom lip of each clay tile
                px(t, bx, y, TER0)
                px(t, bx + 1, y, TER1)
                px(t, bx + 2, y, TER2)
                px(t, bx + 3, y, TER0)
            elif local_y == 0:
                # Highlight catching sun just below previous lip
                px(t, bx, y, TER1)
                px(t, bx + 1, y, TER5)
                px(t, bx + 2, y, TER6)
                px(t, bx + 3, y, TER2)
            elif local_y == 6:
                px(t, bx, y, TER1)
                px(t, bx + 1, y, TER3)
                px(t, bx + 2, y, TER4)
                px(t, bx + 3, y, TER1)
            else:
                # Curved barrel body
                c1 = TER4 if local_y < 4 else TER3
                c2 = TER5 if local_y < 3 else TER4
                px(t, bx, y, TER2)
                px(t, bx + 1, y, c1)
                px(t, bx + 2, y, c2)
                px(t, bx + 3, y, TER1)
                # Subtle weathering
                if hash_val(bx + 1, y, 77) < 28:
                    px(t, bx + 2, y, TER6)
                elif hash_val(bx, y, 91) > 235:
                    px(t, bx + 1, y, TER2)

    if row_type == "ridge":
        # Rounded clay ridge cap along top
        rect(t, 0, 0, 16, 5, TER4)
        hline(t, 0, 15, 0, TER1)
        hline(t, 0, 15, 1, TER6)
        hline(t, 0, 15, 2, TER5)
        hline(t, 0, 15, 3, TER3)
        hline(t, 0, 15, 4, TER0)
        for rx in range(2, 16, 4):
            vline(t, rx, 1, 3, TER2)
    elif row_type == "eaves":
        # Scalloped clay overhang + wooden rafters + dark cast shadow
        rect(t, 0, 11, 16, 5, WOD2)
        for col in range(4):
            bx = col * 4
            # Scalloped clay drip edge
            px(t, bx, 10, TER0)
            px(t, bx + 1, 10, TER4)
            px(t, bx + 2, 10, TER5)
            px(t, bx + 3, 10, TER0)
            px(t, bx + 1, 11, TER1)
            px(t, bx + 2, 11, TER2)
            # Wooden rafter tails (caibros)
            rect(t, bx + 1, 12, 2, 2, WOD5)
            px(t, bx + 1, 12, WOD7)
        hline(t, 0, 15, 14, WOD0)
        hline(t, 0, 15, 15, OUT1)


def build_tree_canopy(
    c_out: Color, c_deep: Color, c_mid: Color, c_light: Color, c_hi: Color,
    accent1: Color | None = None, accent2: Color | None = None, seed: int = 1
) -> Image.Image:
    """Copa exuberante 48x32 (3x2 tiles) com múltiplos tufos orgânicos e luz direcional."""
    img = Image.new("RGBA", (48, 32), TRANS)
    # Deep back shadow silhouette first
    clusters_back = [
        (13, 19, 11, 9), (24, 21, 14, 9), (35, 19, 11, 9),
        (17, 13, 11, 9), (31, 13, 11, 9), (24, 10, 12, 8),
    ]
    for cx, cy, rx, ry in clusters_back:
        draw_leaf_cluster(img, cx, cy, rx, ry, c_deep, c_deep, c_mid, c_mid, seed=seed)

    # Mid foliage volumes
    clusters_mid = [
        (11, 17, 9, 7), (36, 17, 9, 7), (24, 19, 11, 7),
        (16, 11, 9, 7), (31, 12, 9, 7), (23, 8, 10, 6),
    ]
    for idx, (cx, cy, rx, ry) in enumerate(clusters_mid):
        draw_leaf_cluster(img, cx, cy, rx, ry, c_deep, c_mid, c_light, c_hi, seed=seed + idx * 5)

    # Top sunlit crown clusters (upper-left bias!)
    clusters_top = [
        (15, 9, 6, 4), (23, 6, 7, 4), (29, 9, 6, 4), (11, 14, 5, 4), (21, 14, 6, 4),
    ]
    for idx, (cx, cy, rx, ry) in enumerate(clusters_top):
        draw_leaf_cluster(img, cx, cy, rx, ry, c_mid, c_light, c_hi, c_hi, seed=seed + 30 + idx * 7)

    # Dangling fruits or blossom clusters
    if accent1 is not None:
        spots = [
            (10, 16), (17, 12), (24, 15), (32, 13), (38, 17),
            (14, 21), (27, 20), (20, 8), (30, 8), (35, 21), (19, 18),
        ]
        for idx, (ax, ay) in enumerate(spots):
            px(img, ax, ay, accent1)
            px(img, ax + 1, ay, accent2 or accent1)
            if idx % 2 == 0:
                px(img, ax, ay + 1, accent1)

    add_selout(img, c_out, c_deep)
    return img


def build_tileset() -> Image.Image:
    cols, rows = 16, 16  # 256x256 = 256 tiles!
    sheet = Image.new("RGBA", (cols * 16, rows * 16), TRANS)

    def put(gid: int, tile: Image.Image) -> None:
        idx = gid - 1
        cx = (idx % cols) * 16
        cy = (idx // cols) * 16
        sheet.paste(tile, (cx, cy))

    def crop_gid(gid: int) -> Image.Image:
        idx = gid - 1
        cx = (idx % cols) * 16
        cy = (idx // cols) * 16
        return sheet.crop((cx, cy, cx + 16, cy + 16)).copy()

    # =========================================================================
    # ROW 0 (1..16): TERRENOS, CALÇADAS, ASFALTO & PISOS INTERNOS
    # =========================================================================

    # 1: Grama tropical base (orgânica, com tufos curvos e variação suave)
    t = new_tile()
    rect(t, 0, 0, 16, 16, GRN5)
    for y in range(16):
        for x in range(16):
            h = hash_val(x // 2, y // 2, 11)
            if h < 55:
                px(t, x, y, GRN6)
            elif h > 210:
                px(t, x, y, GRN4)
    draw_blade_tuft(t, 3, 5, GRN3, GRN5, GRN7)
    draw_blade_tuft(t, 11, 12, GRN3, GRN5, GRN7)
    px(t, 9, 4, GRN7)
    px(t, 10, 3, GRN8)
    px(t, 2, 13, GRN4)
    put(1, t)

    # 2: Grama com pétalas de ipê amarelo & trevos
    t = crop_gid(1)
    draw_blade_tuft(t, 7, 9, GRN3, GRN6, GRN8)
    for x, y, c in [
        (4, 4, IPE4), (5, 4, IPE5), (4, 5, IPE3),
        (12, 8, IPE4), (13, 9, IPE3),
        (6, 13, IPE5), (7, 13, IPE4),
        (10, 2, PLS8), (11, 2, IPE4),
    ]:
        px(t, x, y, c)
    put(2, t)

    # 3: Grama exuberante sombreada (sob árvores/cantos)
    t = new_tile()
    rect(t, 0, 0, 16, 16, GRN3)
    for y in range(16):
        for x in range(16):
            h = hash_val(x // 2, y // 2, 23)
            if h < 55:
                px(t, x, y, GRN4)
            elif h > 205:
                px(t, x, y, GRN2)
    draw_blade_tuft(t, 4, 6, GRN1, GRN3, GRN5)
    draw_blade_tuft(t, 11, 13, GRN1, GRN3, GRN5)
    put(3, t)

    # 4: Terra batida brasileira (quente, orgânica, sem ruído repetitivo!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, TER4)
    for y in range(16):
        for x in range(16):
            h = hash_val(x // 2, y // 2, 31)
            if h < 50:
                px(t, x, y, TER5)
            elif h > 210:
                px(t, x, y, TER3)
    # Pebbles & organic soil striations
    for x, y in [(2, 3), (9, 6), (13, 12), (5, 13)]:
        px(t, x, y, TER6)
        px(t, x + 1, y, TER5)
        px(t, x, y + 1, TER2)
    put(4, t)

    # 5: Asfalto urbano brasileiro (suave, sem xadrez artificial)
    t = new_tile()
    rect(t, 0, 0, 16, 16, ASP2)
    for y in range(16):
        for x in range(16):
            h = hash_val(x, y, 41)
            if h < 22:
                px(t, x, y, ASP1)
            elif h > 236:
                px(t, x, y, ASP3)
    # Subtle aggregate variation
    px(t, 4, 5, ASP1)
    px(t, 5, 5, ASP1)
    px(t, 12, 11, ASP3)
    put(5, t)

    # 6: Asfalto com faixa amarela desgastada
    t = crop_gid(5)
    rect(t, 2, 7, 12, 2, IPE3)
    hline(t, 3, 12, 7, IPE4)
    px(t, 2, 8, IPE2)
    px(t, 13, 7, ASP2)  # worn paint edge
    px(t, 8, 8, IPE2)
    put(6, t)

    # 7: Faixa de pedestre pintada com desgaste natural
    t = crop_gid(5)
    for sy in (2, 10):
        rect(t, 1, sy, 14, 4, PLS7)
        hline(t, 2, 13, sy, PLS8)
        hline(t, 1, 14, sy + 3, PLS5)
        px(t, 4, sy + 2, ASP3)
        px(t, 11, sy + 1, PLS6)
    put(7, t)

    # 8: Bueiro / boca de lobo em ferro fundido
    t = crop_gid(5)
    rect(t, 1, 2, 14, 12, ASP3)
    rect(t, 2, 3, 12, 10, OUT0)
    for gx in range(3, 13, 2):
        vline(t, gx, 4, 11, ASP2)
        px(t, gx, 4, ASP4)
    hline(t, 2, 13, 3, ASP1)
    hline(t, 2, 13, 12, ASP4)
    put(8, t)

    # 9: Calçada brasileira (Pedra Portuguesa em ladrilhos suaves, não pontilhado!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS6)
    # Soft stone block grid (8x8 flagstones with subtle warm bevels)
    for by in (0, 8):
        for bx in (0, 8):
            ox = bx + (4 if by == 8 else 0)
            for y in range(by, by + 8):
                for x in range(bx, bx + 8):
                    rx = (x - ox) % 8
                    ry = y - by
                    if ry == 0 or rx == 0:
                        px(t, x, y, PLS5)
                    elif ry == 1 and rx > 0:
                        px(t, x, y, PLS7)
                    elif ry == 7:
                        px(t, x, y, PLS4)
                    else:
                        hv = hash_val(x, y, 52)
                        if hv < 35:
                            px(t, x, y, PLS7)
                        elif hv > 225:
                            px(t, x, y, PLS5)
    put(9, t)

    # 10: Meio-fio sul (calçada descendo para sarjeta e asfalto com sombra!)
    t = crop_gid(9)
    rect(t, 0, 10, 16, 3, PLS8)  # painted white lime curb top
    hline(t, 0, 15, 10, PLS5)
    hline(t, 0, 15, 12, PLS6)
    rect(t, 0, 13, 16, 2, ASP4)  # curb vertical face
    hline(t, 0, 15, 14, ASP3)
    hline(t, 0, 15, 15, ASP0)    # gutter cast shadow onto road!
    for cx in (0, 8):
        vline(t, cx, 10, 14, ASP2)
    put(10, t)

    # 11: Meio-fio norte (asfalto subindo para calçada sul)
    t = crop_gid(9)
    hline(t, 0, 15, 0, ASP1)
    hline(t, 0, 15, 1, ASP3)
    rect(t, 0, 2, 16, 2, PLS8)
    hline(t, 0, 15, 4, PLS5)
    for cx in (0, 8):
        vline(t, cx, 1, 3, ASP2)
    put(11, t)

    # 12: Piso de caquinho cerâmico vermelho brasileiro (varandas & quintais!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS5)  # warm mortar
    shards = [
        (1, 1, 5, 5, TER4, TER5),
        (7, 1, 4, 4, TER3, TER4),
        (12, 1, 3, 6, TER4, TER6),
        (1, 7, 4, 4, TER3, TER4),
        (6, 6, 5, 5, TER5, TER6),
        (12, 8, 3, 7, TER3, TER4),
        (1, 12, 6, 3, TER4, TER5),
        (8, 12, 3, 3, TER2, TER3),
    ]
    for sx, sy, sw, sh, c1, c2 in shards:
        rect(t, sx, sy, sw, sh, c1)
        hline(t, sx, sx + sw - 2, sy, c2)
        px(t, sx, sy + sh - 1, TER2)
    put(12, t)

    # 13: Piso cerâmico quente da UBS / interiores (suave, sem xadrez gritante!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS7)
    hline(t, 0, 15, 0, PLS6)
    vline(t, 0, 0, 15, PLS6)
    hline(t, 1, 14, 1, PLS8)
    px(t, 2, 2, PLS9)
    px(t, 3, 2, PLS8)
    px(t, 12, 11, PLS6)
    put(13, t)

    # 14: Piso cerâmico variante leve (tom sutilmente mais claro, coeso!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS8)
    hline(t, 0, 15, 0, PLS6)
    vline(t, 0, 0, 15, PLS6)
    hline(t, 1, 14, 1, PLS9)
    px(t, 11, 5, PLS7)
    px(t, 4, 12, PLS7)
    put(14, t)

    # 15: Corredor guia azul-saúde da UBS (sutil, elegante, não blocos neon!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS8)
    hline(t, 0, 15, 0, PLS6)
    vline(t, 0, 0, 15, PLS6)
    rect(t, 2, 2, 12, 12, BLU9)
    rect(t, 3, 3, 10, 10, PLS8)
    rect(t, 5, 5, 6, 6, BLU8)
    px(t, 5, 5, BLU9)
    put(15, t)

    # 16: Capacho de entrada acolhedor
    t = crop_gid(13)
    rect(t, 1, 2, 14, 12, WOD4, WOD1)
    rect(t, 2, 3, 12, 10, WOD6)
    rect(t, 3, 4, 10, 8, WOD7)
    hline(t, 4, 11, 6, WOD9)
    hline(t, 5, 10, 9, WOD5)
    put(16, t)

    # =========================================================================
    # ROW 1 (17..32): PAREDES INTERNAS 3/4, JANELAS, MURAL, TAPETES
    # =========================================================================

    # 17: Parede interna UBS TOPO (friso superior + reboco suave)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS8)
    rect(t, 0, 0, 16, 2, BLU3)
    hline(t, 0, 15, 2, BLU5)
    hline(t, 0, 15, 3, PLS6)
    for x in range(16):
        if hash_val(x, 6, 17) < 40:
            px(t, x, 8, PLS7)
    put(17, t)

    # 18: Parede interna UBS BASE (azulejo verde-água + rodapé + sombra no chão)
    t = new_tile()
    rect(t, 0, 0, 16, 4, PLS8)
    hline(t, 0, 15, 4, HLT4)
    rect(t, 0, 5, 16, 8, HLT6)
    # Subtle azulejo vertical tiles
    for x in range(0, 16, 8):
        vline(t, x, 5, 12, HLT5)
    hline(t, 0, 15, 9, HLT5)
    hline(t, 0, 15, 5, HLT7)
    # Wood/ceramic baseboard + cast shadow
    rect(t, 0, 13, 16, 2, PLS4)
    hline(t, 0, 15, 13, PLS6)
    hline(t, 0, 15, 15, OUT2)
    put(18, t)

    # 19: Janela interna TOPO (moldura de madeira + vidro com reflexo de sol!)
    t = crop_gid(17)
    rect(t, 2, 3, 12, 13, WOD4, WOD1)
    rect(t, 3, 4, 10, 12, BLU8)
    rect(t, 3, 4, 10, 4, BLU9)
    # Mullions
    vline(t, 7, 4, 15, WOD5)
    vline(t, 8, 4, 15, WOD3)
    hline(t, 3, 12, 10, WOD5)
    # Diagonal glass gleam
    px(t, 4, 5, PLS9)
    px(t, 5, 6, PLS9)
    px(t, 10, 6, PLS9)
    put(19, t)

    # 20: Janela interna BASE (peitoril saliente com sombra + vaso pequenino)
    t = crop_gid(18)
    rect(t, 2, 0, 12, 5, WOD4, WOD1)
    rect(t, 3, 0, 10, 4, BLU7)
    vline(t, 7, 0, 4, WOD5)
    vline(t, 8, 0, 4, WOD3)
    # Protruding sill
    rect(t, 1, 5, 14, 2, WOD7, WOD2)
    hline(t, 2, 13, 5, WOD9)
    hline(t, 2, 13, 7, HLT3)  # cast shadow under sill
    put(20, t)

    # 21: Porta de saída interna TOPO
    t = crop_gid(17)
    rect(t, 1, 2, 14, 14, BLU2, OUT1)
    rect(t, 3, 4, 10, 12, BLU7)
    rect(t, 4, 5, 8, 10, BLU9)
    vline(t, 7, 4, 15, BLU2)
    vline(t, 8, 4, 15, BLU4)
    put(21, t)

    # 22: Porta de saída de vidro BASE (luz quente do sol lá fora!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS6)
    rect(t, 1, 0, 14, 15, WOD4, WOD1)
    rect(t, 3, 1, 10, 12, IPE5)
    rect(t, 4, 2, 8, 10, IPE6)
    vline(t, 7, 1, 13, WOD5)
    vline(t, 8, 1, 13, WOD3)
    hline(t, 2, 13, 8, WOD4)
    rect(t, 0, 14, 16, 2, ASP4)
    hline(t, 1, 14, 14, PLS8)
    put(22, t)

    # 23: Mural de cortiça ESQUERDA (moldura madeira, avisos coloridos, alfinetes)
    t = crop_gid(17)
    rect(t, 1, 4, 15, 11, WOD4, WOD1)
    rect(t, 2, 5, 14, 9, TER5)
    # Cork grain
    for cx, cy in [(3, 6), (9, 12), (13, 7), (6, 13)]:
        px(t, cx, cy, TER4)
    # Flyers pinned
    rect(t, 3, 6, 4, 6, PLS9)
    hline(t, 4, 5, 8, ASP4)
    hline(t, 4, 5, 10, ASP4)
    px(t, 5, 6, ACC2)  # red pin
    rect(t, 9, 7, 5, 5, IPE5)
    hline(t, 10, 12, 9, WOD6)
    px(t, 11, 7, BLU4)  # blue pin
    put(23, t)

    # 24: Mural de cortiça DIREITA (mapa da Microárea 04 com alfinetes!)
    t = crop_gid(17)
    rect(t, 0, 4, 15, 11, WOD4, WOD1)
    rect(t, 0, 5, 14, 9, TER5)
    rect(t, 1, 6, 11, 7, PLS9)
    # Mini street map lines
    hline(t, 2, 10, 9, ASP4)
    vline(t, 6, 7, 12, ASP4)
    px(t, 3, 8, ACC2)
    px(t, 8, 7, BLU4)
    px(t, 9, 11, GRN5)
    px(t, 4, 11, IPE3)
    put(24, t)

    # 25: Relógio de parede + placa SUS
    t = crop_gid(17)
    ellipse(t, 7.5, 9.5, 4.5, 4.5, WOD2)
    ellipse(t, 7.5, 9.5, 3.5, 3.5, PLS9)
    px(t, 7, 9, OUT0)
    px(t, 7, 7, OUT0)
    px(t, 9, 9, ACC1)
    px(t, 7, 6, ASP4)
    px(t, 7, 12, ASP4)
    put(25, t)

    # 26: Fundo vazio escuro (moldura externa de interiores — índigo quente)
    t = new_tile()
    rect(t, 0, 0, 16, 16, OUT0)
    put(26, t)

    # 27: Borda parede interna ESQUERDA (madeira/alvenaria espessa 3/4)
    t = new_tile()
    rect(t, 0, 0, 16, 16, OUT0)
    rect(t, 10, 0, 6, 16, WOD2)
    vline(t, 10, 0, 15, OUT1)
    vline(t, 11, 0, 15, WOD4)
    vline(t, 14, 0, 15, WOD1)
    vline(t, 15, 0, 15, OUT1)
    put(27, t)

    # 28: Borda parede interna DIREITA
    t = new_tile()
    rect(t, 0, 0, 16, 16, OUT0)
    rect(t, 0, 0, 6, 16, WOD2)
    vline(t, 0, 0, 15, OUT1)
    vline(t, 1, 0, 15, WOD4)
    vline(t, 4, 0, 15, WOD1)
    vline(t, 5, 0, 15, OUT1)
    put(28, t)

    # 29: Topo da parede interna (beiral de madeira escura)
    t = new_tile()
    rect(t, 0, 0, 16, 16, OUT0)
    rect(t, 0, 10, 16, 6, WOD2)
    hline(t, 0, 15, 10, OUT1)
    hline(t, 0, 15, 11, WOD4)
    hline(t, 0, 15, 15, WOD0)
    put(29, t)

    # 30: Tapete tecido brasileiro CENTRO (tear nordestino/mineiro quente!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, TER4)
    hline(t, 0, 15, 0, TER2)
    hline(t, 0, 15, 1, TER5)
    hline(t, 0, 15, 3, IPE4)
    hline(t, 0, 15, 4, TER3)
    rect(t, 0, 6, 16, 4, TER3)
    for x in range(1, 16, 4):
        px(t, x, 7, IPE4)
        px(t, x + 1, 8, IPE5)
        px(t, x + 2, 7, IPE4)
    hline(t, 0, 15, 12, IPE4)
    hline(t, 0, 15, 14, TER5)
    hline(t, 0, 15, 15, TER1)
    put(30, t)

    # 31: Tapete ESQUERDA com franjas
    t = crop_gid(30)
    rect(t, 0, 0, 3, 16, TRANS)
    for fy in range(1, 15, 2):
        px(t, 1, fy, PLS8)
        px(t, 2, fy, PLS6)
    vline(t, 3, 0, 15, TER2)
    put(31, t)

    # 32: Tapete DIREITA com franjas
    t = crop_gid(30)
    rect(t, 13, 0, 3, 16, TRANS)
    for fy in range(1, 15, 2):
        px(t, 13, fy, PLS6)
        px(t, 14, fy, PLS8)
    vline(t, 12, 0, 15, TER2)
    put(32, t)

    # =========================================================================
    # ROW 2 (33..48): MÓVEIS DA UBS E INTERIORES (3/4 COM VOLUME E SOMBRA!)
    # =========================================================================

    def draw_counter_base(t: Image.Image, left: bool, right: bool) -> None:
        x0 = 1 if left else 0
        x1 = 14 if right else 15
        # Shadow on floor
        hline(t, x0, x1, 15, OUT2)
        # Front wooden panel
        rect(t, x0, 8, x1 - x0 + 1, 7, WOD5)
        hline(t, x0, x1, 14, WOD2)
        for sx in range(x0 + 2, x1, 4):
            vline(t, sx, 9, 13, WOD4)
        # Counter top surface (lighter warm wood)
        rect(t, x0, 2, x1 - x0 + 1, 6, WOD8)
        hline(t, x0, x1, 2, WOD10)
        hline(t, x0, x1, 7, WOD3)
        if left:
            vline(t, x0, 2, 14, WOD2)
        if right:
            vline(t, x1, 2, 14, WOD2)

    # 33: Balcão recepção ESQUERDA (prancheta + porta-canetas + folhetos)
    t = new_tile()
    draw_counter_base(t, left=True, right=False)
    rect(t, 3, 3, 4, 4, PLS9, WOD3)  # clipboard paper
    px(t, 4, 3, ASP4)
    rect(t, 9, 3, 2, 3, BLU4, BLU1)  # pen cup
    px(t, 10, 2, IPE4)
    rect(t, 12, 4, 3, 3, HLT5)       # health pamphlet
    put(33, t)

    # 34: Balcão recepção CENTRO (monitor + teclado + xícara)
    t = new_tile()
    draw_counter_base(t, left=False, right=False)
    rect(t, 4, 0, 8, 6, ASP2, OUT1)
    rect(t, 5, 1, 6, 4, BLU8)
    hline(t, 6, 9, 2, BLU9)
    rect(t, 7, 6, 2, 1, ASP1)
    rect(t, 13, 4, 2, 2, PLS9)  # coffee mug
    put(34, t)

    # 35: Balcão recepção DIREITA (álcool em gel + plantinha + carimbo)
    t = new_tile()
    draw_counter_base(t, left=False, right=True)
    rect(t, 2, 3, 3, 4, HLT6, HLT2)  # sanitizer bottle
    px(t, 3, 2, PLS9)
    rect(t, 7, 3, 4, 3, TER4, TER1)  # small desk pot
    px(t, 8, 2, GRN6)
    px(t, 9, 1, GRN7)
    px(t, 10, 2, GRN5)
    put(35, t)

    # 36: Cadeira da UBS (frente, 3/4 com encosto ergonômico e sombra)
    t = new_tile()
    ellipse(t, 7.5, 14, 5, 1.5, OUT2)
    # Legs
    vline(t, 4, 10, 14, ASP2)
    vline(t, 11, 10, 14, ASP2)
    # Seat cushion
    rect(t, 3, 8, 10, 4, BLU4, BLU1)
    hline(t, 4, 11, 8, BLU6)
    # Backrest
    rect(t, 3, 2, 10, 6, BLU5, BLU1)
    hline(t, 4, 11, 3, BLU7)
    hline(t, 4, 11, 6, BLU3)
    put(36, t)

    # 37: Cadeira da UBS (lado direito)
    t = new_tile()
    ellipse(t, 7.5, 14, 4.5, 1.5, OUT2)
    vline(t, 5, 9, 14, ASP2)
    vline(t, 11, 10, 14, ASP2)
    rect(t, 4, 8, 8, 3, BLU4, BLU1)
    hline(t, 5, 11, 8, BLU6)
    rect(t, 4, 2, 3, 7, BLU5, BLU1)
    vline(t, 5, 3, 7, BLU7)
    put(37, t)

    # 38..41: Mesa de planejamento dos ACS (2x2 madeira quente com mapa, prancheta e xícaras!)
    table = Image.new("RGBA", (32, 32), TRANS)
    # Ground shadow
    rect(table, 3, 28, 26, 3, OUT2)
    # Table legs
    rect(table, 3, 20, 3, 9, WOD3, WOD1)
    rect(table, 26, 20, 3, 9, WOD3, WOD1)
    # Apron/front edge
    rect(table, 2, 19, 28, 5, WOD5, WOD1)
    hline(table, 3, 28, 22, WOD3)
    # Tabletop surface
    rect(table, 2, 3, 28, 17, WOD8, WOD1)
    rect(table, 3, 4, 26, 15, WOD9)
    hline(table, 3, 28, 4, WOD10)
    # Wood planks on tabletop
    for ty in (8, 13):
        hline(table, 3, 28, ty, WOD7)
    # Microarea map spread on left
    rect(table, 5, 6, 11, 10, PLS9, WOD4)
    hline(table, 6, 14, 10, BLU5)
    vline(table, 10, 7, 14, TER4)
    px(table, 7, 8, ACC2)
    px(table, 13, 12, GRN5)
    # Tablet + coffee mug on right
    rect(table, 19, 6, 6, 8, BLU2, OUT1)
    rect(table, 20, 7, 4, 6, BLU8)
    rect(table, 21, 15, 3, 3, PLS9, WOD4)
    px(table, 22, 16, WOD3)
    put(38, table.crop((0, 0, 16, 16)))
    put(39, table.crop((16, 0, 32, 16)))
    put(40, table.crop((0, 16, 16, 32)))
    put(41, table.crop((16, 16, 32, 32)))

    # 42: Cantinho do Café (mesinha + garrafa térmica vermelha + bule/xícaras!)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 6, 1.5, OUT2)
    rect(t, 2, 7, 12, 8, WOD5, WOD1)
    rect(t, 2, 5, 12, 4, WOD8, WOD1)
    hline(t, 3, 12, 5, WOD10)
    # Red Brazilian thermal carafe (garrafa térmica)
    rect(t, 4, 1, 4, 6, ACC1, OUT1)
    vline(t, 5, 2, 5, ACC2)
    rect(t, 4, 0, 4, 2, OUT1)
    px(t, 8, 2, OUT1)  # handle
    px(t, 8, 4, OUT1)
    # Mug & sugar pot
    rect(t, 10, 4, 3, 3, PLS9, WOD3)
    px(t, 11, 5, WOD3)
    put(42, t)

    # 43: Filtro de Barro Brasileiro (ícone sagrado!)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 5, 1.5, OUT2)
    # Wooden stand
    rect(t, 3, 10, 10, 5, WOD4, WOD1)
    rect(t, 4, 11, 8, 3, WOD6)
    # Clay filter body (two stacked rounded clay domes!)
    rect(t, 4, 3, 8, 8, TER4, TER0)
    vline(t, 5, 4, 9, TER6)
    vline(t, 6, 4, 9, TER5)
    vline(t, 10, 4, 9, TER2)
    hline(t, 4, 11, 6, TER1)  # seam between upper & lower clay vessel
    # Rounded lid + knob
    rect(t, 4, 2, 8, 2, TER5, TER0)
    rect(t, 7, 1, 2, 1, TER6)
    # Little plastic tap!
    px(t, 8, 9, PLS9)
    px(t, 9, 9, BLU4)
    put(43, t)

    # 44: Vaso de planta tropical de interior (cerâmica + folhagem exuberante)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4.5, 1.5, OUT2)
    # Terracotta pot
    rect(t, 4, 9, 8, 6, TER4, TER0)
    rect(t, 3, 8, 10, 2, TER5, TER0)
    vline(t, 5, 10, 13, TER6)
    vline(t, 10, 10, 13, TER2)
    # Lush leaves
    draw_leaf_cluster(t, 7.5, 5.5, 5.2, 4.0, GRN1, GRN4, GRN6, GRN8, seed=44)
    add_selout(t, GRN0)
    put(44, t)

    # 45: Armário de insumos da UBS (aço cinza-azulado com gavetas & etiquetas)
    t = new_tile()
    rect(t, 2, 14, 12, 2, OUT2)
    rect(t, 2, 1, 12, 14, ASP4, ASP0)
    rect(t, 3, 2, 10, 5, ASP5)
    rect(t, 3, 8, 10, 6, ASP4)
    hline(t, 3, 12, 2, ASP6)
    hline(t, 6, 9, 4, ASP1)  # drawer handle
    hline(t, 6, 9, 10, ASP1)
    px(t, 11, 3, HLT4)      # green label
    px(t, 11, 9, BLU4)      # blue label
    put(45, t)

    # 46..47: Mesa da Enfermeira Lúcia (2x1 com luminária, prontuários e laptop!)
    desk = Image.new("RGBA", (32, 16), TRANS)
    rect(desk, 1, 14, 30, 2, OUT2)
    rect(desk, 1, 7, 30, 8, WOD5, WOD1)
    rect(desk, 1, 2, 30, 6, WOD8, WOD1)
    hline(desk, 2, 29, 2, WOD10)
    # Drawer detail
    rect(desk, 22, 9, 7, 4, WOD4, WOD2)
    px(desk, 25, 11, IPE4)
    # Warm lamp on left
    rect(desk, 3, 1, 4, 3, IPE4, WOD2)
    px(desk, 4, 2, IPE6)
    vline(desk, 5, 4, 6, WOD3)
    # Stack of charts & monitor
    rect(desk, 11, 3, 5, 4, PLS9, ASP3)
    hline(desk, 12, 14, 4, ACC2)
    rect(desk, 19, 1, 7, 5, ASP2, OUT1)
    rect(desk, 20, 2, 5, 3, BLU8)
    put(46, desk.crop((0, 0, 16, 16)))
    put(47, desk.crop((16, 0, 32, 16)))

    # 48: Lixeira reciclável urbana/interna
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4, 1.3, OUT2)
    rect(t, 4, 4, 8, 11, ASP4, ASP0)
    rect(t, 3, 3, 10, 2, ASP5, ASP0)
    vline(t, 5, 5, 13, ASP6)
    vline(t, 10, 5, 13, ASP2)
    rect(t, 6, 7, 4, 3, HLT5)  # recycle emblem
    put(48, t)

    # =========================================================================
    # ROW 3 (49..64): TELHADOS, FACHADAS, JANELAS, PORTAS E MUROS BRASILEIROS
    # =========================================================================

    # 49: Telha colonial barro (meio)
    t = new_tile()
    draw_barrel_roof(t, "mid")
    put(49, t)

    # 50: Beiral de telha colonial com caibros e sombra
    t = new_tile()
    draw_barrel_roof(t, "eaves")
    put(50, t)

    # 51: Cumeeira (topo do telhado colonial)
    t = new_tile()
    draw_barrel_roof(t, "ridge")
    put(51, t)

    # 52: Platibanda moderna da UBS (azul SUS + faixa branca + sombra)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS8)
    rect(t, 0, 0, 16, 2, ASP5)
    rect(t, 0, 2, 16, 5, BLU3)
    hline(t, 0, 15, 2, BLU5)
    hline(t, 0, 15, 6, BLU1)
    rect(t, 0, 7, 16, 5, PLS9)
    rect(t, 0, 12, 16, 2, HLT4)
    hline(t, 0, 15, 14, BLU2)
    hline(t, 0, 15, 15, OUT2)
    put(52, t)

    # 53..55: Letreiro fachada UBS Jardim Esperança (3x1 com cruz SUS nítida)
    sign = Image.new("RGBA", (48, 16), PLS8)
    rect(sign, 1, 2, 46, 12, BLU3, BLU0)
    rect(sign, 2, 3, 44, 10, BLU4)
    hline(sign, 2, 45, 3, BLU6)
    # White medical cross emblem in center
    rect(sign, 22, 4, 4, 8, PLS9)
    rect(sign, 20, 6, 8, 4, PLS9)
    # Stylized text bars left & right ("UBS" / "SUS")
    rect(sign, 6, 6, 10, 2, BLU9)
    rect(sign, 6, 9, 7, 1, BLU7)
    rect(sign, 32, 6, 10, 2, BLU9)
    rect(sign, 34, 9, 8, 1, BLU7)
    hline(sign, 1, 46, 14, PLS5)
    put(53, sign.crop((0, 0, 16, 16)))
    put(54, sign.crop((16, 0, 32, 16)))
    put(55, sign.crop((32, 0, 48, 16)))

    # 56: Fachada reboco creme quente
    t = new_tile()
    draw_stucco(t, PLS7, PLS8, PLS6, seed=56)
    put(56, t)

    # 57: Fachada salmão / terracota suave brasileira
    t = new_tile()
    draw_stucco(t, SALM1, TER7, SALM0, seed=57)
    put(57, t)

    # 58: Fachada azul-celeste suave brasileira
    t = new_tile()
    draw_stucco(t, BLU8, BLU9, BLU7, seed=58)
    put(58, t)

    # 59: Janela externa com veneziana de madeira + floreira vibrante!
    t = new_tile()
    # Transparent background so it overlays any stucco wall color!
    rect(t, 2, 1, 12, 11, WOD3, WOD0)
    # Shutters left & right
    rect(t, 0, 1, 3, 11, HLT3, HLT0)
    rect(t, 13, 1, 3, 11, HLT3, HLT0)
    for sy in (3, 6, 9):
        hline(t, 1, 2, sy, HLT1)
        hline(t, 13, 14, sy, HLT1)
    # Window glass with depth & warm curtain peek
    rect(t, 3, 2, 10, 9, BLU1)
    rect(t, 4, 3, 8, 7, BLU4)
    px(t, 5, 4, BLU8)
    px(t, 6, 5, BLU8)
    px(t, 10, 4, IPE5)  # warm interior lamp hint
    vline(t, 7, 2, 10, WOD5)
    hline(t, 3, 12, 6, WOD5)
    # Terracotta flowerbox with lush blossoms
    rect(t, 2, 12, 12, 3, TER4, TER0)
    hline(t, 3, 12, 12, TER6)
    for fx, fc in [(4, GRN5), (5, BOUG2), (7, GRN6), (8, IPE4), (10, GRN5), (11, BOUG2)]:
        px(t, fx, 11, fc)
        px(t, fx, 10, GRN6 if fc != GRN5 else GRN7)
    hline(t, 2, 13, 15, OUT2)
    put(59, t)

    # 60: Porta de entrada residencial (madeira almofadada + degrau de pedra!)
    t = new_tile()
    # Frame
    rect(t, 2, 0, 12, 15, PLS8, PLS2)
    rect(t, 3, 1, 10, 13, WOD5, WOD1)
    # Recessed wooden panels
    rect(t, 5, 3, 6, 4, WOD4, WOD2)
    hline(t, 5, 10, 3, WOD7)
    rect(t, 5, 8, 6, 5, WOD4, WOD2)
    hline(t, 5, 10, 8, WOD7)
    # Brass doorknob + peephole
    px(t, 11, 8, IPE4)
    px(t, 8, 5, IPE3)
    # Stone threshold step
    rect(t, 1, 14, 14, 2, ASP5, ASP2)
    hline(t, 2, 13, 14, PLS9)
    put(60, t)

    # 61: Porta dupla de entrada da UBS (vidro + alumínio + degrau)
    t = new_tile()
    rect(t, 1, 0, 14, 15, ASP5, ASP1)
    rect(t, 2, 1, 5, 13, BLU6, BLU1)
    rect(t, 9, 1, 5, 13, BLU6, BLU1)
    vline(t, 3, 2, 12, BLU8)
    vline(t, 10, 2, 12, BLU8)
    px(t, 6, 7, PLS9)  # push bars
    px(t, 9, 7, PLS9)
    rect(t, 0, 14, 16, 2, ASP4, ASP1)
    hline(t, 1, 14, 14, PLS9)
    put(61, t)

    # 62: Muro residencial brasileiro (alvenaria com chapim de barro + textura + sombra!)
    t = new_tile()
    # Terracotta coping cap
    rect(t, 0, 2, 16, 3, TER4)
    hline(t, 0, 15, 2, TER6)
    hline(t, 0, 15, 4, TER1)
    # Plaster body
    rect(t, 0, 5, 16, 9, PLS7)
    hline(t, 0, 15, 5, PLS5)  # shadow under cap
    # Pillar seam
    vline(t, 0, 2, 14, PLS4)
    vline(t, 1, 5, 13, PLS8)
    # Subtle brick peek & baseboard
    px(t, 8, 9, PLS5)
    px(t, 9, 9, PLS6)
    rect(t, 0, 13, 16, 2, ASP4)
    hline(t, 0, 15, 15, OUT2)
    put(62, t)

    # 63: Portão de ferro brasileiro (grades finas + trava + pilares)
    t = new_tile()
    # Side masonry pillars
    rect(t, 0, 2, 3, 13, PLS6, PLS2)
    rect(t, 13, 2, 3, 13, PLS6, PLS2)
    hline(t, 0, 2, 2, TER5)
    hline(t, 13, 15, 2, TER5)
    # Iron gate bars
    rect(t, 3, 4, 10, 1, OUT1)
    rect(t, 3, 12, 10, 2, ASP1)
    for gx in (4, 6, 8, 10, 12):
        vline(t, gx, 3, 13, ASP2)
        px(t, gx, 3, ASP4)  # spear tip
    rect(t, 10, 8, 2, 2, IPE4)  # lock plate
    hline(t, 0, 15, 15, OUT2)
    put(63, t)

    # 64: Muro com caixa de correio & hidrômetro (detalhe brasileiro autêntico!)
    t = crop_gid(62)
    # Little blue mailbox
    rect(t, 3, 6, 6, 5, BLU3, BLU0)
    hline(t, 4, 7, 7, PLS9)  # mail slot
    px(t, 5, 9, IPE4)        # house number plaque
    # Water meter box
    rect(t, 10, 8, 4, 4, ASP3, ASP0)
    px(t, 11, 9, BLU7)
    put(64, t)

    # =========================================================================
    # ROW 4 (65..80): ÁRVORES FRONDOSAS (MANGUEIRA, IPÊ AMARELO), POSTE, BANCO
    # =========================================================================

    # 65: Tronco de árvore tropical robusto (raízes abertas + casca texturizada + sombra!)
    t = new_tile()
    ellipse(t, 7.5, 14, 6.5, 2, OUT2)
    # Flaring roots & gnarled bark
    rect(t, 5, 0, 6, 13, WOD4)
    vline(t, 5, 0, 12, WOD2)
    vline(t, 6, 0, 12, WOD6)
    vline(t, 7, 1, 12, WOD7)
    vline(t, 9, 0, 12, WOD3)
    vline(t, 10, 0, 12, WOD1)
    # Roots spreading
    rect(t, 3, 12, 3, 2, WOD4)
    px(t, 4, 12, WOD6)
    rect(t, 10, 12, 3, 2, WOD3)
    px(t, 11, 13, WOD1)
    # Bark knots
    px(t, 7, 4, WOD2)
    px(t, 8, 8, WOD2)
    add_selout(t, WOD0, skip_bottom=True)
    put(65, t)

    # 66..71: Copa da Mangueira (3x2 = 48x32 com mangas maduras e volume frondoso!)
    mango = build_tree_canopy(
        GRN0, GRN1, GRN3, GRN5, GRN7,
        accent1=IPE3, accent2=IPE4, seed=101,
    )
    for row_i in range(2):
        for col_i in range(3):
            put(66 + row_i * 3 + col_i, mango.crop((col_i * 16, row_i * 16, (col_i + 1) * 16, (row_i + 1) * 16)))

    # 72..77: Copa do Ipê Amarelo (3x2 = 48x32 explosão dourada brasileira!)
    ipe = build_tree_canopy(
        IPE0, IPE1, IPE2, IPE3, IPE5,
        accent1=IPE6, accent2=IPE4, seed=202,
    )
    for row_i in range(2):
        for col_i in range(3):
            put(72 + row_i * 3 + col_i, ipe.crop((col_i * 16, row_i * 16, (col_i + 1) * 16, (row_i + 1) * 16)))

    # 78: Poste de rua TOPO (luminária colonial/urbana com vidro quente!)
    t = new_tile()
    # Curved arm
    vline(t, 7, 3, 15, ASP1)
    vline(t, 8, 3, 15, ASP3)
    hline(t, 7, 12, 3, ASP1)
    hline(t, 8, 12, 4, ASP3)
    # Glass lantern hood
    rect(t, 10, 4, 5, 2, OUT1)
    rect(t, 11, 6, 3, 4, IPE5, OUT1)
    px(t, 12, 7, IPE6)
    px(t, 12, 8, IPE4)
    put(78, t)

    # 79: Poste de rua BASE (pedestal de ferro + sombra no chão)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4, 1.4, OUT2)
    vline(t, 7, 0, 12, ASP1)
    vline(t, 8, 0, 12, ASP3)
    rect(t, 5, 11, 6, 4, ASP2, OUT1)
    vline(t, 6, 12, 13, ASP4)
    put(79, t)

    # 80..81: Banco de praça em madeira & ferro fundido (2x1 rico em 3/4!)
    bench = Image.new("RGBA", (32, 16), TRANS)
    rect(bench, 2, 14, 28, 2, OUT2)
    # Cast iron legs & armrests
    rect(bench, 2, 5, 3, 10, ASP1, OUT0)
    rect(bench, 27, 5, 3, 10, ASP1, OUT0)
    # Wooden backrest slats
    rect(bench, 3, 3, 26, 2, WOD7, WOD1)
    hline(bench, 4, 27, 3, WOD9)
    rect(bench, 3, 6, 26, 2, WOD6, WOD1)
    # Wooden seat slats
    rect(bench, 3, 9, 26, 3, WOD8, WOD1)
    hline(bench, 4, 27, 9, WOD10)
    hline(bench, 4, 27, 11, WOD4)
    put(80, bench.crop((0, 0, 16, 16)))
    put(81, bench.crop((16, 0, 32, 16)))

    # =========================================================================
    # ROW 5 (82..96): MOBILIÁRIO URBANO, ARBUSTOS, TOLDO UBS & BASES
    # =========================================================================

    # 82: Lixeira de poste (amarela/laranja típica de calçada brasileira!)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 3, 1.2, OUT2)
    vline(t, 7, 7, 14, ASP2)
    vline(t, 8, 7, 14, ASP4)
    rect(t, 4, 2, 8, 7, IPE3, IPE0)
    rect(t, 5, 3, 6, 2, IPE5)
    rect(t, 5, 5, 6, 1, OUT1)  # slot opening
    put(82, t)

    # 83: Floreira de calçada (tijolinho + plantas floridas)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 7, 14, 8, TER4, TER0)
    hline(t, 2, 13, 7, TER6)
    hline(t, 2, 13, 11, TER2)
    vline(t, 5, 8, 11, TER2)
    vline(t, 10, 11, 14, TER2)
    draw_leaf_cluster(t, 7.5, 5, 6, 3.2, GRN2, GRN5, GRN7, GRN8, seed=83)
    for fx, fy, fc in [(4, 4, BOUG2), (8, 3, IPE4), (11, 5, BOUG2), (6, 5, PLS9)]:
        px(t, fx, fy, fc)
    put(83, t)

    # 84: Tambor / balde azul de água (foco de quintal bem reconhecível!)
    t = new_tile()
    ellipse(t, 7.5, 14, 5, 1.8, OUT2)
    rect(t, 3, 4, 10, 10, BLU3, BLU0)
    vline(t, 4, 5, 12, BLU5)
    vline(t, 5, 5, 12, BLU6)
    vline(t, 11, 5, 12, BLU1)
    # Water rim inside open bucket
    ellipse(t, 7.5, 4.5, 4.5, 2.0, BLU1)
    ellipse(t, 7.5, 4.5, 3.5, 1.4, BLU7)
    px(t, 6, 4, BLU9)
    put(84, t)

    # 85: Poça de água / chuva reflexiva
    t = new_tile()
    ellipse(t, 7.5, 8.5, 6.2, 3.8, BLU3)
    ellipse(t, 7.5, 8.2, 5.2, 3.0, BLU6)
    ellipse(t, 6.5, 7.5, 3.2, 1.6, BLU8)
    px(t, 5, 7, BLU9)
    px(t, 10, 9, BLU8)
    put(85, t)

    # 86: Arbusto tropical redondo exuberante
    t = new_tile()
    ellipse(t, 7.5, 13.5, 6, 2.2, OUT2)
    draw_leaf_cluster(t, 7.5, 8.5, 6.2, 5.2, GRN1, GRN3, GRN5, GRN7, seed=86)
    draw_leaf_cluster(t, 6.0, 6.5, 3.5, 2.8, GRN3, GRN5, GRN7, GRN8, seed=87)
    add_selout(t, GRN0, skip_bottom=True)
    put(86, t)

    # 87: Arbusto de Bougainvillea florida (magenta vibrante!)
    t = crop_gid(86)
    for fx, fy, c1, c2 in [
        (4, 6, BOUG1, BOUG2), (8, 5, BOUG1, BOUG3),
        (11, 8, BOUG1, BOUG2), (6, 10, BOUG0, BOUG2),
        (9, 10, BOUG1, BOUG3), (5, 8, BOUG2, BOUG3),
    ]:
        px(t, fx, fy, c1)
        px(t, fx + 1, fy, c2)
        px(t, fx, fy - 1, c2)
    put(87, t)

    # 88: Placa azul de rua brasileira ("Rua das Acácias")
    t = new_tile()
    ellipse(t, 7.5, 14.5, 2.5, 1, OUT2)
    vline(t, 7, 6, 14, ASP2)
    vline(t, 8, 6, 14, ASP4)
    rect(t, 2, 1, 12, 6, BLU2, BLU0)
    rect(t, 3, 2, 10, 4, BLU3)
    hline(t, 4, 11, 3, PLS9)
    hline(t, 5, 10, 5, BLU8)
    put(88, t)

    # 89: Divisória vertical interna da UBS (madeira + vidro fosco)
    t = new_tile()
    rect(t, 5, 0, 6, 16, WOD4, WOD1)
    rect(t, 6, 0, 4, 16, HLT6)
    vline(t, 7, 0, 15, HLT7)
    vline(t, 9, 0, 15, HLT4)
    put(89, t)

    # 90: Conjuntinho de vasos de barro e regador
    t = new_tile()
    ellipse(t, 5, 14, 3.5, 1.2, OUT2)
    ellipse(t, 11, 14, 3.5, 1.2, OUT2)
    # Pot 1
    rect(t, 2, 9, 5, 5, TER4, TER0)
    hline(t, 2, 6, 9, TER6)
    px(t, 4, 7, GRN6)
    px(t, 3, 8, GRN5)
    px(t, 5, 8, IPE4)
    # Green watering can (regador)
    rect(t, 8, 8, 6, 6, HLT4, HLT0)
    vline(t, 9, 9, 12, HLT6)
    px(t, 7, 10, HLT5)
    px(t, 6, 9, HLT6)
    hline(t, 9, 12, 7, HLT2)
    put(90, t)

    # 91: Base reboco creme com fundação e sombra
    t = new_tile()
    draw_stucco(t, PLS7, PLS8, PLS6, seed=91, with_base=True)
    put(91, t)

    # 92: Base reboco salmão com fundação e sombra
    t = new_tile()
    draw_stucco(t, SALM1, TER7, SALM0, seed=92, with_base=True)
    put(92, t)

    # 93..95: Toldo listrado azul e branco da UBS (3x1 com babado e sombra!)
    awning = Image.new("RGBA", (48, 16), TRANS)
    for sx in range(0, 48, 6):
        c_top = BLU4 if (sx // 6) % 2 == 0 else PLS9
        c_mid = BLU3 if (sx // 6) % 2 == 0 else PLS8
        c_bot = BLU2 if (sx // 6) % 2 == 0 else PLS6
        rect(awning, sx, 1, 6, 4, c_top)
        rect(awning, sx, 5, 6, 5, c_mid)
        rect(awning, sx, 10, 6, 3, c_bot)
        # Scalloped fringe bottom
        px(awning, sx, 13, OUT2)
        rect(awning, sx + 1, 13, 4, 1, c_bot)
        px(awning, sx + 5, 13, OUT2)
    hline(awning, 0, 47, 0, BLU1)
    hline(awning, 0, 47, 14, OUT2)
    put(93, awning.crop((0, 0, 16, 16)))
    put(94, awning.crop((16, 0, 32, 16)))
    put(95, awning.crop((32, 0, 48, 16)))

    # 96: Marcador de colisão (invisível em jogo)
    t = new_tile()
    rect(t, 1, 1, 14, 14, ACC1, ACC0)
    put(96, t)

    # =========================================================================
    # ROW 6 (97..112): CASA BRASILEIRA, QUINTAL & PISO MADEIRA
    # =========================================================================

    # 97: Cama TOPO (cabeceira madeira + travesseiro fofo + colcha listrada)
    t = new_tile()
    rect(t, 1, 0, 14, 5, WOD4, WOD1)
    hline(t, 2, 13, 1, WOD7)
    rect(t, 1, 5, 14, 11, PLS9, WOD2)
    # Fluffy pillow
    rect(t, 3, 5, 10, 5, PLS9, PLS4)
    hline(t, 4, 11, 6, PLS9)
    hline(t, 4, 11, 9, PLS6)
    # Folded sheet edge
    rect(t, 2, 11, 12, 5, BLU5)
    hline(t, 2, 13, 11, PLS9)
    hline(t, 2, 13, 12, BLU7)
    put(97, t)

    # 98: Cama BASE (colcha acolchoada + pés de madeira + sombra)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 0, 14, 13, BLU4, WOD1)
    rect(t, 2, 0, 12, 9, BLU5)
    hline(t, 2, 13, 4, IPE4)   # warm yellow stripe on quilt
    hline(t, 2, 13, 5, IPE3)
    rect(t, 1, 11, 14, 3, WOD4, WOD1)
    hline(t, 2, 13, 11, WOD7)
    put(98, t)

    # 99: Fogão 4 bocas branco brasileiro (tampa de vidro + forno!)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 1, 14, 13, PLS9, ASP2)
    # Stovetop burners
    rect(t, 2, 2, 12, 5, ASP5)
    for bx, by in [(4, 3), (10, 3), (4, 5), (10, 5)]:
        rect(t, bx, by, 2, 2, ASP1)
    # Knobs
    for kx in (4, 7, 9, 11):
        px(t, kx, 8, ASP2)
    # Oven window
    rect(t, 3, 9, 10, 4, ASP2, ASP0)
    hline(t, 4, 11, 10, ASP4)
    put(99, t)

    # 100..101: Sofá aconchegante de sala brasileira (2x1 almofadado terracota/ocre!)
    sofa = Image.new("RGBA", (32, 16), TRANS)
    rect(sofa, 1, 14, 30, 2, OUT2)
    # Backrest cushions
    rect(sofa, 1, 2, 30, 7, TER4, TER0)
    rect(sofa, 3, 3, 12, 5, TER5)
    rect(sofa, 17, 3, 12, 5, TER5)
    hline(sofa, 4, 13, 3, TER6)
    hline(sofa, 18, 27, 3, TER6)
    # Seat & armrests
    rect(sofa, 1, 7, 30, 7, TER3, TER0)
    rect(sofa, 4, 8, 11, 4, TER5)
    rect(sofa, 17, 8, 11, 4, TER5)
    # Armrests
    rect(sofa, 1, 5, 3, 9, TER3, TER0)
    rect(sofa, 28, 5, 3, 9, TER3, TER0)
    # Little patterned cushion
    rect(sofa, 5, 6, 4, 4, IPE4, IPE1)
    px(sofa, 6, 7, IPE6)
    put(100, sofa.crop((0, 0, 16, 16)))
    put(101, sofa.crop((16, 0, 32, 16)))

    # 102: Escrivaninha de estudos do Alex (caderno, abajur quente, notebook!)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 7, 14, 7, WOD5, WOD1)
    rect(t, 1, 2, 14, 6, WOD8, WOD1)
    hline(t, 2, 13, 2, WOD10)
    # Laptop open
    rect(t, 3, 1, 6, 4, ASP2, OUT1)
    rect(t, 4, 2, 4, 2, BLU8)
    # Open notebook & red pen
    rect(t, 10, 3, 4, 4, PLS9, WOD3)
    px(t, 12, 4, ACC2)
    put(102, t)

    # 103: Geladeira brasileira com ímãs coloridos e recados!
    t = new_tile()
    rect(t, 2, 14, 12, 2, OUT2)
    rect(t, 2, 0, 12, 15, PLS9, ASP2)
    hline(t, 3, 12, 1, PLS9)
    hline(t, 2, 13, 6, ASP4)   # freezer seam
    vline(t, 12, 1, 13, ASP5)  # subtle side shading
    # Handles
    vline(t, 4, 3, 5, ASP3)
    vline(t, 4, 8, 11, ASP3)
    # Colorful fridge magnets!
    px(t, 8, 3, ACC2)
    px(t, 10, 2, IPE4)
    px(t, 7, 8, BLU4)
    px(t, 10, 9, GRN5)
    rect(t, 8, 10, 3, 2, IPE5)
    put(103, t)

    # 104: Pilha de pneus velhos com água parada (foco de dengue super legível!)
    t = new_tile()
    ellipse(t, 7.5, 13.5, 6.2, 2.2, OUT2)
    ellipse(t, 7.5, 9.5, 6, 4.2, OUT0)
    ellipse(t, 7.5, 9.0, 5.5, 3.6, ASP1)
    ellipse(t, 7.5, 8.2, 5.0, 3.0, ASP2)
    # Water pooling inside dark tire center
    ellipse(t, 7.5, 8.0, 3.2, 1.8, BLU2)
    ellipse(t, 7.5, 7.8, 2.4, 1.2, BLU6)
    px(t, 6, 7, BLU9)
    px(t, 9, 8, BLU8)
    put(104, t)

    # 105: Vaso de samambaia com pratinho encharcado
    t = new_tile()
    # Flooded blue saucer!
    ellipse(t, 7.5, 13.2, 6.2, 2.2, BLU2)
    ellipse(t, 7.5, 13.0, 5.4, 1.6, BLU6)
    px(t, 4, 13, BLU9)
    px(t, 11, 13, BLU9)
    # Terracotta pot
    rect(t, 4, 8, 8, 5, TER4, TER0)
    hline(t, 4, 11, 8, TER6)
    # Fern fronds
    draw_leaf_cluster(t, 7.5, 5, 5.5, 3.6, GRN1, GRN4, GRN6, GRN8, seed=105)
    put(105, t)

    # 106: Tigela limpa de água do Brutus
    t = new_tile()
    ellipse(t, 7.5, 12.5, 5.5, 2.2, OUT2)
    rect(t, 3, 8, 10, 5, ACC1, ACC0)
    hline(t, 4, 11, 12, ACC0)
    ellipse(t, 7.5, 8.2, 4.8, 2.0, BLU5)
    ellipse(t, 7.5, 8.0, 3.5, 1.3, BLU8)
    px(t, 6, 7, BLU9)
    put(106, t)

    # 107: Sucata enferrujada / carcaça de motor (sinalizar p/ mutirão)
    t = new_tile()
    ellipse(t, 7.5, 13.5, 6.5, 2.0, OUT2)
    rect(t, 2, 5, 12, 8, TER2, TER0)
    rect(t, 3, 6, 10, 5, TER3)
    rect(t, 4, 7, 5, 3, ASP2, ASP0)
    px(t, 6, 8, BLU7)  # trapped rainwater glint
    px(t, 10, 7, TER5)
    px(t, 11, 9, ASP4)
    put(107, t)

    # 108: Varal brasileiro colorido com roupas ao vento!
    t = new_tile()
    # Two thin posts + rope
    vline(t, 0, 2, 13, WOD3)
    vline(t, 15, 2, 13, WOD3)
    hline(t, 0, 15, 3, PLS5)
    # Hanging colorful shirts/towel
    rect(t, 2, 4, 4, 6, BLU5, BLU1)
    px(t, 3, 5, BLU7)
    rect(t, 7, 4, 3, 5, IPE4, IPE1)
    rect(t, 11, 4, 3, 6, ACC2, ACC0)
    # Clothespins
    for px_x in (3, 8, 12):
        px(t, px_x, 3, WOD8)
    put(108, t)

    # 109: Piso de madeira residencial (tábuas quentes estilo Travellers Rest!)
    t = new_tile()
    draw_wood_planks(t, seed=109)
    put(109, t)

    # 110: Parede interna residencial BASE (reboco creme + lambri de madeira + sombra!)
    t = new_tile()
    rect(t, 0, 0, 16, 8, PLS8)
    hline(t, 0, 15, 8, WOD7)
    rect(t, 0, 9, 16, 6, WOD5)
    for vx in range(2, 16, 4):
        vline(t, vx, 9, 14, WOD4)
    hline(t, 0, 15, 14, WOD2)
    hline(t, 0, 15, 15, OUT2)
    put(110, t)

    # 111: Garrafas / brinquedos plásticos espalhados no quintal
    t = new_tile()
    ellipse(t, 7.5, 13.5, 5.5, 1.8, OUT2)
    rect(t, 2, 7, 3, 6, GRN6, GRN1)
    px(t, 3, 6, PLS9)
    rect(t, 6, 8, 4, 5, IPE4, IPE1)
    px(t, 7, 9, IPE6)
    rect(t, 11, 9, 3, 4, BLU5, BLU1)
    px(t, 12, 8, ACC2)
    put(111, t)

    # 112: Portão / porta dos fundos para o quintal
    t = new_tile()
    rect(t, 1, 0, 14, 15, PLS6, PLS2)
    rect(t, 2, 1, 12, 13, WOD5, WOD1)
    for vx in (5, 8, 11):
        vline(t, vx, 2, 13, WOD3)
    hline(t, 3, 12, 5, WOD4)
    hline(t, 3, 12, 10, WOD4)
    px(t, 12, 8, IPE4)
    rect(t, 1, 14, 14, 2, ASP4)
    put(112, t)

    # =========================================================================
    # ROW 7 (113..128): PADARIA, PRAÇA, ALTO DA VISTA, AV. BRASILINHA, CÓRREGO
    # =========================================================================

    # 113: Geladeira de Vacinas da UBS (porta de vidro + frascos + termômetro verde!)
    t = new_tile()
    rect(t, 2, 14, 12, 2, OUT2)
    rect(t, 2, 0, 12, 15, PLS9, BLU1)
    rect(t, 3, 1, 10, 3, BLU3)
    rect(t, 5, 2, 6, 1, HLT6)  # green digital thermometer!
    # Glass door with vaccine shelves
    rect(t, 3, 4, 10, 9, BLU8, BLU2)
    for sy in (7, 10):
        hline(t, 4, 11, sy, ASP5)
    for vx, vc in [(5, ACC2), (7, BLU4), (9, HLT5), (6, IPE4), (8, ACC2), (10, BLU4)]:
        px(t, vx, 6 if vx % 2 == 1 else 9, vc)
    put(113, t)

    # 114..115: Balcão vitrine da Padaria do Seu Zeca (pães de queijo, bolo de fubá, café!)
    bakery = Image.new("RGBA", (32, 16), TRANS)
    rect(bakery, 1, 14, 30, 2, OUT2)
    rect(bakery, 1, 8, 30, 7, WOD5, WOD1)
    # Wood paneling
    for vx in range(4, 30, 5):
        vline(bakery, vx, 9, 13, WOD3)
    # Glass display top
    rect(bakery, 1, 1, 30, 8, BLU8, WOD2)
    hline(bakery, 2, 29, 2, BLU9)
    # Golden pães de queijo & French bread left
    for px_x in (4, 7, 10, 13):
        ellipse(bakery, px_x, 6, 1.5, 1.3, IPE3)
        px(bakery, px_x, 5, IPE5)
    # Bolo de fubá & pastries right
    rect(bakery, 18, 4, 6, 4, IPE4, TER2)
    hline(bakery, 19, 22, 4, IPE6)
    rect(bakery, 25, 5, 4, 3, TER5, TER1)
    # Diagonal glass gleam
    px(bakery, 3, 3, PLS9)
    px(bakery, 19, 3, PLS9)
    put(114, bakery.crop((0, 0, 16, 16)))
    put(115, bakery.crop((16, 0, 32, 16)))

    # 116: Mesa de dominó de concreto na praça
    t = new_tile()
    ellipse(t, 7.5, 14, 6, 2, OUT2)
    rect(t, 6, 9, 4, 5, ASP3, ASP1)
    rect(t, 2, 3, 12, 7, ASP5, ASP1)
    rect(t, 3, 4, 10, 5, ASP6)
    # Little domino tiles!
    rect(t, 5, 5, 3, 2, PLS9, OUT1)
    rect(t, 9, 6, 2, 3, PLS9, OUT1)
    put(116, t)

    # 117: Bebedouro público da praça
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4, 1.3, OUT2)
    rect(t, 5, 5, 6, 9, ASP4, ASP1)
    vline(t, 6, 6, 13, ASP6)
    rect(t, 4, 3, 8, 3, ASP5, ASP1)
    rect(t, 5, 4, 6, 1, BLU7)
    px(t, 8, 2, BLU9)  # water arc
    put(117, t)

    # 118: Piso de pedra mosaico do Coreto (elegante, sem caixotes repetitivos!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS7)
    rect(t, 1, 1, 14, 14, PLS6)
    # Diagonal diamond inset
    for i in range(5):
        hline(t, 7 - i, 8 + i, 3 + i, TER5 if i % 2 == 0 else PLS8)
        hline(t, 7 - i, 8 + i, 12 - i, TER5 if i % 2 == 0 else PLS8)
    rect(t, 6, 6, 4, 4, TER4)
    px(t, 7, 7, TER6)
    put(118, t)

    # 119: Coluna trabalhada do Coreto
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4.5, 1.4, OUT2)
    rect(t, 4, 11, 8, 4, PLS7, PLS2)
    rect(t, 5, 2, 6, 10, PLS8, PLS2)
    vline(t, 6, 2, 11, PLS9)
    vline(t, 9, 2, 11, PLS5)
    rect(t, 4, 0, 8, 3, PLS7, PLS2)
    put(119, t)

    # 120: Placa charmosa da Padaria do Seu Zeca
    t = new_tile()
    rect(t, 1, 2, 14, 11, WOD4, WOD0)
    rect(t, 2, 3, 12, 9, IPE5)
    rect(t, 3, 4, 10, 7, IPE4)
    # Mini bread icon
    ellipse(t, 7.5, 7.5, 3.5, 2.0, TER4)
    hline(t, 6, 9, 6, TER6)
    put(120, t)

    # 121: Mesa redonda de café da Padaria (toalha xadrez + cafezinho!)
    t = new_tile()
    ellipse(t, 7.5, 14, 5.5, 1.8, OUT2)
    vline(t, 7, 9, 14, WOD3)
    vline(t, 8, 9, 14, WOD5)
    ellipse(t, 7.5, 6.5, 6, 4.5, WOD3)
    ellipse(t, 7.5, 6.0, 5.5, 4.0, PLS9)
    # Red checkered cloth pattern
    for y in range(3, 10, 2):
        for x in range(3, 12, 2):
            if (x - 7.5) ** 2 / 25 + (y - 6) ** 2 / 14 <= 1.0:
                px(t, x, y, ACC2)
    # Little coffee cup
    rect(t, 7, 4, 3, 3, WOD3)
    px(t, 8, 5, PLS9)
    put(121, t)

    # 122: Mesa de prontuário e remédios (Detetive do e-SUS!)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 7, 14, 7, WOD5, WOD1)
    rect(t, 1, 2, 14, 6, WOD8, WOD1)
    # Medical folder + pill boxes
    rect(t, 2, 3, 6, 4, PLS9, BLU2)
    px(t, 4, 4, ACC2)
    px(t, 5, 4, ACC2)
    rect(t, 10, 3, 4, 3, HLT5, HLT1)
    px(t, 11, 4, PLS9)
    put(122, t)

    # 123: Escadaria de concreto do Alto da Vista (degraus com sombra 3/4)
    t = new_tile()
    for step in range(4):
        sy = step * 4
        rect(t, 0, sy, 16, 2, ASP5)
        hline(t, 0, 15, sy, PLS8)
        rect(t, 0, sy + 2, 16, 2, ASP3)
        hline(t, 0, 15, sy + 3, ASP1)
    # Side handrail edges
    vline(t, 0, 0, 15, ASP4)
    vline(t, 15, 0, 15, ASP2)
    put(123, t)

    # 124: Caixa d'água azul brasileira de telhado/laje (ícone inconfundível!)
    t = new_tile()
    rect(t, 2, 14, 12, 2, OUT2)
    rect(t, 2, 4, 12, 10, BLU4, BLU0)
    vline(t, 3, 5, 12, BLU6)
    vline(t, 4, 5, 12, BLU7)
    vline(t, 12, 5, 12, BLU2)
    hline(t, 3, 12, 8, BLU3)
    hline(t, 3, 12, 11, BLU3)
    # Lid
    rect(t, 1, 2, 14, 3, BLU5, BLU0)
    hline(t, 2, 13, 2, BLU7)
    put(124, t)

    # 125: Letreiro comercial colorido (Mercadinho / Pastelaria Av. Brasilinha)
    t = new_tile()
    rect(t, 0, 2, 16, 11, HLT1, OUT1)
    rect(t, 1, 3, 14, 9, HLT4)
    rect(t, 2, 4, 12, 7, IPE4)
    hline(t, 4, 11, 6, ACC1)
    hline(t, 4, 11, 8, HLT1)
    put(125, t)

    # 126: Guarda-corpo do Mirante (ferro + vista panorâmica)
    t = new_tile()
    rect(t, 0, 4, 16, 2, ASP5, ASP1)
    hline(t, 0, 15, 4, PLS9)
    rect(t, 0, 12, 16, 2, ASP4, ASP1)
    for gx in (1, 5, 9, 13):
        vline(t, gx, 5, 13, ASP2)
        vline(t, gx + 1, 5, 13, ASP4)
    hline(t, 0, 15, 14, OUT2)
    put(126, t)

    # 127: Placa do Campus Faculdade Noturna
    t = new_tile()
    rect(t, 1, 2, 14, 11, BLU1, OUT0)
    rect(t, 2, 3, 12, 9, BLU3)
    rect(t, 3, 4, 10, 7, PLS9)
    hline(t, 4, 11, 6, BLU2)
    hline(t, 5, 10, 8, IPE3)
    put(127, t)

    # 128: Água do Córrego (profundidade + ondulações suaves e reflexos)
    t = new_tile()
    rect(t, 0, 0, 16, 16, BLU3)
    for y in range(16):
        for x in range(16):
            h = hash_val(x // 2, y // 2, 128)
            if h < 60:
                px(t, x, y, BLU4)
            elif h > 210:
                px(t, x, y, BLU2)
    # Soft flowing wave highlights
    hline(t, 2, 6, 4, BLU6)
    px(t, 4, 4, BLU8)
    hline(t, 9, 14, 10, BLU6)
    px(t, 11, 10, BLU8)
    hline(t, 3, 7, 13, BLU5)
    put(128, t)

    # =========================================================================
    # ROW 8 (129..144): PONTE, HORTA EVOLUTIVA, PRÉDIOS & VARIAÇÕES DE TERRENO
    # =========================================================================

    # 129: Ponte de madeira sobre o córrego (tábuas rústicas + corrimão lateral)
    t = new_tile()
    rect(t, 0, 0, 16, 16, WOD5)
    for py in range(0, 16, 4):
        rect(t, 1, py, 14, 3, WOD7)
        hline(t, 1, 14, py, WOD9)
        hline(t, 1, 14, py + 3, WOD3)
    # Side beams
    rect(t, 0, 0, 2, 16, WOD3)
    rect(t, 14, 0, 2, 16, WOD3)
    vline(t, 1, 0, 15, WOD6)
    put(129, t)

    # 130: Horta Estágio 0 — Terreno baldio com mato alto & entulho
    t = crop_gid(4)
    draw_blade_tuft(t, 3, 5, GRN2, GRN4, GRN6)
    draw_blade_tuft(t, 11, 12, GRN2, GRN4, GRN6)
    rect(t, 9, 3, 4, 3, ASP3, ASP1)  # rubble brick
    rect(t, 3, 10, 4, 3, TER2, TER0)
    put(130, t)

    # 131: Horta Estágio 1 — Canteiro elevado de madeira com terra fofa adubada
    t = new_tile()
    rect(t, 0, 0, 16, 16, WOD4)
    rect(t, 1, 1, 14, 14, TER2)
    hline(t, 1, 14, 1, WOD7)
    for fy in (3, 7, 11):
        hline(t, 2, 13, fy, TER3)
        hline(t, 2, 13, fy + 1, TER1)
    put(131, t)

    # 132: Horta Estágio 2 — Mudinhas verdes brotando em fileiras
    t = crop_gid(131)
    for sy in (4, 10):
        for sx in (4, 10):
            px(t, sx, sy, GRN5)
            px(t, sx - 1, sy - 1, GRN7)
            px(t, sx + 1, sy - 1, GRN6)
            px(t, sx, sy + 1, GRN2)
    put(132, t)

    # 133: Horta Estágio 3 — Horta comunitária exuberante (alface, tomate, flores!)
    t = crop_gid(131)
    draw_leaf_cluster(t, 4.5, 4.5, 2.8, 2.3, GRN1, GRN4, GRN6, GRN8, seed=133)
    draw_leaf_cluster(t, 11.0, 4.5, 2.8, 2.3, GRN1, GRN4, GRN6, GRN8, seed=134)
    draw_leaf_cluster(t, 4.5, 11.0, 2.8, 2.3, GRN1, GRN4, GRN6, GRN8, seed=135)
    draw_leaf_cluster(t, 11.0, 11.0, 2.8, 2.3, GRN1, GRN4, GRN6, GRN8, seed=136)
    # Ripe tomatoes & marigolds!
    px(t, 5, 4, ACC2)
    px(t, 11, 5, IPE4)
    px(t, 4, 11, IPE4)
    px(t, 10, 10, ACC2)
    put(133, t)

    # 134: Painel de interfone e caixas de correio (Conjunto Parque das Flores)
    t = crop_gid(62)
    rect(t, 2, 4, 12, 9, ASP4, ASP0)
    rect(t, 3, 5, 5, 7, ASP2)
    for iy in (6, 8, 10):
        px(t, 4, iy, IPE4)
        px(t, 6, iy, HLT6)
    rect(t, 9, 5, 4, 3, BLU3)
    rect(t, 9, 9, 4, 3, BLU3)
    put(134, t)

    # 135: Fachada superior de prédio popular brasileiro (janelas com varanda/grade)
    t = new_tile()
    draw_stucco(t, PLS7, PLS8, PLS5, seed=135)
    hline(t, 0, 15, 0, PLS5)
    for wx in (2, 9):
        rect(t, wx, 3, 5, 9, WOD3, OUT1)
        rect(t, wx + 1, 4, 3, 7, BLU5)
        px(t, wx + 1, 5, BLU8)
        hline(t, wx, wx + 4, 12, ASP4)  # concrete ledge
    put(135, t)

    # 136: Margem de pedra/concreto do Córrego (com musgo!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, ASP4)
    hline(t, 0, 15, 0, ASP5)
    hline(t, 0, 15, 5, ASP3)
    rect(t, 0, 6, 16, 7, ASP3)
    rect(t, 0, 13, 16, 3, ASP2)
    # Stone seams & damp green moss near waterline
    for sx in (3, 11):
        vline(t, sx, 0, 5, ASP2)
    for sx in (7, 14):
        vline(t, sx, 6, 12, ASP1)
    for mx in (2, 3, 9, 10, 13):
        px(t, mx, 13, GRN3)
        px(t, mx, 14, GRN4)
    put(136, t)

    # 137: Grama exuberante variante com flores silvestres brancas e lilases
    t = crop_gid(1)
    draw_blade_tuft(t, 9, 6, GRN3, GRN6, GRN8)
    for fx, fy, fc in [(3, 10, PLS9), (4, 10, IPE4), (12, 4, PURP2), (13, 5, BOUG3), (7, 13, PLS9)]:
        px(t, fx, fy, fc)
    put(137, t)

    # 138: Borda orgânica grama sobre calçada NORTE (ground_detail overlay!)
    t = new_tile()
    for x in range(16):
        h = 2 + (hash_val(x, 0, 138) % 3)
        for y in range(h):
            px(t, x, y, GRN5 if y < h - 1 else GRN3)
        if x % 4 == 1:
            px(t, x, h, GRN6)
    put(138, t)

    # 139: Borda orgânica grama sobre calçada SUL (ground_detail overlay!)
    t = new_tile()
    for x in range(16):
        h = 2 + (hash_val(x, 15, 139) % 3)
        for y in range(16 - h, 16):
            px(t, x, y, GRN5 if y > 16 - h else GRN4)
    put(139, t)

    # 140: Calçada Pedra Portuguesa variante quente (lajotas suaves alternadas sem rabiscos!)
    t = crop_gid(9)
    rect(t, 1, 1, 6, 6, PLS7)
    rect(t, 9, 9, 6, 6, PLS7)
    hline(t, 1, 6, 1, PLS8)
    hline(t, 9, 14, 9, PLS8)
    put(140, t)

    # 141: Asfalto variante suave com micro-fissura orgânica (sem manchas quadradas!)
    t = crop_gid(5)
    for cx, cy in [(3, 6), (4, 6), (5, 7), (6, 7), (7, 8), (11, 12), (12, 12)]:
        px(t, cx, cy, ASP1)
    px(t, 5, 6, ASP3)
    px(t, 12, 11, ASP3)
    put(141, t)

    # 142: Calçada com tufinho de mato na fresta (detalhe urbano brasileiro real!)
    t = crop_gid(9)
    px(t, 7, 7, GRN3)
    px(t, 8, 7, GRN5)
    px(t, 7, 6, GRN6)
    px(t, 9, 6, GRN7)
    put(142, t)

    # 143: Terra batida variante com tufos de capim
    t = crop_gid(4)
    draw_blade_tuft(t, 5, 7, GRN2, GRN4, GRN6)
    draw_blade_tuft(t, 12, 13, GRN2, GRN5, GRN7)
    put(143, t)

    # 144: Sombra limpa sob parede interna (faixa suave sem xadrez!)
    t = new_tile()
    hline(t, 0, 15, 0, PLS3)
    hline(t, 0, 15, 1, PLS4)
    put(144, t)

    # =========================================================================
    # ROW 9 (145..160): FACHADAS VARIADAS, TELHADOS EXTRAS, TOLDOS & BOUGAINVILLEA
    # =========================================================================

    # 145: Fachada verde-menta brasileira
    t = new_tile()
    draw_stucco(t, MINT1, HLT7, MINT0, seed=145)
    put(145, t)

    # 146: Base fachada verde-menta
    t = new_tile()
    draw_stucco(t, MINT1, HLT7, MINT0, seed=146, with_base=True)
    put(146, t)

    # 147: Fachada ocre/mostarda colonial brasileira
    t = new_tile()
    draw_stucco(t, IPE4, IPE5, IPE3, seed=147)
    put(147, t)

    # 148: Base fachada ocre
    t = new_tile()
    draw_stucco(t, IPE4, IPE5, IPE3, seed=148, with_base=True)
    put(148, t)

    # 149: Parede tijolinho aparente / muro rústico
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS5)
    for row in range(4):
        by = row * 4
        off = 4 if row % 2 == 1 else 0
        for col in range(-1, 3):
            bx = col * 8 + off
            c = TER4 if (row + col) % 2 == 0 else TER3
            rect(t, max(0, bx), by, min(16, bx + 7) - max(0, bx), 3, c)
            if 0 <= bx < 16:
                px(t, bx, by, TER5)
    put(149, t)

    # 150: Telhado fibrocimento / zinco ondulado (variedade realista de bairro!)
    t = new_tile()
    for col in range(4):
        bx = col * 4
        vline(t, bx, 0, 15, ASP3)
        vline(t, bx + 1, 0, 15, ASP5)
        vline(t, bx + 2, 0, 15, ASP4)
        vline(t, bx + 3, 0, 15, ASP2)
    hline(t, 0, 15, 7, ASP2)
    hline(t, 0, 15, 8, ASP5)
    put(150, t)

    # 151: Beiral fibrocimento com sombra
    t = crop_gid(150)
    rect(t, 0, 11, 16, 3, ASP2)
    hline(t, 0, 15, 11, ASP4)
    hline(t, 0, 15, 14, OUT1)
    hline(t, 0, 15, 15, OUT2)
    put(151, t)

    # 152: Laje de concreto com platibanda (muito comum no Brasil!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, ASP5)
    rect(t, 0, 0, 16, 3, ASP6)
    hline(t, 0, 15, 0, ASP3)
    hline(t, 0, 15, 3, ASP3)
    rect(t, 0, 12, 16, 3, ASP4)
    hline(t, 0, 15, 15, ASP2)
    put(152, t)

    # 153: Janela colonial em arco com veneziana azul
    t = new_tile()
    rect(t, 2, 2, 12, 11, WOD4, WOD0)
    hline(t, 4, 11, 1, WOD4)
    hline(t, 5, 10, 0, WOD0)
    rect(t, 0, 2, 3, 11, BLU3, BLU0)
    rect(t, 13, 2, 3, 11, BLU3, BLU0)
    rect(t, 3, 3, 10, 9, BLU2)
    rect(t, 4, 4, 8, 7, BLU5)
    px(t, 5, 5, BLU9)
    px(t, 6, 6, BLU8)
    vline(t, 7, 3, 11, PLS8)
    hline(t, 3, 12, 7, PLS8)
    rect(t, 1, 13, 14, 2, PLS8, PLS3)
    put(153, t)

    # 154: Vitrine de comércio acolhedora (luz quente interna!)
    t = new_tile()
    rect(t, 0, 1, 16, 13, WOD3, WOD0)
    rect(t, 1, 2, 14, 10, IPE4)
    rect(t, 2, 3, 12, 8, IPE5)
    # Warm interior silhouettes (shelves/bottles)
    rect(t, 3, 7, 10, 3, TER4)
    px(t, 4, 5, ACC2)
    px(t, 7, 5, HLT5)
    px(t, 10, 5, BLU4)
    # Glass gleam
    px(t, 3, 3, PLS9)
    px(t, 4, 4, PLS9)
    rect(t, 0, 13, 16, 2, ASP4, ASP1)
    put(154, t)

    # 155: Porta de aço comercial (comércio de bairro)
    t = new_tile()
    rect(t, 1, 0, 14, 15, ASP4, ASP1)
    for sy in range(2, 13, 2):
        hline(t, 2, 13, sy, ASP5)
        hline(t, 2, 13, sy + 1, ASP3)
    rect(t, 1, 13, 14, 2, BLU3, BLU0)
    put(155, t)

    # 156..158: Toldo comercial listrado terracota & creme (3x1!)
    shop_awn = Image.new("RGBA", (48, 16), TRANS)
    for sx in range(0, 48, 6):
        c_top = ACC2 if (sx // 6) % 2 == 0 else PLS9
        c_mid = ACC1 if (sx // 6) % 2 == 0 else PLS8
        c_bot = ACC0 if (sx // 6) % 2 == 0 else PLS6
        rect(shop_awn, sx, 1, 6, 4, c_top)
        rect(shop_awn, sx, 5, 6, 5, c_mid)
        rect(shop_awn, sx, 10, 6, 3, c_bot)
        rect(shop_awn, sx + 1, 13, 4, 1, c_bot)
    hline(shop_awn, 0, 47, 0, TER1)
    hline(shop_awn, 0, 47, 14, OUT2)
    put(156, shop_awn.crop((0, 0, 16, 16)))
    put(157, shop_awn.crop((16, 0, 32, 16)))
    put(158, shop_awn.crop((32, 0, 48, 16)))

    # 159: Trepadeira de Bougainvillea caindo pela fachada (overlay!)
    t = new_tile()
    draw_leaf_cluster(t, 6, 4, 5, 3.5, GRN1, GRN3, GRN5, GRN7, seed=159)
    draw_leaf_cluster(t, 10, 9, 4.5, 4, GRN1, GRN3, GRN5, GRN6, seed=160)
    draw_leaf_cluster(t, 7, 13, 3, 2.5, GRN1, GRN3, GRN5, GRN6, seed=161)
    for fx, fy, fc in [
        (4, 3, BOUG2), (5, 4, BOUG3), (8, 5, BOUG1),
        (11, 8, BOUG2), (12, 9, BOUG3), (9, 11, BOUG2), (6, 13, BOUG3),
    ]:
        px(t, fx, fy, fc)
    put(159, t)

    # 160: Condensadora de ar-condicionado / caixa de luz na parede
    t = new_tile()
    rect(t, 2, 4, 12, 9, PLS8, ASP2)
    ellipse(t, 6, 8.5, 3, 3, ASP2)
    ellipse(t, 6, 8.5, 2, 2, ASP4)
    for gy in (6, 8, 10):
        hline(t, 10, 12, gy, ASP3)
    hline(t, 2, 13, 13, OUT2)
    put(160, t)

    # =========================================================================
    # ROW 10 (161..176): IPÊ ROXO, BANANEIRA & MUROS DE QUINTAL 3/4
    # =========================================================================

    # 161..166: Copa do Ipê Roxo (3x2 = 48x32 flores lilás/roxas deslumbrantes!)
    ipe_roxo = build_tree_canopy(
        OUT1, PURP0, PURP1, PURP2, BOUG3,
        accent1=BOUG2, accent2=PLS9, seed=303,
    )
    for row_i in range(2):
        for col_i in range(3):
            put(161 + row_i * 3 + col_i, ipe_roxo.crop((col_i * 16, row_i * 16, (col_i + 1) * 16, (row_i + 1) * 16)))

    # 167..168: Bananeira tropical (1x2 = 16x32 folhas largas curvas!)
    banana = Image.new("RGBA", (16, 32), TRANS)
    ellipse(banana, 7.5, 29.5, 5, 1.8, OUT2)
    # Greenish-brown layered banana stem
    rect(banana, 6, 13, 4, 16, GRN2, GRN0)
    vline(banana, 7, 14, 28, GRN4)
    vline(banana, 8, 14, 28, WOD7)
    # Wide arching banana fronds
    draw_leaf_cluster(banana, 4, 10, 4.5, 2.5, GRN1, GRN4, GRN6, GRN8, seed=167)
    draw_leaf_cluster(banana, 12, 10, 4.5, 2.5, GRN1, GRN4, GRN6, GRN8, seed=168)
    draw_leaf_cluster(banana, 8, 5, 5.5, 3.5, GRN2, GRN5, GRN7, GRN9, seed=169)
    draw_leaf_cluster(banana, 4, 15, 3.8, 2.2, GRN1, GRN3, GRN5, GRN7, seed=170)
    draw_leaf_cluster(banana, 12, 15, 3.8, 2.2, GRN1, GRN3, GRN5, GRN7, seed=171)
    # Tiny bunch of yellow bananas!
    rect(banana, 9, 13, 2, 3, IPE4)
    px(banana, 10, 14, IPE3)
    add_selout(banana, GRN0, skip_bottom=True)
    put(167, banana.crop((0, 0, 16, 16)))
    put(168, banana.crop((0, 16, 16, 32)))

    # 169: Muro de quintal TOPO (tijolo/reboco quente + telhinha de capa!)
    t = new_tile()
    rect(t, 0, 0, 16, 4, TER4)
    hline(t, 0, 15, 0, TER6)
    hline(t, 0, 15, 3, TER1)
    draw_stucco(t, PLS7, PLS8, PLS5, seed=169)
    rect(t, 0, 0, 16, 4, TER4)
    hline(t, 0, 15, 0, TER6)
    hline(t, 0, 15, 3, TER1)
    hline(t, 0, 15, 4, PLS4)
    rect(t, 0, 13, 16, 2, ASP4)
    hline(t, 0, 15, 15, OUT2)
    put(169, t)

    # 170: Muro de quintal lateral ESQUERDO (sólido 3/4 com capa de telha barro!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, TER4)
    rect(t, 10, 0, 6, 16, PLS6)
    rect(t, 11, 0, 4, 16, TER4)
    vline(t, 10, 0, 15, PLS4)
    vline(t, 11, 0, 15, TER6)
    vline(t, 14, 0, 15, TER1)
    vline(t, 15, 0, 15, OUT2)
    put(170, t)

    # 171: Muro de quintal lateral DIREITO (sólido 3/4!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, TER4)
    rect(t, 0, 0, 6, 16, PLS6)
    rect(t, 1, 0, 4, 16, TER4)
    vline(t, 0, 0, 15, OUT2)
    vline(t, 1, 0, 15, TER6)
    vline(t, 4, 0, 15, TER1)
    vline(t, 5, 0, 15, PLS4)
    put(171, t)

    # 172: Canto de muro quintal TOPO-ESQUERDO
    t = new_tile()
    rect(t, 8, 0, 8, 16, PLS7)
    rect(t, 9, 0, 7, 4, TER4)
    rect(t, 9, 0, 4, 16, TER4)
    vline(t, 9, 0, 15, TER6)
    hline(t, 9, 15, 0, TER6)
    hline(t, 12, 15, 3, TER1)
    put(172, t)

    # 173: Canto de muro quintal TOPO-DIREITO
    t = new_tile()
    rect(t, 0, 0, 8, 16, PLS7)
    rect(t, 0, 0, 7, 4, TER4)
    rect(t, 3, 0, 4, 16, TER4)
    hline(t, 0, 6, 0, TER6)
    vline(t, 6, 0, 15, TER1)
    put(173, t)

    # 174: Treliça de madeira com trepadeira florida no quintal
    t = new_tile()
    rect(t, 2, 1, 2, 14, WOD4)
    rect(t, 12, 1, 2, 14, WOD4)
    for hy in (3, 7, 11):
        hline(t, 2, 13, hy, WOD6)
    draw_leaf_cluster(t, 8, 5, 5, 3, GRN2, GRN5, GRN7, GRN8, seed=174)
    px(t, 6, 4, BOUG2)
    px(t, 10, 5, IPE4)
    put(174, t)

    # 175: Caixotes de madeira & vasos empilhados
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 6, 9, 8, WOD6, WOD1)
    hline(t, 2, 8, 9, WOD4)
    hline(t, 2, 8, 12, WOD4)
    rect(t, 10, 9, 5, 5, TER4, TER0)
    px(t, 12, 7, GRN6)
    px(t, 11, 8, GRN5)
    px(t, 13, 8, GRN7)
    put(175, t)

    # 176: Tanque de lavar roupa brasileiro (cimento + sabão azul!)
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 2, 9, 3, 5, ASP4, ASP1)
    rect(t, 11, 9, 3, 5, ASP4, ASP1)
    rect(t, 1, 3, 14, 7, ASP5, ASP1)
    rect(t, 3, 4, 10, 4, ASP3)
    for rx in (4, 6, 8):
        vline(t, rx, 5, 7, ASP5)  # ribbed washboard
    px(t, 11, 5, BLU5)            # blue laundry soap bar!
    px(t, 8, 2, ASP4)             # wall faucet
    put(176, t)

    # =========================================================================
    # ROW 11 (177..192): VIDA NA RUA & INTERIORES VIVIDOS
    # =========================================================================

    # 177..178: Bicicleta retrô estacionada na calçada (2x1!)
    bike = Image.new("RGBA", (32, 16), TRANS)
    ellipse(bike, 16, 14, 12, 1.5, OUT2)
    # Wheels
    for wx in (8, 23):
        ellipse(bike, wx, 11, 4, 3.5, OUT1)
        ellipse(bike, wx, 11, 2.5, 2.0, TRANS)
        px(bike, wx, 11, ASP5)
    # Teal frame
    hline(bike, 8, 21, 7, HLT4)
    hline(bike, 9, 16, 10, HLT3)
    vline(bike, 14, 6, 11, HLT4)
    vline(bike, 21, 5, 11, HLT4)
    # Saddle & wicker basket!
    rect(bike, 12, 5, 4, 2, WOD3)
    rect(bike, 20, 4, 3, 1, ASP5)
    rect(bike, 23, 5, 4, 4, WOD8, WOD3)
    put(177, bike.crop((0, 0, 16, 16)))
    put(178, bike.crop((16, 0, 32, 16)))

    # 179: Mesinha plástica amarela/branca de calçada brasileira!
    t = new_tile()
    ellipse(t, 7.5, 14, 6, 1.8, OUT2)
    vline(t, 4, 8, 14, PLS6)
    vline(t, 11, 8, 14, PLS6)
    rect(t, 2, 3, 12, 6, IPE4, IPE1)
    rect(t, 3, 4, 10, 4, IPE5)
    px(t, 6, 5, WOD3)  # coffee cup
    px(t, 10, 5, ACC2) # napkin holder
    put(179, t)

    # 180..181: Barraca de frutas / feira de esquina (bananas, laranjas, toldo!)
    stall = Image.new("RGBA", (32, 16), TRANS)
    rect(stall, 1, 14, 30, 2, OUT2)
    rect(stall, 1, 6, 30, 9, WOD5, WOD1)
    # Fruit crates
    rect(stall, 2, 4, 8, 5, WOD8, WOD2)
    for fx in (3, 5, 7):
        px(stall, fx, 5, IPE4)
        px(stall, fx + 1, 6, IPE3)
    rect(stall, 12, 4, 8, 5, WOD8, WOD2)
    for fx in (13, 15, 17):
        px(stall, fx, 5, ACC2)
        px(stall, fx + 1, 6, GRN5)
    rect(stall, 22, 4, 8, 5, WOD8, WOD2)
    for fx in (23, 25, 27):
        px(stall, fx, 5, GRN6)
        px(stall, fx + 1, 6, GRN8)
    put(180, stall.crop((0, 0, 16, 16)))
    put(181, stall.crop((16, 0, 32, 16)))

    # 182: Canteiro quadrado de pedra ao redor de tronco na calçada
    t = crop_gid(9)
    rect(t, 1, 3, 14, 11, ASP5, ASP2)
    rect(t, 3, 5, 10, 7, TER3)
    px(t, 4, 6, GRN5)
    px(t, 11, 10, GRN6)
    px(t, 5, 10, IPE4)
    put(182, t)

    # 183: Estante aconchegante de madeira com livros coloridos e plantinha!
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 0, 14, 14, WOD4, WOD1)
    for sy in (2, 7):
        rect(t, 2, sy, 12, 4, WOD2)
        book_cols = [ACC2, BLU4, IPE4, HLT5, TER4, PURP2]
        for bx in range(2, 13, 2):
            c = book_cols[(bx + sy) % len(book_cols)]
            rect(t, bx, sy, 2, 4, c)
            px(t, bx, sy, PLS8)
    hline(t, 2, 13, 6, WOD7)
    hline(t, 2, 13, 11, WOD7)
    put(183, t)

    # 184: Mesa de jantar familiar com toalhinha de crochê e fruteira!
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 8, 14, 6, WOD5, WOD1)
    rect(t, 1, 2, 14, 7, WOD8, WOD1)
    # Crocheted doily & fruit bowl
    rect(t, 4, 3, 8, 5, PLS9, PLS6)
    ellipse(t, 7.5, 5.5, 2.5, 1.5, TER4)
    px(t, 7, 4, IPE4)
    px(t, 8, 5, ACC2)
    px(t, 9, 4, GRN6)
    put(184, t)

    # 185: Rack de madeira com TV e cacto
    t = new_tile()
    rect(t, 1, 14, 14, 2, OUT2)
    rect(t, 1, 8, 14, 6, WOD5, WOD1)
    rect(t, 3, 1, 9, 7, ASP1, OUT0)
    rect(t, 4, 2, 7, 5, BLU3)
    px(t, 5, 3, BLU7)
    px(t, 6, 4, BLU6)
    # Little cactus
    rect(t, 12, 6, 3, 2, TER4)
    rect(t, 13, 4, 1, 2, GRN6)
    put(185, t)

    # 186: Pia de cozinha com bancada e torneira
    t = new_tile()
    rect(t, 0, 14, 16, 2, OUT2)
    rect(t, 0, 7, 16, 7, WOD6, WOD1)
    rect(t, 0, 2, 16, 6, ASP5, ASP2)
    rect(t, 3, 3, 10, 4, ASP3, ASP1)
    px(t, 8, 2, ASP6)  # faucet
    px(t, 8, 3, BLU7)
    put(186, t)

    # 187: Quadros de família e prateleira na parede (overlay!)
    t = new_tile()
    rect(t, 2, 3, 6, 7, WOD4, WOD1)
    rect(t, 3, 4, 4, 5, BLU7)
    rect(t, 3, 7, 4, 2, GRN5)
    px(t, 5, 5, IPE4)
    rect(t, 10, 4, 5, 5, WOD5, WOD1)
    rect(t, 11, 5, 3, 3, IPE5)
    put(187, t)

    # 188: Ventilador de parede / quadrinho de cozinha
    t = new_tile()
    ellipse(t, 7.5, 7.5, 4.5, 4.5, ASP3)
    ellipse(t, 7.5, 7.5, 3.5, 3.5, ASP5)
    hline(t, 5, 10, 7, BLU4)
    vline(t, 7, 5, 10, BLU4)
    px(t, 7, 7, ASP1)
    put(188, t)

    # 189: Tapete contínuo de fibra / tecido verde-saúde suave (repousante na sala de espera!)
    t = new_tile()
    rect(t, 0, 0, 16, 16, HLT6)
    for y in range(0, 16, 2):
        hline(t, 0, 15, y, HLT5 if y % 4 == 0 else HLT6)
    for x in range(2, 16, 4):
        px(t, x, 3, HLT7)
        px(t, x + 1, 11, HLT7)
    put(189, t)

    # 190: Poltrona estofada / banquinho acolhedor
    t = new_tile()
    ellipse(t, 7.5, 14, 5, 1.5, OUT2)
    rect(t, 3, 3, 10, 10, HLT3, HLT0)
    rect(t, 4, 4, 8, 4, HLT5)
    rect(t, 4, 8, 8, 4, HLT4)
    hline(t, 5, 10, 4, HLT6)
    put(190, t)

    # 191: Feixe diagonal suave de luz solar entrando pela janela (sem xadrez!)
    t = new_tile()
    for i in range(10):
        px(t, 3 + i, 2 + i, IPE6)
        px(t, 4 + i, 2 + i, PLS9)
        px(t, 7 + i, 1 + i, IPE6)
    put(191, t)

    # 192: Sombra projetada limpa sob fachadas e muros (sem xadrez!)
    t = new_tile()
    hline(t, 0, 15, 0, ASP3)
    hline(t, 0, 15, 1, PLS3)
    hline(t, 0, 15, 2, PLS4)
    put(192, t)

    # =========================================================================
    # ROW 12 (193..208): ÁGUA, PRAÇA, CANTEIROS & DETALHES FINAIS
    # =========================================================================

    # 193: Água do Córrego variante 2 (brilho suave)
    t = crop_gid(128)
    hline(t, 5, 10, 7, BLU7)
    px(t, 7, 7, BLU9)
    hline(t, 1, 4, 12, BLU6)
    put(193, t)

    # 194: Taboas & vitórias-régias na beira do córrego
    t = crop_gid(128)
    ellipse(t, 5, 10, 3, 2, GRN4)
    px(t, 6, 9, GRN7)
    ellipse(t, 11, 6, 2.5, 1.8, GRN5)
    px(t, 11, 5, BOUG3)
    put(194, t)

    # 195: Medalhão central de pedra portuguesa da Praça das Mangueiras!
    t = new_tile()
    rect(t, 0, 0, 16, 16, PLS7)
    ellipse(t, 7.5, 7.5, 6.5, 6.5, ASP3)
    ellipse(t, 7.5, 7.5, 5.2, 5.2, PLS8)
    ellipse(t, 7.5, 7.5, 3.2, 3.2, TER4)
    ellipse(t, 7.5, 7.5, 1.5, 1.5, IPE4)
    put(195, t)

    # 196: Paralelepípedo quente brasileiro (praças e travessas)
    t = new_tile()
    rect(t, 0, 0, 16, 16, ASP3)
    for row in range(4):
        py = row * 4
        off = 4 if row % 2 == 1 else 0
        for col in range(-1, 3):
            bx = col * 8 + off
            c = PLS5 if (row + col) % 2 == 0 else ASP4
            x0, x1 = max(0, bx), min(16, bx + 7)
            if x1 > x0:
                rect(t, x0, py, x1 - x0, 3, c)
                hline(t, x0, x1 - 1, py, PLS7 if c == PLS5 else ASP5)
    put(196, t)

    # 197: Canteiro florido vibrante (hibiscos, tagetes, folhagem)
    t = crop_gid(1)
    draw_leaf_cluster(t, 5, 6, 4, 3, GRN1, GRN3, GRN5, GRN7, seed=197)
    draw_leaf_cluster(t, 11, 10, 4, 3, GRN1, GRN3, GRN5, GRN7, seed=198)
    for fx, fy, fc in [(4, 5, IPE4), (6, 6, BOUG2), (10, 9, IPE5), (12, 10, BOUG3), (8, 12, ACC2), (11, 4, PLS9)]:
        px(t, fx, fy, fc)
    put(197, t)

    # 198: Vaso alto de Espada-de-São-Jorge (clássico em toda casa e UBS brasileira!)
    t = new_tile()
    ellipse(t, 7.5, 14.5, 4, 1.3, OUT2)
    rect(t, 4, 9, 8, 6, TER4, TER0)
    rect(t, 3, 8, 10, 2, TER5, TER0)
    # Tall vertical sword leaves with yellow edge
    for lx, lh in [(5, 7), (7, 8), (9, 7), (11, 6)]:
        vline(t, lx, 9 - lh, 8, GRN4)
        px(t, lx, 9 - lh, IPE4)
        px(t, lx, 9 - lh + 2, GRN7)
    put(198, t)

    # 199: Sacos de farinha e cesto de pão (Padaria)
    t = new_tile()
    ellipse(t, 7.5, 14, 6, 1.8, OUT2)
    rect(t, 2, 5, 6, 9, PLS7, PLS2)
    hline(t, 3, 6, 5, PLS9)
    hline(t, 3, 6, 7, TER3)
    rect(t, 8, 7, 7, 7, WOD7, WOD2)
    for bx in (9, 11, 13):
        px(t, bx, 6, IPE4)
        px(t, bx, 7, IPE3)
    put(199, t)

    # 200: Lousa de menu da Padaria ("Café + Pão de Queijo")
    t = new_tile()
    rect(t, 1, 2, 14, 11, WOD4, WOD0)
    rect(t, 2, 3, 12, 9, GRN0)
    hline(t, 4, 11, 5, IPE5)
    hline(t, 4, 9, 7, PLS9)
    hline(t, 4, 12, 9, PLS8)
    put(200, t)

    # 201: Cartaz colorido de vacinação / saúde da UBS
    t = new_tile()
    rect(t, 2, 2, 12, 12, PLS9, BLU2)
    rect(t, 3, 3, 10, 3, HLT4)
    rect(t, 6, 7, 4, 4, BLU5)
    px(t, 7, 8, PLS9)
    px(t, 8, 8, PLS9)
    hline(t, 4, 11, 12, ASP4)
    put(201, t)

    # 202: Cumeeira / empena lateral ESQUERDA do telhado
    t = crop_gid(49)
    rect(t, 0, 0, 3, 16, WOD3)
    vline(t, 0, 0, 15, WOD1)
    vline(t, 2, 0, 15, WOD6)
    put(202, t)

    # 203: Cumeeira / empena lateral DIREITA do telhado
    t = crop_gid(49)
    rect(t, 13, 0, 3, 16, WOD3)
    vline(t, 15, 0, 15, WOD1)
    vline(t, 13, 0, 15, WOD6)
    put(203, t)

    # 204: Base fachada azul-celeste com fundação
    t = new_tile()
    draw_stucco(t, BLU8, BLU9, BLU7, seed=204, with_base=True)
    put(204, t)

    # 205: Pilastra de muro com luminária quente (quebra muros longos!)
    t = crop_gid(62)
    rect(t, 4, 1, 8, 14, PLS8, PLS2)
    rect(t, 3, 0, 10, 2, TER4, TER0)
    rect(t, 6, 2, 4, 3, IPE5, OUT1)
    px(t, 7, 3, IPE6)
    put(205, t)

    # 206..207: Banco de ponto de ônibus / praça com encosto verde-saúde (2x1)
    bus_bench = Image.new("RGBA", (32, 16), TRANS)
    rect(bus_bench, 2, 14, 28, 2, OUT2)
    rect(bus_bench, 2, 4, 3, 10, ASP2, OUT1)
    rect(bus_bench, 27, 4, 3, 10, ASP2, OUT1)
    rect(bus_bench, 3, 3, 26, 4, HLT4, HLT0)
    hline(bus_bench, 4, 27, 3, HLT6)
    rect(bus_bench, 3, 9, 26, 3, HLT3, HLT0)
    hline(bus_bench, 4, 27, 9, HLT5)
    put(206, bus_bench.crop((0, 0, 16, 16)))
    put(207, bus_bench.crop((16, 0, 32, 16)))

    # 208: Gatinho rajado dormindo enrolado (charme acolhedor!)
    t = new_tile()
    ellipse(t, 7.5, 11.5, 5, 3, OUT2)
    ellipse(t, 7.5, 10.5, 4.5, 2.8, TER5)
    ellipse(t, 6.5, 10.0, 3.0, 1.8, TER6)
    px(t, 5, 9, TER2)
    px(t, 7, 9, TER2)
    px(t, 9, 9, TER2)
    # Little ears & curled tail
    px(t, 4, 8, TER4)
    px(t, 6, 8, TER4)
    px(t, 11, 11, TER4)
    add_selout(t, TER0, skip_bottom=True)
    put(208, t)

    return sheet
