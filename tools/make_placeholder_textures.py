#!/usr/bin/env python3
"""Generate simple 16x16 placeholder PNGs for Second Dawn items/blocks (stdlib only).

Usage: python3 tools/make_placeholder_textures.py
Existing files are left alone, so real art is never overwritten.
"""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "pack" / "kubejs" / "assets" / "seconddawn" / "textures"

# id -> (kind, base RGB)
TEXTURES = {
    "lunar_filter_matrix": ("item", (170, 170, 180)),
    "martian_oxidizer_core": ("item", (190, 80, 50)),
    "acid_neutralizer": ("item", (200, 190, 60)),
    "europan_ice_core": ("item", (150, 200, 235)),
    "titan_nitrogen_cell": ("item", (210, 150, 70)),
    "thalassian_biosample": ("item", (60, 170, 150)),
    "gaia_catalyst": ("item", (180, 90, 220)),
    "atmospheric_processor_array": ("item", (120, 160, 200)),
    "hydro_condenser": ("item", (60, 110, 210)),
    "bio_seeder": ("item", (90, 180, 80)),
    "terraforming_core": ("item", (240, 220, 120)),
    "gaia_seed": ("block", (70, 150, 60)),
}


def png(rgba_rows, size=16):
    raw = b"".join(b"\x00" + bytes(row) for row in rgba_rows)
    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def make(kind, rgb, size=16):
    dark = tuple(max(0, c - 70) for c in rgb)
    light = tuple(min(255, c + 50) for c in rgb)
    rows = []
    for y in range(size):
        row = []
        for x in range(size):
            if kind == "item" and (x in (0, size - 1) or y in (0, size - 1)):
                px = (0, 0, 0, 0)                      # transparent margin for items
            elif x in (0, 1, size - 2, size - 1) or y in (0, 1, size - 2, size - 1):
                px = (*dark, 255)                       # border
            elif (x + y) % 5 == 0:
                px = (*light, 255)                      # diagonal sheen
            else:
                px = (*rgb, 255)
            row.extend(px)
        rows.append(row)
    return png(rows, size)


def main():
    for name, (kind, rgb) in TEXTURES.items():
        out = ROOT / kind / f"{name}.png"
        if out.exists():
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(make(kind, rgb))
        print(f"wrote {out.relative_to(ROOT.parent.parent.parent.parent)}")


if __name__ == "__main__":
    main()
