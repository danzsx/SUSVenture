"""Composição em pixels nativos das 8 novas residências do Jardim Esperança
(Travessa do Ipê: 06, 10, 15, 19; Rua São Bento: 05, 11, 17, 23)
seguindo rigorosamente o padrão visual da Casa 18 (Seu Antônio).
"""
from __future__ import annotations

import math
from functools import lru_cache
from random import Random

from PIL import Image, ImageChops, ImageDraw

import palette as c
from acacias_14_art import cast_shadow, panel, source as acacias14_source, woven_rug
from acacias_houses import (
    ATLAS_WIDTH,
    TILE,
    Composition,
    bed_border,
    pave,
    shade,
    source as acacias_source,
)

RAW = c.ROOT / "assets/raw/jardim-houses"

DIGITS = {
    "0": ("111", "101", "101", "101", "111"),
    "1": ("010", "110", "010", "010", "111"),
    "2": ("111", "001", "111", "100", "111"),
    "3": ("111", "001", "111", "001", "111"),
    "4": ("101", "101", "111", "001", "001"),
    "5": ("111", "100", "111", "001", "111"),
    "6": ("111", "100", "111", "101", "111"),
    "7": ("111", "001", "001", "010", "010"),
    "8": ("111", "101", "111", "101", "111"),
    "9": ("111", "101", "111", "001", "111"),
}

