#!/usr/bin/env python3
"""
Gera todos os 11 mapas Tiled (.tmj) da Fase 2 (Primeira Experiência Jogável):
  - kitnet-alex.tmj
  - ubs-jardim-esperanca.tmj
  - rua-das-acacias.tmj
  - int-house-acacias-14/18/20/22.tmj
  - yard-acacias-14/18/20/22.tmj
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MAPS_DIR = ROOT / "content" / "maps"


def make_grid(w: int, h: int, fill: int = 0) -> list[int]:
    return [fill] * (w * h)


def set_tile(grid: list[int], w: int, x: int, y: int, gid: int) -> None:
    if 0 <= x < w and 0 <= y < (len(grid) // w):
        grid[y * w + x] = gid


def fill_rect(grid: list[int], w: int, x0: int, y0: int, rw: int, rh: int, gid: int) -> None:
    for y in range(y0, y0 + rh):
        for x in range(x0, x0 + rw):
            set_tile(grid, w, x, y, gid)


def tiled_prop(name: str, value: str | int | float | bool) -> dict:
    if isinstance(value, bool):
        ptype = "bool"
    elif isinstance(value, int):
        ptype = "int"
    elif isinstance(value, float):
        ptype = "float"
    else:
        ptype = "string"
    return {"name": name, "type": ptype, "value": value}


def wrap_map(
    w: int,
    h: int,
    is_outdoors: bool,
    display_name: str,
    layers: dict[str, list[int]],
    objects: list[dict],
    extra_props: list[dict] | None = None,
) -> dict:
    ordered_tile_layers = [
        "ground_base",
        "ground_detail",
        "collisions",
        "props_low",
        "entities_y_sort",
        "overhead",
    ]
    tiled_layers = []
    lid = 1
    for name in ordered_tile_layers:
        tiled_layers.append(
            {
                "id": lid,
                "name": name,
                "type": "tilelayer",
                "width": w,
                "height": h,
                "visible": name != "collisions",
                "opacity": 1,
                "x": 0,
                "y": 0,
                "data": layers[name],
            }
        )
        lid += 1

    tiled_layers.append(
        {
            "id": lid,
            "name": "objects",
            "type": "objectgroup",
            "visible": True,
            "opacity": 1,
            "x": 0,
            "y": 0,
            "draworder": "topdown",
            "objects": objects,
        }
    )

    return {
        "compressionlevel": -1,
        "height": h,
        "width": w,
        "infinite": False,
        "orientation": "orthogonal",
        "renderorder": "right-down",
        "tileheight": 16,
        "tilewidth": 16,
        "type": "map",
        "tiledversion": "1.11.0",
        "version": "1.10",
        "properties": [
            tiled_prop("isOutdoors", is_outdoors),
            tiled_prop("displayName", display_name),
            *(extra_props or []),
        ],
        "tilesets": [
            {
                "firstgid": 1,
                "name": "serra-clara-tiles",
                "image": "/assets/tilesets/serra-clara-tiles.png",
                "imagewidth": 256,
                "imageheight": 256,
                "tilewidth": 16,
                "tileheight": 16,
                "tilecount": 256,
                "columns": 16,
                "margin": 0,
                "spacing": 0,
            }
        ],
        "layers": tiled_layers,
    }


def build_kitnet_map() -> dict:
    w, h = 16, 13
    ground = make_grid(w, h, 26)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if x < 2 or x > 13 or y < 4 or y > 10:
                set_tile(coll, w, x, y, 96)

    fill_rect(ground, w, 2, 1, 12, 1, 29)
    for y in range(2, 11):
        set_tile(ground, w, 1, y, 27)
        set_tile(ground, w, 14, y, 28)

    # Cozy wood floor
    fill_rect(ground, w, 2, 4, 12, 7, 109)
    for x in range(2, 14):
        set_tile(ground, w, x, 2, 17)
        set_tile(ground, w, x, 3, 110)
        set_tile(coll, w, x, 2, 96)
        set_tile(coll, w, x, 3, 96)

    # Window & corkboard
    set_tile(ground, w, 6, 2, 19)
    set_tile(ground, w, 6, 3, 20)
    set_tile(ground, w, 7, 2, 19)
    set_tile(ground, w, 7, 3, 20)
    set_tile(ground, w, 10, 2, 23)

    # Cozy rug
    set_tile(detail, w, 6, 7, 31)
    set_tile(detail, w, 7, 7, 30)
    set_tile(detail, w, 8, 7, 30)
    set_tile(detail, w, 9, 7, 32)
    # Exit doormat
    set_tile(detail, w, 7, 10, 16)
    set_tile(ground, w, 7, 11, 22)
    set_tile(coll, w, 7, 11, 0)

    # Bed (left corner)
    set_tile(props, w, 3, 4, 97)
    set_tile(props, w, 3, 5, 98)
    set_tile(coll, w, 3, 4, 96)
    set_tile(coll, w, 3, 5, 96)

    # Study desk + coffee + stove + fridge + plant
    set_tile(props, w, 9, 4, 102)
    set_tile(coll, w, 9, 4, 96)
    set_tile(props, w, 11, 4, 42)
    set_tile(coll, w, 11, 4, 96)
    set_tile(props, w, 12, 4, 99)
    set_tile(coll, w, 12, 4, 96)
    set_tile(props, w, 13, 4, 103)
    set_tile(coll, w, 13, 4, 96)
    set_tile(props, w, 2, 9, 44)
    set_tile(coll, w, 2, 9, 96)
    set_tile(props, w, 12, 9, 43)
    set_tile(coll, w, 12, 9, 96)

    objects = [
        {
            "id": 1,
            "name": "from_street",
            "type": "spawn",
            "x": 7 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_street")],
        },
        {
            "id": 2,
            "name": "exit_kitnet",
            "type": "portal",
            "x": 7 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "rua-das-acacias"),
                tiled_prop("targetSpawn", "from_kitnet"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Sair para a Rua das Acácias"),
            ],
        },
        {
            "id": 3,
            "name": "alex_bed",
            "type": "interactable",
            "x": 3 * 16,
            "y": 4 * 16,
            "width": 20,
            "height": 34,
            "properties": [
                tiled_prop("actionId", "sleep_bed"),
                tiled_prop("labelPtBr", "Dormir e encerrar o dia"),
            ],
        },
        {
            "id": 4,
            "name": "kitnet_coffee",
            "type": "interactable",
            "x": 11 * 16,
            "y": 4 * 16,
            "width": 16,
            "height": 22,
            "properties": [
                tiled_prop("actionId", "drink_coffee"),
                tiled_prop("labelPtBr", "Passar cafezinho rápido"),
            ],
        },
        {
            "id": 5,
            "name": "kitnet_desk",
            "type": "interactable",
            "x": 9 * 16,
            "y": 4 * 16,
            "width": 16,
            "height": 22,
            "properties": [
                tiled_prop("actionId", "open_study_shop"),
                tiled_prop("labelPtBr", "Faculdade & Equipamentos do Alex"),
            ],
        },
        {
            "id": 6,
            "name": "light_kitnet",
            "type": "light_source",
            "x": 8 * 16,
            "y": 6 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 120),
                tiled_prop("activeFromMin", 0),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        False,
        "Kitnet do Alex",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_ubs_map() -> dict:
    from clinic_art import PLAN
    w, h = PLAN["width"], PLAN["height"]
    objects = [
        {
            "id": 1,
            "name": "from_street",
            "type": "spawn",
            "x": 14 * 16,
            "y": 13 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_street")],
        },
        {
            "id": 2,
            "name": "exit_to_acacias",
            "type": "portal",
            "x": 14 * 16,
            "y": 15 * 16,
            "width": 32,
            "height": 24,
            "properties": [
                tiled_prop("targetMap", "rua-das-acacias"),
                tiled_prop("targetSpawn", "from_ubs"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Sair para a Rua das Acácias"),
            ],
        },
        {
            "id": 3,
            "name": "ubs_nurse_desk",
            "type": "npc_anchor",
            "x": 10 * 16 + 8,
            "y": 5 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_nurse_desk")],
        },
        {
            "id": 4,
            "name": "ubs_acs_table",
            "type": "npc_anchor",
            "x": 22 * 16 + 8,
            "y": 8 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_acs_table")],
        },
        {
            "id": 11,
            "name": "ubs_reception_desk",
            "type": "npc_anchor",
            "x": 5 * 16 + 8,
            "y": 5 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_reception_desk")],
        },
        {
            "id": 12,
            "name": "ubs_vaccine_room",
            "type": "npc_anchor",
            "x": 25 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_vaccine_room")],
        },
        {
            "id": 14,
            "name": "ubs_manager_corner",
            "type": "npc_anchor",
            "x": 13 * 16,
            "y": 6 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_manager_corner")],
        },
        {
            "id": 15,
            "name": "ubs_doctor_corner",
            "type": "npc_anchor",
            "x": 10 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "ubs_doctor_corner")],
        },
        {
            "id": 13,
            "name": "mural_rotas",
            "type": "interactable",
            "x": 18 * 16,
            "y": 3 * 16,
            "width": 32,
            "height": 24,
            "properties": [
                tiled_prop("actionId", "open_route_planner"),
                tiled_prop("labelPtBr", "Planejar Rota da Microárea no Mural"),
            ],
        },
        {
            "id": 5,
            "name": "coffee_station",
            "type": "interactable",
            "x": 24 * 16,
            "y": 4 * 16,
            "width": 16,
            "height": 24,
            "properties": [
                tiled_prop("actionId", "drink_coffee"),
                tiled_prop("labelPtBr", "Tomar café quentinho"),
            ],
        },
        {
            "id": 6,
            "name": "sunscreen_cabinet",
            "type": "interactable",
            "x": 26 * 16,
            "y": 4 * 16,
            "width": 16,
            "height": 24,
            "properties": [
                tiled_prop("actionId", "refill_and_sunscreen"),
                tiled_prop("labelPtBr", "Passar protetor e reabastecer insumos"),
            ],
        },
        {
            "id": 7,
            "name": "clay_water_filter",
            "type": "interactable",
            "x": 11 * 16,
            "y": 13 * 16,
            "width": 16,
            "height": 16,
            "properties": [
                tiled_prop("actionId", "drink_water"),
                tiled_prop("labelPtBr", "Beber água do filtro de barro"),
            ],
        },
        {
            "id": 8,
            "name": "acs_sync_table",
            "type": "interactable",
            "x": 20 * 16,
            "y": 7 * 16,
            "width": 32,
            "height": 34,
            "properties": [
                tiled_prop("actionId", "sync_tablet"),
                tiled_prop("labelPtBr", "Sincronizar Tablet e-SUS na Mesa"),
            ],
        },
        {
            "id": 9,
            "name": "light_reception",
            "type": "light_source",
            "x": 8 * 16,
            "y": 7 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#fff0a6"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 0),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 10,
            "name": "light_acs_room",
            "type": "light_source",
            "x": 21 * 16,
            "y": 8 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 125),
                tiled_prop("activeFromMin", 0),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        False,
        "UBS Jardim Esperança",
        {name: make_grid(w, h) for name in (
            "ground_base", "ground_detail", "collisions", "props_low", "entities_y_sort", "overhead"
        )},
        objects,
        [tiled_prop("restoreFallbackSpawn", "from_street")],
    )


def build_acacias_map() -> dict:
    """Rua das Acácias expandida (64x26): Kitnet do Alex + UBS + 4 Residências (14, 18, 20, 22) + Brutus!"""
    w, h = 64, 26
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if (x * 7 + y * 13) % 11 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 5 + y * 3) % 9 == 0:
                set_tile(ground, w, x, y, 3)

    # North sidewalk (y=10..12)
    fill_rect(ground, w, 0, 10, w, 2, 9)
    fill_rect(ground, w, 0, 12, w, 1, 10)

    # Asphalt street (y=13..18)
    fill_rect(ground, w, 0, 13, w, 6, 5)
    for x in range(1, w - 1, 3):
        set_tile(detail, w, x, 15, 6)
    for y in range(13, 19):
        set_tile(detail, w, 17, y, 7)
        set_tile(detail, w, 18, y, 7)
    for dx, dy in [(6, 13), (30, 13), (50, 13), (22, 18), (44, 18)]:
        set_tile(detail, w, dx, dy, 8)

    # South sidewalk (y=19..21)
    fill_rect(ground, w, 0, 19, w, 1, 11)
    fill_rect(ground, w, 0, 20, w, 2, 9)
    fill_rect(ground, w, 22, 22, 14, 3, 12)  # ceramic mini-plaza

    for x in range(w):
        set_tile(coll, w, x, 0, 96)
        if x not in (26, 27):
            set_tile(coll, w, x, h - 1, 96)
    fill_rect(ground, w, 26, 22, 2, 4, 9)  # passagem sul p/ Travessa do Ipê
    for y in range(h):
        if y < 12 or y > 19:
            set_tile(coll, w, 0, y, 96)
        if y < 11 or y > 19:
            set_tile(coll, w, w - 1, y, 96)

    # --- KITNET DO ALEX (x=2..8, y=3..9) ---
    fill_rect(ground, w, 2, 2, 7, 1, 51)
    fill_rect(ground, w, 2, 3, 7, 2, 49)
    fill_rect(ground, w, 2, 5, 7, 1, 50)
    fill_rect(ground, w, 2, 6, 7, 3, 58)
    fill_rect(ground, w, 2, 9, 7, 1, 91)
    set_tile(props, w, 3, 7, 59)
    set_tile(props, w, 7, 7, 59)
    set_tile(props, w, 5, 9, 60)  # door
    fill_rect(coll, w, 2, 4, 7, 6, 96)
    set_tile(coll, w, 5, 9, 0)

    # --- UBS JARDIM ESPERANÇA (x=11..23, y=3..9) ---
    fill_rect(coll, w, 11, 4, 13, 6, 96)
    set_tile(coll, w, 17, 9, 0)

    # Helper for Brazilian house block
    def build_house_facade(x0: int, wall_gid: int, base_gid: int, door_x: int) -> None:
        fill_rect(ground, w, x0, 2, 8, 1, 51)
        fill_rect(ground, w, x0, 3, 8, 2, 49)
        fill_rect(ground, w, x0, 5, 8, 1, 50)
        fill_rect(ground, w, x0, 6, 8, 2, wall_gid)
        fill_rect(ground, w, x0, 8, 8, 1, base_gid)
        fill_rect(ground, w, x0, 9, 8, 1, 12)
        set_tile(props, w, x0 + 1, 7, 59)
        set_tile(props, w, x0 + 6, 7, 59)
        set_tile(props, w, door_x, 8, 60)
        for mx in range(x0, x0 + 8):
            set_tile(props, w, mx, 9, 62)
            set_tile(coll, w, mx, 9, 96)
        set_tile(props, w, door_x, 9, 63)  # gate!
        set_tile(props, w, door_x + 1, 9, 64)  # mailbox!
        fill_rect(coll, w, x0, 4, 8, 5, 96)
        set_tile(coll, w, door_x, 9, 0)  # walkable gate entry!

    # Casa 14 (Dona Nair) x=26..33, door=29
    build_house_facade(26, 57, 92, 29)
    # Casa 18 (Seu Antônio) x=36..43, door=39
    build_house_facade(36, 56, 91, 39)
    # Casa 20 (Camila) x=46..53, door=49
    build_house_facade(46, 58, 91, 49)
    # Casa 22 (Seu Valdir + Brutus) x=55..62, door=58
    build_house_facade(55, 57, 92, 58)

    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(10, 10, is_ipe=True)
    place_tree(4, 22, is_ipe=False)
    place_tree(18, 22, is_ipe=False)
    place_tree(34, 22, is_ipe=False)
    place_tree(50, 22, is_ipe=True)

    # Escadaria de concreto ao norte (x=24..25, y=0..9) ligando ao Alto da Vista!
    fill_rect(ground, w, 24, 0, 2, 10, 123)
    set_tile(coll, w, 24, 0, 0)
    set_tile(coll, w, 25, 0, 0)

    # Urban clutter
    set_tile(props, w, 9, 11, 88)
    set_tile(coll, w, 9, 11, 96)
    for px_, py_ in [(15, 10), (19, 10)]:
        set_tile(props, w, px_, py_, 83)
        set_tile(coll, w, px_, py_, 96)

    for lx, ly in [(12, 11), (34, 11), (54, 11), (14, 20), (38, 20)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    for bx in (24, 30):
        set_tile(props, w, bx, 22, 80)
        set_tile(props, w, bx + 1, 22, 81)
        set_tile(coll, w, bx, 22, 96)
        set_tile(coll, w, bx + 1, 22, 96)

    for bx, by, gid in [
        (22, 10, 82), (28, 22, 82), (6, 22, 86), (7, 22, 87), (8, 22, 86),
        (42, 22, 87), (43, 22, 86), (56, 22, 86), (57, 22, 87),
    ]:
        set_tile(props, w, bx, by, gid)
        set_tile(coll, w, bx, by, 96)

    set_tile(detail, w, 31, 14, 85)

    objects = [
        {
            "id": 1,
            "name": "from_kitnet",
            "type": "spawn",
            "x": 5 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_kitnet")],
        },
        {
            "id": 2,
            "name": "from_ubs",
            "type": "spawn",
            "x": 17 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_ubs")],
        },
        {
            "id": 3,
            "name": "from_house_14",
            "type": "spawn",
            "x": 29 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_house_14")],
        },
        {
            "id": 4,
            "name": "from_house_18",
            "type": "spawn",
            "x": 39 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_house_18")],
        },
        {
            "id": 5,
            "name": "from_house_20",
            "type": "spawn",
            "x": 49 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_house_20")],
        },
        {
            "id": 6,
            "name": "from_house_22",
            "type": "spawn",
            "x": 58 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_house_22")],
        },
        {
            "id": 7,
            "name": "from_praca",
            "type": "spawn",
            "x": 61 * 16,
            "y": 14 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_praca")],
        },
        {
            "id": 8,
            "name": "from_alto",
            "type": "spawn",
            "x": 24 * 16 + 8,
            "y": 9 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_alto")],
        },
        {
            "id": 9,
            "name": "from_corrego",
            "type": "spawn",
            "x": 2 * 16,
            "y": 15 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_corrego")],
        },
        {
            "id": 43,
            "name": "from_travessa_ipe",
            "type": "spawn",
            "x": 26 * 16 + 8,
            "y": 22 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_travessa_ipe")],
        },
        {
            "id": 44,
            "name": "to_travessa_ipe",
            "type": "portal",
            "x": 26 * 16,
            "y": 24 * 16,
            "width": 32,
            "height": 24,
            "properties": [
                tiled_prop("targetMap", "travessa-do-ipe"),
                tiled_prop("targetSpawn", "from_acacias"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir ao Sul para a Travessa do Ipê"),
            ],
        },
        {
            "id": 18,
            "name": "to_corrego",
            "type": "portal",
            "x": 0,
            "y": 12 * 16,
            "width": 20,
            "height": 112,
            "properties": [
                tiled_prop("targetMap", "vila-do-corrego"),
                tiled_prop("targetSpawn", "from_acacias"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir a Oeste para a Vila do Córrego"),
            ],
        },
        {
            "id": 17,
            "name": "to_alto",
            "type": "portal",
            "x": 24 * 16,
            "y": 0,
            "width": 32,
            "height": 36,
            "properties": [
                tiled_prop("targetMap", "alto-da-vista"),
                tiled_prop("targetSpawn", "from_acacias"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Subir a Escadaria para o Alto da Vista"),
            ],
        },
        {
            "id": 16,
            "name": "to_praca",
            "type": "portal",
            "x": 62 * 16,
            "y": 11 * 16,
            "width": 24,
            "height": 128,
            "properties": [
                tiled_prop("targetMap", "praca-das-mangueiras"),
                tiled_prop("targetSpawn", "from_acacias"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir para a Praça das Mangueiras"),
            ],
        },
        # Portals
        {
            "id": 10,
            "name": "enter_kitnet",
            "type": "portal",
            "x": 5 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "kitnet-alex"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar na Kitnet do Alex"),
            ],
        },
        {
            "id": 11,
            "name": "enter_ubs",
            "type": "portal",
            "x": 17 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "ubs-jardim-esperanca"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar na UBS Jardim Esperança"),
            ],
        },
        {
            "id": 12,
            "name": "enter_house_14",
            "type": "portal",
            "x": 29 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "int-house-acacias-14"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar — Casa 14 (Dona Nair)"),
            ],
        },
        {
            "id": 13,
            "name": "enter_house_18",
            "type": "portal",
            "x": 39 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "int-house-acacias-18"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar — Casa 18 (Seu Antônio)"),
            ],
        },
        {
            "id": 14,
            "name": "enter_house_20",
            "type": "portal",
            "x": 49 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "int-house-acacias-20"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar — Casa 20 (Camila)"),
            ],
        },
        {
            "id": 15,
            "name": "enter_house_22",
            "type": "portal",
            "x": 58 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "int-house-acacias-22"),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar — Casa 22 (Seu Valdir)"),
            ],
        },
        # NPC anchors
        {
            "id": 20,
            "name": "acacias_house14_gate",
            "type": "npc_anchor",
            "x": 27 * 16,
            "y": 10 * 16 + 4,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "acacias_house14_gate")],
        },
        {
            "id": 21,
            "name": "acacias_shade_bench",
            "type": "npc_anchor",
            "x": 25 * 16,
            "y": 21 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "acacias_shade_bench")],
        },
        # Brutus Guard Dog Zone (em frente à Casa 22)
        {
            "id": 25,
            "name": "brutus_guard",
            "type": "dog_zone",
            "x": 56 * 16,
            "y": 10 * 16,
            "width": 4 * 16,
            "height": 2 * 16,
            "properties": [
                tiled_prop("dogName", "Brutus"),
                tiled_prop("labelPtBr", "Dar petisco para o Brutus"),
            ],
        },
        # Shade Zones
        {
            "id": 30,
            "name": "shade_mango_1",
            "type": "shade_zone",
            "x": 33 * 16 + 8,
            "y": 9 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 31,
            "name": "shade_mango_2",
            "type": "shade_zone",
            "x": 43 * 16,
            "y": 9 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 32,
            "name": "shade_mango_plaza",
            "type": "shade_zone",
            "x": 16 * 16,
            "y": 20 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        # Streetlamps
        {
            "id": 40,
            "name": "lamp_1",
            "type": "light_source",
            "x": 12 * 16 + 12,
            "y": 10 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 88),
                tiled_prop("activeFromMin", 1080),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 41,
            "name": "lamp_2",
            "type": "light_source",
            "x": 34 * 16 + 12,
            "y": 10 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 88),
                tiled_prop("activeFromMin", 1080),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 42,
            "name": "lamp_3",
            "type": "light_source",
            "x": 54 * 16 + 12,
            "y": 10 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 88),
                tiled_prop("activeFromMin", 1080),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Rua das Acácias — Jardim Esperança",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_house_interior(
    house_num: str,
    resident_name: str,
    anchor_id: str,
    floor_gid: int,
    yard_map_id: str,
    street_spawn: str,
    street_map_id: str = "rua-das-acacias",
    street_label: str = "Rua das Acácias",
    household_id: str | None = None,
) -> dict:
    hid = household_id or f"house-acacias-{house_num}"
    w, h = 18, 14
    ground = make_grid(w, h, 26)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if x < 2 or x > 15 or y < 4 or y > 11:
                set_tile(coll, w, x, y, 96)

    fill_rect(ground, w, 2, 1, 14, 1, 29)
    for y in range(2, 12):
        set_tile(ground, w, 1, y, 27)
        set_tile(ground, w, 16, y, 28)

    fill_rect(ground, w, 2, 4, 14, 8, floor_gid)
    for x in range(2, 16):
        set_tile(ground, w, x, 2, 17)
        set_tile(ground, w, x, 3, 110)
        set_tile(coll, w, x, 2, 96)
        set_tile(coll, w, x, 3, 96)

    # Windows & Back door to yard (x=13, y=3)
    set_tile(ground, w, 5, 2, 19)
    set_tile(ground, w, 5, 3, 20)
    set_tile(ground, w, 13, 3, 112)  # back door to yard!
    set_tile(coll, w, 13, 3, 0)

    # Rug
    set_tile(detail, w, 6, 8, 31)
    set_tile(detail, w, 7, 8, 30)
    set_tile(detail, w, 8, 8, 30)
    set_tile(detail, w, 9, 8, 32)

    # Front door exit (x=8, y=11..12)
    set_tile(detail, w, 8, 11, 16)
    set_tile(ground, w, 8, 12, 22)
    set_tile(coll, w, 8, 12, 0)

    # Home furniture
    set_tile(props, w, 3, 4, 100)
    set_tile(props, w, 4, 4, 101)
    set_tile(coll, w, 3, 4, 96)
    set_tile(coll, w, 4, 4, 96)

    set_tile(props, w, 7, 5, 38)
    set_tile(props, w, 8, 5, 39)
    set_tile(coll, w, 7, 5, 96)
    set_tile(coll, w, 8, 5, 96)

    set_tile(props, w, 10, 4, 99)
    set_tile(coll, w, 10, 4, 96)
    set_tile(props, w, 11, 4, 103)
    set_tile(coll, w, 11, 4, 96)
    set_tile(props, w, 13, 8, 122)  # Mesa de prontuário e remédios (Detetive do e-SUS!)
    set_tile(coll, w, 13, 8, 96)
    set_tile(props, w, 3, 10, 43)  # filtro de barro!
    set_tile(coll, w, 3, 10, 96)
    set_tile(props, w, 15, 10, 44)
    set_tile(coll, w, 15, 10, 96)

    objects = [
        {
            "id": 1,
            "name": "from_street",
            "type": "spawn",
            "x": 8 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_street")],
        },
        {
            "id": 2,
            "name": "from_yard",
            "type": "spawn",
            "x": 13 * 16,
            "y": 5 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_yard")],
        },
        {
            "id": 3,
            "name": "exit_to_street",
            "type": "portal",
            "x": 8 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", street_map_id),
                tiled_prop("targetSpawn", street_spawn),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", f"Voltar para a {street_label}"),
            ],
        },
        {
            "id": 4,
            "name": "enter_yard",
            "type": "portal",
            "x": 13 * 16,
            "y": 3 * 16,
            "width": 16,
            "height": 22,
            "properties": [
                tiled_prop("targetMap", yard_map_id),
                tiled_prop("targetSpawn", "from_house"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Vistoriar o Quintal (Caça ao Foco)"),
            ],
        },
        {
            "id": 5,
            "name": anchor_id,
            "type": "npc_anchor",
            "x": 7 * 16 + 8,
            "y": 6 * 16 + 4,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", anchor_id)],
        },
        {
            "id": 6,
            "name": "house_water",
            "type": "interactable",
            "x": 3 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [
                tiled_prop("actionId", "drink_water"),
                tiled_prop("labelPtBr", "Aceitar um copo d'água"),
            ],
        },
        {
            "id": 8,
            "name": "house_chart_clue",
            "type": "interactable",
            "x": 13 * 16,
            "y": 8 * 16,
            "width": 16,
            "height": 16,
            "properties": [
                tiled_prop("actionId", f"audit_chart:{hid}"),
                tiled_prop("labelPtBr", f"Conferir Prontuário — Casa {house_num} (Detetive e-SUS)"),
            ],
        },
        {
            "id": 7,
            "name": "light_home",
            "type": "light_source",
            "x": 8 * 16,
            "y": 7 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 120),
                tiled_prop("activeFromMin", 0),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        False,
        f"Casa {house_num} — {resident_name}",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_yard_map(
    house_num: str,
    resident_name: str,
    interior_map_id: str,
    ground_gid: int,
    spots: list[tuple[str, int, int, int]],
) -> dict:
    w, h = 18, 14
    ground = make_grid(w, h, ground_gid)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    # Outer brick boundary walls (muros de quintal)
    for x in range(w):
        set_tile(props, w, x, 1, 62)
        set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, 1, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        if y < 12 or y > 19:
            set_tile(coll, w, 0, y, 96)
        if y < 11 or y > 19:
            set_tile(coll, w, w - 1, y, 96)
        set_tile(props, w, 0, y, 62)
        set_tile(props, w, w - 1, y, 62)

    # Ceramic porch strip along bottom
    fill_rect(ground, w, 2, 10, 14, 2, 12)
    # Varal brasileiro
    set_tile(overhead, w, 4, 4, 108)
    set_tile(overhead, w, 5, 4, 108)
    # Bushes
    set_tile(props, w, 2, 3, 86)
    set_tile(props, w, 15, 3, 87)
    set_tile(coll, w, 2, 3, 96)
    set_tile(coll, w, 15, 3, 96)

    # Back door portal along bottom center (x=8, y=12)
    set_tile(props, w, 8, 12, 60)
    set_tile(coll, w, 8, 12, 0)

    objects: list[dict] = [
        {
            "id": 1,
            "name": "from_house",
            "type": "spawn",
            "x": 8 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_house")],
        },
        {
            "id": 2,
            "name": "back_to_house",
            "type": "portal",
            "x": 8 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 22,
            "properties": [
                tiled_prop("targetMap", interior_map_id),
                tiled_prop("targetSpawn", "from_yard"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", f"Voltar para dentro da Casa {house_num}"),
            ],
        },
    ]

    oid = 10
    for slot_id, sx, sy, prop_gid in spots:
        set_tile(props, w, sx, sy, prop_gid)
        set_tile(coll, w, sx, sy, 96)
        objects.append(
            {
                "id": oid,
                "name": slot_id,
                "type": "breeding_spot",
                "x": sx * 16,
                "y": sy * 16,
                "width": 16,
                "height": 16,
                "properties": [tiled_prop("slotId", slot_id)],
            }
        )
        oid += 1

    return wrap_map(
        w,
        h,
        True,
        f"Quintal da Casa {house_num} — {resident_name}",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_praca_map() -> dict:
    """Praça das Mangueiras (36x22): Coreto, dominó, bebedouro, mangueiras, postes noturnos e Padaria do Seu Zeca."""
    w, h = 36, 22
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if (x * 7 + y * 11) % 9 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 3 + y * 5) % 10 == 0:
                set_tile(ground, w, x, y, 3)

    # Borders
    for x in range(w):
        set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        if y < 10 or y > 13:
            set_tile(coll, w, w - 1, y, 96)
        if y < 9 or y > 14:
            set_tile(coll, w, 0, y, 96)

    # Walkways (cruz de pedra portuguesa + contorno da praça + saída sul p/ Av. Brasilinha + leste p/ Rua São Bento)
    fill_rect(ground, w, 0, 10, w, 4, 9)
    fill_rect(ground, w, 15, 7, 6, 15, 9)
    for sx in range(16, 20):
        set_tile(coll, w, sx, h - 1, 0)
    # Central Coreto (Gazebo) platform (x=15..20, y=10..13)
    fill_rect(ground, w, 15, 10, 6, 4, 118)
    for cx, cy in [(15, 10), (20, 10), (15, 13), (20, 13)]:
        set_tile(props, w, cx, cy, 119)
        set_tile(coll, w, cx, cy, 96)

    # Padaria do Seu Zeca facade (top-right: x=24..33, y=2..8)
    fill_rect(ground, w, 24, 2, 10, 1, 51)
    fill_rect(ground, w, 24, 3, 10, 2, 49)
    fill_rect(ground, w, 24, 5, 10, 1, 50)
    fill_rect(ground, w, 24, 6, 10, 2, 57)
    fill_rect(ground, w, 24, 8, 10, 1, 92)
    set_tile(props, w, 28, 4, 120)  # Placa PADARIA
    set_tile(props, w, 29, 4, 120)
    set_tile(props, w, 26, 7, 59)
    set_tile(props, w, 31, 7, 59)
    set_tile(props, w, 28, 8, 60)  # Porta da Padaria
    fill_rect(ground, w, 24, 9, 10, 1, 9)
    fill_rect(coll, w, 24, 4, 10, 5, 96)
    set_tile(coll, w, 28, 8, 0)

    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(6, 7, is_ipe=False)
    place_tree(13, 7, is_ipe=True)
    place_tree(7, 17, is_ipe=True)
    place_tree(25, 17, is_ipe=False)
    place_tree(32, 17, is_ipe=False)

    # Concrete Domino Tables + Benches + Drinking Fountain
    for dx, dy in [(9, 8), (11, 16)]:
        set_tile(props, w, dx, dy, 116)
        set_tile(coll, w, dx, dy, 96)

    for bx, by in [(5, 14), (17, 15), (27, 14)]:
        set_tile(props, w, bx, by, 80)
        set_tile(props, w, bx + 1, by, 81)
        set_tile(coll, w, bx, by, 96)
        set_tile(coll, w, bx + 1, by, 96)

    set_tile(props, w, 14, 15, 117)  # Bebedouro!
    set_tile(coll, w, 14, 15, 96)

    # Warm night streetlamps across the plaza!
    for lx, ly in [(8, 10), (22, 10), (14, 18), (29, 10)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    # Flowering bushes & trash bins
    for bx, by, gid in [(3, 7, 87), (4, 7, 86), (22, 6, 87), (22, 18, 86), (11, 10, 82), (25, 10, 82)]:
        set_tile(props, w, bx, by, gid)
        set_tile(coll, w, bx, by, 96)

    objects = [
        {
            "id": 1,
            "name": "from_acacias",
            "type": "spawn",
            "x": 2 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_acacias")],
        },
        {
            "id": 2,
            "name": "from_padaria",
            "type": "spawn",
            "x": 28 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_padaria")],
        },
        {
            "id": 25,
            "name": "from_brasilinha",
            "type": "spawn",
            "x": 17 * 16 + 8,
            "y": 19 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_brasilinha")],
        },
        {
            "id": 26,
            "name": "to_brasilinha",
            "type": "portal",
            "x": 16 * 16,
            "y": 20 * 16 + 8,
            "width": 64,
            "height": 24,
            "properties": [
                tiled_prop("targetMap", "av-brasilinha"),
                tiled_prop("targetSpawn", "from_praca"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir ao Sul para a Av. Brasilinha"),
            ],
        },
        {
            "id": 27,
            "name": "from_sao_bento",
            "type": "spawn",
            "x": 33 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_sao_bento")],
        },
        {
            "id": 28,
            "name": "to_sao_bento",
            "type": "portal",
            "x": 34 * 16 + 12,
            "y": 10 * 16,
            "width": 20,
            "height": 64,
            "properties": [
                tiled_prop("targetMap", "rua-sao-bento"),
                tiled_prop("targetSpawn", "from_praca"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir a Leste para a Rua São Bento"),
            ],
        },
        {
            "id": 3,
            "name": "back_to_acacias",
            "type": "portal",
            "x": 0,
            "y": 10 * 16,
            "width": 20,
            "height": 64,
            "properties": [
                tiled_prop("targetMap", "rua-das-acacias"),
                tiled_prop("targetSpawn", "from_praca"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Voltar para a Rua das Acácias"),
            ],
        },
        {
            "id": 4,
            "name": "enter_padaria",
            "type": "portal",
            "x": 28 * 16,
            "y": 8 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "padaria-seu-zeca"),
                tiled_prop("targetSpawn", "from_praca"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Entrar na Padaria do Seu Zeca"),
            ],
        },
        {
            "id": 5,
            "name": "praca_domino_table",
            "type": "npc_anchor",
            "x": 10 * 16,
            "y": 8 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "praca_domino_table")],
        },
        {
            "id": 6,
            "name": "praca_coreto_bench",
            "type": "npc_anchor",
            "x": 17 * 16 + 8,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "praca_coreto_bench")],
        },
        {
            "id": 7,
            "name": "praca_fountain",
            "type": "interactable",
            "x": 14 * 16,
            "y": 15 * 16,
            "width": 16,
            "height": 16,
            "properties": [
                tiled_prop("actionId", "drink_water"),
                tiled_prop("labelPtBr", "Beber água no bebedouro da Praça"),
            ],
        },
        {
            "id": 8,
            "name": "praca_coreto_campaign",
            "type": "interactable",
            "x": 17 * 16,
            "y": 12 * 16,
            "width": 32,
            "height": 24,
            "properties": [
                tiled_prop("actionId", "start_plaza_rhythm"),
                tiled_prop("labelPtBr", "Iniciar Ação Coletiva (Ritmo da Praça)"),
            ],
        },
        {
            "id": 10,
            "name": "shade_mango_nw",
            "type": "shade_zone",
            "x": 4 * 16,
            "y": 6 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 11,
            "name": "shade_mango_se",
            "type": "shade_zone",
            "x": 23 * 16,
            "y": 16 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        # Night warm streetlamp halos (active dusk/night 17:30+)
        {
            "id": 20,
            "name": "plaza_lamp_1",
            "type": "light_source",
            "x": 8 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 105),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 21,
            "name": "plaza_lamp_2",
            "type": "light_source",
            "x": 22 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 105),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 22,
            "name": "plaza_lamp_3",
            "type": "light_source",
            "x": 14 * 16 + 10,
            "y": 17 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 23,
            "name": "plaza_coreto_glow",
            "type": "light_source",
            "x": 18 * 16,
            "y": 12 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#fff0a6"),
                tiled_prop("radiusPx", 95),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 24,
            "name": "padaria_window_glow",
            "type": "light_source",
            "x": 29 * 16,
            "y": 8 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#f2a638"),
                tiled_prop("radiusPx", 90),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Praça das Mangueiras",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_padaria_map() -> dict:
    """Padaria do Seu Zeca (18x14): Balcão de pães/pão de queijo, café, mesas redondas e Seu Zeca."""
    w, h = 18, 14
    ground = make_grid(w, h, 26)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if x < 2 or x > 15 or y < 4 or y > 11:
                set_tile(coll, w, x, y, 96)

    fill_rect(ground, w, 2, 1, 14, 1, 29)
    for y in range(2, 12):
        set_tile(ground, w, 1, y, 27)
        set_tile(ground, w, 16, y, 28)

    for y in range(4, 12):
        for x in range(2, 16):
            set_tile(ground, w, x, y, 13 if (x + y) % 2 == 0 else 12)

    for x in range(2, 16):
        set_tile(ground, w, x, 2, 17)
        set_tile(ground, w, x, 3, 110)
        set_tile(coll, w, x, 2, 96)
        set_tile(coll, w, x, 3, 96)

    set_tile(ground, w, 4, 2, 19)
    set_tile(ground, w, 4, 3, 20)
    set_tile(ground, w, 12, 2, 23)  # mural de recados do bairro!

    set_tile(detail, w, 8, 11, 16)
    set_tile(ground, w, 8, 12, 22)
    set_tile(coll, w, 8, 12, 0)

    # Bakery glass counter
    set_tile(props, w, 5, 6, 114)
    set_tile(props, w, 6, 6, 115)
    set_tile(props, w, 7, 6, 114)
    set_tile(props, w, 8, 6, 115)
    set_tile(props, w, 9, 6, 42)  # Coffee machine!
    for x in range(5, 10):
        set_tile(coll, w, x, 6, 96)

    # Cafe tables & plants
    for tx, ty in [(4, 9), (12, 9), (13, 6)]:
        set_tile(props, w, tx, ty, 121)
        set_tile(coll, w, tx, ty, 96)
    set_tile(props, w, 2, 4, 44)
    set_tile(props, w, 15, 4, 44)
    set_tile(coll, w, 2, 4, 96)
    set_tile(coll, w, 15, 4, 96)

    objects = [
        {
            "id": 1,
            "name": "from_praca",
            "type": "spawn",
            "x": 8 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_praca")],
        },
        {
            "id": 2,
            "name": "exit_padaria",
            "type": "portal",
            "x": 8 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", "praca-das-mangueiras"),
                tiled_prop("targetSpawn", "from_padaria"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", "Sair para a Praça das Mangueiras"),
            ],
        },
        {
            "id": 3,
            "name": "padaria_counter",
            "type": "npc_anchor",
            "x": 7 * 16,
            "y": 5 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "padaria_counter")],
        },
        {
            "id": 4,
            "name": "padaria_table",
            "type": "npc_anchor",
            "x": 3 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "padaria_table")],
        },
        {
            "id": 5,
            "name": "buy_pao_queijo",
            "type": "interactable",
            "x": 5 * 16,
            "y": 6 * 16,
            "width": 32,
            "height": 20,
            "properties": [
                tiled_prop("actionId", "buy_pao_queijo"),
                tiled_prop("labelPtBr", "Comprar Pão de Queijo + Pingado (R$ 12)"),
            ],
        },
        {
            "id": 6,
            "name": "buy_marmita",
            "type": "interactable",
            "x": 8 * 16,
            "y": 6 * 16,
            "width": 32,
            "height": 20,
            "properties": [
                tiled_prop("actionId", "buy_marmita"),
                tiled_prop("labelPtBr", "Comprar Marmita Caseira (R$ 18)"),
            ],
        },
        {
            "id": 7,
            "name": "light_padaria",
            "type": "light_source",
            "x": 8 * 16,
            "y": 7 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 130),
                tiled_prop("activeFromMin", 0),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        False,
        "Padaria do Seu Zeca",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_alto_da_vista_map() -> dict:
    """Alto da Vista (36x22): Ladeira, escadarias de concreto, caixas d'água, Mirante, Jéssica e Dona Neide."""
    w, h = 36, 22
    ground = make_grid(w, h, 1)  # Encosta verdejante com detalhes orgânicos
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    # Vegetação tropical na encosta (sem quadradinhos isolados)
    for y in range(h):
        for x in range(w):
            if (x * 7 + y * 11) % 9 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 3 + y * 5) % 8 == 0:
                set_tile(ground, w, x, y, 3)

    # Faixa de terra batida suave rente ao muro de arrimo
    fill_rect(ground, w, 1, 13, 34, 2, 4)

    # Borders
    for x in range(w):
        set_tile(coll, w, x, 0, 96)
        if x < 16 or x > 19:
            set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        set_tile(coll, w, 0, y, 96)
        set_tile(coll, w, w - 1, y, 96)

    # Patamar superior (y=8..10) e patamar inferior (y=15..19) em pedra/concreto
    fill_rect(ground, w, 2, 8, 32, 3, 9)
    fill_rect(ground, w, 2, 15, 32, 5, 9)
    # Piso de caquinho no Mirante (sudeste: x=22..32, y=15..18)
    fill_rect(ground, w, 22, 15, 11, 4, 12)
    # Acesso sul à escadaria de descida (x=16..19, y=19..21)
    fill_rect(ground, w, 16, 19, 4, 3, 123)

    # Muro de arrimo intermediário (y=11..14) exceto nas 3 escadarias!
    for x in range(2, 34):
        if x in (5, 6, 17, 18, 29, 30):
            fill_rect(ground, w, x, 11, 1, 4, 123)
        else:
            set_tile(props, w, x, 12, 62)
            set_tile(coll, w, x, 12, 96)

    # Casas de encosta (3 fachadas coloridas com caixas d'água no telhado!)
    def hillside_house(x0: int, wall_gid: int, base_gid: int) -> None:
        fill_rect(ground, w, x0, 1, 8, 1, 51)
        fill_rect(ground, w, x0, 2, 8, 2, 49)
        fill_rect(ground, w, x0, 4, 8, 1, 50)
        fill_rect(ground, w, x0, 5, 8, 2, wall_gid)
        fill_rect(ground, w, x0, 7, 8, 1, base_gid)
        set_tile(props, w, x0 + 1, 6, 59)
        set_tile(props, w, x0 + 6, 6, 59)
        set_tile(props, w, x0 + 3, 7, 60)
        set_tile(overhead, w, x0 + 6, 3, 124)  # Caixa d'água azul visível no telhado!
        fill_rect(coll, w, x0, 3, 8, 5, 96)

    hillside_house(3, 58, 91)    # Casa azul
    hillside_house(13, 57, 92)   # Casa da Jéssica (terracota)
    hillside_house(24, 56, 91)   # Casa da Dona Neide (creme)

    # Varais ancorados entre as fachadas & arbustos floridos
    set_tile(overhead, w, 11, 6, 108)
    set_tile(overhead, w, 12, 6, 108)
    set_tile(overhead, w, 22, 6, 108)
    set_tile(overhead, w, 23, 6, 108)
    for bx, by, gid in [(2, 13, 87), (10, 13, 86), (21, 13, 87), (33, 13, 87), (14, 18, 86)]:
        set_tile(props, w, bx, by, gid)
        set_tile(coll, w, bx, by, 96)

    # Guarda-corpo do Mirante (y=19, x=22..32) + Bancos de madeira
    for gx in range(22, 33):
        set_tile(props, w, gx, 19, 126)
        set_tile(coll, w, gx, 19, 96)
    for bx in (24, 29):
        set_tile(props, w, bx, 17, 80)
        set_tile(props, w, bx + 1, 17, 81)
        set_tile(coll, w, bx, 17, 96)
        set_tile(coll, w, bx + 1, 17, 96)

    # Árvores (Ipê Amarelo no Mirante + Mangueira na esquerda)
    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(4, 18, is_ipe=False)
    place_tree(11, 17, is_ipe=True)
    place_tree(33, 17, is_ipe=True)

    # Postes de luz quente
    for lx, ly in [(8, 10), (20, 10), (14, 16), (27, 15)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    objects = [
        {
            "id": 1,
            "name": "from_acacias",
            "type": "spawn",
            "x": 17 * 16 + 8,
            "y": 19 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_acacias")],
        },
        {
            "id": 2,
            "name": "back_to_acacias",
            "type": "portal",
            "x": 16 * 16,
            "y": 20 * 16 + 8,
            "width": 64,
            "height": 24,
            "properties": [
                tiled_prop("targetMap", "rua-das-acacias"),
                tiled_prop("targetSpawn", "from_alto"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Descer a Escadaria para a Rua das Acácias"),
            ],
        },
        {
            "id": 3,
            "name": "alto_jessica_porch",
            "type": "npc_anchor",
            "x": 16 * 16,
            "y": 8 * 16 + 8,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "alto_jessica_porch")],
        },
        {
            "id": 4,
            "name": "alto_neide_door",
            "type": "npc_anchor",
            "x": 27 * 16,
            "y": 8 * 16 + 8,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "alto_neide_door")],
        },
        {
            "id": 5,
            "name": "mirante_rest",
            "type": "interactable",
            "x": 24 * 16,
            "y": 17 * 16,
            "width": 48,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "mirante_rest"),
                tiled_prop("labelPtBr", "Respirar no Mirante do Alto da Vista"),
            ],
        },
        {
            "id": 10,
            "name": "shade_alto_west",
            "type": "shade_zone",
            "x": 2 * 16,
            "y": 16 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 11,
            "name": "shade_mirante_ipe",
            "type": "shade_zone",
            "x": 30 * 16,
            "y": 15 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 20,
            "name": "alto_lamp_1",
            "type": "light_source",
            "x": 8 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 95),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 21,
            "name": "alto_lamp_2",
            "type": "light_source",
            "x": 20 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 95),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 22,
            "name": "alto_lamp_mirante",
            "type": "light_source",
            "x": 27 * 16 + 10,
            "y": 15 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#fff0a6"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Alto da Vista — Ladeira & Mirante",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
        extra_props=[tiled_prop("staminaSlopeFactor", 1.35)],
    )


