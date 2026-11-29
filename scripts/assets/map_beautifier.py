#!/usr/bin/env python3
"""
Pós-processador artístico determinístico dos 17 mapas Tiled (.tmj) de SUSventure.
Transforma layouts funcionais em cenários brasileiros ricos, orgânicos e vivos,
preservando 100% dos portais, spawns, NPCs, focos de quintal e rotas de teste.
"""

from __future__ import annotations

from typing import Any


def _h(x: int, y: int, seed: int = 1) -> int:
    v = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return (v ^ (v >> 16)) & 0xFF


def _layers_by_name(map_data: dict[str, Any]) -> dict[str, list[int]]:
    return {l["name"]: l["data"] for l in map_data["layers"] if l["type"] == "tilelayer"}


def _objects(map_data: dict[str, Any]) -> list[dict[str, Any]]:
    for l in map_data["layers"]:
        if l["type"] == "objectgroup":
            return l["objects"]
    return []


def _get(grid: list[int], w: int, x: int, y: int) -> int:
    h = len(grid) // w
    if 0 <= x < w and 0 <= y < h:
        return grid[y * w + x]
    return 0


def _set(grid: list[int], w: int, x: int, y: int, gid: int) -> None:
    h = len(grid) // w
    if 0 <= x < w and 0 <= y < h:
        grid[y * w + x] = gid