# Especificação completa de cada uma das 8 novas casas (4 na Travessa do Ipê, 4 na Rua São Bento)
HOUSES: dict[str, dict] = {
    "ipe06": {
        "street": "travessa-do-ipe",
        "tileset": "ipe-houses-surfaces",
        "number": "06",
        "interiorMap": "int-house-ipe-06",
        "yardMap": "yard-ipe-06",
        "lotX": 4,
        "paving": "brick",
        "fenceStyle": "iron_green",
        "bodyPos": (64, 122),
        "wingPos": (52, 143),
        "eaveBodyY": 36,
        "eaveWingY": 20,
        "floorBase": "parquet",
        "floorKitchen": "hydraulic",
        "floorNiche": "boards",
        "doorColor": c.TER4,
        "trimColor": c.TER5,
        "tileColor": c.TER4,
        "recess": "18-recess",
        "sunX": 54,
        "rugMain": ((38, 62, 86, 86), (c.TER2, c.TER5, c.PLS7, c.IPE4)),
        "rugNiche": ((213, 156, 256, 180), (c.WOD3, c.HLT2, c.MINT1, c.PLS6)),
        "room": [
            ("jardim:prop-sewing", 62, 79),
            ("acacias:18-stove", 175, 79),
            ("acacias:18-table", 128, 95),
            ("acacias:18-bookcase", 19, 118),
            ("acacias:18-filter", 56, 175),
            ("acacias:18-desk", 216, 143),
            ("acacias:18-bed", 256, 175),
        ],
        "yardGround": "cotto",
        "yardStyle": "herb_garden",
        "yardEdge": (c.PLS4, c.TER6),
        "yard": [
            ("acacias:18-bench", 48, 63),
            ("acacias:20-flowers", 120, 63),
            ("acacias:18-seedlings", 184, 63),
            ("acacias:20-flowers", 242, 63),
            # breeding spots: (5,6), (11,6), (14,8)
            ("acacias:18-bottles", 88, 110),
            ("acacias14:fern", 184, 110),
            ("acacias14:basin", 232, 142),
            ("acacias:18-tomato", 54, 142),
        ],
    },
    "ipe10": {
        "street": "travessa-do-ipe",
        "tileset": "ipe-houses-surfaces",
        "number": "10",
        "interiorMap": "int-house-ipe-10",
        "yardMap": "yard-ipe-10",
        "lotX": 14,
        "paving": "stone",
        "fenceStyle": "cobogo",
        "bodyPos": (64, 122),
        "wingPos": (54, 143),
        "eaveBodyY": 37,
        "eaveWingY": 20,
        "floorBase": "terrazzo",
        "floorKitchen": "cotto",
        "floorNiche": "parquet",
        "doorColor": c.BLU2,
        "trimColor": c.HLT2,
        "tileColor": c.HLT2,
        "recess": "20-recess",
        "sunX": 58,
        "rugMain": ((38, 62, 86, 86), (c.BLU1, c.BLU3, c.PLS7, c.IPE4)),
        "rugNiche": ((214, 155, 254, 179), (c.WOD3, c.TER4, c.PLS6, c.IPE4)),
        "room": [
            ("jardim:prop-barber-chair", 64, 79),
            ("acacias:20-fridge", 175, 79),
            ("acacias:18-table", 128, 95),
            ("acacias:20-sofa", 17, 138),
            ("acacias:18-filter", 56, 175),
            ("acacias:20-desk", 216, 143),
            ("acacias:18-chair", 249, 175),
        ],
        "yardGround": "brick",
        "yardStyle": "barber_patio",
        "yardEdge": (c.TER3, c.PLS5),
        "yard": [
            ("acacias:22-bench", 50, 63),
            ("acacias:18-seedlings", 120, 63),
            ("acacias:20-hamper", 184, 63),
            ("acacias14:banana", 238, 64),
            # breeding spots: (5,6), (12,5), (13,8)
            ("acacias14:bucket", 88, 110),
            ("acacias:20-drum", 200, 94),
            ("acacias:18-can", 216, 142),
            ("acacias:20-flowers", 56, 142),
        ],
    },
    "ipe15": {
        "street": "travessa-do-ipe",
        "tileset": "ipe-houses-surfaces",
        "number": "15",
        "interiorMap": "int-house-ipe-15",
        "yardMap": "yard-ipe-15",
        "lotX": 26,
        "paving": "stone",
        "fenceStyle": "iron_blue",
        "bodyPos": (64, 121),
        "wingPos": (58, 142),
        "eaveBodyY": 28,
        "eaveWingY": 16,
        "floorBase": "boards",
        "floorKitchen": "hydraulic",
        "floorNiche": "terrazzo",
        "doorColor": c.BLU3,
        "trimColor": c.PLS6,
        "tileColor": c.BLU2,
        "recess": "20-recess",
        "sunX": 54,
        "rugMain": ((42, 124, 102, 150), (c.BLU1, c.BLU4, c.PLS7, c.IPE4)),
        "rugNiche": ((214, 154, 250, 178), (c.BOUG0, c.TER5, c.PLS6, c.PLS8)),
        "room": [
            ("jardim:prop-crib", 63, 79),
            ("acacias:20-fridge", 175, 79),
            ("acacias:20-table", 128, 95),
            ("acacias:20-sofa", 16, 142),
            ("acacias:20-water", 56, 175),
            ("acacias:20-desk", 216, 143),
            ("acacias:20-bed", 254, 175),
        ],
        "yardGround": "cotto",
        "yardStyle": "family_laundry",
        "yardEdge": (c.PLS5, c.PLS7),
        "yard": [
            ("acacias:20-washer", 48, 63),
            ("acacias:20-hamper", 118, 63),
            ("acacias:20-flowers", 184, 63),
            ("acacias:20-flowers", 242, 63),
            # breeding spots: (6,6), (13,6)
            ("jardim:prop-baby-tub", 104, 110),
            ("acacias14:basin", 216, 110),
            ("acacias:18-seedlings", 56, 142),
        ],
    },
    "ipe19": {
        "street": "travessa-do-ipe",
        "tileset": "ipe-houses-surfaces",
        "number": "19",
        "interiorMap": "int-house-ipe-19",
        "yardMap": "yard-ipe-19",
        "lotX": 36,
        "paving": "brick",
        "fenceStyle": "iron_green",
        "bodyPos": (64, 121),
        "wingPos": (54, 143),
        "eaveBodyY": 30,
        "eaveWingY": 18,
        "floorBase": "parquet",
        "floorKitchen": "concrete",
        "floorNiche": "boards",
        "doorColor": c.HLT2,
        "trimColor": c.WOD6,
        "tileColor": c.HLT2,
        "recess": "18-recess",
        "sunX": 56,
        "rugMain": ((38, 62, 86, 86), (c.WOD3, c.GRN3, c.WOD10, c.PLS6)),
        "rugNiche": ((213, 156, 256, 180), (c.WOD4, c.TER3, c.TER6, c.PLS6)),
        "room": [
            ("jardim:prop-clock-shelf", 62, 79),
            ("acacias:18-stove", 175, 79),
            ("acacias:18-table", 128, 95),
            ("acacias:18-bookcase", 19, 118),
            ("acacias:18-filter", 56, 175),
            ("acacias:18-desk", 216, 143),
            ("acacias:18-chair", 249, 175),
        ],
        "yardGround": "brick",
        "yardStyle": "maracuja_garden",
        "yardEdge": (c.PLS3, c.TER6),
        "yard": [
            ("acacias:18-bench", 48, 63),
            ("acacias:18-tomato", 120, 63),
            ("acacias:18-seedlings", 184, 63),
            ("acacias:18-tomato", 242, 63),
            # breeding spots: (5,6), (11,5), (13,8)
            ("acacias:18-bottles", 88, 110),
            ("acacias14:basin", 184, 94),
            ("acacias:18-can", 216, 142),
            ("acacias:18-seedlings", 56, 142),
        ],
    },
    "sb05": {
        "street": "rua-sao-bento",
        "tileset": "saobento-houses-surfaces",
        "number": "05",
        "interiorMap": "int-house-saobento-05",
        "yardMap": "yard-saobento-05",
        "lotX": 4,
        "paving": "brick",
        "fenceStyle": "iron_green",
        "bodyPos": (64, 121),
        "wingPos": (54, 143),
        "eaveBodyY": 28,
        "eaveWingY": 20,
        "floorBase": "terrazzo",
        "floorKitchen": "hydraulic",
        "floorNiche": "boards",
        "doorColor": c.HLT2,
        "trimColor": c.TER5,
        "tileColor": c.HLT2,
        "recess": "18-recess",
        "sunX": 58,
        "rugMain": ((40, 126, 102, 150), (c.TER2, c.TER4, c.IPE4, c.PLS7)),
        "rugNiche": ((213, 156, 254, 179), (c.WOD3, c.BOUG0, c.TER6, c.PLS6)),
        "room": [
            ("jardim:prop-jam-cupboard", 63, 79),
            ("acacias:18-stove", 175, 79),
            ("acacias:18-table", 128, 95),
            ("acacias:20-sofa", 17, 138),
            ("acacias:18-filter", 56, 175),
            ("acacias:18-desk", 216, 143),
            ("acacias:18-bed", 256, 175),
        ],
        "yardGround": "cotto",
        "yardStyle": "herb_garden",
        "yardEdge": (c.PLS4, c.TER6),
        "yard": [
            ("acacias:18-bench", 48, 63),
            ("acacias:18-seedlings", 120, 63),
            ("acacias:20-flowers", 184, 63),
            ("acacias14:fern", 242, 63),
            # breeding spots: (5,6), (12,5), (13,8)
            ("acacias14:bucket", 88, 110),
            ("acacias:20-drum", 200, 94),
            ("acacias:20-flowers", 216, 142),
            ("acacias:18-tomato", 56, 142),
        ],
    },
    "sb11": {
        "street": "rua-sao-bento",
        "tileset": "saobento-houses-surfaces",
        "number": "11",
        "interiorMap": "int-house-saobento-11",
        "yardMap": "yard-saobento-11",
        "lotX": 14,
        "paving": "concrete",
        "fenceStyle": "steel",
        "bodyPos": (62, 121),
        "wingPos": (70, 142),
        "eaveBodyY": 24,
        "eaveWingY": 16,
        "floorBase": "boards",
        "floorKitchen": "concrete",
        "floorNiche": "cotto",
        "doorColor": c.BLU2,
        "trimColor": c.WOD6,
        "tileColor": c.ASP2,
        "recess": "22-curtain",
        "sunX": 54,
        "rugMain": ((96, 75, 150, 100), (c.WOD2, c.WOD5, c.WOD8, c.PLS5)),
        "rugNiche": ((214, 156, 252, 178), (c.ASP1, c.ASP3, c.PLS6, c.IPE4)),
        "room": [
            ("acacias:22-bench", 63, 79),
            ("acacias:22-stove", 175, 79),
            ("acacias:22-table", 128, 95),
            ("acacias:20-sofa", 17, 138),
            ("acacias:22-filter", 56, 175),
            ("acacias:22-desk", 216, 143),
            ("acacias:22-bed", 256, 175),
        ],
        "yardGround": "concrete",
        "yardStyle": "moto_yard",
        "yardEdge": (c.TER3, c.PLS4),
        "yard": [
            ("acacias:22-bench", 48, 63),
            ("acacias:22-toolbox", 120, 63),
            ("acacias:22-toolbox", 184, 63),
            ("acacias:20-flowers", 242, 63),
            # breeding spots: (5,6), (11,5), (13,8)
            ("jardim:prop-moto-tarp", 88, 110),
            ("acacias:20-drum", 184, 94),
            ("acacias:22-engine", 216, 142),
            ("acacias:22-toolbox", 56, 142),
        ],
    },
    "sb17": {
        "street": "rua-sao-bento",
        "tileset": "saobento-houses-surfaces",
        "number": "17",
        "interiorMap": "int-house-saobento-17",
        "yardMap": "yard-saobento-17",
        "lotX": 26,
        "paving": "brick",
        "fenceStyle": "iron_blue",
        "bodyPos": (64, 122),
        "wingPos": (56, 143),
        "eaveBodyY": 37,
        "eaveWingY": 16,
        "floorBase": "parquet",
        "floorKitchen": "cotto",
        "floorNiche": "boards",
        "doorColor": c.BLU1,
        "trimColor": c.IPE3,
        "tileColor": c.BLU2,
        "recess": "18-recess",
        "sunX": 54,
        "rugMain": ((36, 60, 85, 86), (c.BLU1, c.BLU3, c.IPE4, c.PLS7)),
        "rugNiche": ((213, 156, 256, 180), (c.WOD4, c.TER3, c.IPE4, c.PLS6)),
        "room": [
            ("acacias:18-bed", 63, 79),
            ("acacias:18-stove", 175, 79),
            ("acacias:18-table", 128, 95),
            ("acacias:18-bookcase", 19, 118),
            ("acacias:18-filter", 56, 175),
            ("acacias:18-desk", 216, 143),
            ("acacias:18-chair", 249, 175),
        ],
        "yardGround": "brick",
        "yardStyle": "maracuja_garden",
        "yardEdge": (c.PLS3, c.TER6),
        "yard": [
            ("acacias:18-bench", 48, 63),
            ("acacias:20-flowers", 120, 63),
            ("acacias:18-seedlings", 184, 63),
            ("acacias14:fern", 242, 63),
            # breeding spots: (5,6), (12,6)
            ("acacias14:fern", 88, 110),
            ("acacias14:basin", 200, 110),
            ("acacias:20-flowers", 56, 142),
            ("acacias:18-seedlings", 232, 157),
        ],
    },
    "sb23": {
        "street": "rua-sao-bento",
        "tileset": "saobento-houses-surfaces",
        "number": "23",
        "interiorMap": "int-house-saobento-23",
        "yardMap": "yard-saobento-23",
        "lotX": 36,
        "paving": "stone",
        "fenceStyle": "cobogo",
        "bodyPos": (64, 121),
        "wingPos": (66, 143),
        "eaveBodyY": 26,
        "eaveWingY": 16,
        "floorBase": "terrazzo",
        "floorKitchen": "hydraulic",
        "floorNiche": "parquet",
        "doorColor": c.TER4,
        "trimColor": c.PLS6,
        "tileColor": c.PURP1,
        "recess": "20-recess",
        "sunX": 56,
        "rugMain": ((44, 124, 102, 150), (c.PURP0, c.BOUG1, c.PLS7, c.IPE4)),
        "rugNiche": ((214, 154, 250, 178), (c.PURP0, c.PURP2, c.PLS6, c.PLS8)),
        "room": [
            ("jardim:prop-salon-vanity", 63, 79),
            ("acacias:20-shelf", 175, 79),
            ("acacias:20-table", 128, 95),
            ("acacias:20-sofa", 16, 142),
            ("acacias:20-water", 56, 175),
            ("acacias:20-desk", 216, 143),
            ("acacias:20-bed", 254, 175),
        ],
        "yardGround": "cotto",
        "yardStyle": "family_laundry",
        "yardEdge": (c.PLS5, c.PLS7),
        "yard": [
            ("acacias:20-washer", 48, 63),
            ("acacias:20-hamper", 118, 63),
            ("acacias:20-flowers", 184, 63),
            ("acacias:20-flowers", 242, 63),
            # breeding spots: (5,6), (11,5), (13,8)
            ("acacias14:bucket", 88, 110),
            ("acacias14:basin", 184, 94),
            ("acacias:20-flowers", 216, 142),
            ("acacias:18-seedlings", 56, 142),
        ],
    },
}


