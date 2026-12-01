#!/usr/bin/env python3
"""Generate the Outpost-07 spawn shelter: pack/kubejs/data/seconddawn/structure/outpost_07.nbt

    python3 -I tools/make_outpost.py

The layout follows outpost_07.nbt.md (same folder as the output) and global.SD.act1.outpost in
startup_scripts/00_config.js: 31 x 24 x 31, ground line y = 12, spawn (15, 13, 15) in the terminal room facing north.
The ground floor's floor is y = 12; rooms are 4 high (y 13-16) under a roof at y = 17. The basement floor is y = 6
(rooms y 7-10, ceiling y 11). Coordinates: x east, z south.

Gameplay hooks (quests 1.1-1.4): breached west wing (holes in roof and wall), doorless main entrance on the east wall,
generator bay with hazard stripes, scrubber alcove with a vent grate beside the terminal, workshop with server racks,
loot containers with the outpost loot tables, wrecks and scrap piles in the yard.
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nbt  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "pack/kubejs/data/seconddawn/structure/outpost_07.nbt")

SX, SY, SZ = 31, 24, 31
GROUND = 12          # floor of the ground level, at the world surface
FLOOR_B = 6          # basement floor
ROOF = 17
CEIL_B = 11

rng = random.Random(4382)
s = nbt.Structure(SX, SY, SZ)

AIR = "minecraft:air"
WALL = "immersiveengineering:concrete"
WALL_CRACK = "immersiveengineering:concrete_brick_cracked"
WALL_B = "minecraft:tuff_bricks"
FLOOR = "immersiveengineering:concrete_tile"
ROOF_BLOCK = "minecraft:gray_concrete"
EARTH = "nuclearcraftneohaul:wasteland_earth"
LIGHT = "minecraft:light"
LOOT = "seconddawn:chests/outpost_07/"


def wall_block():
    return WALL_CRACK if rng.random() < 0.18 else WALL


def room(x0, z0, x1, z1, floor_y, ceil_y, wall=None, floor=FLOOR, ceil=ROOF_BLOCK):
    """Walls on the border of [x0..x1] x [z0..z1], floor at floor_y, ceiling at ceil_y, air inside."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            edge = x in (x0, x1) or z in (z0, z1)
            s.set(x, floor_y, z, floor)
            s.set(x, ceil_y, z, ceil)
            for y in range(floor_y + 1, ceil_y):
                if edge:
                    s.set(x, y, z, wall or wall_block())
                else:
                    s.set(x, y, z, AIR)


def opening(x, z, y0, height=2):
    for y in range(y0, y0 + height):
        s.set(x, y, z, AIR)


def container(x, y, z, kind, table, facing):
    block = "minecraft:" + kind
    s.set(x, y, z, block, {"facing": facing} if kind == "chest" else {"facing": facing, "open": "false"},
          nbt={"id": block, "LootTable": LOOT + table})


def light(x, y, z, level=8):
    s.set(x, y, z, LIGHT, {"level": level, "waterlogged": "false"})


# ---------------------------------------------------------------- ground and yard
for x in range(SX):
    for z in range(SZ):
        s.set(x, GROUND, z, EARTH)
        for y in range(GROUND + 1, SY):
            s.set(x, y, z, AIR)  # the site is cleared above ground

# ---------------------------------------------------------------- ground floor
G = GROUND
# Shell: x 5..25, z 3..19. Rooms share walls.
room(5, 3, 19, 11, G, ROOF)      # hall (stairwell, archive)
room(19, 3, 25, 11, G, ROOF)     # store
room(19, 11, 25, 19, G, ROOF)    # med bay
room(5, 11, 11, 19, G, ROOF)     # breached west wing
room(11, 11, 19, 19, G, ROOF, floor="minecraft:light_gray_concrete")  # terminal room

# Terminal room: terminal on the north wall, shattered window on the south wall
for x in (14, 15, 16):
    s.set(x, 13, 11, "immersiveengineering:sheetmetal_steel")
    s.set(x, 14, 11, "minecraft:redstone_lamp", {"lit": "false"})
    s.set(x, 15, 11, "immersiveengineering:sheetmetal_steel")
s.set(15, 13, 12, "minecraft:lectern", {"facing": "south", "has_book": "false", "powered": "false"})
s.set(14, 13, 12, "minecraft:black_concrete")
s.set(16, 13, 12, "minecraft:black_concrete")
for x in (14, 15, 16):
    for y in (14, 15):
        s.set(x, y, 19, "minecraft:iron_bars", {"east": "true" if x < 16 else "false", "west": "true" if x > 14 else "false",
                                                "north": "false", "south": "false", "waterlogged": "false"})
s.set(15, 13, 18, "minecraft:cobweb")
# Broken coolant pipes under the ceiling
for x in range(12, 19):
    if x != 15:
        s.set(x, 16, 13, "immersiveengineering:fluid_pipe")
