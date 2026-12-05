#!/usr/bin/env python3
"""
Gerador autoral de sprites Paper-Doll 16x32 (64x128), pet Brutus (32x16)
e retratos ilustrados nativos 64x64 (4 emoções cada) para todos os 19 personagens.

Direção artística: proporções expressivas estilo Stardew Valley / Travellers Rest,
silhuetas distintas por morador, sel-out colorido e zero upscaling borrado.
"""

from __future__ import annotations

from dataclasses import dataclass
from PIL import Image
from palette import (
    ACC0, ACC1, ACC2, ACC3, ACC4, ACC5,
    ASP0, ASP1, ASP2, ASP3, ASP4, ASP5, ASP6,
    BLU0, BLU1, BLU2, BLU3, BLU4, BLU5, BLU6, BLU7, BLU8, BLU9,
    BOUG0, BOUG1, BOUG2, BOUG3,
    GRN0, GRN1, GRN2, GRN3, GRN4, GRN5, GRN6, GRN7, GRN8,
    HLT0, HLT1, HLT2, HLT3, HLT4, HLT5, HLT6, HLT7,
    IPE0, IPE1, IPE2, IPE3, IPE4, IPE5, IPE6,
    MINT0, MINT1,
    OUT0, OUT1, OUT2, OUT3, OUT4,
    PLS0, PLS1, PLS2, PLS3, PLS4, PLS5, PLS6, PLS7, PLS8, PLS9,
    PURP0, PURP1, PURP2,
    SALM0, SALM1,
    SKINS,
    TER0, TER1, TER2, TER3, TER4, TER5, TER6, TER7,
    TRANS,
    WOD0, WOD1, WOD2, WOD3, WOD4, WOD5, WOD6, WOD7, WOD8, WOD9, WOD10,
    Color,
    add_selout,
    ellipse,
    hline,
    px,
    rect,
    vline,
)


@dataclass(frozen=True)
class CharacterSpec:
    sprite_key: str
    portrait_key: str
    skin_key: str
    hair_style: str  # short_messy, wavy_bob, bun_silver, ponytail, afro_puff, fade_short, bald_sides, braids, swept_side
    hair_ramp: tuple[Color, Color, Color]  # dark, mid, highlight
    outfit_style: str  # acs_vest, nurse_tunic, acs_vet, reception, scrubs, floral_dress, ochre_shirt, apron_coral, overall_mech, bakery_apron, cardigan_elder, purple_trend, student_jacket, manager_shirt, doctor_coat, horta_overall, syndic_blazer
    accessory: str  # backpack, glasses, cap_blue, cap_straw, stethoscope, earrings, mustache, beard_short, headscarf, none
    eye_color: Color
    bg_ramp: tuple[Color, Color, Color]  # top, mid, bottom warm portrait backdrop


