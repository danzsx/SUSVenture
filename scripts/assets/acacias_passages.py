"""Passagens entre os lotes da Rua das Acácias e seus ipês de calçada."""
from functools import lru_cache
from random import Random

from PIL import Image, ImageDraw

import palette as c
from acacias_14_art import source as residence_sprite
from acacias_houses import pave

TILE = 16
TILESET = "acacias-passages"
# Coluna no mapa, largura em tiles. As faixas no atlas seguem esta mesma ordem.
PASSAGES = ((24, 2), (34, 2), (44, 2), (54, 1))
TREE_COLUMNS = (35, 45)
HEIGHT = 12 * TILE


def stairway():
    """Lances de largura inteira, ligados por patamares com a mesma cota visual."""
    image = Image.new("RGBA", (32, HEIGHT))
    d = ImageDraw.Draw(image)
    d.rectangle((0, 0, 31, 159), c.PLS4)
    for y in range(0, 159, 8):
        if y in (32, 88, 144):
            continue
        d.rectangle((2, y, 29, y + 4), c.PLS5)
        d.line((2, y + 4, 29, y + 4), c.PLS7)
        d.rectangle((2, y + 5, 29, y + 7), c.PLS2)
        d.point((5 + (y * 7) % 20, y + 2), c.PLS4)
    for x in (0, 30):
        d.rectangle((x, 0, x + 1, 159), c.PLS1)
        d.line((x, 0, x, 158), c.PLS6)
    for y in (34, 90, 156):
        d.line((3, y, 28, y), c.PLS3)
        d.line((3, y + 1, 28, y + 1), c.PLS6)
    return image