s.set(15, 16, 14, "minecraft:chain", {"axis": "y", "waterlogged": "false"})
light(12, 16, 17)
light(18, 16, 17)
# Scrubber alcove off the west wall: empty marked spot, vent grate above it (quest 1.4)
opening(11, 16, 13)
s.set(10, 12, 16, "minecraft:yellow_concrete")
s.set(10, 13, 16, AIR)
s.set(10, 14, 16, AIR)
s.set(10, 15, 16, "minecraft:iron_bars", {"east": "false", "west": "false", "north": "false", "south": "false", "waterlogged": "false"})
for y in range(13, 17):
    s.set(9, y, 16, WALL)
    s.set(10, y, 15, WALL)
    s.set(10, y, 17, WALL)
s.set(10, 16, 16, WALL)
# Terminal room exit east into the med bay
opening(19, 13, 13)

# Breached west wing: holes in the roof and the west wall, rubble (quest 1.2: patch with leaded concrete)
for (x, z) in [(7, 13), (9, 15), (6, 17), (8, 17)]:
    s.set(x, ROOF, z, AIR)
for (y, z) in [(14, 14), (15, 14)]:
    s.set(5, y, z, AIR)
for (x, z) in [(7, 13), (9, 15), (6, 17)]:
    s.set(x, 13, z, rng.choice(["minecraft:cobblestone", WALL_CRACK, "minecraft:gravel"]))
for (x, y, z) in [(6, 16, 12), (10, 16, 18), (8, 13, 18), (6, 13, 14)]:
    s.set(x, y, z, "minecraft:cobweb")
s.set(7, 13, 16, "seconddawn:broken_server_rack")
opening(8, 11, 13)  # into the hall
light(9, 16, 12, 6)

# Hall: stairwell down (east end), archive (west end), railing
for x in range(6, 10):
    s.set(x, 13, 4, "minecraft:bookshelf")
s.set(6, 14, 4, "minecraft:bookshelf")
s.set(9, 14, 4, "minecraft:bookshelf")
container(16, 13, 10, "chest", "terminal_archive", "north")
s.set(6, 13, 10, "minecraft:cobweb")
light(8, 16, 7)
light(14, 16, 8)
# Opening into the store; main entrance (doorless, quest 1.2: fit an iron door) on the east wall
opening(19, 7, 13)
opening(25, 7, 13)
s.set(26, 12, 7, "minecraft:yellow_concrete")
s.set(26, 12, 6, "minecraft:black_concrete")
s.set(26, 12, 8, "minecraft:black_concrete")

# Store: two supply lockers
container(24, 13, 5, "barrel", "supply_locker", "west")
container(24, 13, 9, "barrel", "supply_locker", "west")
s.set(23, 13, 4, "immersiveengineering:treated_wood_horizontal")
s.set(20, 13, 4, "minecraft:cobweb")
opening(22, 11, 13)
light(22, 16, 7)

# Med bay: medical cabinet, two beds' worth of frames
container(24, 13, 17, "chest", "medical_cabinet", "west")
s.set(20, 13, 17, "minecraft:white_concrete")
s.set(21, 13, 17, "minecraft:white_concrete")
s.set(20, 13, 14, "minecraft:white_concrete")
s.set(21, 13, 14, "minecraft:white_concrete")
s.set(24, 14, 15, "minecraft:red_stained_glass_pane", {"north": "true", "south": "true", "east": "false", "west": "false", "waterlogged": "false"})
light(22, 16, 15)

# ---------------------------------------------------------------- basement
B = FLOOR_B
room(17, 3, 21, 19, B, CEIL_B, wall=WALL_B)                       # lower corridor, x 18..20
room(8, 6, 17, 13, B, CEIL_B, wall=WALL_B)                        # generator bay
room(21, 5, 28, 13, B, CEIL_B, wall=WALL_B)                       # workshop
room(8, 13, 17, 20, B, CEIL_B, wall=WALL_B, floor="minecraft:coarse_dirt")  # greenhouse
# Stairwell: from the hall floor (y 12) east to the basement floor (y 6), two wide at z 4..5
for i in range(1, 7):
    x = 12 + i
    for z in (4, 5):
        for y in range(G - i + 1, ROOF):
            s.set(x, y, z, AIR)
        if i < 6:
            s.set(x, G - i, z, "minecraft:polished_andesite_stairs",
                  {"facing": "west", "half": "bottom", "shape": "straight", "waterlogged": "false"})
            s.set(x, G - i - 1, z, "minecraft:polished_andesite")
for x in range(13, 19):
    s.set(x, 13, 6, "minecraft:iron_bars", {"east": "true" if x < 18 else "false", "west": "true" if x > 13 else "false",
                                            "north": "false", "south": "false", "waterlogged": "false"})