CHARACTER_SPECS: list[CharacterSpec] = [
    CharacterSpec("char-alex", "portrait-alex", "parda_01", "short_messy", (OUT0, WOD1, WOD4), "acs_vest", "backpack", WOD2, (BLU7, BLU8, IPE6)),
    CharacterSpec("char-npc-lucia", "portrait-npc-lucia", "parda_01", "wavy_bob", (WOD1, WOD4, WOD7), "nurse_tunic", "glasses_steth", HLT2, (HLT6, HLT7, PLS8)),
    CharacterSpec("char-npc-tereza", "portrait-npc-tereza", "negra_01", "bun_silver", (ASP2, ASP4, PLS8), "acs_vet", "earrings", WOD1, (IPE4, IPE5, PLS8)),
    CharacterSpec("char-npc-carla", "portrait-npc-carla", "parda_02", "ponytail", (OUT0, OUT2, OUT4), "reception", "earrings", WOD2, (MINT1, HLT7, PLS8)),
    CharacterSpec("char-npc-bruno", "portrait-npc-bruno", "clara_01", "fade_short", (WOD2, WOD5, WOD8), "scrubs", "none", BLU2, (BLU7, BLU8, PLS8)),
    CharacterSpec("char-npc-dona-nair", "portrait-npc-dona-nair", "parda_02", "bun_silver", (ASP3, ASP5, PLS9), "floral_dress", "glasses", WOD2, (TER6, PLS7, PLS8)),
    CharacterSpec("char-npc-seu-antonio", "portrait-npc-seu-antonio", "clara_02", "bald_sides", (ASP2, ASP4, ASP6), "ochre_shirt", "mustache_glasses", BLU2, (IPE5, PLS7, PLS8)),
    CharacterSpec("char-npc-camila", "portrait-npc-camila", "parda_01", "braids", (OUT0, WOD1, WOD3), "apron_coral", "none", WOD2, (SALM1, PLS7, PLS8)),
    CharacterSpec("char-npc-seu-valdir", "portrait-npc-seu-valdir", "negra_01", "fade_short", (OUT0, OUT1, ASP2), "overall_mech", "cap_blue_mustache", WOD1, (BLU6, BLU8, PLS7)),
    CharacterSpec("char-npc-seu-zeca", "portrait-npc-seu-zeca", "parda_01", "bald_sides", (WOD2, ASP3, ASP5), "bakery_apron", "mustache", WOD2, (IPE4, IPE5, PLS8)),
    CharacterSpec("char-npc-seu-geraldo", "portrait-npc-seu-geraldo", "negra_02", "bald_sides", (ASP2, ASP4, PLS8), "cardigan_elder", "cap_straw_beard", WOD1, (GRN7, HLT7, PLS8)),
    CharacterSpec("char-npc-jessica", "portrait-npc-jessica", "parda_01", "ponytail", (PURP0, PURP1, BOUG2), "purple_trend", "earrings", PURP0, (PURP2, BOUG3, PLS8)),
    CharacterSpec("char-npc-dona-neide", "portrait-npc-dona-neide", "negra_01", "afro_puff", (OUT0, OUT1, WOD2), "floral_dress_warm", "headscarf", WOD1, (IPE4, TER7, PLS8)),
    CharacterSpec("char-npc-marina", "portrait-npc-marina", "clara_01", "wavy_bob", (TER1, TER3, TER5), "student_jacket", "none", GRN2, (BLU7, BLU8, PLS8)),
    CharacterSpec("char-npc-silvio", "portrait-npc-silvio", "parda_02", "swept_side", (OUT0, ASP1, ASP3), "manager_shirt", "glasses_beard", WOD1, (ASP5, PLS7, PLS8)),
    CharacterSpec("char-npc-dr-rafael", "portrait-npc-dr-rafael", "clara_02", "swept_side", (WOD1, WOD3, WOD6), "doctor_coat", "glasses_steth", BLU2, (HLT6, BLU8, PLS9)),
    CharacterSpec("char-npc-seu-raimundo", "portrait-npc-seu-raimundo", "parda_02", "bald_sides", (WOD1, ASP2, ASP4), "horta_overall", "cap_straw_mustache", WOD2, (GRN7, IPE5, PLS8)),
    CharacterSpec("char-npc-lucas", "portrait-npc-lucas", "negra_02", "afro_puff", (OUT0, OUT1, OUT3), "student_teal", "none", WOD1, (BLU7, HLT7, PLS8)),
    CharacterSpec("char-npc-dona-cleusa", "portrait-npc-dona-cleusa", "parda_01", "bun_silver", (WOD2, ASP4, PLS8), "syndic_blazer", "glasses_earrings", WOD2, (TER6, PLS7, PLS8)),
    CharacterSpec("char-npc-dona-marli", "portrait-npc-dona-marli", "parda_01", "bun_silver", (ASP2, ASP4, PLS9), "floral_dress_warm", "glasses_earrings", WOD2, (IPE5, TER7, PLS8)),
    CharacterSpec("char-npc-seu-benedito", "portrait-npc-seu-benedito", "negra_01", "bald_sides", (ASP1, ASP3, ASP5), "ochre_shirt", "mustache", WOD1, (HLT6, PLS7, PLS8)),
    CharacterSpec("char-npc-tatiane", "portrait-npc-tatiane", "clara_01", "ponytail", (WOD1, WOD3, WOD6), "apron_coral", "earrings", GRN2, (BLU7, SALM1, PLS8)),
    CharacterSpec("char-npc-seu-oswaldo", "portrait-npc-seu-oswaldo", "parda_02", "bald_sides", (ASP2, ASP4, PLS8), "cardigan_elder", "glasses_mustache", WOD2, (GRN7, IPE5, PLS8)),
    CharacterSpec("char-npc-dona-ivete", "portrait-npc-dona-ivete", "negra_01", "bun_silver", (OUT1, ASP3, ASP5), "bakery_apron", "earrings", WOD1, (TER6, IPE5, PLS8)),
    CharacterSpec("char-npc-rogerio", "portrait-npc-rogerio", "parda_01", "fade_short", (OUT0, WOD1, WOD3), "student_jacket", "cap_blue_beard", WOD2, (TER6, ASP5, PLS8)),
    CharacterSpec("char-npc-dona-sonia", "portrait-npc-dona-sonia", "clara_01", "wavy_bob", (ASP3, ASP5, PLS9), "floral_dress", "glasses", BLU2, (IPE4, BLU8, PLS8)),
    CharacterSpec("char-npc-renata", "portrait-npc-renata", "parda_02", "afro_puff", (OUT0, WOD1, TER2), "purple_trend", "earrings", WOD2, (PURP2, BOUG3, PLS8)),
]


def outfit_palette(style: str) -> dict[str, Color]:
    """Cores ricas de vestimenta: main (base), hi, sh, inner (camisa/gola), pants, pants_sh, shoe, accent."""
    mapping: dict[str, dict[str, Color]] = {
        "acs_vest": {"main": BLU4, "hi": BLU6, "sh": BLU2, "inner": PLS9, "pants": BLU1, "pants_sh": BLU0, "shoe": WOD2, "accent": HLT5},
        "nurse_tunic": {"main": PLS9, "hi": PLS9, "sh": ASP5, "inner": HLT5, "pants": HLT2, "pants_sh": HLT0, "shoe": ASP4, "accent": HLT4},
        "acs_vet": {"main": BLU3, "hi": BLU5, "sh": BLU1, "inner": HLT6, "pants": ASP1, "pants_sh": ASP0, "shoe": WOD2, "accent": IPE4},
        "reception": {"main": HLT4, "hi": HLT6, "sh": HLT2, "inner": PLS9, "pants": OUT2, "pants_sh": OUT1, "shoe": WOD2, "accent": IPE4},
        "scrubs": {"main": BLU5, "hi": BLU7, "sh": BLU3, "inner": BLU8, "pants": BLU2, "pants_sh": BLU1, "shoe": ASP2, "accent": PLS9},
        "floral_dress": {"main": BLU5, "hi": BLU7, "sh": BLU3, "inner": PLS9, "pants": BLU4, "pants_sh": BLU2, "shoe": WOD3, "accent": BOUG2, "skirt": BLU5},
        "floral_dress_warm": {"main": TER4, "hi": TER6, "sh": TER2, "inner": IPE5, "pants": TER3, "pants_sh": TER1, "shoe": WOD2, "accent": IPE4, "skirt": TER4},
        "ochre_shirt": {"main": IPE3, "hi": IPE5, "sh": IPE2, "inner": PLS9, "pants": WOD3, "pants_sh": WOD1, "shoe": WOD2, "accent": TER3},
        "apron_coral": {"main": ACC2, "hi": ACC3, "sh": ACC1, "inner": PLS9, "pants": BLU2, "pants_sh": BLU1, "shoe": WOD3, "accent": IPE5},
        "overall_mech": {"main": BLU2, "hi": BLU3, "sh": BLU1, "inner": ASP4, "pants": BLU1, "pants_sh": BLU0, "shoe": OUT1, "accent": IPE4},
        "bakery_apron": {"main": PLS9, "hi": PLS9, "sh": PLS6, "inner": TER4, "pants": WOD3, "pants_sh": WOD1, "shoe": WOD1, "accent": IPE3},
        "cardigan_elder": {"main": GRN4, "hi": GRN6, "sh": GRN2, "inner": IPE5, "pants": WOD4, "pants_sh": WOD2, "shoe": WOD1, "accent": IPE4},
        "purple_trend": {"main": PURP1, "hi": PURP2, "sh": PURP0, "inner": PLS9, "pants": OUT2, "pants_sh": OUT1, "shoe": BOUG2, "accent": BOUG3},
        "student_jacket": {"main": TER3, "hi": TER5, "sh": TER1, "inner": IPE5, "pants": BLU2, "pants_sh": BLU1, "shoe": PLS8, "accent": IPE4},
        "student_teal": {"main": HLT3, "hi": HLT5, "sh": HLT1, "inner": IPE4, "pants": ASP2, "pants_sh": ASP1, "shoe": PLS9, "accent": IPE5},
        "manager_shirt": {"main": ASP5, "hi": ASP6, "sh": ASP3, "inner": BLU4, "pants": ASP1, "pants_sh": ASP0, "shoe": OUT0, "accent": ACC1},
        "doctor_coat": {"main": PLS9, "hi": PLS9, "sh": BLU8, "inner": BLU4, "pants": ASP2, "pants_sh": ASP1, "shoe": WOD2, "accent": HLT4},
        "horta_overall": {"main": GRN3, "hi": GRN5, "sh": GRN1, "inner": IPE4, "pants": GRN2, "pants_sh": GRN0, "shoe": WOD3, "accent": TER4},
        "syndic_blazer": {"main": BOUG0, "hi": BOUG1, "sh": ACC0, "inner": PLS9, "pants": OUT2, "pants_sh": OUT1, "shoe": OUT0, "accent": IPE4},
    }
    return mapping.get(style, mapping["acs_vest"])


