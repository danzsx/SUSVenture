#!/usr/bin/env python3
"""
Orquestrador do pipeline de assets pixel-art do SUSventure (V2 — Reformulação Artística).
Gera:
  1. Tileset brasileiro 16x16 (public/assets/tilesets/serra-clara-tiles.png — 256x256, 256 tiles)
  2. Spritesheets Paper-Doll 16x32 (public/assets/sprites/char-*.png — 64x128) + pet-brutus.png (32x16)
  3. Retratos nativos 64x64 expressivos (public/assets/portraits/portrait-*.png — 4 emoções)
  4. Pacote de ícones pixel-art 16x16 para HUD/UI/Mochila (public/assets/ui/*.png)
  5. Contact Sheets para auditoria visual (artifacts/contact-sheets/*.png)
"""

from __future__ import annotations

import sys
from pathlib import Path
from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from palette import OUT1, ROOT  # noqa: E402
from tileset_art import build_tileset  # noqa: E402
from acacias_14_art import build_art as build_residence_art
from acacias_houses import build_houses_art
from acacias_passages import build_passage_art
from clinic_art import build_clinic_art
from jardim_houses import build_jardim_houses_art
from characters_art import (  # noqa: E402
    CHARACTER_SPECS,
    build_brutus_dog,
    build_character_sheet,
    build_portrait_64,
)
from ui_icons_art import build_all_ui_icons  # noqa: E402

OUT_TILESETS = ROOT / "public" / "assets" / "tilesets"
OUT_SPRITES = ROOT / "public" / "assets" / "sprites"
OUT_PORTRAITS = ROOT / "public" / "assets" / "portraits"
OUT_UI = ROOT / "public" / "assets" / "ui"
OUT_CONTACTS = ROOT / "artifacts" / "contact-sheets"


def build_contact_sheet(images: list[tuple[str, Image.Image]], scale: int = 2) -> Image.Image:
    pad = 10
    widths = [im.width * scale for _, im in images]
    max_h = max(im.height * scale for _, im in images)
    canvas = Image.new("RGBA", (sum(widths) + pad * (len(images) + 1), max_h + pad * 2), OUT1)
    x = pad
    for _, im in images:
        scaled = im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)
        canvas.paste(scaled, (x, pad), scaled)
        x += scaled.width + pad
    return canvas


def main() -> None:
    for d in (OUT_TILESETS, OUT_SPRITES, OUT_PORTRAITS, OUT_UI, OUT_CONTACTS):
        d.mkdir(parents=True, exist_ok=True)

    # 1. Tileset (256x256, 16x16 tiles)
    tileset = build_tileset()
    tileset.save(OUT_TILESETS / "serra-clara-tiles.png")
    build_residence_art(
        build_houses_art()
        | build_jardim_houses_art()
        | build_clinic_art()
        | build_passage_art()
    )
    build_contact_sheet([("serra-clara-tiles", tileset)], scale=2).save(OUT_CONTACTS / "tileset-sheet.png")

    # 2. Personagens (Alex + 18 NPCs) + Retratos nativos 64x64 (4 emoções)
    char_images: list[tuple[str, Image.Image]] = []
    portrait_samples: list[tuple[str, Image.Image]] = []
    for spec in CHARACTER_SPECS:
        sheet = build_character_sheet(spec)
        sheet.save(OUT_SPRITES / f"{spec.sprite_key}.png")
        char_images.append((spec.sprite_key, sheet))

        neutral = build_portrait_64(spec, "neutral")
        neutral.save(OUT_PORTRAITS / f"{spec.portrait_key}.png")
        portrait_samples.append((spec.portrait_key, neutral))
        for emotion in ("happy", "worried", "grumpy"):
            em_img = build_portrait_64(spec, emotion)
            em_img.save(OUT_PORTRAITS / f"{spec.portrait_key}-{emotion}.png")

    # 3. Brutus (32x16)
    brutus = build_brutus_dog()
    brutus.save(OUT_SPRITES / "pet-brutus.png")

    # 4. Ícones pixel-art de UI/HUD/Itens (16x16)
    ui_icons = build_all_ui_icons()
    icon_list: list[tuple[str, Image.Image]] = []
    for name, img in ui_icons.items():
        img.save(OUT_UI / f"{name}.png")
        icon_list.append((name, img))

    # 5. Contact sheets para auditoria visual rápida
    build_contact_sheet(char_images, scale=2).save(OUT_CONTACTS / "characters-sheet.png")
    build_contact_sheet(portrait_samples[:10], scale=1).save(OUT_CONTACTS / "portraits-sheet-1.png")
    build_contact_sheet(portrait_samples[10:], scale=1).save(OUT_CONTACTS / "portraits-sheet-2.png")
    build_contact_sheet(icon_list, scale=2).save(OUT_CONTACTS / "ui-icons-sheet.png")

    print(
        f"Assets V2 gerados com sucesso: tileset 256x256, {len(CHARACTER_SPECS)} spritesheets, "
        f"{len(CHARACTER_SPECS) * 4} retratos 64x64, Brutus e {len(ui_icons)} ícones UI."
    )


if __name__ == "__main__":
    main()