def side_path(column, width):
    image = Image.new("RGBA", (width, HEIGHT))
    d = ImageDraw.Draw(image)
    rng = Random(column)
    # As bordas se perdem na grama ao fundo e se abrem na soleira da calçada.
    left = [(0, 160), (1, 136), (4, 108), (8, 95), (7, 81), (12, 72)]
    right = [(15, 69), (18, 76), (18, 84), (22, 89), (23, 101),
             (width - 3, 123), (width - 1, 148), (width - 1, 160)]
    if width == TILE:
        left = [(0, 160), (2, 129), (5, 103), (6, 78)]
        right = [(10, 76), (11, 103), (14, 135), (15, 160)]
    outline = left + right
    pave(image, "concrete" if column == 34 else "stone", outline)
    d.line(left, fill=c.GRN2)
    d.line(right, fill=c.WOD4)
    if column == 34:
        for y in (75, 87, 100, 116, 135, 151):
            x = 11 + rng.randint(-2, 2)
            end = min(width - 2, x + (y // 18) + 4)
            slab = [(x, y), (end - 1, y - 1), (end + 1, y + 3),
                    (end - 1, y + 5), (x - 3, y + 5), (x - 3, y + 2)]
            d.polygon(slab, fill=c.PLS4, outline=c.PLS1)
            d.line(slab[:2], fill=c.PLS6)
    # Forração dos quintais invade as juntas e dissolve o limite do piso.
    for x, y in left[1:] + right[:-1]:
        for _ in range(4):
            px, py = x + rng.randint(-2, 2), y - rng.randint(0, 5)
            c.draw_leaf_cluster(image, px, py, 3, 2, c.GRN2, c.GRN3, c.GRN5, c.GRN6, py)
            d.line((px, py, px - 1, py - 3), c.GRN5)
    # Canaleta transversal ao fim da passagem de serviço.
    if column == 54:
        d.rectangle((2, 152, width - 2, 156), c.ASP3, c.PLS2)
        for x in range(4, width - 2, 3):
            d.line((x, 153, x - 1, 155), c.ASP1)
    if column in (34, 44):
        # A gola no passeio prolonga a terra da divisa até o pé do tronco.
        d.ellipse((15, 163, 31, 176), fill=c.PLS2)
        d.ellipse((15, 161, 31, 174), fill=c.PLS6, outline=c.PLS3)
        d.ellipse((17, 163, 30, 173), fill=c.WOD3)
        for _ in range(14):
            x, y = rng.randrange(width), rng.randrange(160, 186)
            d.line((x, y, x + 1, y), rng.choice((c.PURP2, c.PLS4, c.BOUG3)))
    return image


@lru_cache(None)
def ipe(column):
    """Copa, bifurcação e raízes formam uma peça com o pé na colisão do tronco."""
    tree = Image.new("RGBA", (57, 58))
    draw = ImageDraw.Draw(tree)
    draw.polygon([(19, 56), (24, 51), (26, 40), (25, 32), (17, 24),
                  (10, 20), (12, 17), (22, 22), (29, 31), (36, 23),
                  (44, 17), (47, 18), (39, 26), (32, 34), (31, 48),
                  (33, 52), (37, 56), (29, 55), (25, 57)], c.WOD3, c.WOD1)
    draw.line((21, 55, 27, 48, 28, 36, 25, 29, 15, 21), c.WOD7, 2)
    draw.line((29, 45, 30, 34, 39, 24), c.WOD6)
    draw.line((29, 54, 28, 51, 29, 47), c.WOD8)
    rng = Random(column)
    # Massas assimétricas e reentrâncias deixam os ramos visíveis entre as flores.
    lobes = [(17, 22, 13, 9), (39, 20, 14, 10), (29, 11, 14, 10),
             (9, 20, 8, 7), (45, 15, 9, 7), (17, 12, 11, 8), (31, 7, 9, 6)]
    for index, (x, y, rx, ry) in enumerate(lobes):
        x += rng.randint(-2, 2)
        y += rng.randint(-1, 2)
        c.draw_leaf_cluster(tree, x, y, rx, ry, c.OUT2, c.PURP0, c.PURP1, c.PURP2, column + index)
        for _ in range(rx * 2):
            dx, dy = rng.randrange(-rx, rx), rng.randrange(-ry, ry)
            if dx * dx / rx ** 2 + dy * dy / ry ** 2 >= .80:
                continue
            ink = rng.choice((c.PURP2, c.BOUG3, c.ACC5)) if dy < 1 else c.PURP1
            draw.line((x + dx, y + dy, x + dx + 1, y + dy), ink)
            if dy < -2:
                draw.point((x + dx, y + dy - 1), c.BOUG3)
    return tree


def build_passage_art():
    sheet = Image.new("RGBA", (sum(width for _, width in PASSAGES) * TILE, HEIGHT))
    offset = 0
    for column, width in PASSAGES:
        image = stairway() if column == 24 else side_path(column, width * TILE)
        sheet.alpha_composite(image, (offset, 0))
        offset += width * TILE
    sheet.save(c.ROOT / "public/assets/tilesets" / (TILESET + ".png"))
    return {f"street-ipe-{column}": ipe(column) for column in TREE_COLUMNS}


def dress_passages(data):
    layers = {layer["name"]: layer for layer in data["layers"]}
    first = max(tiles["firstgid"] + tiles["tilecount"] for tiles in data["tilesets"])
    columns = sum(width for _, width in PASSAGES)
    data["tilesets"].append({
        **data["tilesets"][0], "name": TILESET, "firstgid": first,
        "image": f"/assets/tilesets/{TILESET}.png", "imagewidth": columns * TILE,
        "imageheight": HEIGHT, "columns": columns, "tilecount": columns * (HEIGHT // TILE),
    })
    offset = 0
    for column, width in PASSAGES:
        for y in range(HEIGHT // TILE):
            for x in range(width):
                index = y * data["width"] + x + column
                layers["ground_detail"]["data"][index] = first + y * columns + offset + x
        offset += width
    plants = [(f"street-ipe-{col}", ipe(col), col, 10) for col in TREE_COLUMNS]
    plants.append(("banana", residence_sprite("banana"), 44, 7))
    for name, image, column, row in plants:
        foot = (row + 1) * TILE
        index = row * data["width"] + column
        layers["collisions"]["data"][index] = 96
        layers["objects"]["objects"].append({
            "id": data["nextobjectid"], "name": name, "type": "prop_ysort",
            "x": column * TILE + TILE // 2 - image.width // 2, "y": foot - image.height,
            "width": image.width, "height": image.height,
            "properties": [{"name": "frame", "type": "string", "value": name}],
        })
        data["nextobjectid"] += 1