def draw_character_frame(spec: CharacterSpec, direction: str, frame: int) -> Image.Image:
    """Desenha um frame 16x32 detalhado estilo Stardew/Travellers Rest."""
    im = Image.new("RGBA", (16, 32), TRANS)
    s0, s1, s2, s3 = SKINS[spec.skin_key]
    h0, h1, h2 = spec.hair_ramp
    out = outfit_palette(spec.outfit_style)
    is_skirt = "skirt" in out

    # Walk cycle offsets: 0=idle/pass, 1=step A, 2=pass, 3=step B
    bob = -1 if frame in (1, 3) else 0
    step_l = -1 if frame == 1 else (1 if frame == 3 else 0)
    step_r = -step_l
    arm_l = 1 if frame == 1 else (-1 if frame == 3 else 0)
    arm_r = -arm_l

    y0 = 4 + bob  # head top baseline

    # --- 1. LEGS & SHOES ---
    if direction in ("down", "up"):
        if is_skirt:
            rect(im, 4, 21 + bob, 8, 5, out["main"])
            vline(im, 5, 22 + bob, 25 + bob, out["hi"])
            vline(im, 10, 22 + bob, 25 + bob, out["sh"])
            px(im, 6, 23 + bob, out["accent"])
            px(im, 9, 24 + bob, out["accent"])
            # Ankles & shoes
            rect(im, 5, 26 + min(0, step_l), 2, 2, s1)
            rect(im, 9, 26 + min(0, step_r), 2, 2, s1)
            rect(im, 4, 28 + min(0, step_l), 3, 2, out["shoe"])
            rect(im, 9, 28 + min(0, step_r), 3, 2, out["shoe"])
        else:
            # Left leg
            rect(im, 5, 22 + bob, 3, 6 + min(0, step_l), out["pants"])
            vline(im, 5, 22 + bob, 26 + bob, out["pants_sh"])
            rect(im, 4, 28 + min(0, step_l), 3, 2, out["shoe"])
            # Right leg
            rect(im, 8, 22 + bob, 3, 6 + min(0, step_r), out["pants"])
            vline(im, 10, 22 + bob, 26 + bob, out["pants_sh"])
            rect(im, 9, 28 + min(0, step_r), 3, 2, out["shoe"])
    else:
        # Side stride
        if is_skirt:
            rect(im, 5, 21 + bob, 6, 5, out["main"])
            vline(im, 6, 22 + bob, 25 + bob, out["hi"])
            rect(im, 6 + step_l, 26, 2, 3, s1)
            rect(im, 6 + step_l, 28, 3, 2, out["shoe"])
            rect(im, 7 + step_r, 26, 2, 3, s0)
            rect(im, 7 + step_r, 28, 3, 2, out["shoe"])
        else:
            # Back leg first
            rect(im, 6 + step_r, 22 + bob, 3, 6, out["pants_sh"])
            rect(im, 6 + step_r, 28, 3, 2, out["shoe"])
            # Front leg
            rect(im, 6 + step_l, 22 + bob, 3, 6, out["pants"])
            rect(im, 6 + step_l, 28, 3, 2, out["shoe"])

    # --- 2. TORSO, ARMS & LAYERED CLOTHING ---
    ty = 15 + bob
    if direction in ("down", "up"):
        # Arms
        rect(im, 3, ty + 1 + arm_l, 2, 5, out["sh"])
        px(im, 3, ty + 6 + arm_l, s2)
        px(im, 4, ty + 6 + arm_l, s1)
        rect(im, 11, ty + 1 + arm_r, 2, 5, out["main"])
        px(im, 11, ty + 6 + arm_r, s2)
        px(im, 12, ty + 6 + arm_r, s1)

        # Torso block (rounded shoulders!)
        rect(im, 4, ty, 8, 7, out["main"])
        vline(im, 5, ty + 1, ty + 5, out["hi"])
        vline(im, 10, ty + 1, ty + 5, out["sh"])
        hline(im, 4, 11, ty + 6, out["sh"])

        if direction == "down":
            # Inner shirt / collar / lapel
            rect(im, 6, ty, 4, 6, out["inner"])
            px(im, 7, ty, s1)  # neck base
            px(im, 8, ty, s1)
            if spec.outfit_style in ("acs_vest", "acs_vet"):
                # Open ACS vest lapels + badge!
                vline(im, 5, ty, ty + 6, out["main"])
                vline(im, 6, ty + 1, ty + 6, out["hi"])
                vline(im, 9, ty + 1, ty + 6, out["main"])
                vline(im, 10, ty, ty + 6, out["sh"])
                px(im, 9, ty + 2, out["accent"])  # SUS badge!
            elif "steth" in spec.accessory:
                px(im, 6, ty + 1, ASP2)
                px(im, 9, ty + 1, ASP2)
                px(im, 7, ty + 3, ASP3)
                px(im, 8, ty + 3, ASP3)
            elif spec.outfit_style == "bakery_apron":
                rect(im, 5, ty + 2, 6, 5, PLS9)
                hline(im, 5, 10, ty + 2, PLS6)
            elif spec.outfit_style in ("overall_mech", "horta_overall"):
                rect(im, 5, ty + 2, 6, 5, out["main"])
                px(im, 6, ty + 1, out["main"])
                px(im, 9, ty + 1, out["main"])
                px(im, 6, ty + 2, out["accent"])
                px(im, 9, ty + 2, out["accent"])
        else:
            # Back view: backpack if ACS!
            if "backpack" in spec.accessory or spec.outfit_style in ("acs_vest", "acs_vet"):
                rect(im, 5, ty + 1, 6, 6, WOD5)
                rect(im, 6, ty + 2, 4, 3, WOD7)
                hline(im, 5, 10, ty + 4, WOD3)
                px(im, 7, ty + 5, IPE4)  # metal buckle!
    else:
        # Side torso (left or right)
        facing_right = direction == "right"
        # Backpack on back side if applicable
        if "backpack" in spec.accessory or spec.outfit_style in ("acs_vest", "acs_vet"):
            bx = 3 if facing_right else 10
            rect(im, bx, ty + 1, 3, 6, WOD5)
            vline(im, bx + 1, ty + 2, ty + 5, WOD7)

        rect(im, 5, ty, 6, 7, out["main"])
        front_x = 9 if facing_right else 6
        vline(im, front_x, ty + 1, ty + 5, out["inner"])
        # Swinging foreground arm
        ax = 7 + (1 if arm_l > 0 else (-1 if arm_l < 0 else 0))
        rect(im, ax, ty + 1, 2, 5, out["hi"])
        px(im, ax, ty + 6, s2)
        px(im, ax + 1, ty + 6, s1)

    # --- 3. HEAD & EXPRESSIVE FACE ---
    # Neck
    rect(im, 7, y0 + 9, 2, 2, s0)
    # Rounded head (10x9 sculpted shape!)
    rect(im, 4, y0 + 2, 8, 7, s2)
    rect(im, 5, y0 + 1, 6, 9, s2)
    # Warm sunlit forehead & cheek highlight (top-left)
    rect(im, 5, y0 + 2, 5, 4, s3)
    # Jaw/chin shadow
    hline(im, 5, 10, y0 + 9, s1)
    hline(im, 6, 9, y0 + 10, s0)

    if direction == "down":
        # Expressive eyes (2px tall with subtle brow/white highlight!)
        px(im, 5, y0 + 6, OUT0)
        px(im, 5, y0 + 7, spec.eye_color)
        px(im, 10, y0 + 6, OUT0)
        px(im, 10, y0 + 7, spec.eye_color)
        # Rosy cheek pixels
        px(im, 4, y0 + 8, s1)
        px(im, 11, y0 + 8, s1)
        # Glasses
        if "glasses" in spec.accessory:
            px(im, 4, y0 + 6, OUT1)
            px(im, 6, y0 + 6, OUT1)
            px(im, 7, y0 + 6, OUT2)
            px(im, 8, y0 + 6, OUT2)
            px(im, 9, y0 + 6, OUT1)
            px(im, 11, y0 + 6, OUT1)
        # Mustache / beard
        if "mustache" in spec.accessory:
            hline(im, 6, 9, y0 + 8, h1)
        if "beard" in spec.accessory:
            hline(im, 5, 10, y0 + 9, h0)
            hline(im, 6, 9, y0 + 10, h0)
        if "earrings" in spec.accessory:
            px(im, 3, y0 + 7, IPE4)
            px(im, 12, y0 + 7, IPE4)
    elif direction == "right":
        px(im, 10, y0 + 6, OUT0)
        px(im, 10, y0 + 7, spec.eye_color)
        if "glasses" in spec.accessory:
            px(im, 9, y0 + 6, OUT1)
            px(im, 11, y0 + 6, OUT1)
        if "mustache" in spec.accessory:
            px(im, 10, y0 + 8, h1)
            px(im, 11, y0 + 8, h1)
    elif direction == "left":
        px(im, 5, y0 + 6, OUT0)
        px(im, 5, y0 + 7, spec.eye_color)
        if "glasses" in spec.accessory:
            px(im, 4, y0 + 6, OUT1)
            px(im, 6, y0 + 6, OUT1)
        if "mustache" in spec.accessory:
            px(im, 4, y0 + 8, h1)
            px(im, 5, y0 + 8, h1)

    # --- 4. HAIR & HATS (DISTINCT SILHOUETTES!) ---
    if direction == "up":
        # Back of head covered in hair
        if spec.hair_style == "bald_sides":
            rect(im, 4, y0 + 4, 8, 5, h1)
            rect(im, 5, y0 + 1, 6, 4, s2)
        else:
            rect(im, 4, y0 + 1, 8, 8, h0)
            rect(im, 5, y0 + 1, 6, 6, h1)
            hline(im, 5, 9, y0 + 2, h2)
    else:
        if spec.hair_style == "short_messy":
            rect(im, 4, y0, 8, 4, h0)
            rect(im, 5, y0 + 1, 6, 2, h1)
            px(im, 6, y0 + 1, h2)
            px(im, 8, y0 + 1, h2)
            px(im, 6, y0 - 1, h0)  # iconic Alex cowlick!
            px(im, 7, y0 - 1, h1)
            px(im, 4, y0 + 4, h0)
            px(im, 11, y0 + 4, h0)
        elif spec.hair_style == "wavy_bob":
            rect(im, 3, y0, 10, 4, h0)
            rect(im, 4, y0 + 1, 8, 2, h1)
            hline(im, 5, 9, y0 + 1, h2)
            rect(im, 3, y0 + 3, 2, 7, h0)
            vline(im, 4, y0 + 4, y0 + 8, h1)
            rect(im, 11, y0 + 3, 2, 7, h0)
            vline(im, 11, y0 + 4, y0 + 8, h1)
        elif spec.hair_style == "bun_silver":
            rect(im, 5, y0 - 2, 6, 3, h1)
            hline(im, 6, 9, y0 - 2, h2)
            rect(im, 4, y0 + 1, 8, 3, h0)
            hline(im, 5, 10, y0 + 1, h2)
            px(im, 4, y0 + 4, h1)
            px(im, 11, y0 + 4, h1)
        elif spec.hair_style == "ponytail":
            rect(im, 4, y0, 8, 4, h0)
            hline(im, 5, 10, y0 + 1, h2)
            px(im, 4, y0 + 4, h0)
            px(im, 11, y0 + 4, h0)
            # Side/back ponytail!
            pt_x = 12 if direction != "left" else 2
            rect(im, pt_x, y0 + 2, 2, 6, h0)
            px(im, pt_x, y0 + 2, ACC2)  # hair tie
            px(im, pt_x, y0 + 4, h1)
        elif spec.hair_style == "braids":
            rect(im, 3, y0, 10, 4, h0)
            hline(im, 5, 10, y0 + 1, h2)
            rect(im, 3, y0 + 4, 2, 8, h0)
            rect(im, 11, y0 + 4, 2, 8, h0)
            px(im, 3, y0 + 10, IPE4)  # bead
            px(im, 12, y0 + 10, IPE4)
        elif spec.hair_style == "afro_puff":
            ellipse(im, 7.5, y0 + 1.5, 5.8, 3.8, h0)
            ellipse(im, 7.0, y0 + 1.0, 4.2, 2.4, h1)
            px(im, 5, y0, h2)
            px(im, 8, y0 - 1, h2)
            if "headscarf" in spec.accessory:
                hline(im, 4, 11, y0 + 3, IPE4)
                hline(im, 4, 11, y0 + 2, ACC2)
        elif spec.hair_style == "fade_short":
            rect(im, 4, y0, 8, 3, h0)
            rect(im, 5, y0 + 1, 6, 2, h1)
            px(im, 6, y0 + 1, h2)
        elif spec.hair_style == "swept_side":
            rect(im, 4, y0, 8, 4, h0)
            rect(im, 5, y0 + 1, 7, 2, h1)
            hline(im, 5, 9, y0 + 1, h2)
            px(im, 11, y0 + 4, h0)
        elif spec.hair_style == "bald_sides":
            px(im, 6, y0 + 2, s3)  # shiny forehead
            px(im, 7, y0 + 2, s3)
            rect(im, 3, y0 + 3, 2, 4, h1)
            rect(im, 11, y0 + 3, 2, 4, h1)

    # Hats / Caps
    if "cap_blue" in spec.accessory:
        rect(im, 4, y0 - 1, 8, 4, BLU3)
        hline(im, 5, 10, y0, BLU5)
        brim_x = 3 if direction != "right" else 5
        rect(im, brim_x, y0 + 2, 10, 2, BLU1)
    elif "cap_straw" in spec.accessory:
        # Brazilian rural straw hat (chapéu de palha!)
        rect(im, 5, y0 - 1, 6, 3, IPE4)
        hline(im, 5, 10, y0 + 1, ACC1)  # hatband
        rect(im, 2, y0 + 2, 12, 2, IPE5)
        hline(im, 2, 13, y0 + 3, IPE3)

    # Crisp colored sel-out outline (never pure black!)
    add_selout(im, OUT0, OUT1)
    return im


