"""Arte da casa 14 em resolução nativa. A luz vem do canto superior esquerdo."""
from __future__ import annotations

import json
from functools import lru_cache
from PIL import Image, ImageDraw

import palette as c


RAW = c.ROOT / "assets/raw/acacias-14"
PUBLIC = c.ROOT / "public/assets"
TILESET = "acacias-14-floors"
ROOM_SIZE = (288, 224)

# Centros das bases dos móveis, em pixels do mundo. Os pés das peças coincidem
# com as colisões do mapa anterior, inclusive nos três focos da vistoria.
PLACEMENTS = {
    "rua-das-acacias": [("facade", 483, 163)],
    "int-house-acacias-14": [
        ("sink", 64, 79), ("stove", 174, 79), ("table", 128, 95),
        ("cabinet", 21, 90), ("sitting-alcove", 14, 146), ("filter", 56, 175),
        ("bedroom-transom", 234, 139), ("journal", 216, 143), ("bed-alcove", 267, 175),
    ],
    "yard-acacias-14": [
        ("washhouse", 144, 38), ("basin", 49, 63), ("trellis", 120, 63),
        ("laundry-basket", 184, 64), ("banana", 231, 64), ("fern", 250, 64),
        ("fern", 72, 110), ("bucket", 152, 95),
    ],
}


def source(name):
    return Image.open(RAW / (name + ".png")).convert("RGBA")


@lru_cache(maxsize=None)
def shadow_color(color):
    """Esfria e escurece o material sem apagar o desenho do piso."""
    r, g, b, _ = color
    return min(c.P.values(), key=lambda ink:
               2 * (ink[0] - r * .76) ** 2 + 4 * (ink[1] - g * .78) ** 2 +
               2 * (ink[2] - b * .85) ** 2)


