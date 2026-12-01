# Build spec: `seconddawn:outpost_07`

`outpost_07.nbt` in this folder is **generated** from this spec by `tools/make_outpost.py`
(`python3 -I tools/make_outpost.py`). Edit the script, not the `.nbt`. To replace it with a hand-built version instead,
build it in-game as described under *Saving the template* and stop regenerating.
`server_scripts/act1/outpost.js` solidifies the ground under the site and places the template at world spawn on every
new world. The generated version has **no Director's Camera anchor** (the anchor's block entity format isn't known
outside the game), so the intro plays its fallback flyover; add the anchor by hand to use the anchored keyframes.

Generated layout (x east, z south; ground floor y 12, rooms y 13-16, roof y 17; basement floor y 6):
| Room | Template coordinates | Hook |
|---|---|---|
| Terminal room | x 12-18, z 12-18 | Spawn (15, 13, 15). Terminal (lectern, sheet metal, unlit lamps) on the north wall, barred window x 14-16 on the south wall, broken pipes under the ceiling. Exit east at (19, 13) |
| Scrubber alcove | (10, 13, 16) | Yellow floor mark, vent grate above, opening in the terminal's west wall |
| Breached west wing | x 6-10, z 12-18 | 4 roof holes, a wall breach at (5, 14-15, 14), rubble, cobwebs, a server rack |
| Hall | x 6-18, z 4-10 | Bookshelves, terminal archive chest at (16, 13, 10), stairwell down at x 13-18, z 4-5 |
| Store | x 20-24, z 4-10 | 2 supply lockers (barrels). **Main entrance: doorless, (25, 13-14, 7)** |
| Med bay | x 20-24, z 12-18 | Medical cabinet chest |
| Basement corridor | x 18-20, z 4-18 | Stair landing at the north end |
| Generator bay | x 9-16, z 7-12 | Hazard-striped pad x 11-14, z 8-11 |
| Workshop | x 22-27, z 6-12 | 6 server racks, 2 workshop barrels, workbench |
| Greenhouse | x 9-16, z 14-19 | Dead planters, greenhouse chest |
| Yard | outside the shell | 3 vehicles and 2 tanks (rusted wrecks), 12 scrap piles, a fallen antenna, dead trees |

Emergency lighting uses invisible `minecraft:light` blocks so ghouls don't spawn inside.

The numbers in this spec must match `global.SD.act1.outpost` in `startup_scripts/00_config.js`. If you change the
size, ground line or spawn point, update both.

## Story
Outpost-07 is a pre-war nuclear research outpost. It has been semi-collapsed for 4,382 days and is half buried in ash.
The player wakes in the terminal room, the one sealed room left. Everything else has holes to the sky, and the toxic air
gets in through them. Chapter 1 has the player patch the holes, fit an airtight door, power the grid and run an air
scrubber. The build should make those jobs obvious: visible breaches, a doorless main entrance, a dead generator bay,
and an empty, marked spot for the scrubber.

## Hard requirements
| Item | Value |
|---|---|
| Template size | **31 × 24 × 31** (x × y × z). The origin is the minimum corner, the structure block's corner |
| Ground line | Template **y = 12** sits at the world surface: y 0–11 is underground, y 12–23 is above ground |
| Player spawn | Template **(15, 13, 15)**: two air blocks, standing on a floor block at (15, 12, 15), inside the terminal room |
| Facing | The terminal is on the **north** wall of the terminal room (−z), the shattered window on the **south** wall (+z). The player arrives facing north |
| Terminal room | About 7 × 4 × 7 around the spawn. It must be fully roofed (no sky visible from inside) and enclosed except for the window opening, which is covered with iron bars or glass. It's the safe room the player starts in |
| Anchor | One `directorscamera:anchor` **at the spawn block (15, 13, 15), facing south**, named `seconddawn:outpost_07` (look at it and run `/directorscamera anchor set seconddawn:outpost_07`) |
| Entities | None: no armor stands, item frames, mobs or dropped items |
| Air | Save with `ignoreEntities = true`. Fill underground void space with the real terrain material (stone/`nuclearcraftneohaul:wasteland_earth`) or the template leaves a cavity |