def build_character_sheet(spec: CharacterSpec) -> Image.Image:
    sheet = Image.new("RGBA", (64, 128), TRANS)
    for row, direction in enumerate(("down", "left", "right", "up")):
        for col in range(4):
            frame = draw_character_frame(spec, direction, col)
            sheet.paste(frame, (col * 16, row * 32))
    return sheet


def build_portrait_64(spec: CharacterSpec, emotion: str = "neutral") -> Image.Image:
    """Retrato ilustrado NATIVO 64x64 em pixel art (alta expressividade e acabamento indie)."""
    im = Image.new("RGBA", (64, 64), spec.bg_ramp[1])
    s0, s1, s2, s3 = SKINS[spec.skin_key]
    h0, h1, h2 = spec.hair_ramp
    out = outfit_palette(spec.outfit_style)

    # 1. Warm layered sunlit background with clean subtle dither bands
    for y in range(64):
        for x in range(64):
            if y < 20:
                c = spec.bg_ramp[0] if (y < 16 or (x + y) % 2 == 0) else spec.bg_ramp[1]
            elif y < 44:
                c = spec.bg_ramp[1] if (y < 40 or (x + y) % 2 == 0) else spec.bg_ramp[2]
            else:
                c = spec.bg_ramp[2]
            px(im, x, y, c)

    # 2. Back Hair Volume (behind shoulders/head for long hair)
    if spec.hair_style == "wavy_bob":
        ellipse(im, 32, 34, 21, 20, h0)
        ellipse(im, 31, 32, 19, 17, h1)
    elif spec.hair_style == "ponytail":
        ellipse(im, 49, 32, 8, 12, h0)
        ellipse(im, 48, 30, 6, 9, h1)
        ellipse(im, 47, 25, 3, 3, ACC2)
    elif spec.hair_style == "braids":
        rect(im, 13, 28, 7, 26, h0)
        rect(im, 44, 28, 7, 26, h0)
        for by in range(30, 52, 5):
            hline(im, 14, 18, by, h1)
            hline(im, 45, 49, by, h1)
            hline(im, 14, 18, by + 2, OUT0)
            hline(im, 45, 49, by + 2, OUT0)
        rect(im, 14, 51, 5, 3, IPE4)
        rect(im, 45, 51, 5, 3, IPE4)
    elif spec.hair_style == "afro_puff":
        ellipse(im, 32, 23, 24, 19, h0)
        ellipse(im, 29, 20, 20, 15, h1)
        for cx, cy in [(16, 15), (26, 10), (38, 11), (47, 17), (14, 24), (49, 25)]:
            ellipse(im, cx, cy, 4, 3.5, h2 if cx < 34 else h1)

    # 3. Shoulders & Detailed Layered Clothing
    ellipse(im, 32, 62, 26, 17, OUT0)
    ellipse(im, 32, 62, 24, 15, out["main"])
    ellipse(im, 27, 60, 16, 12, out["hi"])
    # Right shoulder shadow
    ellipse(im, 46, 61, 10, 11, out["sh"])
    # Inner shirt V-neck / collar
    for y in range(47, 64):
        span = max(3, 10 - (y - 47) // 3)
        hline(im, 32 - span, 32 + span, y, out["inner"])
    # Lapels / Vest / Apron details
    if spec.outfit_style in ("acs_vest", "acs_vet"):
        rect(im, 17, 48, 8, 16, out["main"])
        rect(im, 39, 48, 8, 16, out["main"])
        vline(im, 24, 48, 63, out["hi"])
        vline(im, 39, 48, 63, out["sh"])
        # Embroidered SUS patch
        rect(im, 40, 53, 5, 4, HLT5, BLU0)
        px(im, 42, 54, PLS9)
        px(im, 42, 55, PLS9)
    elif spec.outfit_style in ("doctor_coat", "nurse_tunic"):
        # Crisp white collar lapels
        for i in range(8):
            hline(im, 22 + i // 2, 26 + i // 2, 48 + i, PLS9)
            hline(im, 38 - i // 2, 42 - i // 2, 48 + i, ASP5)
    elif spec.outfit_style == "bakery_apron":
        rect(im, 20, 52, 24, 12, PLS9, PLS5)
        vline(im, 22, 47, 53, PLS8)
        vline(im, 41, 47, 53, PLS8)
    elif "overall" in spec.outfit_style:
        rect(im, 20, 53, 24, 11, out["main"], OUT1)
        rect(im, 21, 47, 4, 8, out["main"])
        rect(im, 39, 47, 4, 8, out["main"])
        rect(im, 22, 53, 2, 2, IPE4)
        rect(im, 40, 53, 2, 2, IPE4)
    elif "floral" in spec.outfit_style:
        for fx, fy in [(18, 55), (24, 58), (42, 56), (48, 59)]:
            px(im, fx, fy, out["accent"])
            px(im, fx + 1, fy, PLS9)
            px(im, fx, fy + 1, GRN6)

    if "steth" in spec.accessory:
        # Stethoscope draped warmly around collar
        for i in range(12):
            px(im, 23 + i // 4, 47 + i, ASP1)
            px(im, 24 + i // 4, 47 + i, ASP4)
            px(im, 40 - i // 4, 47 + i, ASP1)
            px(im, 41 - i // 4, 47 + i, ASP4)
        ellipse(im, 26, 59, 3, 3, ASP5)
        ellipse(im, 26, 59, 1.5, 1.5, ASP2)

    if "backpack" in spec.accessory:
        # Crossbody canvas strap!
        for i in range(14):
            hline(im, 18 + i, 21 + i, 49 + i, WOD4)
            px(im, 19 + i, 49 + i, WOD7)

    # 4. Neck with soft chin shadow
    rect(im, 26, 40, 12, 11, s1)
    rect(im, 27, 41, 9, 9, s2)
    ellipse(im, 32, 43, 7, 3.5, s0)  # cast shadow from chin!

    # 5. Ears (with earrings if present)
    ellipse(im, 17, 32, 3.5, 4.8, OUT0)
    ellipse(im, 17.5, 32, 2.5, 3.8, s1)
    px(im, 17, 32, s0)
    ellipse(im, 47, 32, 3.5, 4.8, OUT0)
    ellipse(im, 46.5, 32, 2.5, 3.8, s1)
    px(im, 47, 32, s0)
    if "earrings" in spec.accessory:
        rect(im, 16, 36, 3, 3, IPE4, IPE1)
        rect(im, 45, 36, 3, 3, IPE4, IPE1)

    # 6. Sculpted Face (organic tapered jaw & warm directional lighting!)
    ellipse(im, 32, 28, 16.5, 16.5, OUT0)
    ellipse(im, 32, 33, 14.5, 13.5, OUT0)
    ellipse(im, 32, 28, 15.2, 15.2, s2)
    ellipse(im, 32, 33, 13.2, 12.2, s2)
    # Warm sunlit left cheek & forehead
    ellipse(im, 27, 25, 10, 9, s3)
    ellipse(im, 25, 34, 6, 5, s3)
    # Right side & lower jaw warm shadow
    for y in range(22, 45):
        for x in range(38, 48):
            if (x - 32) ** 2 / 225 + (y - 31) ** 2 / 210 <= 1.0:
                if x > 41 or (x + y) % 2 == 0 and x > 39:
                    px(im, x, y, s1)
    ellipse(im, 32, 43, 8, 2.5, s1)

    # Subtle nose bridge & tip
    vline(im, 31, 30, 34, s3)
    hline(im, 31, 33, 35, s1)
    px(im, 30, 34, s0)
    px(im, 34, 34, s0)

    # Warm cheek blush
    blush = ACC3 if spec.skin_key.startswith("clara") else SALM0
    for bx in (21, 41):
        hline(im, bx, bx + 2, 35, blush)
        if emotion == "happy":
            hline(im, bx - 1, bx + 3, 36, blush)

    # 7. Expressive Pixel Eyes (5x5 crafted eyes with catchlight!)
    for side, ex in (("L", 23), ("R", 36)):
        # Upper eyelid lash line
        hline(im, ex, ex + 5, 29, OUT0)
        # Sclera & iris
        rect(im, ex + 1, 30, 4, 4, PLS9)
        rect(im, ex + 2, 30, 3, 4, spec.eye_color)
        rect(im, ex + 2, 31, 2, 2, OUT0)  # pupil
        px(im, ex + 2, 30, PLS9)          # bright catchlight!
        if emotion == "happy":
            # Smiling lower eyelid push-up
            hline(im, ex + 1, ex + 4, 33, s2)
        elif emotion == "grumpy":
            # Heavy upper lid
            hline(im, ex, ex + 5, 30, s1)
            hline(im, ex, ex + 5, 31, OUT0)

        # Eyebrows matching emotion!
        if emotion == "happy":
            hline(im, ex, ex + 5, 25, h0)
            px(im, ex + 2, 24, h0)
            px(im, ex + 3, 24, h0)
        elif emotion == "grumpy":
            if side == "L":
                hline(im, ex, ex + 2, 26, h0)
                hline(im, ex + 3, ex + 5, 27, h0)
                px(im, ex + 5, 28, h0)
            else:
                hline(im, ex + 3, ex + 5, 26, h0)
                hline(im, ex, ex + 2, 27, h0)
                px(im, ex, 28, h0)
        elif emotion == "worried":
            if side == "L":
                hline(im, ex, ex + 2, 27, h0)
                hline(im, ex + 3, ex + 5, 25, h0)
            else:
                hline(im, ex + 3, ex + 5, 27, h0)
                hline(im, ex, ex + 2, 25, h0)
        else:  # neutral
            hline(im, ex, ex + 5, 26, h0)

    # 8. Expressive Mouth + Facial Hair
    if "beard" in spec.accessory:
        ellipse(im, 32, 41, 10, 5, h0)
        ellipse(im, 32, 40, 8, 3.5, h1)
    if "mustache" in spec.accessory:
        ellipse(im, 28, 38, 4.5, 2.0, h0)
        ellipse(im, 36, 38, 4.5, 2.0, h0)
        hline(im, 26, 30, 37, h2)
        hline(im, 34, 38, 37, h2)

    if emotion == "happy":
        hline(im, 27, 37, 39, OUT0)
        rect(im, 28, 40, 9, 2, PLS9)
        hline(im, 29, 35, 42, TER2)
        px(im, 26, 38, s0)
        px(im, 38, 38, s0)
    elif emotion == "grumpy":
        hline(im, 28, 36, 40, OUT0)
        px(im, 27, 41, OUT0)
        px(im, 37, 41, OUT0)
        hline(im, 29, 35, 39, s1)
    elif emotion == "worried":
        ellipse(im, 32, 40, 3.2, 2.0, TER1)
        hline(im, 30, 34, 40, TER0)
        # Cute pixel sweatdrop on temple!
        rect(im, 42, 23, 3, 5, BLU6, BLU1)
        px(im, 43, 24, BLU9)
    else:  # neutral warm smile
        hline(im, 28, 36, 40, TER1)
        px(im, 27, 39, TER1)
        px(im, 37, 39, TER1)
        hline(im, 30, 34, 41, s1)

    # 9. Glasses (transparent lenses with thin frame + specular glint — eyes fully visible!)
    if "glasses" in spec.accessory:
        for gx in (21, 34):
            hline(im, gx, gx + 8, 28, OUT1)
            hline(im, gx, gx + 8, 34, OUT1)
            vline(im, gx, 28, 34, OUT1)
            vline(im, gx + 8, 28, 34, OUT1)
            px(im, gx + 1, 29, BLU9)  # crisp lens catchlight
            px(im, gx + 2, 29, BLU8)
        hline(im, 30, 33, 30, OUT1)
        hline(im, 17, 20, 29, OUT1)
        hline(im, 43, 46, 29, OUT1)

    # 10. Foreground Hair & Hats (Natural temple framing & volumetric shading!)
    def draw_temples(top_y: int, bot_y: int) -> None:
        rect(im, 15, top_y, 4, bot_y - top_y, h0)
        vline(im, 17, top_y + 1, bot_y - 2, h1)
        rect(im, 45, top_y, 4, bot_y - top_y, h0)
        vline(im, 46, top_y + 1, bot_y - 2, h1)

    if spec.hair_style == "short_messy":
        ellipse(im, 32, 17, 17.5, 9, h0)
        ellipse(im, 30, 16, 14.5, 6.5, h1)
        draw_temples(18, 28)
        # Layered textured bangs falling naturally over forehead
        for bx, bh in [(18, 8), (22, 9), (26, 7), (31, 9), (36, 8), (41, 7)]:
            rect(im, bx, 17, 4, bh, h0)
            rect(im, bx + 1, 17, 2, bh - 2, h1)
        # Iconic Alex cowlick tuft
        ellipse(im, 28, 8, 5, 3, h0)
        hline(im, 26, 30, 7, h2)
        hline(im, 21, 35, 14, h2)
    elif spec.hair_style == "wavy_bob":
        ellipse(im, 32, 17, 18.5, 9, h0)
        ellipse(im, 30, 16, 15.5, 6.5, h1)
        hline(im, 21, 37, 14, h2)
        # Soft side-parted bangs & framing locks
        for bx, bh in [(18, 7), (22, 6), (26, 5), (36, 6), (40, 7)]:
            rect(im, bx, 18, 4, bh, h0)
            rect(im, bx + 1, 18, 2, bh - 2, h1)
        rect(im, 14, 18, 5, 18, h0)
        vline(im, 16, 19, 34, h1)
        rect(im, 45, 18, 5, 18, h0)
        vline(im, 47, 19, 34, h1)
    elif spec.hair_style == "bun_silver":
        ellipse(im, 32, 8, 9, 6, h0)
        ellipse(im, 31, 7, 7, 4.5, h1)
        hline(im, 28, 34, 5, h2)
        ellipse(im, 32, 17, 17.5, 7.5, h0)
        ellipse(im, 31, 16, 15, 5.5, h1)
        hline(im, 22, 38, 14, h2)
        draw_temples(18, 28)
        # Gentle parted silver bangs
        rect(im, 18, 19, 8, 4, h1)
        rect(im, 38, 19, 8, 4, h1)
        hline(im, 19, 25, 22, h0)
        hline(im, 38, 44, 22, h0)
    elif spec.hair_style == "ponytail":
        ellipse(im, 32, 17, 17.5, 8.5, h0)
        ellipse(im, 30, 16, 14.5, 6, h1)
        hline(im, 22, 36, 14, h2)
        draw_temples(18, 28)
        # Swept fringe across forehead
        for i in range(6):
            hline(im, 18 + i, 29 + i, 19 + i // 2, h0)
        hline(im, 20, 28, 19, h1)
    elif spec.hair_style == "braids":
        ellipse(im, 32, 17, 17.5, 8, h0)
        ellipse(im, 30, 16, 14.5, 5.5, h1)
        hline(im, 23, 37, 14, h2)
        draw_temples(18, 30)
        hline(im, 19, 44, 22, h0)
    elif spec.hair_style == "fade_short":
        ellipse(im, 32, 16, 16.5, 7.5, h0)
        ellipse(im, 30, 15, 13.5, 5.5, h1)
        hline(im, 23, 36, 13, h2)
        draw_temples(18, 26)
        hline(im, 19, 44, 21, h0)
    elif spec.hair_style == "swept_side":
        ellipse(im, 32, 16, 17.5, 8.5, h0)
        ellipse(im, 29, 15, 14.5, 6, h1)
        hline(im, 21, 35, 13, h2)
        draw_temples(18, 27)
        rect(im, 18, 19, 10, 4, h0)
        hline(im, 20, 27, 20, h1)
    elif spec.hair_style == "bald_sides":
        # Natural high forehead gleam + side hair tufts
        ellipse(im, 28, 17, 5, 2.5, s3)
        rect(im, 15, 21, 4, 10, h0)
        vline(im, 16, 22, 29, h2)
        rect(im, 45, 21, 4, 10, h0)
        vline(im, 47, 22, 29, h1)
    elif spec.hair_style == "afro_puff":
        draw_temples(18, 28)
        if "headscarf" in spec.accessory:
            # Colorful Brazilian patterned bandana!
            rect(im, 15, 16, 34, 6, ACC1, ACC0)
            for sx in range(18, 46, 6):
                rect(im, sx, 17, 3, 3, IPE4)

    # Hats on portrait
    if "cap_blue" in spec.accessory:
        ellipse(im, 32, 14, 18, 9, BLU1)
        ellipse(im, 31, 13, 16, 7, BLU4)
        hline(im, 23, 38, 10, BLU6)
        rect(im, 14, 17, 36, 4, BLU2, BLU0)
        hline(im, 16, 47, 18, BLU5)
    elif "cap_straw" in spec.accessory:
        ellipse(im, 32, 11, 15, 7, IPE3)
        ellipse(im, 31, 10, 13, 5, IPE4)
        rect(im, 18, 14, 28, 3, ACC1)
        ellipse(im, 32, 18, 25, 4.5, IPE4)
        ellipse(im, 31, 17, 23, 3, IPE5)

    # 11. Subtle inner wooden/ink vignette border (1px crisp frame)
    rect(im, 0, 0, 64, 1, OUT1)
    rect(im, 0, 63, 64, 1, OUT1)
    rect(im, 0, 0, 1, 64, OUT1)
    rect(im, 63, 0, 1, 64, OUT1)
    return im


def build_brutus_dog() -> Image.Image:
    """Brutus — Vira-lata caramelo adorável 32x16 (2 frames animados com rabinho abanando!)."""
    sheet = Image.new("RGBA", (32, 16), TRANS)
    for f in range(2):
        im = Image.new("RGBA", (16, 16), TRANS)
        # Soft ground shadow
        ellipse(im, 8, 14, 5.5, 1.4, OUT2)
        # Legs
        rect(im, 5, 10, 2, 4, TER3)
        rect(im, 10, 10, 2, 4, TER2)
        px(im, 5, 13, PLS8)  # cute white paws!
        px(im, 10, 13, PLS8)
        # Plump caramelo body
        rect(im, 4, 6, 8, 5, TER4)
        rect(im, 5, 6, 6, 3, TER5)
        hline(im, 6, 9, 6, TER6)
        rect(im, 5, 9, 3, 2, PLS8)  # cream chest!
        # Wagging tail!
        if f == 0:
            rect(im, 12, 4, 2, 3, TER4)
            px(im, 13, 4, PLS8)
        else:
            rect(im, 12, 6, 3, 2, TER4)
            px(im, 14, 6, PLS8)
        # Red collar with golden tag
        vline(im, 5, 6, 9, ACC1)
        px(im, 4, 9, IPE4)
        # Expressive caramelo head & floppy ears
        rect(im, 1, 3, 6, 5, TER5)
        rect(im, 1, 5, 3, 3, PLS8)  # cream snout
        px(im, 1, 6, OUT0)          # wet black nose
        px(im, 3, 5, OUT0)          # bright eye
        px(im, 4, 4, TER6)
        # Floppy dark caramelo ear
        rect(im, 5, 3, 2, 4, TER2)
        px(im, 5, 3, TER3)
        add_selout(im, OUT0, TER0, skip_bottom=True)
        sheet.paste(im, (f * 16, 0))
    return sheet
