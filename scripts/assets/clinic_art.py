"""Composição da UBS em pixels nativos e emissão das camadas Tiled da unidade."""
from functools import lru_cache
import json
from random import Random

from PIL import Image, ImageDraw

import palette as c
from acacias_14_art import source as house_prop
from acacias_houses import Composition, material, bed_border

RAW = c.ROOT / "assets/raw/ubs"
PLAN = json.loads((RAW / "layout.json").read_text(encoding="utf-8-sig"))
TILESET = "ubs-surfaces"
WIDTH, HEIGHT = PLAN["width"] * 16, PLAN["height"] * 16
LOT = (208, 176)
TONES = {
    "green": (c.HLT1, c.HLT2, c.MINT0, c.MINT1),
    "blue": (c.BLU1, c.BLU2, c.BLU3, c.BLU7),
    "clay": (c.TER1, c.TER3, c.TER5, c.TER7),
    "wood": (c.WOD2, c.WOD5, c.WOD7, c.WOD10),
}


@lru_cache(None)
def sprite(name):
    if name in ("journal", "fern", "filter"):
        return house_prop(name)
    with Image.open(RAW / (name + ".png")) as im:
        return im.convert("RGBA")


def tile_floor(image, box, colors, size=24):
    """Placas de granilite: junta fina, agregado esparso e variação entre lotes."""
    x, y, end, bottom = box
    face, grout, fleck = colors
    d = ImageDraw.Draw(image)
    d.rectangle(box, face)
    for px in range(x, end, size):
        d.line((px,y,px,bottom),grout)
    for py in range(y, bottom, size):
        d.line((x,py,end,py),grout)
    rng = Random(x * 31 + y)
    for _ in range((end-x)*(bottom-y)//115):
        px, py = rng.randint(x,end-1), rng.randint(y,bottom-1)
        d.line((px,py,px+int(rng.random()<.25),py), fleck)


# Letreiro de esmalte. Cada linha ocupa três pixels, inclusive nos acentos.
GLYPHS = {
    "A":"25755","B":"65656","C":"34443","D":"65556","E":"74647","F":"74644",
    "I":"72227","L":"44447","M":"57755","N":"57775","O":"25552","P":"65644",
    "Q":"25537","G":"34753","R":"65655","S":"34216","U":"55557","V":"55552","W":"55575",
    ".":"00002","Í":"72227","Á":"25755","Ç":"34443","Ã":"25755",
}


def plaque(image,x,y,label,tone):
    d=ImageDraw.Draw(image)
    end=x+len(label)*4+3
    d.rectangle((x+1,y+1,end+1,y+10),c.PLS1)
    d.rectangle((x,y,end,y+9),tone)
    for i,char in enumerate(label):
        tx=x+3+i*4
        for row,bits in enumerate(GLYPHS[char]):
            for col in range(3):
                if int(bits) & (4>>col):
                    d.point((tx+col,y+3+row),c.PLS8)
        if char in "ÁÍ":
            d.point((tx+2,y+1),c.PLS8)
        if char=="Ã":
            d.line((tx,y+1,tx+2,y+1),c.PLS8)
        if char=="Ç":
            d.point((tx+1,y+8),c.PLS8)


def partition(scene, solids, left, right, row, tone, label=None, tall=False):
    """O topo e a face pertencem à mesma peça Y-sort da base bloqueada."""
    if right < left:
        return
    foot=(row+1)*16
    height=27 if tall else 16
    width=(right-left+1)*16
    wall=Image.new("RGBA",(width,height))
    d=ImageDraw.Draw(wall)
    deep,mid,body,bright=TONES[tone]
    d.rectangle((0,0,width-1,height-1),c.PLS5,c.OUT2)
    d.rectangle((1,1,width-2,5),c.PLS7)
    d.line((1,1,width-2,1),c.PLS9)
    d.line((0,6,width-1,6),c.PLS2)
    d.rectangle((1,height-7,width-2,height-3),body)
    d.line((1,height-8,width-2,height-8),bright)
    d.line((0,height-2,width-1,height-2),mid)
    d.line((width-2,5,width-2,height-2),deep)
    if tall and label in ("RECEPÇÃO","ESPERA"):
        mural = sprite("mural")
        start = 0 if label=="RECEPÇÃO" else mural.width-width
        wall.alpha_composite(mural.crop((start,0,start+width,height-5)),(0,5))
    if label:
        plaque(wall,2,2 if label in ("RECEPÇÃO","ESPERA") else 6 if tall else 3,label,deep)
    scene.place(f"ubs-wall-{row}-{left}",wall,left*16,foot-height)
    solids.update((i,row) for i in range(left,right+1))


def upright(image,solids,col,top,bottom):
    x=col*16
    y=top*16
    end=(bottom+1)*16-1
    d=ImageDraw.Draw(image)
    d.rectangle((x,y,x+15,end),c.PLS4,c.OUT2)
    d.rectangle((x+2,y+1,x+9,end-2),c.PLS7)
    d.line((x+2,y+1,x+2,end-3),c.PLS9)
    d.rectangle((x+12,y+2,x+14,end-2),c.PLS1)
    d.line((x+16,y+4,x+16,end),c.PLS3)
    solids.update((col,j) for j in range(top,bottom+1))


def north_wall(image,room):
    d=ImageDraw.Draw(image)
    x,end=room["left"]*16,(room["right"]+1)*16-1
    top=12 if room["tone"] in ("wood","green") else 17
    finish = {"CLÍNICA":"clinic-wall","ENFERMAGEM":"vaccine-wall","ACS":"acs-wall",
              "COPA":"pantry-wall","EQUIPE":"meeting-wall"}[room["label"]]
    d.rectangle((x,top-3,end,63),c.PLS5,c.OUT2)
    d.line((x+1,top-2,end-1,top-2),c.PLS8)
    image.alpha_composite(sprite(finish),(x,63-sprite(finish).height))
    d.line((x+2,64,end,64),c.PLS3,2)
    # Manchas oblíquas de luz mantêm a modulação do revestimento sob o caixilho.
    for start,width in room["windows"]:
        mask=Image.new("1",(width+15,25))
        pen=ImageDraw.Draw(mask)
        for n in range(0,width-4,9):
            pen.polygon([(n,0),(n+6,0),(n+18,23),(n+12,23)],fill=1)
        light={c.PLS5:c.PLS6,c.PLS6:c.PLS7,c.PLS7:c.PLS8,c.ASP5:c.ASP6,
               c.PLS4:c.PLS5,c.ASP4:c.ASP5}
        for py in range(mask.height):
            for px in range(mask.width):
                if mask.getpixel((px,py)):
                    pos=(start+px,65+py)
                    ink=image.getpixel(pos)
                    image.putpixel(pos,light.get(ink,ink))


def baseboard_openings(scene,solids,room,row,tall):
    a,b,door=room["left"],room["right"],room["door"]
    runs=[(a,door-1),(door+2,b)]
    label_run=max(runs,key=lambda p:p[1]-p[0])
    for start,end in runs:
        partition(scene,solids,start,end,row,room["tone"],
                  room["label"] if (start,end)==label_run else None,tall)
    x,y=door*16,(row+1)*16
    d=ImageDraw.Draw(scene.floor)
    d.rectangle((x,y-4,x+31,y-1),c.PLS3)
    d.line((x+1,y-4,x+30,y-4),c.PLS8)


@lru_cache(None)
def interior():
    floor=Image.new("RGBA",(WIDTH,HEIGHT),c.OUT1)
    scene=Composition(floor)
    solids=set()
    # Alas dianteiras mais profundas que o vestíbulo de entrada.
    tile_floor(floor,(16,45,623,303),(c.PLS6,c.PLS5,c.PLS7))
    d=ImageDraw.Draw(floor)
    for room in PLAN["northRooms"]:
        left,end=room["left"]*16,(room["right"]+1)*16-1
        if room["tone"] in ("clay","wood"):
            tile_floor(floor,(left,48,end,143),(c.PLS5,c.PLS4,c.PLS6),22)
        if room["label"] in ("CLÍNICA","ENFERMAGEM"):
            tile_floor(floor,(left,48,end,143),(c.ASP5,c.ASP4,c.ASP6),24)
        if room["label"]=="COPA":
            floor.paste(material("cotto",(end-left+1,95)),(left,48))
        north_wall(floor,room)
        baseboard_openings(scene,solids,room,8,False)
    floor.alpha_composite(sprite("district-map"),(292,22))
    # Rodapé do corredor, duas guias de granilite e emenda de latão.
    tile_floor(floor,(16,144,623,177),(c.PLS7,c.PLS6,c.PLS5),32)
    for y in (149,170):
        d.line((16,y,623,y),c.PLS3)
        d.line((16,y+1,623,y+1),c.PLS5)
    for col in (8,15,23,30):
        upright(floor,solids,col,1,8)
    for col in (0,39):
        upright(floor,solids,col,1,18)
    for room in PLAN["southRooms"]:
        left,end=room["left"]*16,(room["right"]+1)*16-1
        tile_floor(floor,(left,178,end,303),(c.PLS7,c.PLS6,c.PLS5)
                   if room["tone"]=="blue" else (c.PLS6,c.PLS5,c.PLS4),20)
        if room["label"] in ("VACINA","WC"):
            tile_floor(floor,(left,178,end,303),(c.ASP5,c.ASP4,c.ASP6),24)
        baseboard_openings(scene,solids,room,11,True)
    # Tapete de ladrilho hidráulico assenta as longarinas na área de espera.
    floor.paste(material("hydraulic",(53,63)),(106,216))
    d.rectangle((105,215,159,279),outline=c.WOD8)
    d.rectangle((103,213,161,281),outline=c.PLS3)
    for col in (16,23,31):
        upright(floor,solids,col,11,18)
    # Duas cabines abertas para o lavatório compartilhado.
    upright(floor,solids,35,12,14)
    partition(scene,solids,32,32,15,"blue")
    partition(scene,solids,37,38,15,"blue")
    for a,b in [(1,12),(17,38)]:
        partition(scene,solids,a,b,18,"wood")
    # A porta recuada dá um endereço visual ao mesmo portal do fluxo de expediente.
    d.rectangle((13*16,258,16*16-1,HEIGHT-1),c.OUT1)
    for x in (207,255):
        d.rectangle((x,254,x+3,290),c.PLS3,c.OUT2)
    d.rectangle((221,249,254,257),c.ASP2,c.OUT2)
    for x in range(223,254,3):
        d.line((x,250,x,255),c.ASP4)
    # Portas de vidro abertas, trilho de alumínio e o primeiro patamar externo.
    d.rectangle((222,256,255,268),c.PLS4,c.ASP2)
    d.line((223,257,254,257),c.PLS8)
    d.line((222,266,254,266),c.ASP4)
    for px in (222,250):
        d.rectangle((px,237,px+5,258),c.BLU7,c.ASP2)
        d.line((px+2,239,px+2,253),c.BLU9)
        d.point((px+3,248),c.PLS8)
    d.rectangle((224,230,252,245),c.HLT1,c.WOD2)
    for py in range(232,245,3):
        d.line((226,py,250,py),c.HLT2)
    partition(scene,solids,13,13,16,"wood")
    solids.update((col,row) for col in range(13,16) for row in range(17,20))
    solids.update((col,row) for col in range(40) for row in (0,1,2,3,19))
    solids.update((col,16) for col in (14,15))
    # Mapas, fichas, estações de trabalho e material clínico têm pegada própria.
    for name,cx,foot,depth in PLAN["furniture"]:
        im=sprite(name)
        scene.place("ubs-"+name,im,cx-im.width//2,foot-im.height)
        row=(foot-1)//16
        solids.update((col,r) for col in range((cx-im.width//2+4)//16,(cx+im.width//2-5)//16+1)
                      for r in range(row-depth+1,row+1))
    scene.ground_shadows()
    return scene,solids


@lru_cache(None)
def exterior():
    # Recorte do lote da rua. Preserva a malha da calçada nos encontros laterais.
    floor=Image.new("RGBA",LOT)
    tiles=Image.open(c.ROOT/"public/assets/tilesets/serra-clara-tiles.png").convert("RGBA")
    for y in range(0,LOT[1],16):
        for x in range(0,LOT[0],16):
            gid=10 if y>=160 else 9 if y>=112 else 1
            tx=(gid-1)%16*16
            floor.paste(tiles.crop((tx,0,tx+16,16)),(x,y))
    d=ImageDraw.Draw(floor)
    # Faixa tátil da marquise até a faixa de pedestres na rua.
    for y in range(123,LOT[1],4):
        d.rectangle((99,y,108,y+3),c.TER6)
        for x in (100,103,106):
            d.line((x,y,x,y+2),c.IPE3)
    d.rectangle((94,161,114,175),c.PLS4)
    d.line((94,161,94,174),c.PLS6)
    d.line((114,161,114,174),c.PLS2)
    for x in (99,102,105,108):
        d.line((x,161,x,174),c.IPE3)
    bed_border(floor,[(0,106),(29,106),(32,121),(23,130),(0,130)],83,True)
    scene=Composition(floor)
    im=sprite("facade")
    scene.place("ubs-facade",im,-2,130-im.height,126)
    return scene


def build_clinic_art():
    room,_=interior()
    lot=exterior()
    sheet=Image.new("RGBA",(WIDTH,HEIGHT+LOT[1]))
    sheet.alpha_composite(room.floor)
    sheet.alpha_composite(lot.floor,(0,HEIGHT))
    sheet.save(c.ROOT/"public/assets/tilesets"/(TILESET+".png"))
    return {p.name:p.pixels for scene in (room,lot) for p in scene.pieces}


def dress_clinic(map_id,data):
    street=map_id=="rua-das-acacias"
    if not street and map_id!="ubs-jardim-esperanca":
        return
    layers = {layer["name"]: layer for layer in data["layers"]}
    first = max(tiles["firstgid"] + tiles["tilecount"] for tiles in data["tilesets"])
    columns = WIDTH // 16
    height = HEIGHT + LOT[1]
    data["tilesets"].append({
        **data["tilesets"][0], "name": TILESET, "firstgid": first,
        "image": f"/assets/tilesets/{TILESET}.png", "imagewidth": WIDTH,
        "imageheight": height, "columns": columns, "tilecount": columns * (height // 16),
    })
    room, solids = interior()
    scene = exterior() if street else room
    x0, y0 = (11, 2) if street else (0, 0)
    offset = (HEIGHT // 16) * columns if street else 0
    for y in range(scene.floor.height // 16):
        for x in range(scene.floor.width // 16):
            index = (y + y0) * data["width"] + x + x0
            layers["ground_base"]["data"][index] = first + offset + y * columns + x
            for name in ("props_low", "ground_detail", "entities_y_sort", "overhead"):
                # Preserva mobiliário da calçada e a copa do ipê junto à divisa.
                sidewalk = y + y0 >= 10 and name != "ground_detail"
                street_tree = name == "overhead" and x == 0 and y + y0 >= 8
                if street and (sidewalk or street_tree):
                    continue
                layers[name]["data"][index] = 0
            if not street:
                layers["collisions"]["data"][index] = 96 if (x, y) in solids else 0
    objects = layers["objects"]["objects"]
    if not street:
        for obj in objects:
            if obj["name"] in PLAN["anchors"]:
                x, y = PLAN["anchors"][obj["name"]]
                obj.update(x=round(x * 16), y=round(y * 16))
    next_id = max(obj["id"] for obj in objects) + 1
    for piece in scene.pieces:
        objects.append({
            "id": next_id, "name": piece.name, "type": "prop_ysort",
            "x": x0 * 16 + piece.x, "y": y0 * 16 + piece.y,
            "width": piece.pixels.width, "height": piece.foot - piece.y,
            "properties": [{"name": "frame", "type": "string", "value": piece.name}],
        })
        next_id += 1
    data["nextobjectid"] = next_id