## Rooms (suggested layout; keep the gameplay hooks)
| Room | Where | Gameplay hook |
|---|---|---|
| Terminal room | Centre, at ground level | Spawn and anchor. Its north wall has a "terminal" (e.g. lectern + IE `immersiveengineering:sheetmetal_*` + redstone lamps, unlit). Its south wall has the shattered window the cutscene flies through. Coolant pipes in the ceiling (IE `fluid_pipe`) |
| Main corridor and entrance | South or east side | A **doorless doorway, 1 × 2**. Quest 1.2 asks for an Iron Door, so the player fits it here |
| Breached wing | One side, above ground | **3–5 holes in the roof and walls**, open to the sky. Quest 1.2 asks for 16 Leaded Concrete to patch them. Rubble: cobblestone, `immersiveengineering:concrete_brick_cracked`, cobwebs |
| Generator bay | Underground | An empty floor spot marked with hazard stripes (yellow/black concrete) for quest 1.3's Heat Generator and capacitor. A few broken wire connectors |
| Scrubber alcove | Next to the terminal room | An empty 1 × 1 spot with a vent grate above it, for quest 1.4's Radiation Scrubber |
| Workshop | Underground | Workbench clutter, 2–3 `seconddawn:broken_server_rack` |
| Med bay, store, archive, greenhouse | Anywhere | The loot containers below |
| Outside | Within the template, above ground | Collapsed tower or antenna, 3–6 `seconddawn:rusted_wreck` (vehicles, tanks) and some `seconddawn:scrap_pile`. These are the first salvage targets for quest 1.1 |

Block palette: IE concrete variants (cracked, leaded), IE sheet metal, iron bars, light-grey/grey/black concrete, tinted
glass, chains. **Don't use** functional modded machines (they hold energy and NBT) or anything the player could break
for free progression (no ore blocks, no storage blocks of metal).

## Loot containers
Use plain chests or barrels with a loot table, never pre-filled items. Lootr is installed and turns them into per-player
loot automatically. Set each container's table by looking at it and running:
```
/data merge block <x> <y> <z> {LootTable:"seconddawn:chests/outpost_07/supply_locker"}
```
| Loot table | Count | Where | Contents (summary) |
|---|---|---|---|
| `seconddawn:chests/outpost_07/supply_locker` | 2 | Store | Canned Rations (guaranteed), scrap, torches, coal, bread |
| `seconddawn:chests/outpost_07/medical_cabinet` | 1 | Med bay | 1 RadAway (guaranteed), Rad-X, bottles |
| `seconddawn:chests/outpost_07/workshop` | 2 | Workshop | Engineer's Hammer (guaranteed), scrap, rusted circuitry, lead, copper, treated wood |
| `seconddawn:chests/outpost_07/terminal_archive` | 1 | Archive, near the terminal | 1 Dormant Kelp Sample (guaranteed), paper, books |
| `seconddawn:chests/outpost_07/greenhouse` | 1 | Dead greenhouse, underground | Seed potatoes (guaranteed), saplings, bone meal, dirt |

The tables live in `../loot_table/chests/outpost_07/`. Don't add a second workshop beyond the two above: the hammer is
guaranteed in each.

## Saving the template
1. Build in a creative test world on the Second Dawn instance, with the bottom corner on a known block.
2. Place a structure block (Save mode) at the minimum corner. Name **`seconddawn:outpost_07`**, size **31 24 31**,
   offset 0 0 0 if the block sits at the corner. Turn off *Include entities*. Click **Save**.
3. Copy `saves/<world>/generated/seconddawn/structure/outpost_07.nbt` into this folder,
   `pack/kubejs/data/seconddawn/structure/outpost_07.nbt`. Keep this `.md` file next to it.
4. Check it: run `/reload`, then `/place template seconddawn:outpost_07 ~ ~ ~` in a test world. The containers must
   still show their loot tables (`/data get block ...`), and the anchor must still be there.

## Recording the intro cutscene
`../directorscamera/cutscenes/intro.json` holds placeholder keyframes in anchor space, which is where the shot
list assumes the rooms are. Once the build exists, re-record it to fit:
1. Hold `directorscamera:directors_camera` and right-click to record the keyframes. Shot list:
   - **0–4 s:** pan down from the broken coolant pipes in the terminal ceiling.
   - **4–8 s:** push through the shattered window out over the wasteland: ash, dead trees, rusted ruins.
   - **8–12 s:** pull back inside to the terminal and finish at the player's eye position, facing north.
2. Convert the recording to anchor space with `/directorscamera camera anchor seconddawn:outpost_07`.
3. Export with `/directorscamera export <id> json`. Copy the keyframes from the exported file into `intro.json`, keeping
   its `durationSeconds`, `screenEffects` and `sounds`.

The closing subtitle, *"Containment breach duration: 4,382 days. Restore life support immediately."*, is shown by KubeJS
when the cutscene ends (`server_scripts/act1/outpost.js`). Don't put it in the cutscene.

## Later sites (same process, not built yet)
Chapter 2 mentions two more ruins. Their loot tables already exist:
- **Ruined Waterworks**: `seconddawn:chests/ruins/waterworks` (1–2 Dormant Kelp Samples each).
- **Greenhouse Bunker**: `seconddawn:chests/ruins/greenhouse_bunker` (seed potatoes).

Until they exist, Chapter 2 can still be finished: kelp samples come from the outpost archive, the Chapter 1 finale
reward and scrap piles (rare), and potatoes come from the outpost greenhouse.
