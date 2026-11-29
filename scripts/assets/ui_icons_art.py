#!/usr/bin/env python3
"""
Gera ícones pixel-art 16x16 autorais em public/assets/ui/ para substituir
elementos textuais genéricos por iconografia tátil de RPG indie.
100% conformes à Paleta Brasil Solar (sem anti-aliasing).
"""

from __future__ import annotations

from PIL import Image
from palette import (
    ACC0, ACC1, ACC2, ACC3,
    ASP0, ASP1, ASP2, ASP3, ASP4, ASP5, ASP6,
    BLU0, BLU1, BLU2, BLU3, BLU4, BLU5, BLU6, BLU7, BLU8, BLU9,
    BOUG1, BOUG2,
    GRN0, GRN1, GRN3, GRN4, GRN5, GRN6, GRN7, GRN8,
    HLT0, HLT1, HLT2, HLT4, HLT5, HLT6,
    IPE0, IPE1, IPE2, IPE3, IPE4, IPE5, IPE6,
    OUT0, OUT1, OUT2, OUT3,
    PLS4, PLS5, PLS6, PLS7, PLS8, PLS9,
    PURP0, PURP1, PURP2,
    TER0, TER1, TER2, TER3, TER4, TER5, TER6,
    TRANS,
    WOD0, WOD1, WOD2, WOD3, WOD4, WOD5, WOD6, WOD7, WOD8, WOD9,
    add_selout,
    ellipse,
    hline,
    px,
    rect,
    vline,
)


def new_icon() -> Image.Image:
    return Image.new("RGBA", (16, 16), TRANS)


