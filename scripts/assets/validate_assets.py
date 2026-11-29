#!/usr/bin/env python3
"""
Validador estático de assets pixel-art (npm run assets:validate).
Verifica:
  1. Todas as imagens em public/assets/ têm dimensões múltiplas de 16px.
  2. Sprites de personagem têm exatamente 64x128 (4x4 frames de 16x32).
  3. Retratos têm exatamente 64x64.
  4. Zero pixels semi-transparentes acidentais (alpha precisa ser 0 ou 255).
  5. 100% dos pixels opacos pertencem estritamente à Paleta Brasil Solar (content/palette.json).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PALETTE_PATH = ROOT / "content" / "palette.json"
ASSETS_DIR = ROOT / "public" / "assets"


def load_allowed_rgb() -> set[tuple[int, int, int]]:
    data = json.loads(PALETTE_PATH.read_text(encoding="utf-8"))
    allowed: set[tuple[int, int, int]] = set()
    for ramp in data["ramps"]:
        for h in ramp["colors"]:
            h = h.lstrip("#")
            allowed.add((int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)))
    return allowed


def validate_image(path: Path, allowed: set[tuple[int, int, int]]) -> list[str]:
    errs: list[str] = []
    rel = path.relative_to(ROOT).as_posix()
    im = Image.open(path).convert("RGBA")
    w, h = im.size

    if w % 16 != 0 or h % 16 != 0:
        errs.append(f"{rel}: dimensão {w}x{h} não é múltipla de 16px")

    if "sprites" in path.parts:
        if path.name.startswith("char-") and (w, h) != (64, 128):
            errs.append(f"{rel}: spritesheet paper-doll deve ser 64x128, encontrado {w}x{h}")
        elif path.name.startswith("pet-") and (w, h) != (32, 16):
            errs.append(f"{rel}: sprite de pet deve ser 32x16, encontrado {w}x{h}")

    if "portraits" in path.parts and (w, h) != (64, 64):
        errs.append(f"{rel}: retrato deve ser 64x64, encontrado {w}x{h}")

    semi_alpha = 0
    off_palette: set[str] = set()
    pixels = im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata()
    for r, g, b, a in pixels:
        if a == 0:
            continue
        if a != 255:
            semi_alpha += 1
        if (r, g, b) not in allowed:
            off_palette.add(f"#{r:02x}{g:02x}{b:02x}")

    if semi_alpha > 0:
        errs.append(f"{rel}: possui {semi_alpha} pixels com alpha parcial (anti-aliasing proibido)")
    if off_palette:
        sample = ", ".join(sorted(off_palette)[:6])
        errs.append(f"{rel}: {len(off_palette)} cor(es) fora da Paleta Brasil Solar ({sample})")

    return errs


def main() -> int:
    if not ASSETS_DIR.exists():
        print("❌ Diretório public/assets/ não encontrado. Execute npm run assets:build.", file=sys.stderr)
        return 1

    allowed = load_allowed_rgb()
    pngs = sorted(ASSETS_DIR.rglob("*.png"))
    if not pngs:
        print("❌ Nenhum PNG encontrado em public/assets/.", file=sys.stderr)
        return 1

    all_errors: list[str] = []
    for png in pngs:
        all_errors.extend(validate_image(png, allowed))

    if all_errors:
        print("❌ Falha em assets:validate:", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(f"✅ assets:validate aprovado: {len(pngs)} imagens 100% conformes à Paleta Brasil Solar e grid 16x16.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
