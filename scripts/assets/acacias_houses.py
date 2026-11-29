"""Composição em pixels nativos das casas de Antônio, Camila e Valdir."""
from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from functools import lru_cache
from random import Random

from PIL import Image, ImageChops, ImageDraw

import palette as c
from acacias_14_art import cast_shadow, panel, shadow_color, woven_rug

RAW = c.ROOT / "assets/raw/acacias-houses"
LAYOUT = json.loads((RAW / "layout.json").read_text(encoding="utf-8-sig"))
TILESET = "acacias-houses-surfaces"
TILE = 16
ATLAS_WIDTH = 288


@lru_cache(maxsize=None)
def source(name):
    with Image.open(RAW / f"{name}.png") as im:
        return im.convert("RGBA")


@dataclass
class Piece:
    name: str
    pixels: Image.Image
    x: int
    y: int
    foot: int


@dataclass
class Composition:
    floor: Image.Image
    pieces: list[Piece] = field(default_factory=list)

    def place(self, name, pixels, x, y, foot=None):
        self.pieces.append(Piece(name, pixels, x, y, y + pixels.height if foot is None else foot))

    def furniture(self, number, placements):
        for key, center, bottom in placements:
            name = f"{number}-{key}"
            im = source(name)
            self.place(name, im, center - im.width // 2, bottom - im.height)

    def ground_shadows(self):
        for part in self.pieces:
            if part.name.endswith("-roof"):
                continue  # A parede e o beiral da mesma construção compartilham a sombra.
            cast_shadow(self.floor, part.pixels, part.x + part.pixels.width // 2,
                        part.y + part.pixels.height)


@lru_cache(maxsize=None)
def material(name, size):
    tile = source("material-" + name)
    texture = Image.new("RGBA", size)
    for y in range(0, size[1], tile.height):
        for x in range(0, size[0], tile.width):
            texture.paste(tile, (x, y))
    return texture


def pave(floor, name, points):
    mask = Image.new("1", floor.size)
    ImageDraw.Draw(mask).polygon(points, fill=1)
    floor.paste(material(name, floor.size), (0, 0), mask)


def shade(floor, mask):
    bounds = mask.getbbox()
    if bounds:
        for y in range(bounds[1], bounds[3]):
            for x in range(bounds[0], bounds[2]):
                if mask.getpixel((x, y)):
                    ink = floor.getpixel((x, y))
                    if ink[3]:
                        floor.putpixel((x, y), shadow_color(ink))


def bed_border(floor, points, seed, blooms=False):
    """Canteiro baixo com borda de tijolos, terra visível e tufos em agrupamentos."""
    pave(floor, "soil", points)
    draw = ImageDraw.Draw(floor)
    draw.line(points + [points[0]], c.WOD3, 4)
    draw.line(points + [points[0]], c.TER5, 2)
    mask = Image.new("1", floor.size)
    ImageDraw.Draw(mask).polygon(points, fill=1)
    rng = Random(seed)
    for _ in range(800):
        x, y = rng.randrange(floor.width), rng.randrange(floor.height)
        if not mask.getpixel((x, y)):
            continue
        for offset in range(-4, 6, 2):
            height = rng.randint(2, 6)
            draw.ellipse((x+offset, y-height, x+offset+3, y+1), c.GRN2)
            draw.line((x+offset, y-height, x+offset+1, y-2), rng.choice([c.GRN4,c.GRN5,c.GRN6]))
        if blooms and rng.randrange(4) == 0:
            draw.line((x-1,y-5,x+1,y-5), c.BOUG2)
            draw.point((x,y-6),c.IPE4)
    for _ in range(350):
        x,y = rng.randrange(floor.width),rng.randrange(floor.height)
        if not mask.getpixel((x,y)):
            continue
        radius = rng.randint(3,6)
        c.draw_leaf_cluster(floor,x,y,radius,radius*.7,c.GRN2,c.GRN3,c.GRN5,c.GRN6,seed+x)
        if blooms and rng.randrange(3)==0:
            draw.line((x-2,y-2,x,y-3),c.TER7)
            draw.point((x,y-2),c.IPE4)


DIGITS = {
    '0': ('111','101','101','101','111'), '1': ('010','110','010','010','111'),
    '2': ('111','001','111','100','111'), '8': ('111','101','111','101','111'),
}


def street_fence(number, start, end):
    """Dois trechos independentes de muro e o retorno em perspectiva do pilar."""
    width = end - start
    image = Image.new("RGBA", (width, 26))
    d = ImageDraw.Draw(image)
    pier = c.TER3 if number == '22' else c.PLS3
    base = c.WOD4 if number == '18' else pier
    panel(d, (1,18,width-2,24), c.PLS6, base, c.WOD2)
    if number == '18':
        for x in range(3,width-3,5):
            d.line((x,8,x,19),c.HLT0,2)
            d.point((x,7),c.HLT3)
        d.line((2,10,width-3,10),c.HLT2)
    elif number == '20':
        for y in (9,14):
            for x in range(2,width-4,6):
                d.rectangle((x,y,x+5,y+5),c.PLS6)
                d.polygon([(x+2,y+1),(x+4,y+2),(x+3,y+4),(x+1,y+3)],c.PLS0)
    else:
        d.rectangle((2,7,width-3,19),c.ASP2,c.ASP0)
        for x in range(4,width-4,4):
            d.line((x,8,x,18),c.ASP3)
        d.line((3,17,width-4,17),c.ASP1)
    for x in (0,width-8):
        d.rectangle((x,4,x+5,23),pier,c.WOD3)
        d.polygon([(x+5,4),(x+7,2),(x+7,21),(x+5,24)], c.PLS0)
        d.polygon([(x,4),(x+2,2),(x+7,2),(x+5,4)], c.PLS6)
    if start == 0:
        panel(d,(width-21,9,width-10,17),c.PLS8,c.PLS6,c.PLS0)
        for index, char in enumerate(number):
            for y,row in enumerate(DIGITS[char]):
                for x,bit in enumerate(row):
                    if bit == '1':
                        d.point((width-19+index*4+x,11+y),c.BLU1)
    return image


# Recortes acompanham a borda inferior da testeira em cada volume.
EAVES = {
    '18': {'body': [(0,39),(99,42),(114,23)], 'wing': [(0,22),(54,23),(65,5)]},
    '20': {'body': [(0,7),(50,17),(65,28)], 'wing': [(0,8),(71,8),(77,4)]},
    '22': {'body': [(0,36),(43,6),(81,34),(92,30)], 'wing': [(0,20),(44,20),(51,6)]},
}


def shell_parts(number, key, backdrop=None):
    original = source(f"{number}-{key}")
    roof_mask = Image.new("L", original.size)
    ImageDraw.Draw(roof_mask).polygon([(0,0),(original.width,0)] + list(reversed(EAVES[number][key])),fill=255)
    roof_alpha = ImageChops.multiply(roof_mask, original.getchannel("A"))
    roof = original.copy()
    roof.putalpha(roof_alpha)
    walls = original.copy()
    walls.putalpha(ImageChops.subtract(original.getchannel("A"), roof_alpha))
    # O beiral sombreia a alvenaria. O volume saliente também sombreia a parede
    # de trás, inclusive quando o beiral cruza a janela do corpo principal.
    cast = Image.new("L", original.size)
    cast.paste(roof_alpha, (2,4))
    if backdrop is not None:
        foreground, dx, dy = backdrop
        throw = Image.new("L", original.size)
        throw.paste(foreground.getchannel("A"), (dx+5,dy+4))
        cast = ImageChops.lighter(cast, throw)
    shade(walls, cast)
    return walls, roof


def exterior(number, layout):
    floor = Image.new("RGBA",(128,160))
    # A grama dos lotes continua com a mesma escala da rua.
    with Image.open(c.ROOT / "public/assets/tilesets/serra-clara-tiles.png") as tiles:
        grass = tiles.crop((0,0,16,16))
    for y in range(0,160,16):
        for x in range(0,128,16):
            floor.paste(grass, (x,y))
    paving = {'18':'brick','20':'stone','22':'concrete'}[number]
    pave(floor, paving, [(2,103),(121,99),(127,113),(127,159),(0,159)])
    if number != '22':
        bed_border(floor, [(2,126),(18,128),(25,139),(37,145),(35,154),(2,154)], int(number), True)
    scene = Composition(floor)
    if number == '22':
        # A caixa e o trecho de platibanda ficam atrás do telhado da oficina.
        scene.place('22-tank',source('22-tank'),92,40,94)
    body, wing = layout["exterior"]
    fore = source(f"{number}-wing")
    main = source(f"{number}-body")
    occluder = (fore, wing[1]-fore.width//2 - (body[1]-main.width//2),
                wing[2]-fore.height - (body[2]-main.height))
    for key, center, foot in (body, wing):
        walls, roof = shell_parts(number, key, occluder if key == 'body' else None)
        left, top = center-walls.width//2, foot-walls.height
        scene.place(f"{number}-{key}-walls",walls,left,top,foot)
        # Recorta os pixels transparentes conservando a linha de apoio na base.
        bbox = roof.getbbox()
        scene.place(f"{number}-{key}-roof",roof.crop(bbox),left+bbox[0],top+bbox[1],foot)
    if number == '20':
        scene.place('20-planter',source('20-planter'),67,65,126)
    if number == '18':
        # A trepadeira acompanha o lado ensolarado do alpendre.
        scene.place('18-tomato',source('18-tomato'),9,115)
    for left, right in [(0,46),(66,128)]:
        fence = street_fence(number,left,right)
        scene.place(f"{number}-fence-{left}",fence,left,134)
    scene.ground_shadows()
    return scene


def room_door(floor, number):
    """Portal de serviço com espessura do batente e soleira no tile 13."""
    d = ImageDraw.Draw(floor)
    color = {'18':c.HLT2,'20':c.TER4,'22':c.BLU2}[number]
    d.rectangle((203,26,228,65),c.PLS2,c.WOD2)
    d.rectangle((205,28,226,65),c.WOD2)
    d.rectangle((207,30,223,63),color,c.WOD1)
    d.rectangle((209,32,221,46),c.ASP2,c.WOD2)
    d.line((210,42,218,34),c.ASP4)
    d.line((215,32,215,46),c.WOD4)
    d.rectangle((210,50,220,60),outline=c.WOD3)
    d.point((221,49),c.IPE4)
    panel(d,(202,63,228,67),c.PLS6,c.PLS2,c.WOD2)


def sunlight(floor, start, width, length):
    # A luz acompanha o material que atravessa. As juntas e os veios continuam legíveis.
    mask = Image.new("1", floor.size)
    d = ImageDraw.Draw(mask)
    for a in range(start,start+width,8):
        d.polygon([(a,64),(a+5,64),(a+length//2+5,64+length),(a+length//2,64+length)],fill=1)
    colors = sorted(set(c.P.values()))
    @lru_cache(None)
    def light(ink):
        target = [int(ink[i]*.78 + (243,216,163)[i]*.22) for i in range(3)]
        return min(colors,key=lambda col:sum((col[i]-target[i])**2 for i in range(3)))
    for y in range(64,65+length):
        for x in range(start,start+width+length//2+6):
            if mask.getpixel((x,y)):
                floor.putpixel((x,y),light(floor.getpixel((x,y))))


def interior(number, layout):
    floor = Image.new("RGBA",(288,224),c.OUT0)
    base, inset = {'18':('parquet','cotto'),'20':('terrazzo','hydraulic'),
                   '22':('boards','concrete')}[number]
    # Os recuos usam o espaço já bloqueado junto às paredes externas.
    left_top, left_bottom, east_top = {'18':(66,125,138),'20':(96,151,116),'22':(89,141,114)}[number]
    outline = [(29,60),(257,60),(257,east_top),(279,east_top),(279,185),(257,185),
               (257,194),(29,194),(29,left_bottom),(6,left_bottom),(6,left_top),(29,left_top)]
    pave(floor,base,outline)
    kitchen = {'18':[(143,61),(256,61),(256,105),(143,105)],
               '20':[(29,61),(123,61),(123,111),(29,111)],
               '22':[(29,61),(101,61),(101,100),(29,100)]}[number]
    pave(floor,inset,kitchen)
    d = ImageDraw.Draw(floor)
    d.line(kitchen+[kitchen[0]], c.WOD6 if number!='20' else c.PLS3)
    # Parede lateral em corte com espessura no topo, face interna e rodapé.
    for edge in [outline[1:8],outline[8:]+[outline[0]]]:
        d.line(edge,c.WOD1,5)
        d.line([(x-1,y-1) for x,y in edge],c.WOD7,2)
    wall = source(f"{number}-wall")
    floor.alpha_composite(wall,(30,64-wall.height))
    # Rebaixo na parede à direita da porta quando o pano principal é mais curto.
    return_x = 30+wall.width-1
    d.polygon([(return_x,17),(return_x+6,20),(return_x+6,65),(return_x,63)],
              fill=c.PLS1,outline=c.WOD4)
    room_door(floor,number)
    # As ombreiras desenham a espessura da parede em corte. A face interna,
    # com lambri ou azulejo, encontra o rodapé no mesmo nível da sala.
    for x,y,w in [(6,left_top,23),(256,east_top,24)]:
        material_color = {'18':c.HLT2,'20':c.PLS6,'22':c.WOD6}[number]
        panel(d,(x,y-16,x+w,y+2),c.WOD9,material_color,c.WOD3)
        for sx in range(x+3,x+w-2,5):
            d.line((sx,y-12,sx,y-2), c.PLS4 if number=='20' else c.WOD5)
        if number=='20':
            d.line((x+1,y-7,x+w-1,y-7),c.PLS4)
        d.line((x+1,y-1,x+w-1,y-1),c.WOD5,2)
    sunlight(floor, {'18':59,'20':172,'22':52}[number], 41, {'18':38,'20':34,'22':25}[number])
    rugs = {'18':((36,60,85,86),(c.WOD3,c.HLT2,c.WOD10,c.PLS6)),
            '20':((47,125,103,151),(c.BLU1,c.BLU3,c.PLS6,c.IPE4)),
            '22':((97,75,151,100),(c.WOD2,c.WOD5,c.WOD8,c.PLS5))}
    woven_rug(d,*rugs[number])
    for left,right in [(26,126),(146,260)]:
        panel(d,(left,192,right,198),c.WOD9,c.WOD4,c.OUT1)
    panel(d,(127,192,145,198),c.PLS7,c.PLS2,c.WOD2)
    # Peitoril da entrada avança sobre o capacho no mesmo eixo do portal.
    woven_rug(d,(125,179,146,188),(c.WOD4,c.WOD7,c.WOD10,c.PLS6))
    scene = Composition(floor)
    # Consola da água. A bancada é suspensa no trecho transitável entre
    # os apoios da parede e do filtro; Alex pode contorná-la pelos dois lados.
    stand = Image.new("RGBA",(37,36))
    sd = ImageDraw.Draw(stand)
    tiles = {'18':c.HLT2,'20':c.BLU2,'22':c.ASP2}[number]
    sd.rectangle((0,1,3,33),c.WOD4,c.WOD2)
    panel(sd,(21,0,36,33),c.PLS6,tiles,c.WOD3)
    for yy in range(7,25,6):
        for xx in range(24,34,5):
            sd.polygon([(xx-1,yy),(xx,yy-1),(xx+1,yy),(xx,yy+1)],fill=c.PLS5)
    sd.polygon([(1,19),(6,15),(27,15),(22,19)],fill=c.PLS5,outline=c.PLS1)
    sd.rectangle((1,20,22,21),c.WOD5)
    sd.ellipse((6,12,11,17),fill=c.TER4,outline=c.TER1)
    for xx,yy in [(6,10),(9,9),(11,11)]:
        sd.line((8,13,xx,yy),c.GRN4,2)
    scene.place(number+'-water-console',stand,27,138,174)
    # Quarto e sala compartilham uma passagem no vão de dois tiles entre
    # a escrivaninha e a parede. A verga permanece acima da cabeça de Alex.
    # A parede de fundo está um passo atrás da mesa. No corredor entre as
    # duas, a cabeça de Alex aparece sobre o tampo, à frente da verga.
    x, foot = 207, 122
    stage = {'18':'18-recess','20':'20-recess','22':'22-curtain'}[number]
    divider = source(stage).copy()
    if number != '22':
        cut = ImageDraw.Draw(divider)
        cut.polygon([(16,divider.height),(16,16),(19,12),(23,10),
                     (43,10),(47,13),(48,17),(48,divider.height)],fill=c.TRANS)
        cut.line([(15,divider.height-1),(15,16),(19,11),(23,9),(43,9),(48,13),
                  (49,17),(49,divider.height-1)],c.WOD3,2)
        cut.line([(17,16),(20,13),(24,11),(42,11),(46,14)],c.WOD9)
    scene.place(stage+'-partition',divider,x,foot-divider.height,foot)
    # Piso do nicho encosta no rodapé da divisória e termina na parede da frente.
    pave(floor,{'18':'boards','20':'parquet','22':'cotto'}[number],
         [(205,123),(278,123),(278,183),(255,183),(255,191),(205,191)])
    d.line((204,124,204,191),c.WOD5)
    if number == '20':
        woven_rug(d,(215,154,248,177),(c.BOUG0,c.TER5,c.PLS6,c.PLS8))
    if number == '18':
        woven_rug(d,(213,156,256,180),(c.WOD4,c.BOUG0,c.TER6,c.PLS6))
    # Sombra rasante do rodapé e das paredes laterais sobre os revestimentos.
    edge_shadow = Image.new("L",floor.size)
    pen = ImageDraw.Draw(edge_shadow)
    pen.polygon([(32,64),(200,64),(203,68),(34,67)],fill=255)
    pen.polygon([(31,left_bottom),(34,left_bottom+2),(35,190),(31,190)],fill=255)
    shade(floor,edge_shadow)
    scene.furniture(number,layout["room"])
    scene.ground_shadows()
    return scene

def yard_edges(floor, number):
    d = ImageDraw.Draw(floor)
    face, cap = {'18':(c.PLS3,c.TER6),'20':(c.PLS5,c.PLS7),'22':(c.TER3,c.PLS4)}[number]
    for x in (5,277):
        d.rectangle((x,30,x+6,207), face, c.WOD3)
        d.line((x+1,31,x+1,205),cap,2)
        for y in range(48,202,18):
            d.line((x+1,y,x+5,y),c.PLS1)
    for left,right in [(5,126),(146,283)]:
        panel(d,(left,200,right,213),cap,face,c.WOD3)
        for x in range(left,right-4,41):
            panel(d,(x,198,x+5,214),cap,face,c.WOD3)
    panel(d,(127,203,145,209),c.PLS6,c.PLS2,c.WOD3)


def garden(floor):
    pave(floor,"stone",[(95,37),(167,37),(157,78),(136,108),(127,154),
                         (153,201),(118,201),(98,153),(105,111),(121,80)])
    bed_border(floor,[(10,82),(52,80),(80,91),(94,98),(91,112),(65,120),
                      (48,135),(14,142)],1818)
    bed_border(floor,[(274,109),(255,117),(236,127),(219,136),(195,157),
                      (198,181),(229,195),(275,196)],1821,True)
    d = ImageDraw.Draw(floor)
    # Soleiras baixas no acesso à horta.
    for x,y in [(100,129),(97,144),(105,167),(114,180)]:
        d.line((x,y,x+25,y-6),c.PLS2)
    return (40,52)


def family_patio(floor):
    pave(floor,"terrazzo",[(8,36),(180,36),(180,70),(135,70),(135,96),(8,96)])
    pave(floor,"stone",[(223,101),(276,102),(276,198),(190,198),(190,173)])
    bed_border(floor,[(10,139),(35,147),(52,167),(77,184),(80,198),(10,198)],2020,True)
    d = ImageDraw.Draw(floor)
    # Amarelinha de giz, gasta no centro onde as crianças pisam.
    for index, xs in enumerate([(160,), (154,166), (160,), (154,166), (160,)]):
        y = 152-index*8
        for x in xs:
            d.line([(x,y+7),(x+10,y+7),(x+11,y),(x+1,y),(x,y+7)],c.PLS6)
            d.line((x+4,y+3,x+6,y+3),c.PLS5)
    d.arc((156,112,175,125),178,359,c.PLS6)
    for offset in (0,3,7):
        d.line((181+offset,140,183+offset,138),c.BOUG2)
    return (98,37)


def workshop_yard(floor):
    pave(floor,"brick",[(8,35),(126,35),(126,68),(94,79),(8,79)])
    pave(floor,"stone",[(235,45),(280,45),(280,199),(244,199),(238,142)])
    d = ImageDraw.Draw(floor)
    # Juntas do cimentado e marcas de pneu conduzem da oficina à rua.
    for a,b in [((10,116),(276,111)),((11,168),(277,164)),((99,79),(94,199))]:
        d.line((a,b),c.PLS0)
    for i in range(19):
        y = 75+i*5
        x = 91+round(18*math.sin(i/13))
        for track in (x,x+33):
            d.line((track,y+1,track+2,y),c.PLS0)
    for x,y in [(66,87),(150,86),(164,98)]:
        d.ellipse((x,y,x+13,y+3),c.ASP2)
        d.line((x+3,y+1,x+8,y+1),c.ASP3)
    bed_border(floor,[(9,162),(25,172),(32,192),(28,198),(9,198)],2222)
    # Canaleta embutida junto à oficina.
    panel(d,(192,65,257,70),c.ASP4,c.ASP2,c.ASP1)
    for x in range(195,256,4):
        d.line((x,66,x-1,69),c.ASP0)
    return (170,38)


def courtyard(number,layout):
    floor = Image.new("RGBA",(288,224),c.OUT0)
    ground = {'18':'brick','20':'cotto','22':'concrete'}[number]
    pave(floor,ground,[(6,25),(282,25),(282,205),(6,205)])
    start,width = {'18':garden,'20':family_patio,'22':workshop_yard}[number](floor)
    # Sombra dos caibros sob o telheiro e sobre o revestimento do pátio.
    mask = Image.new("L",floor.size)
    pen = ImageDraw.Draw(mask)
    pen.polygon([(start,35),(start+width,35),(start+width+9,57),(start+9,57)],fill=255)
    for x in range(start,start+width,12):
        pen.line((x+7,56,x+10,63),fill=255,width=2)
    shade(floor, mask)
    yard_edges(floor,number)
    scene = Composition(floor)
    wall = source(f"{number}-yard-wall")
    scene.place(f"{number}-yard-wall",wall,7,39-wall.height)
    scene.furniture(number,layout["yard"])
    if number == '18':
        scene.place('18-pergola',source('18-pergola'),6,18,64)
    else:
        # O mesmo perfil do beiral da fachada dá profundidade à cobertura
        # da área de serviço; os pilares se apoiam nas células já ocupadas.
        left, right = (14,62) if number=='20' else (180,252)
        extension = Image.new("RGBA",(right-left+1,42))
        ribs = ImageDraw.Draw(extension)
        w = extension.width
        metal, edge = (c.PLS5,c.PLS2) if number=='20' else (c.ASP4,c.ASP2)
        ribs.polygon([(0,6),(8,0),(w-1,0),(w-6,12),(0,12)], fill=metal,outline=edge)
        for rx in range(6,w-7,5):
            ribs.line((rx+4,2,rx,10),edge)
            ribs.line((rx+5,2,rx+1,10),c.PLS6 if number=='20' else c.ASP5)
        ribs.line((0,12,w-6,12),c.WOD3,2)
        for post in (2,w-9):
            ribs.rectangle((post,13,post+2,40),c.WOD5,c.WOD2)
            ribs.line((post,14,post,39),metal)
            ribs.line((post+1,21,post+6,13),c.WOD3,2)
        scene.place(number+'-yard-canopy',extension,left,22,64)
    # Sombra comum sobre os tampos e os pés que ficam sob a projeção dos caibros.
    for part in scene.pieces:
        if part.foot != 63:
            continue
        center = part.x+part.pixels.width//2
        covered = {'18':center<79,'20':center<63,'22':center>179}[number]
        if covered:
            pixels = part.pixels.copy()
            mask = Image.new("L",pixels.size)
            ImageDraw.Draw(mask).polygon([(3,0),(pixels.width,0),
                (pixels.width,pixels.height-3),(pixels.width//2,pixels.height//2)],fill=255)
            shade(pixels,mask)
            part.name += '-sheltered'
            part.pixels = pixels
    scene.ground_shadows()
    return scene


@lru_cache(maxsize=1)
def scenes():
    result = {}
    for number, layout in LAYOUT.items():
        result['lot-'+number] = exterior(number,layout)
        result['int-house-acacias-'+number] = interior(number,layout)
        result['yard-acacias-'+number] = courtyard(number,layout)
    return result


def atlas_regions():
    """Salas e quintais ocupam faixas completas; lotes deixam margem transparente."""
    offsets = {}
    y = 0
    for key,scene in scenes().items():
        offsets[key] = y
        y += scene.floor.height
    return offsets, y


def build_houses_art():
    offsets,height = atlas_regions()
    atlas = Image.new("RGBA",(ATLAS_WIDTH,height))
    frames = {}
    for key, scene in scenes().items():
        atlas.alpha_composite(scene.floor,(0,offsets[key]))
        frames.update((piece.name,piece.pixels) for piece in scene.pieces)
    atlas.save(c.ROOT / 'public/assets/tilesets' / (TILESET+'.png'))
    return frames


def dress_houses(map_id, data):
    street = map_id == 'rua-das-acacias'
    if not street and map_id not in scenes():
        return
    layers = {layer['name']: layer for layer in data['layers']}
    offsets,height = atlas_regions()
    first = max(t['firstgid']+t['tilecount'] for t in data['tilesets'])
    columns = ATLAS_WIDTH//TILE
    data['tilesets'].append({**data['tilesets'][0], 'name':TILESET, 'firstgid':first,
        'image':'/assets/tilesets/'+TILESET+'.png', 'imagewidth':ATLAS_WIDTH, 'imageheight':height,
        'columns':columns, 'tilecount':columns*(height//TILE)})
    zones = [('lot-'+num, spec['lotX']) for num,spec in LAYOUT.items()] if street else [(map_id,0)]
    objects = layers['objects']['objects']
    next_id = max(obj['id'] for obj in objects)+1
    for key,start_x in zones:
        scene = scenes()[key]
        for y in range(2 if street else 0,scene.floor.height//TILE):
            for x in range(scene.floor.width//TILE):
                index = y*data['width'] + start_x+x
                layers['ground_base']['data'][index] = first+(offsets[key]//TILE+y)*columns+x
                for name in ('ground_detail','props_low','entities_y_sort','overhead'):
                    # A copa da árvore da rua avança sobre o lote.
                    if street and name == 'overhead' and y >= 8:
                        continue
                    layers[name]['data'][index] = 0
        for p in scene.pieces:
            objects.append({'id':next_id,'name':p.name,'type':'prop_ysort',
                'x':start_x*TILE+p.x,'y':p.y,'width':p.pixels.width,'height':p.foot-p.y,
                'properties':[{'name':'frame','type':'string','value':p.name}]})
            next_id += 1
    data['nextobjectid'] = next_id