def build_all_ui_icons() -> dict[str, Image.Image]:
    icons: dict[str, Image.Image] = {}

    # --- 1. WEATHER ICONS ---
    # Sunny
    im = new_icon()
    ellipse(im, 7.5, 7.5, 3.8, 3.8, IPE3)
    ellipse(im, 7.0, 7.0, 2.8, 2.8, IPE4)
    px(im, 6, 6, IPE6)
    px(im, 7, 6, IPE5)
    for rx, ry in [(7, 1), (8, 1), (7, 14), (8, 14), (1, 7), (1, 8), (14, 7), (14, 8),
                   (3, 3), (12, 3), (3, 12), (12, 12)]:
        px(im, rx, ry, IPE4)
    add_selout(im, IPE0)
    icons["weather-sunny"] = im

    # Cloudy
    im = new_icon()
    ellipse(im, 6, 9, 4, 3, ASP5)
    ellipse(im, 10, 9.5, 3.8, 2.8, ASP5)
    ellipse(im, 8, 7, 3.8, 3.2, PLS9)
    hline(im, 4, 12, 11, ASP4)
    add_selout(im, ASP1)
    icons["weather-cloudy"] = im

    # Light rain
    im = icons["weather-cloudy"].copy()
    im = new_icon()
    ellipse(im, 6, 6.5, 3.8, 2.6, ASP4)
    ellipse(im, 10, 7, 3.5, 2.4, ASP4)
    ellipse(im, 8, 5, 3.5, 2.6, ASP6)
    for rx, ry in [(5, 11), (8, 12), (11, 11)]:
        px(im, rx, ry, BLU6)
        px(im, rx - 1, ry + 1, BLU8)
    add_selout(im, BLU1)
    icons["weather-light_rain"] = im

    # Heavy rain
    im = new_icon()
    ellipse(im, 6, 6, 4, 2.8, ASP2)
    ellipse(im, 10, 6.5, 3.8, 2.6, ASP2)
    ellipse(im, 8, 4.5, 3.5, 2.5, ASP4)
    for rx, ry in [(4, 10), (7, 11), (10, 10), (12, 11)]:
        px(im, rx, ry, BLU6)
        px(im, rx - 1, ry + 1, BLU8)
        px(im, rx - 1, ry + 2, BLU5)
    px(im, 8, 8, IPE4)
    px(im, 7, 9, IPE5)
    add_selout(im, OUT1)
    icons["weather-heavy_rain"] = im

    # Heatwave
    im = new_icon()
    ellipse(im, 7.5, 7.5, 4.2, 4.2, ACC2)
    ellipse(im, 7.5, 7.5, 3.2, 3.2, IPE3)
    ellipse(im, 7.0, 7.0, 2.0, 2.0, IPE5)
    for rx, ry in [(7, 1), (8, 1), (7, 14), (8, 14), (1, 7), (14, 7), (3, 3), (12, 3), (3, 12), (12, 12)]:
        px(im, rx, ry, ACC2)
    add_selout(im, ACC0)
    icons["weather-heatwave"] = im

    # --- 2. STAT ICONS ---
    # Stamina (leaf/energy bolt green)
    im = new_icon()
    for x, y, w in [(8, 2, 3), (7, 3, 3), (6, 4, 4), (5, 5, 5), (4, 6, 7), (6, 7, 6), (7, 8, 4), (6, 9, 4), (5, 10, 4), (5, 11, 3), (5, 12, 2)]:
        hline(im, x, x + w - 1, y, GRN6)
    hline(im, 6, 8, 5, GRN8)
    hline(im, 7, 9, 6, IPE5)
    add_selout(im, GRN0)
    icons["stat-stamina"] = im

    # Hydration (crisp water droplet)
    im = new_icon()
    px(im, 7, 2, BLU5)
    px(im, 8, 2, BLU5)
    rect(im, 6, 3, 4, 2, BLU5)
    ellipse(im, 7.5, 9.5, 4.5, 4.2, BLU4)
    ellipse(im, 7.0, 9.0, 3.2, 3.0, BLU6)
    px(im, 5, 7, BLU9)
    px(im, 5, 8, BLU9)
    px(im, 6, 6, BLU8)
    add_selout(im, BLU0)
    icons["stat-hydration"] = im

    # Mood (warm glowing smile-badge)
    im = new_icon()
    ellipse(im, 7.5, 7.5, 5.2, 5.2, IPE3)
    ellipse(im, 7.2, 7.2, 4.2, 4.2, IPE4)
    px(im, 5, 4, IPE6)
    px(im, 6, 4, IPE5)
    # Cute pixel smile
    px(im, 5, 6, IPE0)
    px(im, 10, 6, IPE0)
    px(im, 5, 9, IPE0)
    hline(im, 6, 9, 10, IPE0)
    px(im, 10, 9, IPE0)
    add_selout(im, IPE0)
    icons["stat-mood"] = im

    # Money (gold Brazilian coin)
    im = new_icon()
    ellipse(im, 7.5, 7.5, 5.5, 5.5, IPE2)
    ellipse(im, 7.5, 7.5, 4.2, 4.2, IPE4)
    px(im, 5, 5, IPE6)
    px(im, 6, 4, IPE6)
    vline(im, 7, 5, 10, IPE1)
    vline(im, 8, 5, 10, IPE1)
    hline(im, 6, 9, 6, IPE1)
    hline(im, 6, 9, 9, IPE1)
    add_selout(im, IPE0)
    icons["stat-money"] = im

    # Rhythm (warm star/sparkle)
    im = new_icon()
    vline(im, 7, 2, 13, IPE4)
    vline(im, 8, 2, 13, IPE4)
    hline(im, 2, 13, 7, IPE4)
    hline(im, 2, 13, 8, IPE4)
    rect(im, 5, 5, 6, 6, IPE5)
    rect(im, 6, 6, 4, 4, IPE6)
    add_selout(im, IPE0)
    icons["stat-rhythm"] = im

    # --- 3. ITEM ICONS (for Quickbar & 4x3 Backpack!) ---
    # Tablet e-SUS
    im = new_icon()
    rect(im, 3, 1, 10, 14, BLU2)
    rect(im, 4, 2, 8, 10, BLU8)
    hline(im, 5, 10, 3, BLU9)
    # Green cross on screen
    rect(im, 7, 5, 2, 4, HLT4)
    rect(im, 6, 6, 4, 2, HLT4)
    # Home button
    rect(im, 7, 13, 2, 1, BLU6)
    add_selout(im, BLU0)
    icons["item-tablet-esus"] = im

    # Garrafa d'Água
    im = new_icon()
    rect(im, 6, 1, 4, 2, BLU2)
    rect(im, 5, 3, 6, 2, BLU5)
    rect(im, 4, 5, 8, 9, BLU6)
    vline(im, 5, 6, 12, BLU8)
    vline(im, 6, 6, 12, BLU9)
    vline(im, 10, 6, 12, BLU3)
    rect(im, 4, 8, 8, 3, PLS9)  # bottle label
    hline(im, 5, 10, 9, BLU4)
    add_selout(im, BLU0)
    icons["item-garrafa-agua"] = im

    # Protetor Solar FPS 50
    im = new_icon()
    rect(im, 6, 1, 4, 2, PLS9)
    rect(im, 4, 3, 8, 11, IPE3)
    rect(im, 5, 4, 6, 9, IPE4)
    vline(im, 5, 4, 12, IPE5)
    # Tiny sun emblem on bottle
    rect(im, 6, 6, 4, 4, ACC2)
    rect(im, 7, 7, 2, 2, IPE6)
    add_selout(im, IPE0)
    icons["item-protetor-solar"] = im

    # Kit Larvicida BTI
    im = new_icon()
    rect(im, 2, 4, 12, 10, HLT4)
    rect(im, 3, 5, 10, 8, HLT5)
    rect(im, 5, 2, 6, 3, HLT2)  # handle
    rect(im, 6, 3, 4, 1, TRANS)
    rect(im, 6, 7, 4, 4, PLS9)
    px(im, 7, 8, HLT2)
    px(im, 8, 9, HLT2)
    add_selout(im, HLT0)
    icons["item-kit-larvicida"] = im

    # Prancheta de Backup
    im = new_icon()
    rect(im, 3, 2, 10, 13, WOD6)
    rect(im, 4, 3, 8, 11, PLS9)
    rect(im, 6, 1, 4, 3, ASP4)  # metal clip
    hline(im, 5, 10, 6, ASP4)
    hline(im, 5, 10, 8, ASP4)
    hline(im, 5, 8, 10, BLU4)
    add_selout(im, WOD1)
    icons["item-prancheta-papel"] = im

    # Capa de Chuva Dobrável (amarela!)
    im = new_icon()
    rect(im, 5, 2, 6, 3, IPE4)  # hood
    rect(im, 3, 5, 10, 9, IPE3)
    rect(im, 4, 6, 8, 7, IPE4)
    vline(im, 7, 5, 13, IPE2)
    px(im, 8, 7, PLS9)
    px(im, 8, 10, PLS9)
    add_selout(im, IPE0)
    icons["item-capa-chuva"] = im

    # Petisco p/ Cachorros (ossinho!)
    im = new_icon()
    rect(im, 4, 6, 8, 4, TER5)
    hline(im, 4, 11, 6, TER6)
    for bx, by in [(3, 5), (3, 9), (12, 5), (12, 9)]:
        ellipse(im, bx, by, 1.8, 1.6, TER5)
        px(im, bx, by - 1, TER6)
    add_selout(im, TER0)
    icons["item-petisco-cao"] = im

    # Folheto Ilustrado SUS
    im = new_icon()
    rect(im, 2, 2, 12, 12, PURP1)
    rect(im, 3, 3, 5, 10, PLS9)
    rect(im, 9, 3, 4, 10, PLS7)
    hline(im, 4, 6, 5, BLU4)
    hline(im, 4, 6, 7, ACC2)
    hline(im, 4, 6, 9, HLT4)
    hline(im, 10, 11, 5, PURP1)
    add_selout(im, OUT1)
    icons["item-folheto-saude"] = im

    # --- 4. ACTION & HUD ICONS ---
    # Mochila (field satchel!)
    im = new_icon()
    rect(im, 3, 4, 10, 10, WOD6)
    rect(im, 4, 5, 8, 8, WOD7)
    rect(im, 3, 4, 10, 4, WOD8)  # top flap
    rect(im, 5, 2, 6, 2, WOD4)   # top handle
    rect(im, 5, 8, 6, 3, WOD5)   # front pocket
    rect(im, 7, 7, 2, 2, IPE4)   # brass buckle!
    add_selout(im, WOD0)
    icons["ui-backpack"] = im

    # Salvar (retro floppy / notebook bookmark)
    im = new_icon()
    rect(im, 2, 2, 12, 12, BLU3)
    rect(im, 4, 2, 7, 5, PLS9)   # metal slider
    rect(im, 8, 3, 2, 3, BLU2)
    rect(im, 4, 8, 8, 6, PLS8)   # white label
    hline(im, 5, 10, 10, ACC2)
    hline(im, 5, 9, 12, ASP4)
    add_selout(im, BLU0)
    icons["ui-save"] = im

    # Plantão Turbo (Arcade trophy / lightning medal!)
    im = new_icon()
    rect(im, 4, 2, 8, 7, IPE4)
    rect(im, 5, 3, 6, 5, IPE5)
    rect(im, 2, 3, 2, 4, IPE3)
    rect(im, 12, 3, 2, 4, IPE3)
    rect(im, 6, 9, 4, 2, IPE2)
    rect(im, 4, 11, 8, 3, WOD4)
    px(im, 7, 5, PLS9)
    add_selout(im, IPE0)
    icons["ui-arcade"] = im

    # Faculdade & Loja (Graduation cap!)
    im = new_icon()
    for i in range(4):
        hline(im, 2 + i, 13 - i, 6 - i, BLU2)
        hline(im, 2 + i, 13 - i, 6 + i, BLU3)
    rect(im, 4, 8, 8, 4, BLU1)
    vline(im, 13, 6, 11, IPE4)  # gold tassel!
    px(im, 13, 12, IPE3)
    add_selout(im, OUT0)
    icons["ui-study"] = im

    # Caderno de Campo (field journal!)
    im = new_icon()
    rect(im, 3, 2, 10, 12, TER3)
    rect(im, 4, 3, 8, 10, TER4)
    vline(im, 4, 2, 13, WOD2)   # spine
    rect(im, 6, 5, 5, 4, PLS9)  # front label
    hline(im, 7, 9, 6, TER2)
    hline(im, 7, 9, 8, TER2)
    rect(im, 10, 12, 2, 3, IPE4)  # ribbon bookmark!
    add_selout(im, WOD0)
    icons["ui-notebook"] = im

    # Opções (gear!)
    im = new_icon()
    ellipse(im, 7.5, 7.5, 4.5, 4.5, ASP4)
    for gx, gy in [(7, 1), (8, 1), (7, 14), (8, 14), (1, 7), (1, 8), (14, 7), (14, 8),
                   (3, 3), (12, 3), (3, 12), (12, 12)]:
        rect(im, gx, gy, 2, 2, ASP5)
    ellipse(im, 7.5, 7.5, 2.0, 2.0, OUT1)
    add_selout(im, ASP0)
    icons["ui-settings"] = im

    # Som ON
    im = new_icon()
    rect(im, 2, 6, 3, 4, WOD7)
    for i in range(4):
        vline(im, 5 + i, 6 - i, 9 + i, WOD8)
    vline(im, 11, 5, 10, BLU6)
    vline(im, 13, 3, 12, BLU8)
    add_selout(im, WOD0)
    icons["ui-sound-on"] = im

    # Som OFF
    im = new_icon()
    rect(im, 2, 6, 3, 4, ASP4)
    for i in range(4):
        vline(im, 5 + i, 6 - i, 9 + i, ASP5)
    for i in range(5):
        px(im, 10 + i, 5 + i, ACC2)
        px(im, 14 - i, 5 + i, ACC2)
    add_selout(im, OUT1)
    icons["ui-sound-off"] = im

    # Heart full (crisp symmetrical pixel heart!)
    im = new_icon()
    heart_rows = [
        (3, 4, 6), (3, 9, 11),
        (4, 3, 7), (4, 8, 12),
        (5, 2, 13),
        (6, 2, 13),
        (7, 3, 12),
        (8, 4, 11),
        (9, 5, 10),
        (10, 6, 9),
        (11, 7, 8),
    ]
    for hy, x0, x1 in heart_rows:
        hline(im, x0, x1, hy, ACC2 if hy <= 7 else ACC1)
    px(im, 4, 4, ACC3)
    px(im, 4, 5, PLS9)
    px(im, 5, 4, PLS9)
    add_selout(im, ACC0)
    icons["ui-heart-full"] = im

    # Heart empty
    im = new_icon()
    for hy, x0, x1 in heart_rows:
        hline(im, x0, x1, hy, PLS5 if hy <= 7 else PLS4)
    add_selout(im, WOD3)
    icons["ui-heart-empty"] = im

    # Pin / Location
    im = new_icon()
    ellipse(im, 7.5, 6, 4.2, 4.2, ACC2)
    ellipse(im, 7.5, 6, 1.8, 1.8, PLS9)
    for i in range(4):
        hline(im, 5 + i // 2, 10 - i // 2, 9 + i, ACC1)
    px(im, 7, 13, ACC0)
    px(im, 8, 13, ACC0)
    add_selout(im, ACC0)
    icons["ui-pin"] = im

    return icons