@lru_cache(maxsize=None)
def raw_sprite(name: str) -> Image.Image:
    with Image.open(RAW / f"{name}.png") as im:
        return im.convert("RGBA")


def resolve_prop(ref: str) -> tuple[str, Image.Image]:
    if ref.startswith("jardim:"):
        key = ref.split(":", 1)[1]
        return f"jh-{key}", raw_sprite(key)
    if ref.startswith("acacias:"):
        key = ref.split(":", 1)[1]
        return key, acacias_source(key)
    if ref.startswith("acacias14:"):
        key = ref.split(":", 1)[1]
        return key, acacias14_source(key)
    return ref, raw_sprite(ref)


def street_fence(style: str, number: str, start: int, end: int) -> Image.Image:
    width = end - start
    image = Image.new("RGBA", (width, 26))
    d = ImageDraw.Draw(image)
    pier = c.TER3 if style == "steel" else c.PLS3
    base = c.WOD4 if style in ("iron_green", "iron_blue") else pier
    panel(d, (1, 18, width - 2, 24), c.PLS6, base, c.WOD2)
    if style == "iron_green":
        for x in range(3, width - 3, 5):
            d.line((x, 8, x, 19), c.HLT0, 2)
            d.point((x, 7), c.HLT3)
        d.line((2, 10, width - 3, 10), c.HLT2)
    elif style == "iron_blue":
        for x in range(3, width - 3, 5):
            d.line((x, 8, x, 19), c.BLU1, 2)
            d.point((x, 7), c.BLU4)
        d.line((2, 10, width - 3, 10), c.BLU3)
    elif style == "cobogo":
        for y in (9, 14):
            for x in range(2, width - 4, 6):
                d.rectangle((x, y, x + 5, y + 5), c.PLS6)
                d.polygon([(x + 2, y + 1), (x + 4, y + 2), (x + 3, y + 4), (x + 1, y + 3)], c.PLS0)
    else:
        d.rectangle((2, 7, width - 3, 19), c.ASP2, c.ASP0)
        for x in range(4, width - 4, 4):
            d.line((x, 8, x, 18), c.ASP3)
        d.line((3, 17, width - 4, 17), c.ASP1)
    for x in (0, width - 8):
        d.rectangle((x, 4, x + 5, 23), pier, c.WOD3)
        d.polygon([(x + 5, 4), (x + 7, 2), (x + 7, 21), (x + 5, 24)], c.PLS0)
        d.polygon([(x, 4), (x + 2, 2), (x + 7, 2), (x + 5, 4)], c.PLS6)
    if start == 0:
        panel(d, (width - 21, 9, width - 10, 17), c.PLS8, c.PLS6, c.PLS0)
        for index, char in enumerate(number):
            for y, row in enumerate(DIGITS[char]):
                for x, bit in enumerate(row):
                    if bit == "1":
                        d.point((width - 19 + index * 4 + x, 11 + y), c.BLU1)
    return image