def _build_protected_tiles(map_data: dict[str, Any]) -> set[tuple[int, int]]:
    """Tiles que NUNCA podem receber novos obstáculos/colisões (spawns, portais, NPCs, focos)."""
    w = map_data["width"]
    h = map_data["height"]
    protected: set[tuple[int, int]] = set()
    for obj in _objects(map_data):
        if obj["type"] in ("spawn", "portal", "interactable", "breeding_spot", "npc_anchor", "dog_zone"):
            tx0 = max(0, int(obj["x"] // 16) - 1)
            ty0 = max(0, int(obj["y"] // 16) - 1)
            tx1 = min(w - 1, int((obj["x"] + max(16, obj["width"])) // 16) + 1)
            ty1 = min(h - 1, int((obj["y"] + max(16, obj["height"])) // 16) + 1)
            for ty in range(ty0, ty1 + 1):
                for tx in range(tx0, tx1 + 1):
                    protected.add((tx, ty))
    return protected


def _safe_prop(
    layers: dict[str, list[int]],
    w: int,
    protected: set[tuple[int, int]],
    x: int,
    y: int,
    gid: int,
    collide: bool = True,
    layer_name: str = "props_low",
) -> bool:
    if (x, y) in protected:
        return False
    if _get(layers["props_low"], w, x, y) != 0:
        return False
    if _get(layers["collisions"], w, x, y) != 0 and collide:
        return False
    _set(layers[layer_name], w, x, y, gid)
    if collide:
        _set(layers["collisions"], w, x, y, 96)
    return True


def _recolor_house_facade(
    layers: dict[str, list[int]],
    w: int,
    x0: int,
    x1: int,
    wall_gid: int,
    base_gid: int,
    roof_style: str = "clay",  # clay | corrugated | laje
    arched_windows: bool = False,
    add_vine_x: int | None = None,
    add_ac_x: int | None = None,
    add_tank_x: int | None = None,
) -> None:
    """Dá identidade arquitetônica única a uma fachada de casa/comércio sem mover portas."""
    g = layers["ground_base"]
    d = layers["ground_detail"]
    ov = layers["overhead"]
    h = len(g) // w

    for y in range(h):
        for x in range(x0, x1 + 1):
            cur = _get(g, w, x, y)
            # Recolor stucco body & base
            if cur in (56, 57, 58):
                _set(g, w, x, y, wall_gid)
            elif cur in (91, 92):
                _set(g, w, x, y, base_gid)
            # Roof variation
            elif cur in (49, 50, 51):
                if roof_style == "corrugated":
                    _set(g, w, x, y, 151 if cur == 50 else 150)
                elif roof_style == "laje":
                    _set(g, w, x, y, 152)
                elif roof_style == "clay":
                    if cur == 49 and x == x0:
                        _set(g, w, x, y, 202)
                    elif cur == 49 and x == x1:
                        _set(g, w, x, y, 203)
            # Window variety (keep exact positions, overlay on ground_detail or replace on ground_base)
            if arched_windows and cur == 59:
                _set(g, w, x, y, wall_gid)
                _set(d, w, x, y, 153)
            elif cur == 59:
                # Place matching wall behind transparent window!
                _set(g, w, x, y, wall_gid)
                _set(d, w, x, y, 59)

    if add_vine_x is not None:
        for y in range(h):
            if _get(g, w, add_vine_x, y) in (56, 57, 58, 145, 147, 149):
                if _get(d, w, add_vine_x, y) == 0:
                    _set(d, w, add_vine_x, y, 159)
                break

    if add_ac_x is not None:
        for y in range(h):
            if _get(g, w, add_ac_x, y) in (56, 57, 58, 145, 147):
                if _get(d, w, add_ac_x, y) == 0:
                    _set(d, w, add_ac_x, y, 160)
                break

    if add_tank_x is not None:
        for y in range(1, h):
            if _get(g, w, add_tank_x, y) in (49, 51, 150, 152):
                _set(ov, w, add_tank_x, y, 124)
                break


def _convert_tree_to_ipe_roxo(layers: dict[str, list[int]], w: int, cx: int, cy: int) -> None:
    """Converte uma copa de árvore (3x2 em overhead) em Ipê Roxo (161..166)."""
    ov = layers["overhead"]
    for dy in range(2):
        for dx in range(-1, 2):
            cur = _get(ov, w, cx + dx, cy + dy)
            if 66 <= cur <= 77:
                _set(ov, w, cx + dx, cy + dy, 161 + dy * 3 + (dx + 1))


def _place_bananeira(
    layers: dict[str, list[int]],
    w: int,
    protected: set[tuple[int, int]],
    x: int,
    y: int,
) -> None:
    if (x, y) in protected or (x, y - 1) in protected:
        return
    if _get(layers["props_low"], w, x, y) != 0:
        return
    _set(layers["props_low"], w, x, y, 168)
    _set(layers["overhead"], w, x, y - 1, 167)
    _set(layers["collisions"], w, x, y, 96)


def _apply_universal_ground_polish(map_id: str, map_data: dict[str, Any], is_outdoors: bool) -> None:
    """Passada universal de texturização orgânica, bordas de grama, sombras projetadas e luz solar."""
    w, h = map_data["width"], map_data["height"]
    layers = _layers_by_name(map_data)
    g = layers["ground_base"]
    d = layers["ground_detail"]
    p = layers["props_low"]
    seed = sum(ord(c) for c in map_id)

    for y in range(h):
        for x in range(w):
            cur = _get(g, w, x, y)
            hv = _h(x, y, seed)

            # 1. Replace raw solid-wall windows/doors with transparent-ready overlays on stucco
            if is_outdoors and cur == 59 and _get(d, w, x, y) == 0:
                neighbor = _get(g, w, x - 1, y)
                if neighbor in (56, 57, 58, 145, 147):
                    _set(g, w, x, y, neighbor)
                    _set(d, w, x, y, 59)

            # 2. Organic asphalt variation (breaks flat road band!)
            if cur == 5 and hv < 34:
                _set(g, w, x, y, 141)

            # 3. Organic sidewalk Pedra Portuguesa wave & subtle tufts
            elif cur == 9:
                if is_outdoors and y % 3 == 0 and x % 2 == 0 and hv < 95:
                    _set(g, w, x, y, 140)
                elif is_outdoors and hv > 236 and _get(p, w, x, y) == 0:
                    _set(g, w, x, y, 142)

            # 4. Organic grass variety
            elif cur == 1:
                if hv < 38:
                    _set(g, w, x, y, 137)
                elif hv < 66:
                    _set(g, w, x, y, 2)
                elif hv > 224:
                    _set(g, w, x, y, 3)

            # 5. Dirt with natural grass tufts
            elif cur == 4 and hv < 48 and _get(p, w, x, y) == 0:
                _set(g, w, x, y, 143)

            # 6. Stream water shimmer & edge reeds
            elif cur == 128:
                if hv < 95:
                    _set(g, w, x, y, 193)
                above = _get(g, w, x, y - 1)
                below = _get(g, w, x, y + 1)
                if (above == 136 or below in (1, 2, 3, 137)) and hv > 195:
                    _set(g, w, x, y, 194)

            # 7. Soft grass-to-sidewalk transitions
            if is_outdoors and cur in (9, 140, 142) and _get(d, w, x, y) == 0:
                if _get(g, w, x, y - 1) in (1, 2, 3, 137):
                    _set(d, w, x, y, 138)
                elif _get(g, w, x, y + 1) in (1, 2, 3, 137):
                    _set(d, w, x, y, 139)

            # 8. Cast wall/building shadows onto ground below!
            if _get(d, w, x, y) == 0:
                above = _get(g, w, x, y - 1)
                above_p = _get(p, w, x, y - 1)
                if is_outdoors:
                    if above in (62, 63, 64, 91, 92, 134, 146, 148, 169, 204, 205) or above_p in (62, 63, 64, 134, 169):
                        if cur in (9, 140, 142, 4, 143, 1, 2, 12, 137, 196):
                            _set(d, w, x, y, 192)
                else:
                    if above in (18, 110) and cur in (13, 14, 15, 109, 12):
                        _set(d, w, x, y, 144)
                    elif above == 20 and cur in (13, 14, 109, 12):
                        # Warm sunlit floor pool under interior windows!
                        _set(d, w, x, y, 191)

            # 9. Tree pit stone curb under street tree trunks on sidewalks
            if is_outdoors and _get(p, w, x, y) == 65 and cur in (9, 140, 142):
                _set(g, w, x, y, 182)


def _beautify_kitnet(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    g, d = layers["ground_base"], layers["ground_detail"]
    # Wall art & oscillating fan
    _set(d, w, 4, 2, 187)
    _set(d, w, 12, 2, 188)
    # Cozy woven rug expanded slightly
    for rx in (5, 6, 7, 8, 9):
        _set(d, w, rx, 7, 31 if rx == 5 else (32 if rx == 9 else 30))
    # Bookshelf left of desk, cozy armchair, sleeping cat, potted espada-de-são-jorge!
    _safe_prop(layers, w, protected, 5, 4, 183, collide=True)
    _safe_prop(layers, w, protected, 2, 7, 190, collide=True)
    _safe_prop(layers, w, protected, 13, 7, 198, collide=True)
    _safe_prop(layers, w, protected, 4, 9, 208, collide=False)
    # Sunbeam below windows
    _set(d, w, 6, 4, 191)
    _set(d, w, 7, 4, 191)
    # Subtle door threshold rug
    _set(g, w, 7, 10, 109)


def _beautify_ubs(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w, h = map_data["width"], map_data["height"]
    layers = _layers_by_name(map_data)
    g, d = layers["ground_base"], layers["ground_detail"]

    # Smooth out harsh full-room alternating checkerboard (keep warm cohesive cream tiles!)
    for y in range(4, h - 1):
        for x in range(1, w - 1):
            if _get(g, w, x, y) == 14:
                _set(g, w, x, y, 13 if _h(x, y, 501) > 70 else 14)

    # Cozy area rug under waiting room chairs (left) & framed ACS area
    for y in range(11, 14):
        for x in range(3, 8):
            if _get(d, w, x, y) == 0:
                _set(d, w, x, y, 189)

    # Health posters & framed diplomas on north wall (y=2)
    for px_x, gid in [(3, 201), (8, 201), (12, 187), (26, 201)]:
        if _get(g, w, px_x, 2) == 17 and _get(d, w, px_x, 2) == 0:
            _set(d, w, px_x, 2, gid)

    # Tall Espada-de-São-Jorge plants flanking reception & entrance + cozy bookshelf!
    _safe_prop(layers, w, protected, 12, 14, 198, collide=True)
    _safe_prop(layers, w, protected, 17, 14, 198, collide=True)
    _safe_prop(layers, w, protected, 27, 8, 183, collide=True)
    _safe_prop(layers, w, protected, 2, 8, 198, collide=True)
    _safe_prop(layers, w, protected, 19, 13, 183, collide=True)


def _beautify_padaria(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w, h = map_data["width"], map_data["height"]
    layers = _layers_by_name(map_data)
    g, d = layers["ground_base"], layers["ground_detail"]

    # Replace jarring red-white checkerboard with warm wood planks + cozy woven entrance rug!
    for y in range(4, h - 1):
        for x in range(2, w - 2):
            if _get(g, w, x, y) in (12, 13, 14):
                _set(g, w, x, y, 109)
    for rx in (7, 8, 9, 10):
        _set(d, w, rx, 9, 31 if rx == 7 else (32 if rx == 10 else 30))

    # Bakery chalkboard menu, framed art & kitchen sink/flour sacks!
    _set(d, w, 7, 2, 200)
    _set(d, w, 13, 2, 187)
    _safe_prop(layers, w, protected, 12, 4, 199, collide=True)
    _safe_prop(layers, w, protected, 14, 4, 186, collide=True)
    _safe_prop(layers, w, protected, 2, 11, 198, collide=True)
    _safe_prop(layers, w, protected, 15, 11, 198, collide=True)
    _safe_prop(layers, w, protected, 14, 8, 190, collide=True)


def _beautify_house_interior(map_id: str, map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    d = layers["ground_detail"]

    # Wall decor for every house
    _set(d, w, 4, 2, 187)
    _set(d, w, 11, 2, 188)

    if map_id.endswith("14"):  # Dona Nair — cozy kitchen & sleeping cat!
        _safe_prop(layers, w, protected, 4, 4, 186, collide=True)
        _safe_prop(layers, w, protected, 10, 4, 184, collide=True)
        _safe_prop(layers, w, protected, 15, 10, 198, collide=True)
        _safe_prop(layers, w, protected, 5, 10, 208, collide=False)
        for rx in (6, 7, 8, 9):
            if _get(d, w, rx, 9) == 0:
                _set(d, w, rx, 9, 31 if rx == 6 else (32 if rx == 9 else 30))
    elif map_id.endswith("18"):  # Seu Antônio — bookshelf, TV rack & armchair!
        _safe_prop(layers, w, protected, 3, 4, 183, collide=True)
        _safe_prop(layers, w, protected, 10, 4, 185, collide=True)
        _safe_prop(layers, w, protected, 15, 6, 190, collide=True)
        _safe_prop(layers, w, protected, 15, 10, 198, collide=True)
    elif map_id.endswith("20"):  # Camila — bright family home
        _safe_prop(layers, w, protected, 4, 4, 184, collide=True)
        _safe_prop(layers, w, protected, 10, 4, 186, collide=True)
        _safe_prop(layers, w, protected, 15, 5, 183, collide=True)
        _safe_prop(layers, w, protected, 15, 10, 198, collide=True)
        for rx in (6, 7, 8):
            if _get(d, w, rx, 9) == 0:
                _set(d, w, rx, 9, 189)
    else:  # Casa 22 — Seu Valdir — practical cozy home + crates & TV
        _safe_prop(layers, w, protected, 3, 4, 185, collide=True)
        _safe_prop(layers, w, protected, 10, 4, 186, collide=True)
        _safe_prop(layers, w, protected, 15, 5, 175, collide=True)
        _safe_prop(layers, w, protected, 15, 10, 190, collide=True)


def _beautify_yard(map_id: str, map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w, h = map_data["width"], map_data["height"]
    layers = _layers_by_name(map_data)
    g, d, p = layers["ground_base"], layers["ground_detail"], layers["props_low"]

    # 1. Replace awkward ring of front-muros (62) with proper 3/4 perimeter masonry walls!
    for y in range(h):
        for x in range(w):
            cur_p = _get(p, w, x, y)
            cur_g = _get(g, w, x, y)
            if cur_p == 62 or cur_g == 62:
                target_layer = p if cur_p == 62 else g
                if y <= 2 and x <= 2:
                    _set(target_layer, w, x, y, 172)
                elif y <= 2 and x >= w - 3:
                    _set(target_layer, w, x, y, 173)
                elif y <= 2:
                    _set(target_layer, w, x, y, 169)
                elif x <= 2:
                    _set(target_layer, w, x, y, 170)
                elif x >= w - 3:
                    _set(target_layer, w, x, y, 171)

    # 2. Organic grassy corners & warm patio walkway (avoiding abrupt isolated squares)
    for x in (3, 4, w - 5, w - 4):
        if _get(g, w, x, 3) == 4:
            _set(g, w, x, 3, 143)
    if _get(g, w, 3, 8) == 4:
        _set(g, w, 3, 8, 143)
    if _get(g, w, w - 4, 8) == 4:
        _set(g, w, w - 4, 8, 143)

    # 3. Authentic Brazilian yard props (tanque, bananeira, treliça, caixotes, flores)
    _safe_prop(layers, w, protected, 3, 3, 176, collide=True)      # tanque de lavar roupa!
    _place_bananeira(layers, w, protected, w - 4, 3)               # bananeira no canto!
    _safe_prop(layers, w, protected, 7, 3, 174, collide=True)      # treliça florida
    _safe_prop(layers, w, protected, 11, 3, 175, collide=True)     # caixotes & vasos
    _safe_prop(layers, w, protected, 3, 8, 87, collide=True)       # bougainvillea
    if map_id.endswith("14") or map_id.endswith("20"):
        _safe_prop(layers, w, protected, w - 4, 8, 197, collide=False)  # canteiro florido
    else:
        _safe_prop(layers, w, protected, w - 4, 9, 175, collide=True)
    # Cast shadow right below top yard wall
    for x in range(3, w - 3):
        if _get(d, w, x, 3) == 0 and _get(p, w, x, 2) == 169:
            _set(d, w, x, 3, 192)


def _beautify_rua_das_acacias(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    g, d, ov = layers["ground_base"], layers["ground_detail"], layers["overhead"]

    # Give EVERY building along Rua das Acácias its own authentic Brazilian architecture!
    # Kitnet do Alex (x=2..9): warm ochre stucco + laje roof + water tank + bougainvillea
    _recolor_house_facade(layers, w, 2, 9, 147, 148, roof_style="laje", arched_windows=True, add_vine_x=3, add_tank_x=8)
    # UBS (x=12..22): keep signature blue/cream UBS identity, add AC & corner bougainvillea
    _set(d, w, 13, 7, 160)
    _set(d, w, 21, 6, 159)
    # Casa 14 — Dona Nair (x=26..33): warm salmon + clay colonial roof + arched windows + bougainvillea!
    _recolor_house_facade(layers, w, 26, 33, 57, 92, roof_style="clay", arched_windows=True, add_vine_x=27)
    # Casa 18 — Seu Antônio (x=36..43): mint-green stucco + corrugated roof + rooftop tank!
    _recolor_house_facade(layers, w, 36, 43, 145, 146, roof_style="corrugated", arched_windows=False, add_ac_x=42, add_tank_x=38)
    # Casa 20 — Camila (x=46..53): sky-blue stucco + clay roof + arched windows + bougainvillea!
    _recolor_house_facade(layers, w, 46, 53, 58, 204, roof_style="clay", arched_windows=True, add_vine_x=52)
    # Casa 22 — Seu Valdir (x=55..62): warm terracotta/brick accent + laje roof + water tank!
    _recolor_house_facade(layers, w, 55, 62, 57, 92, roof_style="laje", arched_windows=False, add_ac_x=56, add_tank_x=60)

    # Convert one street tree into vibrant Ipê Roxo for unmistakable Brazilian color!
    for tx in (34, 45):
        for ty in range(4, 12):
            if 66 <= _get(ov, w, tx, ty) <= 77:
                _convert_tree_to_ipe_roxo(layers, w, tx, ty)
                break

    # Add vibrant street life along sidewalks (bikes, café table, flowerbeds, benches, banana plants!)
    _safe_prop(layers, w, protected, 10, 11, 177, collide=True)
    _safe_prop(layers, w, protected, 11, 11, 178, collide=True)
    _safe_prop(layers, w, protected, 23, 11, 197, collide=False)
    _safe_prop(layers, w, protected, 35, 11, 179, collide=True)
    _safe_prop(layers, w, protected, 44, 11, 197, collide=False)
    _safe_prop(layers, w, protected, 10, 21, 206, collide=True)
    _safe_prop(layers, w, protected, 11, 21, 207, collide=True)
    _safe_prop(layers, w, protected, 38, 21, 197, collide=False)
    _safe_prop(layers, w, protected, 49, 21, 206, collide=True)
    _safe_prop(layers, w, protected, 50, 21, 207, collide=True)
    _place_bananeira(layers, w, protected, 24, 7)
    _place_bananeira(layers, w, protected, 44, 7)

    # Lantern pillars at key wall corners (breaks monotonous flat walls!)
    for wx in (26, 33, 36, 43, 46, 53, 55, 62):
        if _get(g, w, wx, 9) == 62:
            _set(g, w, wx, 9, 205)


def _beautify_praca(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w, h = map_data["width"], map_data["height"]
    layers = _layers_by_name(map_data)
    g, d, ov = layers["ground_base"], layers["ground_detail"], layers["overhead"]

    # Central stone plaza medallion inside coreto + cobblestone border!
    for y in range(h):
        for x in range(w):
            if _get(g, w, x, y) == 118 and x in (17, 18) and y in (10, 11):
                _set(g, w, x, y, 195)

    # Terracotta striped awning & bougainvillea on Padaria do Seu Zeca facade (top-right)
    _recolor_house_facade(layers, w, 25, 34, 147, 148, roof_style="clay", arched_windows=True, add_vine_x=26)
    for ax, gid in [(27, 156), (28, 157), (29, 158)]:
        if _get(d, w, ax, 7) == 0:
            _set(d, w, ax, 7, gid)

    # Convert one plaza tree into Ipê Roxo!
    for ty in range(2, 18):
        for tx in range(2, 16):
            if 72 <= _get(ov, w, tx, ty) <= 77:
                _convert_tree_to_ipe_roxo(layers, w, tx + 1, ty)
                break
        else:
            continue
        break

    # Lush flowerbeds framing the park lawns + fruit stall + café tables + parked bike!
    for fx, fy in [(13, 6), (22, 6), (13, 15), (22, 15), (5, 14), (31, 14), (7, 5), (29, 17)]:
        _safe_prop(layers, w, protected, fx, fy, 197, collide=False)
    _safe_prop(layers, w, protected, 24, 9, 179, collide=True)
    _safe_prop(layers, w, protected, 31, 9, 177, collide=True)
    _safe_prop(layers, w, protected, 32, 9, 178, collide=True)
    _safe_prop(layers, w, protected, 4, 8, 180, collide=True)
    _safe_prop(layers, w, protected, 5, 8, 181, collide=True)


def _beautify_av_brasilinha(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    d = layers["ground_detail"]

    # Rich distinct storefronts along Av. Brasilinha!
    _recolor_house_facade(layers, w, 1, 9, 145, 146, roof_style="laje", arched_windows=False, add_tank_x=4, add_ac_x=8)
    _recolor_house_facade(layers, w, 11, 19, 58, 204, roof_style="laje", arched_windows=False, add_ac_x=17)
    _recolor_house_facade(layers, w, 21, 30, 147, 148, roof_style="clay", arched_windows=True, add_vine_x=22)
    _recolor_house_facade(layers, w, 32, 42, 56, 91, roof_style="laje", arched_windows=False, add_ac_x=34, add_tank_x=40)

    # Terracotta striped awning on Pastelaria do Bigode + glowing shop windows!
    for ax, gid in [(24, 156), (25, 157), (26, 158)]:
        if _get(d, w, ax, 7) == 0:
            _set(d, w, ax, 7, gid)
    for wx in (3, 7, 12, 16, 23, 28):
        if _get(d, w, wx, 6) == 0:
            _set(d, w, wx, 6, 154)

    # Street life: fruit stall, plastic café tables, parked bike, flowerbeds!
    _safe_prop(layers, w, protected, 2, 10, 180, collide=True)
    _safe_prop(layers, w, protected, 3, 10, 181, collide=True)
    _safe_prop(layers, w, protected, 22, 10, 179, collide=True)
    _safe_prop(layers, w, protected, 28, 10, 179, collide=True)
    _safe_prop(layers, w, protected, 33, 10, 177, collide=True)
    _safe_prop(layers, w, protected, 34, 10, 178, collide=True)
    _safe_prop(layers, w, protected, 10, 10, 197, collide=False)
    _safe_prop(layers, w, protected, 20, 10, 197, collide=False)


def _beautify_alto_da_vista(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    ov = layers["overhead"]

    # Colorful hillside Brazilian houses with varied roofs & rooftop water tanks!
    _recolor_house_facade(layers, w, 2, 11, 147, 148, roof_style="corrugated", arched_windows=True, add_vine_x=3, add_tank_x=9)
    _recolor_house_facade(layers, w, 13, 22, 57, 92, roof_style="laje", arched_windows=False, add_tank_x=15, add_ac_x=20)
    _recolor_house_facade(layers, w, 24, 33, 145, 146, roof_style="clay", arched_windows=True, add_vine_x=32)

    # Convert one hillside tree to Ipê Roxo + add banana trees & overlook benches!
    for ty in range(2, 18):
        for tx in range(2, w - 2):
            if 66 <= _get(ov, w, tx, ty) <= 77:
                _convert_tree_to_ipe_roxo(layers, w, tx + 1, ty)
                break
        else:
            continue
        break

    _place_bananeira(layers, w, protected, 12, 7)
    _place_bananeira(layers, w, protected, 23, 7)
    _safe_prop(layers, w, protected, 10, 17, 206, collide=True)
    _safe_prop(layers, w, protected, 11, 17, 207, collide=True)
    _safe_prop(layers, w, protected, 6, 13, 197, collide=False)
    _safe_prop(layers, w, protected, 29, 13, 197, collide=False)
    _safe_prop(layers, w, protected, 4, 10, 175, collide=True)


def _beautify_vila_do_corrego(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    ov = layers["overhead"]

    # Varied riverside homes
    _recolor_house_facade(layers, w, 1, 9, 147, 148, roof_style="clay", arched_windows=True, add_vine_x=2)
    _recolor_house_facade(layers, w, 30, 38, 145, 146, roof_style="corrugated", arched_windows=True, add_tank_x=36)

    # Banana trees, wooden crates, trellis & flowerbeds framing the community garden!
    _place_bananeira(layers, w, protected, 11, 5)
    _place_bananeira(layers, w, protected, 26, 5)
    _safe_prop(layers, w, protected, 11, 8, 175, collide=True)
    _safe_prop(layers, w, protected, 26, 8, 174, collide=True)
    _safe_prop(layers, w, protected, 5, 13, 197, collide=False)
    _safe_prop(layers, w, protected, 32, 13, 197, collide=False)
    _safe_prop(layers, w, protected, 34, 11, 177, collide=True)
    _safe_prop(layers, w, protected, 35, 11, 178, collide=True)

    # One Ipê Roxo near the stream
    for ty in range(10, 20):
        for tx in range(2, w - 2):
            if 72 <= _get(ov, w, tx, ty) <= 77:
                _convert_tree_to_ipe_roxo(layers, w, tx + 1, ty)
                break
        else:
            continue
        break


def _beautify_parque_das_flores(map_data: dict[str, Any], protected: set[tuple[int, int]]) -> None:
    w = map_data["width"]
    layers = _layers_by_name(map_data)
    g, d, ov = layers["ground_base"], layers["ground_detail"], layers["overhead"]

    # Apartment block detailing (AC units, vines, rooftop water tanks, lantern gate pillars!)
    for x in (6, 15, 24, 33):
        if _get(d, w, x, 5) == 0:
            _set(d, w, x, 5, 160)
    for x in (3, 18, 21, 36):
        if _get(d, w, x, 6) == 0:
            _set(d, w, x, 6, 159)
    for x in (9, 27):
        _set(ov, w, x, 2, 124)

    # Cobblestone courtyard focal walkway & lush flowerbeds!
    for y in range(10, 15):
        for x in (18, 19, 20):
            if _get(g, w, x, y) in (9, 140, 142):
                _set(g, w, x, y, 196)
    for fx, fy in [(6, 15), (14, 15), (25, 15), (33, 15), (17, 10), (22, 10)]:
        _safe_prop(layers, w, protected, fx, fy, 197, collide=False)

    # Community benches & parked bikes
    _safe_prop(layers, w, protected, 7, 13, 206, collide=True)
    _safe_prop(layers, w, protected, 8, 13, 207, collide=True)
    _safe_prop(layers, w, protected, 31, 13, 206, collide=True)
    _safe_prop(layers, w, protected, 32, 13, 207, collide=True)
    _safe_prop(layers, w, protected, 15, 10, 177, collide=True)
    _safe_prop(layers, w, protected, 16, 10, 178, collide=True)

    # Convert one courtyard tree to Ipê Roxo
    for ty in range(12, 20):
        for tx in range(2, w - 2):
            if 66 <= _get(ov, w, tx, ty) <= 77:
                _convert_tree_to_ipe_roxo(layers, w, tx + 1, ty)
                break
        else:
            continue
        break


def beautify_map(map_id: str, map_data: dict[str, Any]) -> dict[str, Any]:
    """Aplica reformulação artística completa mantendo 100% da jogabilidade e objetos."""
    is_outdoors = False
    for prop in map_data.get("properties", []):
        if prop["name"] == "isOutdoors":
            is_outdoors = bool(prop["value"])
            break

    protected = _build_protected_tiles(map_data)

    # 1. Bespoke per-map architectural & storytelling enrichment
    if map_id == "kitnet-alex":
        _beautify_kitnet(map_data, protected)
    elif map_id == "ubs-jardim-esperanca":
        _beautify_ubs(map_data, protected)
    elif map_id == "padaria-seu-zeca":
        _beautify_padaria(map_data, protected)
    elif map_id.startswith("int-house-acacias-"):
        _beautify_house_interior(map_id, map_data, protected)
    elif map_id.startswith("yard-acacias-"):
        _beautify_yard(map_id, map_data, protected)
    elif map_id == "rua-das-acacias":
        _beautify_rua_das_acacias(map_data, protected)
    elif map_id == "praca-das-mangueiras":
        _beautify_praca(map_data, protected)
    elif map_id == "av-brasilinha":
        _beautify_av_brasilinha(map_data, protected)
    elif map_id == "alto-da-vista":
        _beautify_alto_da_vista(map_data, protected)
    elif map_id == "vila-do-corrego":
        _beautify_vila_do_corrego(map_data, protected)
    elif map_id == "parque-das-flores":
        _beautify_parque_das_flores(map_data, protected)

    # 2. Universal ground texture, borders, shadows & sunlight pass
    _apply_universal_ground_polish(map_id, map_data, is_outdoors)
    return map_data