def build_av_brasilinha_map() -> dict:
    """Av. Brasilinha (44x22): Mercadinho São Jorge, Farmácia Popular, Pastelaria do Bigode e Faculdade Noturna."""
    w, h = 44, 22
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    # Calçadão comercial norte (y=9..11) + Acesso norte à Praça (x=20..22, y=0..8)
    fill_rect(ground, w, 0, 9, w, 2, 9)
    fill_rect(ground, w, 0, 11, w, 1, 10)
    fill_rect(ground, w, 20, 0, 3, 9, 9)

    # Avenida asfaltada larga (y=12..17)
    fill_rect(ground, w, 0, 12, w, 6, 5)
    for x in range(1, w - 1, 3):
        set_tile(detail, w, x, 14, 6)
    for y in range(12, 18):
        set_tile(detail, w, 11, y, 7)
        set_tile(detail, w, 21, y, 7)
        set_tile(detail, w, 32, y, 7)
    for dx, dy in [(5, 12), (26, 12), (38, 12), (16, 17), (35, 17)]:
        set_tile(detail, w, dx, dy, 8)

    # Calçada sul & canteiro (y=18..21)
    fill_rect(ground, w, 0, 18, w, 1, 11)
    fill_rect(ground, w, 0, 19, w, 2, 9)

    # Bordas
    for x in range(w):
        if x < 20 or x > 22:
            set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        set_tile(coll, w, 0, y, 96)
        if y < 11 or y > 18:
            set_tile(coll, w, w - 1, y, 96)

    # 1. Mercadinho São Jorge (x=2..10, y=2..8)
    fill_rect(ground, w, 2, 2, 9, 1, 51)
    fill_rect(ground, w, 2, 3, 9, 2, 49)
    fill_rect(ground, w, 2, 5, 9, 1, 50)
    fill_rect(ground, w, 2, 6, 9, 2, 56)
    fill_rect(ground, w, 2, 8, 9, 1, 91)
    set_tile(props, w, 5, 4, 125)
    set_tile(props, w, 6, 4, 125)
    set_tile(props, w, 7, 4, 125)
    set_tile(props, w, 3, 7, 59)
    set_tile(props, w, 9, 7, 59)
    set_tile(props, w, 6, 8, 60)
    fill_rect(coll, w, 2, 4, 9, 5, 96)

    # 2. Farmácia Popular (x=12..19, y=2..8)
    fill_rect(ground, w, 12, 2, 8, 2, 52)
    fill_rect(ground, w, 12, 4, 8, 4, 58)
    fill_rect(ground, w, 12, 8, 8, 1, 91)
    set_tile(props, w, 15, 3, 53)
    set_tile(props, w, 16, 3, 54)
    set_tile(props, w, 17, 3, 55)
    set_tile(props, w, 13, 6, 59)
    set_tile(props, w, 18, 6, 59)
    set_tile(props, w, 15, 8, 61)
    set_tile(overhead, w, 14, 7, 93)
    set_tile(overhead, w, 15, 7, 94)
    set_tile(overhead, w, 16, 7, 95)
    fill_rect(coll, w, 12, 4, 8, 5, 96)

    # 3. Pastelaria do Bigode (x=23..30, y=2..8)
    fill_rect(ground, w, 23, 2, 8, 1, 51)
    fill_rect(ground, w, 23, 3, 8, 2, 49)
    fill_rect(ground, w, 23, 5, 8, 1, 50)
    fill_rect(ground, w, 23, 6, 8, 2, 57)
    fill_rect(ground, w, 23, 8, 8, 1, 92)
    set_tile(props, w, 26, 6, 120)
    set_tile(props, w, 27, 6, 125)
    set_tile(props, w, 24, 7, 59)
    set_tile(props, w, 29, 7, 59)
    set_tile(props, w, 26, 8, 60)
    fill_rect(coll, w, 23, 4, 8, 5, 96)

    # 4. Faculdade Noturna — Campus Serra Clara (x=33..41, y=2..8)
    fill_rect(ground, w, 33, 2, 9, 2, 52)
    fill_rect(ground, w, 33, 4, 9, 4, 56)
    fill_rect(ground, w, 33, 8, 9, 1, 91)
    set_tile(props, w, 36, 5, 127)
    set_tile(props, w, 37, 5, 127)
    set_tile(props, w, 38, 5, 127)
    for wx in (34, 35, 39, 40):
        set_tile(props, w, wx, 6, 59)
    set_tile(props, w, 37, 8, 61)
    fill_rect(coll, w, 33, 4, 9, 5, 96)

    # Árvores, bancos, lixeiras e postes da avenida
    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(6, 20, is_ipe=True)
    place_tree(18, 20, is_ipe=False)
    place_tree(30, 20, is_ipe=True)
    place_tree(40, 20, is_ipe=False)

    for bx in (12, 24, 34):
        set_tile(props, w, bx, 20, 80)
        set_tile(props, w, bx + 1, 20, 81)
        set_tile(coll, w, bx, 20, 96)
        set_tile(coll, w, bx + 1, 20, 96)

    for lx, ly in [(10, 10), (19, 10), (31, 10), (42, 10), (9, 19), (27, 19)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    for px_, py_, gid in [(4, 9, 83), (8, 9, 82), (24, 9, 83), (29, 9, 82), (35, 9, 83), (39, 9, 83)]:
        set_tile(props, w, px_, py_, gid)
        set_tile(coll, w, px_, py_, 96)

    objects = [
        {
            "id": 1,
            "name": "from_praca",
            "type": "spawn",
            "x": 21 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_praca")],
        },
        {
            "id": 2,
            "name": "back_to_praca",
            "type": "portal",
            "x": 20 * 16,
            "y": 0,
            "width": 48,
            "height": 32,
            "properties": [
                tiled_prop("targetMap", "praca-das-mangueiras"),
                tiled_prop("targetSpawn", "from_brasilinha"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Voltar ao Norte para a Praça das Mangueiras"),
            ],
        },
        {
            "id": 25,
            "name": "from_parque",
            "type": "spawn",
            "x": 41 * 16,
            "y": 14 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_parque")],
        },
        {
            "id": 26,
            "name": "to_parque",
            "type": "portal",
            "x": 42 * 16 + 8,
            "y": 11 * 16,
            "width": 24,
            "height": 112,
            "properties": [
                tiled_prop("targetMap", "parque-das-flores"),
                tiled_prop("targetSpawn", "from_brasilinha"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Seguir a Leste para o Parque das Flores"),
            ],
        },
        {
            "id": 3,
            "name": "av_faculdade_gate",
            "type": "npc_anchor",
            "x": 36 * 16,
            "y": 10 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "av_faculdade_gate")],
        },
        {
            "id": 4,
            "name": "mercadinho_snack",
            "type": "interactable",
            "x": 5 * 16,
            "y": 8 * 16,
            "width": 48,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "mercadinho_snack"),
                tiled_prop("labelPtBr", "Mercadinho São Jorge — Lanche & Água (R$ 10)"),
            ],
        },
        {
            "id": 5,
            "name": "farmacia_sunscreen",
            "type": "interactable",
            "x": 14 * 16,
            "y": 8 * 16,
            "width": 48,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "farmacia_sunscreen"),
                tiled_prop("labelPtBr", "Farmácia Popular — Protetor FPS 50 & Insumos (R$ 14)"),
            ],
        },
        {
            "id": 6,
            "name": "pastel_bigode",
            "type": "interactable",
            "x": 25 * 16,
            "y": 8 * 16,
            "width": 48,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "pastel_bigode"),
                tiled_prop("labelPtBr", "Pastelaria do Bigode — Pastel + Caldo de Cana (R$ 14)"),
            ],
        },
        {
            "id": 7,
            "name": "faculdade_aula",
            "type": "interactable",
            "x": 36 * 16,
            "y": 8 * 16,
            "width": 48,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "faculdade_aula"),
                tiled_prop("labelPtBr", "Assistir Aula Noturna no Campus Serra Clara"),
            ],
        },
        {
            "id": 10,
            "name": "shade_av_west",
            "type": "shade_zone",
            "x": 4 * 16,
            "y": 18 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 11,
            "name": "shade_av_east",
            "type": "shade_zone",
            "x": 28 * 16,
            "y": 18 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        # Iluminação noturna vibrante da Avenida Comercial & Campus!
        {
            "id": 20,
            "name": "av_lamp_1",
            "type": "light_source",
            "x": 10 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 21,
            "name": "av_lamp_2",
            "type": "light_source",
            "x": 19 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 22,
            "name": "av_lamp_3",
            "type": "light_source",
            "x": 31 * 16 + 10,
            "y": 9 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#f2a638"),
                tiled_prop("radiusPx", 115),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 23,
            "name": "av_campus_glow",
            "type": "light_source",
            "x": 37 * 16,
            "y": 8 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#fff0a6"),
                tiled_prop("radiusPx", 125),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 24,
            "name": "av_pastel_glow",
            "type": "light_source",
            "x": 27 * 16,
            "y": 8 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 105),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Avenida Brasilinha — Comércio & Campus",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_vila_do_corrego_map() -> dict:
    """Vila do Córrego & Horta Comunitária (40x22): Córrego canalizado, pontes de madeira e Horta 3 estágios."""
    w, h = 40, 22
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if (x * 7 + y * 11) % 9 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 3 + y * 5) % 8 == 0:
                set_tile(ground, w, x, y, 3)

    # Bordas (abertura a leste para Rua das Acácias em y=9..13)
    for x in range(w):
        set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        set_tile(coll, w, 0, y, 96)
        if y < 9 or y > 13:
            set_tile(coll, w, w - 1, y, 96)

    # Rua de terra/calçada ligando a entrada leste à Horta e às pontes (y=9..12)
    fill_rect(ground, w, 2, 9, w - 2, 4, 9)
    fill_rect(ground, w, 9, 13, 4, 8, 9)
    fill_rect(ground, w, 27, 13, 4, 8, 9)

    # Córrego Canalizado (y=15..17) com margens de concreto (y=14 e y=18) e 2 pontes de madeira!
    fill_rect(ground, w, 1, 14, w - 2, 1, 136)
    fill_rect(ground, w, 1, 15, w - 2, 3, 128)
    fill_rect(ground, w, 1, 18, w - 2, 1, 136)
    for x in range(1, w - 1):
        if x in (10, 11, 12, 27, 28, 29):
            fill_rect(ground, w, x, 14, 1, 5, 129)
        else:
            fill_rect(coll, w, x, 14, 1, 5, 96)

    # Área da Horta Comunitária (x=13..24, y=3..7) — começa no Estágio 0 (terreno baldio), evoluída em tempo real!
    fill_rect(ground, w, 12, 2, 14, 7, 4)
    fill_rect(ground, w, 13, 3, 12, 5, 130)
    # Mureta ao redor da horta com abertura central (x=18..19, y=8)
    for x in range(12, 26):
        set_tile(props, w, x, 2, 62)
        set_tile(coll, w, x, 2, 96)
        if x not in (18, 19):
            set_tile(props, w, x, 8, 62)
            set_tile(coll, w, x, 8, 96)
    for y in range(3, 8):
        set_tile(props, w, 12, y, 62)
        set_tile(coll, w, 12, y, 96)
        set_tile(props, w, 25, y, 62)
        set_tile(coll, w, 25, y, 96)

    # Casinhas ribeirinhas na esquerda (x=2..9) e direita (x=28..36)
    def build_cottage(x0: int, wall_gid: int, base_gid: int) -> None:
        fill_rect(ground, w, x0, 1, 8, 1, 51)
        fill_rect(ground, w, x0, 2, 8, 2, 49)
        fill_rect(ground, w, x0, 4, 8, 1, 50)
        fill_rect(ground, w, x0, 5, 8, 2, wall_gid)
        fill_rect(ground, w, x0, 7, 8, 1, base_gid)
        set_tile(props, w, x0 + 1, 6, 59)
        set_tile(props, w, x0 + 6, 6, 59)
        set_tile(props, w, x0 + 3, 7, 60)
        fill_rect(coll, w, x0, 3, 8, 5, 96)

    build_cottage(2, 57, 92)
    build_cottage(29, 58, 91)

    # Árvores, bancos ribeirinhos, bebedouro e postes
    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(5, 13, is_ipe=False)
    place_tree(19, 13, is_ipe=True)
    place_tree(35, 13, is_ipe=False)
    place_tree(16, 20, is_ipe=False)
    place_tree(24, 20, is_ipe=True)

    for bx in (18, 32):
        set_tile(props, w, bx, 20, 80)
        set_tile(props, w, bx + 1, 20, 81)
        set_tile(coll, w, bx, 20, 96)
        set_tile(coll, w, bx + 1, 20, 96)

    for lx, ly in [(8, 9), (26, 9), (14, 13), (32, 13)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    for bx, by, gid in [(11, 8, 87), (26, 8, 86), (7, 20, 87), (36, 20, 86)]:
        set_tile(props, w, bx, by, gid)
        set_tile(coll, w, bx, by, 96)

    objects = [
        {
            "id": 1,
            "name": "from_acacias",
            "type": "spawn",
            "x": 37 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_acacias")],
        },
        {
            "id": 2,
            "name": "back_to_acacias",
            "type": "portal",
            "x": 38 * 16 + 8,
            "y": 9 * 16,
            "width": 24,
            "height": 80,
            "properties": [
                tiled_prop("targetMap", "rua-das-acacias"),
                tiled_prop("targetSpawn", "from_corrego"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Voltar a Leste para a Rua das Acácias"),
            ],
        },
        {
            "id": 3,
            "name": "corrego_horta_guide",
            "type": "npc_anchor",
            "x": 16 * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "corrego_horta_guide")],
        },
        {
            "id": 4,
            "name": "corrego_bridge_bench",
            "type": "npc_anchor",
            "x": 21 * 16,
            "y": 19 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "corrego_bridge_bench")],
        },
        {
            "id": 5,
            "name": "horta_mutirao",
            "type": "interactable",
            "x": 18 * 16,
            "y": 7 * 16,
            "width": 32,
            "height": 32,
            "properties": [
                tiled_prop("actionId", "horta_mutirao"),
                tiled_prop("labelPtBr", "Participar do Mutirão da Horta Comunitária"),
            ],
        },
        {
            "id": 10,
            "name": "shade_corrego_ipe",
            "type": "shade_zone",
            "x": 17 * 16,
            "y": 11 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 20,
            "name": "corrego_lamp_1",
            "type": "light_source",
            "x": 8 * 16 + 10,
            "y": 8 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 100),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 21,
            "name": "corrego_lamp_2",
            "type": "light_source",
            "x": 26 * 16 + 10,
            "y": 8 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 100),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Vila do Córrego & Horta Comunitária",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_parque_das_flores_map() -> dict:
    """Conjunto Parque das Flores (40x22): Blocos A e B com interfones, pátio comunitário, Dona Cleusa e Dr. Rafael."""
    w, h = 40, 22
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if (x * 5 + y * 9) % 10 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 7 + y * 3) % 11 == 0:
                set_tile(ground, w, x, y, 3)

    # Bordas (abertura oeste para Av. Brasilinha em y=11..16)
    for x in range(w):
        set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        if y < 11 or y > 16:
            set_tile(coll, w, 0, y, 96)
        set_tile(coll, w, w - 1, y, 96)

    # Pátio interno e calçadas do Conjunto Habitacional
    fill_rect(ground, w, 0, 10, w - 1, 8, 9)
    fill_rect(ground, w, 12, 12, 16, 4, 12)  # Pátio central de caquinho!

    # Bloco A (x=4..16, y=1..8) e Bloco B (x=22..35, y=1..8) — Prédios populares de 3 andares!
    def build_block(x0: int, bw: int, wall_gid: int, base_gid: int, sign_gid: int) -> None:
        fill_rect(ground, w, x0, 1, bw, 1, 52)  # Platibanda azul/concreto
        fill_rect(ground, w, x0, 2, bw, 2, 135)  # 2º e 3º andares (janelas duplas)
        fill_rect(ground, w, x0, 4, bw, 1, 135)
        fill_rect(ground, w, x0, 5, bw, 3, wall_gid)
        fill_rect(ground, w, x0, 8, bw, 1, base_gid)
        mid = x0 + bw // 2
        set_tile(props, w, mid - 1, 5, sign_gid)
        set_tile(props, w, mid, 5, sign_gid)
        set_tile(props, w, mid + 1, 5, sign_gid)
        set_tile(props, w, mid, 8, 61)  # Portaria de vidro!
        set_tile(props, w, mid + 2, 8, 134)  # Painel de interfone e caixas de correio!
        set_tile(props, w, x0 + 2, 7, 59)
        set_tile(props, w, x0 + bw - 3, 7, 59)
        fill_rect(coll, w, x0, 3, bw, 6, 96)

    build_block(4, 13, 56, 91, 127)   # Bloco A (creme)
    build_block(22, 13, 57, 92, 125)  # Bloco B (terracota)

    # Árvores, bancos do pátio, floreiras e postes
    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    place_tree(6, 19, is_ipe=True)
    place_tree(19, 19, is_ipe=False)
    place_tree(33, 19, is_ipe=True)

    for bx in (14, 24):
        set_tile(props, w, bx, 14, 80)
        set_tile(props, w, bx + 1, 14, 81)
        set_tile(coll, w, bx, 14, 96)
        set_tile(coll, w, bx + 1, 14, 96)

    for px_, py_, gid in [(8, 10, 83), (18, 10, 83), (20, 10, 83), (30, 10, 83), (11, 18, 87), (28, 18, 87)]:
        set_tile(props, w, px_, py_, gid)
        set_tile(coll, w, px_, py_, 96)

    for lx, ly in [(11, 11), (19, 11), (28, 11), (15, 17), (25, 17)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    objects = [
        {
            "id": 1,
            "name": "from_brasilinha",
            "type": "spawn",
            "x": 2 * 16,
            "y": 13 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", "from_brasilinha")],
        },
        {
            "id": 2,
            "name": "back_to_brasilinha",
            "type": "portal",
            "x": 0,
            "y": 11 * 16,
            "width": 20,
            "height": 96,
            "properties": [
                tiled_prop("targetMap", "av-brasilinha"),
                tiled_prop("targetSpawn", "from_parque"),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", "Voltar a Oeste para a Av. Brasilinha"),
            ],
        },
        {
            "id": 3,
            "name": "parque_courtyard_gate",
            "type": "npc_anchor",
            "x": 19 * 16,
            "y": 13 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "parque_courtyard_gate")],
        },
        {
            "id": 4,
            "name": "parque_doctor_spot",
            "type": "npc_anchor",
            "x": 25 * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("anchorId", "parque_doctor_spot")],
        },
        {
            "id": 5,
            "name": "interfone_bloco_a",
            "type": "interactable",
            "x": 11 * 16,
            "y": 8 * 16,
            "width": 40,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "interfone_bloco_a"),
                tiled_prop("labelPtBr", "Tocar Interfone — Bloco A (Agendamento Noturno)"),
            ],
        },
        {
            "id": 6,
            "name": "interfone_bloco_b",
            "type": "interactable",
            "x": 29 * 16,
            "y": 8 * 16,
            "width": 40,
            "height": 28,
            "properties": [
                tiled_prop("actionId", "interfone_bloco_b"),
                tiled_prop("labelPtBr", "Tocar Interfone — Bloco B (Pré-Natal & Recados)"),
            ],
        },
        {
            "id": 10,
            "name": "shade_parque_center",
            "type": "shade_zone",
            "x": 17 * 16,
            "y": 17 * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        },
        {
            "id": 20,
            "name": "parque_lamp_1",
            "type": "light_source",
            "x": 11 * 16 + 10,
            "y": 10 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 21,
            "name": "parque_lamp_2",
            "type": "light_source",
            "x": 28 * 16 + 10,
            "y": 10 * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 110),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
        {
            "id": 22,
            "name": "parque_patio_glow",
            "type": "light_source",
            "x": 19 * 16,
            "y": 13 * 16,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#fff0a6"),
                tiled_prop("radiusPx", 120),
                tiled_prop("activeFromMin", 1050),
                tiled_prop("activeToMin", 1440),
            ],
        },
    ]

    return wrap_map(
        w,
        h,
        True,
        "Conjunto Parque das Flores — Blocos A & B",
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def build_residential_street_map(
    display_name: str,
    houses_spec: list[tuple[str, str, int, str, str | None]],
    north_portal: tuple[str, str, str, str],
    side_portal: tuple[str, str, str, str, str],
) -> dict:
    """Rua residencial densa de 48x24 tiles no padrão da Rua das Acácias (4 lotes + ipês + sombra)."""
    w, h = 48, 24
    ground = make_grid(w, h, 1)
    detail = make_grid(w, h, 0)
    coll = make_grid(w, h, 0)
    props = make_grid(w, h, 0)
    ysort = make_grid(w, h, 0)
    overhead = make_grid(w, h, 0)

    for y in range(h):
        for x in range(w):
            if (x * 7 + y * 13) % 11 == 0:
                set_tile(ground, w, x, y, 2)
            elif (x * 5 + y * 3) % 9 == 0:
                set_tile(ground, w, x, y, 3)

    # Calçada norte (y=10..12)
    fill_rect(ground, w, 0, 10, w, 2, 9)
    fill_rect(ground, w, 0, 12, w, 1, 10)

    # Asfalto (y=13..18)
    fill_rect(ground, w, 0, 13, w, 6, 5)
    for x in range(1, w - 1, 3):
        set_tile(detail, w, x, 15, 6)
    for y in range(13, 19):
        set_tile(detail, w, 23, y, 7)
        set_tile(detail, w, 24, y, 7)
    for dx, dy in [(9, 13), (31, 13), (15, 18), (37, 18)]:
        set_tile(detail, w, dx, dy, 8)

    # Calçada sul (y=19..21) + faixa arborizada sul (y=22..23)
    fill_rect(ground, w, 0, 19, w, 1, 11)
    fill_rect(ground, w, 0, 20, w, 2, 9)
    fill_rect(ground, w, 18, 22, 12, 2, 12)  # pracinha de caco cerâmico no canteiro sul

    # Travessa de pedestres ao norte (x=22..25, y=0..9)
    fill_rect(ground, w, 22, 0, 4, 10, 9)
    for y in range(1, 9, 2):
        set_tile(detail, w, 22, y, 138)

    # Bordas e aberturas
    side_dir, side_target_map, side_target_spawn, side_spawn_here, side_label = side_portal
    for x in range(w):
        if x not in (22, 23, 24, 25):
            set_tile(coll, w, x, 0, 96)
        set_tile(coll, w, x, h - 1, 96)
    for y in range(h):
        if not (side_dir == "west" and 11 <= y <= 19):
            set_tile(coll, w, 0, y, 96)
        if not (side_dir == "east" and 11 <= y <= 19):
            set_tile(coll, w, w - 1, y, 96)

    # Colisão dos 4 lotes (8x6 tiles cada) com abertura exata no portão (lotX + 3, y=9)
    for _, _, lot_x, _, _ in houses_spec:
        fill_rect(coll, w, lot_x, 4, 8, 6, 96)
        set_tile(coll, w, lot_x + 3, 9, 0)

    def place_tree(tx: int, ty: int, is_ipe: bool = False) -> None:
        set_tile(props, w, tx, ty, 65)
        set_tile(coll, w, tx, ty, 96)
        base_gid = 72 if is_ipe else 66
        idx = 0
        for cy in (ty - 2, ty - 1):
            for cx in (tx - 1, tx, tx + 1):
                set_tile(overhead, w, cx, cy, base_gid + idx)
                idx += 1

    # Árvores na calçada sul e nas pontas
    place_tree(2, 10, is_ipe=True)
    place_tree(6, 22, is_ipe=False)
    place_tree(16, 22, is_ipe=True)
    place_tree(32, 22, is_ipe=False)
    place_tree(42, 22, is_ipe=True)

    # Postes de iluminação noturna
    for lx, ly in [(12, 11), (25, 11), (34, 11), (10, 20), (28, 20), (40, 20)]:
        set_tile(overhead, w, lx, ly - 1, 78)
        set_tile(props, w, lx, ly, 79)
        set_tile(coll, w, lx, ly, 96)

    # Bancos, vasos, lixeiras e arbustos (Regra dos 6 Tiles)
    for bx in (20, 26):
        set_tile(props, w, bx, 22, 80)
        set_tile(props, w, bx + 1, 22, 81)
        set_tile(coll, w, bx, 22, 96)
        set_tile(coll, w, bx + 1, 22, 96)

    for px_, py_, gid in [
        (3, 11, 88), (22, 10, 82), (24, 22, 82),
        (8, 22, 86), (9, 22, 87), (12, 22, 86),
        (35, 22, 87), (36, 22, 86), (44, 22, 87),
    ]:
        set_tile(props, w, px_, py_, gid)
        set_tile(coll, w, px_, py_, 96)

    north_target_map, north_target_spawn, north_spawn_here, north_label = north_portal
    objects: list[dict] = [
        {
            "id": 1,
            "name": north_spawn_here,
            "type": "spawn",
            "x": 23 * 16 + 8,
            "y": 3 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", north_spawn_here)],
        },
        {
            "id": 2,
            "name": "to_north_street",
            "type": "portal",
            "x": 22 * 16,
            "y": 0,
            "width": 64,
            "height": 28,
            "properties": [
                tiled_prop("targetMap", north_target_map),
                tiled_prop("targetSpawn", north_target_spawn),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", north_label),
            ],
        },
        {
            "id": 3,
            "name": side_spawn_here,
            "type": "spawn",
            "x": (2 if side_dir == "west" else w - 3) * 16,
            "y": 14 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", side_spawn_here)],
        },
        {
            "id": 4,
            "name": "to_side_street",
            "type": "portal",
            "x": 0 if side_dir == "west" else (w - 2) * 16 + 12,
            "y": 11 * 16,
            "width": 20,
            "height": 128,
            "properties": [
                tiled_prop("targetMap", side_target_map),
                tiled_prop("targetSpawn", side_target_spawn),
                tiled_prop("transitionType", "edge"),
                tiled_prop("labelPtBr", side_label),
            ],
        },
    ]

    oid = 10
    for house_num, resident_name, lot_x, interior_map_id, gate_anchor_id in houses_spec:
        gate_x = lot_x + 3
        objects.append({
            "id": oid,
            "name": f"from_house_{house_num}",
            "type": "spawn",
            "x": gate_x * 16,
            "y": 11 * 16,
            "width": 16,
            "height": 16,
            "properties": [tiled_prop("spawnId", f"from_house_{house_num}")],
        })
        oid += 1
        objects.append({
            "id": oid,
            "name": f"enter_house_{house_num}",
            "type": "portal",
            "x": gate_x * 16,
            "y": 9 * 16,
            "width": 16,
            "height": 20,
            "properties": [
                tiled_prop("targetMap", interior_map_id),
                tiled_prop("targetSpawn", "from_street"),
                tiled_prop("transitionType", "door"),
                tiled_prop("labelPtBr", f"Entrar — Casa {house_num} ({resident_name})"),
            ],
        })
        oid += 1
        if gate_anchor_id:
            objects.append({
                "id": oid,
                "name": gate_anchor_id,
                "type": "npc_anchor",
                "x": (lot_x + 1) * 16,
                "y": 10 * 16 + 4,
                "width": 16,
                "height": 16,
                "properties": [tiled_prop("anchorId", gate_anchor_id)],
            })
            oid += 1

    # Zonas de sombra sob os ipês e mangueiras
    for sx, sy in [(11, 9), (33, 9), (14, 20), (30, 20)]:
        objects.append({
            "id": oid,
            "name": f"shade_{sx}_{sy}",
            "type": "shade_zone",
            "x": sx * 16,
            "y": sy * 16,
            "width": 4 * 16,
            "height": 3 * 16,
            "properties": [tiled_prop("coolingFactor", 0.85)],
        })
        oid += 1

    # Postes noturnos
    for lx, ly in [(12, 10), (25, 10), (34, 10)]:
        objects.append({
            "id": oid,
            "name": f"lamp_{lx}",
            "type": "light_source",
            "x": lx * 16 + 12,
            "y": ly * 16 + 8,
            "width": 0,
            "height": 0,
            "properties": [
                tiled_prop("colorHex", "#ffd15c"),
                tiled_prop("radiusPx", 88),
                tiled_prop("activeFromMin", 1080),
                tiled_prop("activeToMin", 1440),
            ],
        })
        oid += 1

    return wrap_map(
        w,
        h,
        True,
        display_name,
        {
            "ground_base": ground,
            "ground_detail": detail,
            "collisions": coll,
            "props_low": props,
            "entities_y_sort": ysort,
            "overhead": overhead,
        },
        objects,
    )


def main() -> None:
    MAPS_DIR.mkdir(parents=True, exist_ok=True)
    maps = {
        "kitnet-alex": build_kitnet_map(),
        "ubs-jardim-esperanca": build_ubs_map(),
        "rua-das-acacias": build_acacias_map(),
        "travessa-do-ipe": build_residential_street_map(
            "Travessa do Ipê — Jardim Esperança",
            [
                ("06", "Dona Marli", 4, "int-house-ipe-06", "ipe_house06_gate"),
                ("10", "Seu Benedito", 14, "int-house-ipe-10", "ipe_house10_gate"),
                ("15", "Tatiane", 26, "int-house-ipe-15", None),
                ("19", "Seu Oswaldo", 36, "int-house-ipe-19", None),
            ],
            ("rua-das-acacias", "from_travessa_ipe", "from_acacias", "Voltar ao Norte para a Rua das Acácias"),
            ("east", "rua-sao-bento", "from_travessa_ipe", "from_sao_bento", "Seguir a Leste para a Rua São Bento"),
        ),
        "rua-sao-bento": build_residential_street_map(
            "Rua São Bento — Jardim Esperança",
            [
                ("05", "Dona Ivete", 4, "int-house-saobento-05", "sb_house05_gate"),
                ("11", "Rogério", 14, "int-house-saobento-11", None),
                ("17", "Dona Sônia", 26, "int-house-saobento-17", None),
                ("23", "Renata", 36, "int-house-saobento-23", "sb_house23_gate"),
            ],
            ("praca-das-mangueiras", "from_sao_bento", "from_praca", "Seguir ao Norte para a Praça das Mangueiras"),
            ("west", "travessa-do-ipe", "from_sao_bento", "from_travessa_ipe", "Voltar a Oeste para a Travessa do Ipê"),
        ),
        "praca-das-mangueiras": build_praca_map(),
        "padaria-seu-zeca": build_padaria_map(),
        "alto-da-vista": build_alto_da_vista_map(),
        "av-brasilinha": build_av_brasilinha_map(),
        "vila-do-corrego": build_vila_do_corrego_map(),
        "parque-das-flores": build_parque_das_flores_map(),
        "int-house-acacias-14": build_house_interior(
            "14", "Dona Nair", "house14_kitchen", 13, "yard-acacias-14", "from_house_14"
        ),
        "int-house-acacias-18": build_house_interior(
            "18", "Seu Antônio", "house18_living", 109, "yard-acacias-18", "from_house_18"
        ),
        "int-house-acacias-20": build_house_interior(
            "20", "Camila", "house20_living", 14, "yard-acacias-20", "from_house_20"
        ),
        "int-house-acacias-22": build_house_interior(
            "22", "Seu Valdir", "house22_workshop", 12, "yard-acacias-22", "from_house_22"
        ),
        "int-house-ipe-06": build_house_interior(
            "06", "Dona Marli", "ipe06_living", 109, "yard-ipe-06", "from_house_06",
            "travessa-do-ipe", "Travessa do Ipê", "house-ipe-06",
        ),
        "int-house-ipe-10": build_house_interior(
            "10", "Seu Benedito", "ipe10_living", 14, "yard-ipe-10", "from_house_10",
            "travessa-do-ipe", "Travessa do Ipê", "house-ipe-10",
        ),
        "int-house-ipe-15": build_house_interior(
            "15", "Tatiane", "ipe15_living", 13, "yard-ipe-15", "from_house_15",
            "travessa-do-ipe", "Travessa do Ipê", "house-ipe-15",
        ),
        "int-house-ipe-19": build_house_interior(
            "19", "Seu Oswaldo", "ipe19_living", 109, "yard-ipe-19", "from_house_19",
            "travessa-do-ipe", "Travessa do Ipê", "house-ipe-19",
        ),
        "int-house-saobento-05": build_house_interior(
            "05", "Dona Ivete", "sb05_living", 13, "yard-saobento-05", "from_house_05",
            "rua-sao-bento", "Rua São Bento", "house-saobento-05",
        ),
        "int-house-saobento-11": build_house_interior(
            "11", "Rogério", "sb11_living", 12, "yard-saobento-11", "from_house_11",
            "rua-sao-bento", "Rua São Bento", "house-saobento-11",
        ),
        "int-house-saobento-17": build_house_interior(
            "17", "Dona Sônia", "sb17_living", 109, "yard-saobento-17", "from_house_17",
            "rua-sao-bento", "Rua São Bento", "house-saobento-17",
        ),
        "int-house-saobento-23": build_house_interior(
            "23", "Renata", "sb23_living", 14, "yard-saobento-23", "from_house_23",
            "rua-sao-bento", "Rua São Bento", "house-saobento-23",
        ),
        "yard-acacias-14": build_yard_map(
            "14",
            "Dona Nair",
            "int-house-acacias-14",
            1,
            [
                ("nair_pratinho", 4, 6, 105),
                ("nair_balde", 9, 5, 84),
                ("nair_calha", 14, 6, 8),
            ],
        ),
        "yard-acacias-18": build_yard_map(
            "18",
            "Seu Antônio",
            "int-house-acacias-18",
            4,
            [
                ("antonio_garrafas", 5, 6, 111),
                ("antonio_regador", 12, 6, 90),
            ],
        ),
        "yard-acacias-20": build_yard_map(
            "20",
            "Camila",
            "int-house-acacias-20",
            1,
            [
                ("camila_brinquedo", 6, 6, 111),
                ("camila_caixa", 13, 5, 84),
            ],
        ),
        "yard-acacias-22": build_yard_map(
            "22",
            "Seu Valdir",
            "int-house-acacias-22",
            4,
            [
                ("valdir_pneus", 4, 5, 104),
                ("valdir_sucata", 10, 5, 107),
                ("valdir_pote_brutus", 13, 8, 106),
            ],
        ),
        "yard-ipe-06": build_yard_map(
            "06", "Dona Marli", "int-house-ipe-06", 1,
            [("marli_latas", 5, 6, 111), ("marli_pratos", 11, 6, 105), ("marli_ralo", 14, 8, 8)],
        ),
        "yard-ipe-10": build_yard_map(
            "10", "Seu Benedito", "int-house-ipe-10", 4,
            [("benedito_balde", 5, 6, 84), ("benedito_tambor", 12, 5, 84), ("benedito_bacia_seca", 13, 8, 90)],
        ),
        "yard-ipe-15": build_yard_map(
            "15", "Tatiane", "int-house-ipe-15", 1,
            [("tatiane_banheira", 6, 6, 111), ("tatiane_ralo", 13, 6, 8)],
        ),
        "yard-ipe-19": build_yard_map(
            "19", "Seu Oswaldo", "int-house-ipe-19", 4,
            [("oswaldo_garrafoes", 5, 6, 111), ("oswaldo_calha", 11, 5, 8), ("oswaldo_regador", 13, 8, 90)],
        ),
        "yard-saobento-05": build_yard_map(
            "05", "Dona Ivete", "int-house-saobento-05", 1,
            [("ivete_baldes", 5, 6, 84), ("ivete_caixa", 12, 5, 84), ("ivete_pote_seco", 13, 8, 105)],
        ),
        "yard-saobento-11": build_yard_map(
            "11", "Rogério", "int-house-saobento-11", 4,
            [("rogerio_lona", 5, 6, 111), ("rogerio_galao", 11, 5, 84), ("rogerio_sucata_moto", 13, 8, 107)],
        ),
        "yard-saobento-17": build_yard_map(
            "17", "Dona Sônia", "int-house-saobento-17", 1,
            [("sonia_pratinhos", 5, 6, 105), ("sonia_ralo", 12, 6, 8)],
        ),
        "yard-saobento-23": build_yard_map(
            "23", "Renata", "int-house-saobento-23", 1,
            [("renata_balde", 5, 6, 84), ("renata_calha", 11, 5, 8), ("renata_vaso_seco", 13, 8, 105)],
        ),
    }

    import sys
    script_dir = Path(__file__).resolve().parent
    if str(script_dir) not in sys.path:
        sys.path.insert(0, str(script_dir))
    from map_beautifier import beautify_map
    from acacias_14_art import dress_residence
    from acacias_houses import dress_houses
    from acacias_passages import dress_passages
    from clinic_art import dress_clinic
    from jardim_houses import dress_jardim_houses

    for map_id, data in maps.items():
        beautified = beautify_map(map_id, data)
        dress_residence(map_id, beautified)
        dress_houses(map_id, beautified)
        dress_jardim_houses(map_id, beautified)
        dress_clinic(map_id, beautified)
        if map_id == "rua-das-acacias":
            dress_passages(beautified)
        (MAPS_DIR / f"{map_id}.tmj").write_text(
            json.dumps(beautified, indent=2, ensure_ascii=False), encoding="utf-8"
        )
    print(f"{len(maps)} mapas Tiled (.tmj) gerados e embelezados em content/maps/.")


if __name__ == "__main__":
    main()