# walls around the shaft below the ground floor
for x in range(12, 20):
    for y in range(FLOOR_B + 1, G):
        s.set(x, y, 3, WALL_B)
        if s.get(x, y, 6) is None:
            s.set(x, y, 6, WALL_B)
for y in range(FLOOR_B + 1, G):
    for z in (4, 5):
        if s.get(12, y, z) is None:
            s.set(12, y, z, WALL_B)


# Generator bay: hazard-striped pad for the Heat Generator and capacitor (quest 1.3)
opening(17, 9, B + 1)
for x in range(11, 15):
    for z in range(8, 12):
        s.set(x, B, z, "minecraft:yellow_concrete" if (x + z) % 2 == 0 else "minecraft:black_concrete")
for (x, z) in [(9, 7), (9, 12), (16, 7)]:
    s.set(x, B + 1, z, "minecraft:chain", {"axis": "y", "waterlogged": "false"})
s.set(9, B + 1, 9, "seconddawn:rusted_wreck")
s.set(9, B + 2, 9, "minecraft:cobweb")
light(12, 10, 10, 6)

# Workshop: server racks, workbench clutter, two workshop lockers
opening(21, 9, B + 1)
for z in (6, 8, 10):
    s.set(27, B + 1, z, "seconddawn:broken_server_rack")
    s.set(27, B + 2, z, "seconddawn:broken_server_rack")
container(22, B + 1, 6, "barrel", "workshop", "south")
container(22, B + 1, 12, "barrel", "workshop", "north")
s.set(24, B + 1, 12, "minecraft:crafting_table")
s.set(25, B + 1, 12, "immersiveengineering:treated_wood_horizontal")
s.set(25, B + 2, 12, "minecraft:chain", {"axis": "y", "waterlogged": "false"})
light(25, 10, 9, 7)

# Greenhouse: dead planters, greenhouse locker
opening(17, 16, B + 1)
for x in range(10, 16, 2):
    for z in range(15, 19):
        s.set(x, B + 1, z, "minecraft:coarse_dirt")
        if rng.random() < 0.5:
            s.set(x, B + 2, z, "minecraft:dead_bush")
container(9, B + 1, 19, "chest", "greenhouse", "east")
s.set(16, B + 1, 19, "minecraft:flower_pot")
light(13, 10, 17, 6)
light(19, 10, 12, 6)

# ---------------------------------------------------------------- outside (salvage targets)
Y = G + 1
# Three vehicles
for (x0, z0, dx, dz) in [(2, 22, 3, 2), (10, 25, 2, 3), (21, 24, 3, 2)]:
    for x in range(x0, x0 + dx):
        for z in range(z0, z0 + dz):
            s.set(x, Y, z, "seconddawn:rusted_wreck")
    s.set(x0, Y + 1, z0, "seconddawn:rusted_wreck")
# Two fallen tanks
for (x0, z0) in [(27, 13), (1, 8)]:
    s.set(x0, Y, z0, "seconddawn:rusted_wreck")
    s.set(x0, Y, z0 + 1, "seconddawn:rusted_wreck")
# Scrap piles scattered in the yard
spots = set()
while len(spots) < 12:
    x, z = rng.randrange(SX), rng.randrange(SZ)
    inside_shell = 4 <= x <= 26 and 2 <= z <= 20
    if not inside_shell and s.get(x, Y, z) == AIR:
        spots.add((x, z))
for (x, z) in spots:
    s.set(x, Y, z, "seconddawn:scrap_pile")
# Collapsed antenna tower: a standing stub and the fallen mast
for y in range(Y, Y + 5):
    s.set(28, y, 27, "minecraft:iron_bars", {"east": "false", "west": "false", "north": "false", "south": "false", "waterlogged": "false"})
for x in range(19, 28):
    s.set(x, Y, 28, "minecraft:iron_bars", {"east": "true", "west": "true", "north": "false", "south": "false", "waterlogged": "false"})
s.set(18, Y, 28, "minecraft:lightning_rod", {"facing": "west", "powered": "false", "waterlogged": "false"})
# Dead trees
for (x, z, h) in [(4, 27, 4), (15, 29, 3)]:
    for y in range(Y, Y + h):
        s.set(x, y, z, "minecraft:stripped_dark_oak_log", {"axis": "y"})
    s.set(x + 1, Y + h - 1, z, "minecraft:stripped_dark_oak_log", {"axis": "x"})
# Rubble against the breached wall
for (x, z) in [(4, 14), (4, 15), (3, 15)]:
    s.set(x, Y, z, rng.choice(["minecraft:cobblestone", "minecraft:gravel", WALL_CRACK]))

# Player spawn: two air blocks on the terminal floor
assert s.get(15, 12, 15) is not None and s.get(15, 13, 15) == AIR and s.get(15, 14, 15) == AIR
n, p = s.write(OUT)
print(f"wrote {OUT}: {n} blocks, {p} palette entries")