def cast_shadow(floor, sprite, center, bottom):
    mask = Image.new("1", floor.size)
    pen = ImageDraw.Draw(mask)
    alpha = sprite.getchannel("A")
    for y in range(sprite.height):
        elevation = sprite.height - y
        for x in range(sprite.width):
            if alpha.getpixel((x, y)):
                pen.point((center - sprite.width // 2 + x + elevation // 4,
                           bottom - 2 + elevation // 8), fill=1)
    bounds = mask.getbbox()
    if bounds:
        for y in range(bounds[1], bounds[3]):
            for x in range(bounds[0], bounds[2]):
                if mask.getpixel((x, y)):
                    floor.putpixel((x, y), shadow_color(floor.getpixel((x, y))))


def panel(draw, bounds, top, face, edge):
    x, y, end, bottom = bounds
    draw.rectangle(bounds, face, edge)
    draw.rectangle((x + 1, y + 1, end - 1, y + 2), top)


def woven_rug(draw, box, colors):
    x, y, right, bottom = box
    edge, field, stitch, bright = colors
    for px in range(x + 2, right - 1, 3):
        draw.line((px, y - 2, px, bottom + 2), stitch)
    draw.rounded_rectangle(box, radius=5, fill=field, outline=edge)
    draw.rounded_rectangle((x+2, y+2, right-2, bottom-2), radius=4, outline=stitch)
    mid = (y + bottom) // 2
    for px in range(x+9, right-5, 10):
        draw.polygon([(px-4, mid),(px, mid-3),(px+4, mid),(px, mid+3)], fill=stitch)
        draw.line((px-1, mid, px+1, mid), bright)
    for py in [y+5, bottom-5]:
        draw.line((x+6, py, right-6, py), edge)


def room_floor():
    room = Image.new("RGBA", ROOM_SIZE, c.OUT0)
    room.alpha_composite(source("parquet-and-tile"), (7,52))
    d = ImageDraw.Draw(room)
    # Paredes em corte. Nichos laterais acolhem o sofá e a cama dentro da
    # alvenaria já bloqueada, mantendo a circulação da planta original.
    d.rectangle((0,0,287,18),c.OUT0)
    d.rectangle((0,19,27,60),c.OUT0)
    d.rectangle((0,61,6,151),c.OUT0)
    d.rectangle((0,152,27,202),c.OUT0)
    d.rectangle((260,0,287,117),c.OUT0)
    d.rectangle((281,118,287,183),c.OUT0)
    d.rectangle((260,184,287,223),c.OUT0)
    d.rectangle((0,197,287,223),c.OUT0)
    wall = source("kitchen-wall")
    room.alpha_composite(wall.crop((0,0,163,48)), (30,16))
    room.alpha_composite(wall.crop((163,0,226,48)), (193,20))
    panel(d,(29,12,192,21),c.WOD9,c.WOD4,c.WOD1)
    panel(d,(192,16,258,25),c.WOD9,c.WOD4,c.WOD1)
    for x,y,end in [(27,15,63),(6,60,150),(27,149,194),(255,21,120),(279,117,185),(255,184,194)]:
        d.rectangle((x,y,x+4,end),c.WOD3,c.OUT1)
        d.line((x+1,y+1,x+1,end-1),c.WOD8)
    for box in [(6,59,30,64),(6,148,30,152),(255,116,283,121),(255,182,283,187)]:
        panel(d,box,c.WOD9,c.WOD5,c.WOD1)
    # Cabeceira recuada, lambri do canto de leitura e pilastras do vão.
    d.rectangle((259,122,278,143),c.PLS5)
    for x in range(260,279,5):
        d.line((x,123,x,142),c.PLS4)
    panel(d,(7,85,30,105),c.WOD8,c.HLT2,c.WOD2)
    for x in range(8,30,6):
        d.line((x,89,x,103),c.HLT1)
    panel(d,(207,30,226,68),c.WOD8,c.WOD3,c.WOD1)
    d.rectangle((209,33,223,65),c.HLT1)
    d.rectangle((211,35,221,49),c.HLT4,c.HLT0)
    for py in (39,44):
        d.line((211,py,221,py),c.HLT2)
    d.rectangle((211,53,221,63),c.HLT2,c.HLT0)
    d.point((221,52),c.IPE4)
    panel(d,(206,66,226,69),c.PLS6,c.PLS2,c.WOD2)
    woven_rug(d,(37,126,108,148),(c.HLT0,c.HLT2,c.MINT1,c.PLS7))
    woven_rug(d,(127,181,145,190),(c.WOD3,c.TER4,c.TER7,c.PLS7))
    for x,end in [(27,126),(146,259)]:
        panel(d,(x,191,end,199),c.WOD9,c.WOD4,c.OUT1)
    panel(d,(127,192,145,199),c.PLS6,c.PLS2,c.WOD2)
    return room


def yard_floor():
    yard = Image.new("RGBA", ROOM_SIZE, c.OUT0)
    yard.alpha_composite(source("courtyard-ground"), (7,25))
    d = ImageDraw.Draw(yard)
    # Canaleta e grelha da vistoria.
    d.line((266,36,266,69,234,101),c.PLS1,3)
    d.line((265,36,265,68,233,100),c.PLS5)
    d.ellipse((222,99,242,111),fill=c.PLS1)
    d.ellipse((224,98,240,109),fill=c.ASP2,outline=c.PLS6)
    for x in range(227,239,3):
        d.line((x,100,x-1,107),c.ASP0)
    d.line((228,108,232,108),c.BLU6)
    for x in (4,277):
        d.rectangle((x,27,x+6,211),c.PLS1,c.WOD3)
        d.line((x+1,28,x+1,209),c.PLS6)
        for y in range(44,210,21):
            d.line((x+2,y,x+5,y),c.PLS2)
    for x,end in [(4,126),(146,283)]:
        panel(d,(x,204,end,218),c.TER6,c.PLS3,c.WOD3)
        for post in range(x,end-2,42):
            panel(d,(post,201,post+5,218),c.TER7,c.PLS2,c.WOD3)
    panel(d,(127,205,145,211),c.PLS6,c.PLS3,c.WOD3)
    d.rectangle((0,219,287,223),c.OUT0)
    return yard


def build_art(extra_frames=None):
    atlas_dir = PUBLIC / "atlases"
    atlas_dir.mkdir(parents=True, exist_ok=True)
    # As caixas do atlas guardam o tamanho real; o empacotamento usa células de 16px.
    atlas_width = 384
    frames = {}
    x = y = row_height = 0
    decor = {name for placements in PLACEMENTS.values() for name, _, _ in placements}
    sprites = [(name, source(name)) for name in sorted(decor)]
    if extra_frames:
        sprites.extend(sorted(extra_frames.items()))
    for name, sprite in sorted(sprites, key=lambda entry: -entry[1].height):
        w,h = sprite.size
        if x+w > atlas_width:
            y += row_height
            x = row_height = 0
        frames[name] = {"frame":{"x":x,"y":y,"w":w,"h":h}}
        x += (w+15)//16*16
        row_height = max(row_height,(h+15)//16*16)
    atlas = Image.new("RGBA", (atlas_width, y + row_height))
    for name, sprite in sprites:
        frame = frames[name]["frame"]
        atlas.alpha_composite(sprite, (frame["x"], frame["y"]))
    atlas.save(atlas_dir/"scenery.png")
    (atlas_dir/"scenery.json").write_text(json.dumps({"frames":frames},indent=2),encoding="utf8")
    floors = Image.new("RGBA",(288,448))
    for name, floor, offset in [
        ("int-house-acacias-14",room_floor(),0),("yard-acacias-14",yard_floor(),224)
    ]:
        for frame,cx,bottom in PLACEMENTS[name]:
            cast_shadow(floor, source(frame), cx, bottom)
        floors.alpha_composite(floor,(0,offset))
    floors.save(PUBLIC/"tilesets"/(TILESET+".png"))


def dress_residence(map_id, data):
    if map_id not in PLACEMENTS:
        return
    layers = {layer["name"]: layer for layer in data["layers"]}
    street = map_id == "rua-das-acacias"
    for y in (range(2,10) if street else range(data["height"])):
        for x in (range(26,34) if street else range(data["width"])):
            index = y*data["width"]+x
            for layer in ("ground_detail","props_low","entities_y_sort","overhead"):
                layers[layer]["data"][index] = 0
            if street:
                layers["ground_base"]["data"][index] = 1 if y<9 else 9
            else:
                offset = 252 if map_id.startswith("yard") else 0
                layers["ground_base"]["data"][index] = 257+offset+index
    if not street:
        data["tilesets"].append({
            **data["tilesets"][0],"firstgid":257,"name":TILESET,"image":"/assets/tilesets/"+TILESET+".png",
            "imagewidth":288,"imageheight":448,"columns":18,"tilecount":504,
        })
    objects = layers["objects"]["objects"]
    next_id = max(obj["id"] for obj in objects)+1
    for frame,cx,bottom in PLACEMENTS[map_id]:
        with Image.open(RAW/(frame+".png")) as sprite:
            w,h = sprite.size
        objects.append({
            "id":next_id,"name":f"{frame}-{cx}","type":"prop_ysort","x":cx-w//2,"y":bottom-h,
            "width":w,"height":h,"properties":[{"name":"frame","type":"string","value":frame}],
        })
        next_id += 1
    data["nextobjectid"] = next_id