def split_shell(original: Image.Image, eave_y: int, backdrop=None) -> tuple[Image.Image, Image.Image]:
    roof_mask = Image.new("L", original.size)
    eave_y = max(4, min(original.height - 6, eave_y))
    ImageDraw.Draw(roof_mask).rectangle((0, 0, original.width - 1, eave_y), fill=255)
    roof_alpha = ImageChops.multiply(roof_mask, original.getchannel("A"))
    roof = original.copy()
    roof.putalpha(roof_alpha)
    walls = original.copy()
    walls.putalpha(ImageChops.subtract(original.getchannel("A"), roof_alpha))
    cast = Image.new("L", original.size)
    cast.paste(roof_alpha, (2, 4))
    if backdrop is not None:
        foreground, dx, dy = backdrop
        throw = Image.new("L", original.size)
        throw.paste(foreground.getchannel("A"), (dx + 5, dy + 4))
        cast = ImageChops.lighter(cast, throw)
    shade(walls, cast)
    return walls, roof


def build_exterior(key: str, spec: dict) -> Composition:
    floor = Image.new("RGBA", (128, 160))
    with Image.open(c.ROOT / "public/assets/tilesets/serra-clara-tiles.png") as tiles:
        grass = tiles.crop((0, 0, 16, 16))
    for y in range(0, 160, 16):
        for x in range(0, 128, 16):
            floor.paste(grass, (x, y))
    pave(floor, spec["paving"], [(2, 103), (121, 99), (127, 113), (127, 159), (0, 159)])
    if spec["paving"] != "concrete":
        bed_border(
            floor,
            [(2, 126), (18, 128), (25, 139), (37, 145), (35, 154), (2, 154)],
            sum(ord(ch) for ch in key),
            True,
        )
    scene = Composition(floor)
    body_im = raw_sprite(f"{key}-body")
    wing_im = raw_sprite(f"{key}-wing")
    bx, bf = spec["bodyPos"]
    wx, wf = spec["wingPos"]
    occluder = (
        wing_im,
        wx - wing_im.width // 2 - (bx - body_im.width // 2),
        wf - wing_im.height - (bf - body_im.height),
    )
    for part_name, im, center, foot, eave_y, occ in (
        ("body", body_im, bx, bf, spec["eaveBodyY"], occluder),
        ("wing", wing_im, wx, wf, spec["eaveWingY"], None),
    ):
        walls, roof = split_shell(im, eave_y, occ)
        left, top = center - walls.width // 2, foot - walls.height
        scene.place(f"{key}-{part_name}-walls", walls, left, top, foot)
        bbox = roof.getbbox()
        if bbox:
            scene.place(f"{key}-{part_name}-roof", roof.crop(bbox), left + bbox[0], top + bbox[1], foot)
    for left, right in [(0, 46), (66, 128)]:
        fence = street_fence(spec["fenceStyle"], spec["number"], left, right)
        scene.place(f"{key}-fence-{left}", fence, left, 134)
    scene.ground_shadows()
    return scene


def room_door(floor: Image.Image, door_color) -> None:
    d = ImageDraw.Draw(floor)
    d.rectangle((203, 26, 228, 65), c.PLS2, c.WOD2)
    d.rectangle((205, 28, 226, 65), c.WOD2)
    d.rectangle((207, 30, 223, 63), door_color, c.WOD1)
    d.rectangle((209, 32, 221, 46), c.ASP2, c.WOD2)
    d.line((210, 42, 218, 34), c.ASP4)
    d.line((215, 32, 215, 46), c.WOD4)
    d.rectangle((210, 50, 220, 60), outline=c.WOD3)
    d.point((221, 49), c.IPE4)
    panel(d, (202, 63, 228, 67), c.PLS6, c.PLS2, c.WOD2)


def sunlight(floor: Image.Image, start: int, width: int, length: int) -> None:
    mask = Image.new("1", floor.size)
    d = ImageDraw.Draw(mask)
    for a in range(start, start + width, 8):
        d.polygon([(a, 64), (a + 5, 64), (a + length // 2 + 5, 64 + length), (a + length // 2, 64 + length)], fill=1)
    colors = sorted(set(c.P.values()))

    @lru_cache(None)
    def light(ink):
        target = [int(ink[i] * 0.78 + (243, 216, 163)[i] * 0.22) for i in range(3)]
        return min(colors, key=lambda col: sum((col[i] - target[i]) ** 2 for i in range(3)))

    for y in range(64, 65 + length):
        for x in range(start, start + width + length // 2 + 6):
            if 0 <= x < floor.width and 0 <= y < floor.height and mask.getpixel((x, y)):
                floor.putpixel((x, y), light(floor.getpixel((x, y))))


def build_interior(key: str, spec: dict) -> Composition:
    floor = Image.new("RGBA", (288, 224), c.OUT0)
    left_top, left_bottom, east_top = 66, 125, 138
    outline = [
        (29, 60), (257, 60), (257, east_top), (279, east_top), (279, 185), (257, 185),
        (257, 194), (29, 194), (29, left_bottom), (6, left_bottom), (6, left_top), (29, left_top),
    ]
    pave(floor, spec["floorBase"], outline)
    kitchen = [(143, 61), (256, 61), (256, 105), (143, 105)]
    pave(floor, spec["floorKitchen"], kitchen)
    d = ImageDraw.Draw(floor)
    d.line(kitchen + [kitchen[0]], c.WOD6)
    for edge in [outline[1:8], outline[8:] + [outline[0]]]:
        d.line(edge, c.WOD1, 5)
        d.line([(x - 1, y - 1) for x, y in edge], c.WOD7, 2)
    wall = raw_sprite(f"{key}-wall")
    floor.alpha_composite(wall, (30, 64 - wall.height))
    return_x = 30 + wall.width - 1
    d.polygon([(return_x, 17), (return_x + 6, 20), (return_x + 6, 65), (return_x, 63)], fill=c.PLS1, outline=c.WOD4)
    room_door(floor, spec["doorColor"])
    for x, y, w in [(6, left_top, 23), (256, east_top, 24)]:
        panel(d, (x, y - 16, x + w, y + 2), c.WOD9, spec["trimColor"], c.WOD3)
        for sx in range(x + 3, x + w - 2, 5):
            d.line((sx, y - 12, sx, y - 2), c.WOD5)
        d.line((x + 1, y - 1, x + w - 1, y - 1), c.WOD5, 2)
    sunlight(floor, spec["sunX"], 41, 36)
    woven_rug(d, *spec["rugMain"])
    for left, right in [(26, 126), (146, 260)]:
        panel(d, (left, 192, right, 198), c.WOD9, c.WOD4, c.OUT1)
    panel(d, (127, 192, 145, 198), c.PLS7, c.PLS2, c.WOD2)
    woven_rug(d, (125, 179, 146, 188), (c.WOD4, c.WOD7, c.WOD10, c.PLS6))
    scene = Composition(floor)

    # Consola do filtro de barro
    stand = Image.new("RGBA", (37, 36))
    sd = ImageDraw.Draw(stand)
    sd.rectangle((0, 1, 3, 33), c.WOD4, c.WOD2)
    panel(sd, (21, 0, 36, 33), c.PLS6, spec["tileColor"], c.WOD3)
    for yy in range(7, 25, 6):
        for xx in range(24, 34, 5):
            sd.polygon([(xx - 1, yy), (xx, yy - 1), (xx + 1, yy), (xx, yy + 1)], fill=c.PLS5)
    sd.polygon([(1, 19), (6, 15), (27, 15), (22, 19)], fill=c.PLS5, outline=c.PLS1)
    sd.rectangle((1, 20, 22, 21), c.WOD5)
    sd.ellipse((6, 12, 11, 17), fill=c.TER4, outline=c.TER1)
    for xx, yy in [(6, 10), (9, 9), (11, 11)]:
        sd.line((8, 13, xx, yy), c.GRN4, 2)
    scene.place(f"{key}-water-console", stand, 27, 138, 174)

    # Divisória do nicho (mesma passagem livre de 2 tiles da Casa 18!)
    x, foot = 207, 122
    stage = spec["recess"]
    divider = acacias_source(stage).copy()
    if stage != "22-curtain":
        cut = ImageDraw.Draw(divider)
        cut.polygon([(16, divider.height), (16, 16), (19, 12), (23, 10), (43, 10), (47, 13), (48, 17), (48, divider.height)], fill=c.TRANS)
        cut.line([(15, divider.height - 1), (15, 16), (19, 11), (23, 9), (43, 9), (48, 13), (49, 17), (49, divider.height - 1)], c.WOD3, 2)
        cut.line([(17, 16), (20, 13), (24, 11), (42, 11), (46, 14)], c.WOD9)
    scene.place(f"{key}-partition", divider, x, foot - divider.height, foot)

    pave(floor, spec["floorNiche"], [(205, 123), (278, 123), (278, 183), (255, 183), (255, 191), (205, 191)])
    d.line((204, 124, 204, 191), c.WOD5)
    woven_rug(d, *spec["rugNiche"])

    edge_shadow = Image.new("L", floor.size)
    pen = ImageDraw.Draw(edge_shadow)
    pen.polygon([(32, 64), (200, 64), (203, 68), (34, 67)], fill=255)
    pen.polygon([(31, left_bottom), (34, left_bottom + 2), (35, 190), (31, 190)], fill=255)
    shade(floor, edge_shadow)

    for ref, center, bottom in spec["room"]:
        frame_name, im = resolve_prop(ref)
        scene.place(frame_name, im, center - im.width // 2, bottom - im.height)
    scene.ground_shadows()
    return scene


def yard_edges(floor: Image.Image, face, cap) -> None:
    d = ImageDraw.Draw(floor)
    for x in (5, 277):
        d.rectangle((x, 30, x + 6, 207), face, c.WOD3)
        d.line((x + 1, 31, x + 1, 205), cap, 2)
        for y in range(48, 202, 18):
            d.line((x + 1, y, x + 5, y), c.PLS1)
    for left, right in [(5, 126), (146, 283)]:
        panel(d, (left, 200, right, 213), cap, face, c.WOD3)
        for x in range(left, right - 4, 41):
            panel(d, (x, 198, x + 5, 214), cap, face, c.WOD3)
    panel(d, (127, 203, 145, 209), c.PLS6, c.PLS2, c.WOD3)


def build_courtyard(key: str, spec: dict) -> Composition:
    floor = Image.new("RGBA", (288, 224), c.OUT0)
    pave(floor, spec["yardGround"], [(6, 25), (282, 25), (282, 205), (6, 205)])
    seed = sum(ord(ch) for ch in key) * 17
    style = spec["yardStyle"]
    d = ImageDraw.Draw(floor)

    if style == "maracuja_garden":
        pave(floor, "stone", [(95, 37), (167, 37), (157, 78), (136, 108), (127, 154), (153, 201), (118, 201), (98, 153), (105, 111), (121, 80)])
        bed_border(floor, [(10, 82), (52, 80), (80, 91), (94, 98), (91, 112), (65, 120), (48, 135), (14, 142)], seed)
        bed_border(floor, [(274, 109), (255, 117), (236, 127), (219, 136), (195, 157), (198, 181), (229, 195), (275, 196)], seed + 7, True)
    elif style == "herb_garden":
        pave(floor, "stone", [(106, 37), (168, 37), (164, 199), (112, 199)])
        bed_border(floor, [(10, 118), (54, 116), (82, 134), (86, 178), (64, 196), (10, 196)], seed, True)
        bed_border(floor, [(275, 120), (242, 128), (212, 144), (206, 196), (275, 196)], seed + 11, True)
    elif style == "barber_patio":
        pave(floor, "terrazzo", [(10, 36), (156, 36), (156, 86), (10, 86)])
        pave(floor, "stone", [(112, 86), (156, 86), (156, 199), (112, 199)])
        bed_border(floor, [(10, 140), (48, 144), (72, 168), (78, 198), (10, 198)], seed, True)
    elif style == "family_laundry":
        pave(floor, "terrazzo", [(8, 36), (176, 36), (176, 72), (132, 72), (132, 96), (8, 96)])
        pave(floor, "stone", [(222, 102), (276, 102), (276, 198), (192, 198), (192, 170)])
        bed_border(floor, [(10, 140), (38, 148), (62, 174), (76, 198), (10, 198)], seed, True)
    else:  # moto_yard
        pave(floor, "brick", [(8, 35), (126, 35), (126, 68), (94, 79), (8, 79)])
        pave(floor, "stone", [(235, 45), (280, 45), (280, 199), (244, 199), (238, 142)])
        for a, b in [((10, 116), (276, 111)), ((11, 168), (277, 164)), ((99, 79), (94, 199))]:
            d.line((a, b), c.PLS0)
        for i in range(18):
            y = 78 + i * 5
            x = 98 + round(14 * math.sin(i / 12))
            for track in (x, x + 28):
                d.line((track, y + 1, track + 2, y), c.PLS0)
        bed_border(floor, [(9, 162), (25, 172), (32, 192), (28, 198), (9, 198)], seed)

    # Sombra do telheiro esquerdo sobre o pátio
    mask = Image.new("L", floor.size)
    pen = ImageDraw.Draw(mask)
    pen.polygon([(14, 36), (128, 36), (138, 58), (24, 58)], fill=255)
    for x in range(16, 128, 14):
        pen.line((x + 6, 57, x + 9, 63), fill=255, width=2)
    shade(floor, mask)

    yard_edges(floor, *spec["yardEdge"])
    scene = Composition(floor)
    wall = raw_sprite(f"{key}-yard-wall")
    scene.place(f"{key}-yard-wall", wall, 7, 39 - wall.height)
    for ref, center, bottom in spec["yard"]:
        frame_name, im = resolve_prop(ref)
        scene.place(frame_name, im, center - im.width // 2, bottom - im.height)
    scene.ground_shadows()
    return scene


@lru_cache(maxsize=None)
def ipe_yellow(seed: int) -> Image.Image:
    """Ipê-amarelo brasileiro (símbolo da Travessa do Ipê!), 57x58px igual ao ipê-roxo."""
    tree = Image.new("RGBA", (57, 58))
    draw = ImageDraw.Draw(tree)
    draw.polygon(
        [
            (19, 56), (24, 51), (26, 40), (25, 32), (17, 24),
            (10, 20), (12, 17), (22, 22), (29, 31), (36, 23),
            (44, 17), (47, 18), (39, 26), (32, 34), (31, 48),
            (33, 52), (37, 56), (29, 55), (25, 57),
        ],
        c.WOD3,
        c.WOD1,
    )
    draw.line((21, 55, 27, 48, 28, 36, 25, 29, 15, 21), c.WOD7, 2)
    draw.line((29, 45, 30, 34, 39, 24), c.WOD6)
    draw.line((29, 54, 28, 51, 29, 47), c.WOD8)
    rng = Random(seed)
    lobes = [
        (17, 22, 13, 9), (39, 20, 14, 10), (29, 11, 14, 10),
        (9, 20, 8, 7), (45, 15, 9, 7), (17, 12, 11, 8), (31, 7, 9, 6),
    ]
    for index, (x, y, rx, ry) in enumerate(lobes):
        x += rng.randint(-2, 2)
        y += rng.randint(-1, 2)
        c.draw_leaf_cluster(tree, x, y, rx, ry, c.IPE0, c.IPE1, c.IPE3, c.IPE4, seed + index)
        for _ in range(rx * 2):
            dx, dy = rng.randrange(-rx, rx), rng.randrange(-ry, ry)
            if dx * dx / rx ** 2 + dy * dy / ry ** 2 >= 0.80:
                continue
            ink = rng.choice((c.IPE4, c.IPE5, c.IPE6)) if dy < 1 else c.IPE3
            draw.line((x + dx, y + dy, x + dx + 1, y + dy), ink)
            if dy < -2:
                draw.point((x + dx, y + dy - 1), c.IPE6)
    return tree


@lru_cache(maxsize=1)
def all_scenes() -> dict[str, dict[str, Composition]]:
    grouped: dict[str, dict[str, Composition]] = {
        "ipe-houses-surfaces": {},
        "saobento-houses-surfaces": {},
    }
    for key, spec in HOUSES.items():
        bucket = grouped[spec["tileset"]]
        bucket[f"lot-{key}"] = build_exterior(key, spec)
        bucket[spec["interiorMap"]] = build_interior(key, spec)
        bucket[spec["yardMap"]] = build_courtyard(key, spec)
    return grouped


def tileset_regions(tileset_name: str) -> tuple[dict[str, int], int]:
    offsets: dict[str, int] = {}
    y = 0
    for scene_key, scene in all_scenes()[tileset_name].items():
        offsets[scene_key] = y
        y += scene.floor.height
    return offsets, y


def build_jardim_houses_art() -> dict[str, Image.Image]:
    frames: dict[str, Image.Image] = {}
    for tileset_name, bucket in all_scenes().items():
        offsets, height = tileset_regions(tileset_name)
        atlas = Image.new("RGBA", (ATLAS_WIDTH, height))
        for scene_key, scene in bucket.items():
            atlas.alpha_composite(scene.floor, (0, offsets[scene_key]))
            for piece in scene.pieces:
                frames[piece.name] = piece.pixels
        atlas.save(c.ROOT / "public/assets/tilesets" / f"{tileset_name}.png")
    frames["street-ipe-yellow-13"] = ipe_yellow(1301)
    frames["street-ipe-yellow-35"] = ipe_yellow(3501)
    return frames


def dress_jardim_houses(map_id: str, data: dict) -> None:
    street_to_tileset = {
        "travessa-do-ipe": "ipe-houses-surfaces",
        "rua-sao-bento": "saobento-houses-surfaces",
    }
    tileset_name: str | None = street_to_tileset.get(map_id)
    is_street = tileset_name is not None
    if tileset_name is None:
        for ts_name, bucket in all_scenes().items():
            if map_id in bucket:
                tileset_name = ts_name
                break
    if tileset_name is None:
        return

    layers = {layer["name"]: layer for layer in data["layers"]}
    offsets, height = tileset_regions(tileset_name)
    first = max(t["firstgid"] + t["tilecount"] for t in data["tilesets"])
    columns = ATLAS_WIDTH // TILE
    data["tilesets"].append({
        **data["tilesets"][0],
        "name": tileset_name,
        "firstgid": first,
        "image": f"/assets/tilesets/{tileset_name}.png",
        "imagewidth": ATLAS_WIDTH,
        "imageheight": height,
        "columns": columns,
        "tilecount": columns * (height // TILE),
    })

    if is_street:
        zones = [
            (f"lot-{k}", spec["lotX"])
            for k, spec in HOUSES.items()
            if spec["street"] == map_id
        ]
    else:
        zones = [(map_id, 0)]

    objects = layers["objects"]["objects"]
    next_id = max(obj["id"] for obj in objects) + 1
    bucket = all_scenes()[tileset_name]

    for scene_key, start_x in zones:
        scene = bucket[scene_key]
        for y in range(2 if is_street else 0, scene.floor.height // TILE):
            for x in range(scene.floor.width // TILE):
                index = y * data["width"] + start_x + x
                layers["ground_base"]["data"][index] = first + (offsets[scene_key] // TILE + y) * columns + x
                for name in ("ground_detail", "props_low", "entities_y_sort", "overhead"):
                    if is_street and name == "overhead" and y >= 8:
                        continue
                    layers[name]["data"][index] = 0
        for p in scene.pieces:
            objects.append({
                "id": next_id,
                "name": p.name,
                "type": "prop_ysort",
                "x": start_x * TILE + p.x,
                "y": p.y,
                "width": p.pixels.width,
                "height": p.foot - p.y,
                "properties": [{"name": "frame", "type": "string", "value": p.name}],
            })
            next_id += 1

    # Ipês floridos nas divisas das calçadas (amarelos na Travessa do Ipê, roxos na Rua São Bento!)
    if is_street:
        from acacias_passages import ipe as ipe_purple

        tree_specs = (
            [("street-ipe-yellow-13", ipe_yellow(1301), 13, 10), ("street-ipe-yellow-35", ipe_yellow(3501), 35, 10)]
            if map_id == "travessa-do-ipe"
            else [("street-ipe-35", ipe_purple(35), 13, 10), ("street-ipe-45", ipe_purple(45), 35, 10)]
        )
        for tname, tim, col, row in tree_specs:
            foot = (row + 1) * TILE
            layers["collisions"]["data"][row * data["width"] + col] = 96
            objects.append({
                "id": next_id,
                "name": tname,
                "type": "prop_ysort",
                "x": col * TILE + TILE // 2 - tim.width // 2,
                "y": foot - tim.height,
                "width": tim.width,
                "height": tim.height,
                "properties": [{"name": "frame", "type": "string", "value": tname}],
            })
            next_id += 1

    data["nextobjectid"] = next_id
