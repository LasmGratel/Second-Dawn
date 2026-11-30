# Second Dawn: Design Document

> Working title. Minecraft 1.21.1 · NeoForge 21.1.266 · FTB Quests 2101.1.38 · Medium (~40–60 h)

## Premise
The bombs fell long ago. You wake in Outpost-07, a half-buried research outpost on a dead Earth: ash sky, toxic air,
radioactive soil, no sun, no animals. **Act I** gets you out. Scavenge the ruins, seal the shelter, build a self-sustaining
RadAway lifeline, then industrialize, split the atom and move the main base to orbit and the Moon. Later acts aren't
designed yet. Earth restoration is the long-term goal, but that system is paused until those acts are designed.

## Mod set
The pack is the **whole reference instance**: 237 mods, listed in `export/mods.json`, which is a local KubeJS debug export and
is not in git. Unbound targets 0.17.0; the reference instance runs 0.15.4. Act I uses **NuclearCraft Neohaul**
(mod ID `nuclearcraftneohaul`), **Mekanism**, **Industrial Foregoing**, **Immersive Engineering**, **Unbound** and
**Director's Camera** (cutscenes), plus Lootr for per-player structure loot. QMD: Decay, AE2, Botania, Draconic Evolution
and the rest are installed for later acts. Tough As Nails is **not** in the instance, so there's no thirst mechanic.

## Quest book
Designed with the `ftb-quests` agent skill. Source of truth: `quests-work/json/*.json`. Design and changes from the draft:
`quests-work/design.md`. Per-chapter tables: `quests-work/chapters/`. Layout preview: `quests-work/layout-act1.svg`.
**Act I only:** 3 progression chapters, 32 quests (The Last Shelter, Self-Sustaining Lifeline, Heavy Industry & Exodus).

## World
- **Wasteland overworld:** `pack/kubejs/data/minecraft/worldgen/world_preset/normal.json` overrides the default world
  type. Every column is the `nuclearcraftneohaul:nuclear_wasteland` biome, generated with NC's own
  `nuclearcraftneohaul:nuclear_wasteland` noise settings: wasteland-earth surface, caves, and a **corium** sea at y 63
  (NC's default fluid), not water. NC Neohaul itself has no world type, only a portal dimension.
- **Only terrain, sea and ores.** The biome is not in `#minecraft:is_overworld`, `#c:is_overworld` or any structure tag,
  so mods add no structures, villages, plants, lakes or mob spawns to it. That also means no strongholds (so no End
  access), no AE2 meteorites and no ancient cities. Biome modifiers in `pack/kubejs/data/seconddawn/neoforge/biome_modifier/`:
  - `strip_wasteland.json` removes NC's features: wasteland-portal lakes, lava lakes, amethyst geodes, fossils,
    dungeons, glow lichen.
  - `wasteland_ores.json` adds Mekanism, IE and NC ores explicitly. Vanilla ores, stone blobs and sand/clay/gravel disks
    come from NC's biome itself.
  - `scrap_piles.json` adds the salvage scrap piles.
- **Outpost-07** spawn shelter: placed at world spawn on new worlds by `server_scripts/act1/outpost.js` once
  `kubejs/data/seconddawn/structure/outpost_07.nbt` exists. Build spec: `outpost_07.nbt.md` in the same folder.
- **Scrap piles** (`seconddawn:scrap_pile`) scattered on the wasteland surface: the Act I salvage targets.
- **No solar on Earth:** solar generators can't be placed in the overworld (`act1/ash_sky.js`).

## Earth Restoration system (KubeJS): paused
The 5-stage system (`server_scripts/restoration/`, `/restoration` command, Gaia Seed) is still loaded, but **no quest
uses it** until later acts are redesigned. The world stays at stage 0, which Act I relies on: toxic surface air, no
weather, no passive spawns, no hoe tilling. The stage items and recipes (`recipes/restoration_items.js`) remain for reuse.

## Still to check in-game
| # | Check | Where to fix |
|---|---|---|
| 1 | Default world is the wasteland with NC terrain and a corium sea; no structures, lakes or dungeons | `kubejs/data/minecraft/worldgen/world_preset/normal.json`, `kubejs/data/seconddawn/neoforge/biome_modifier/` |
| 2 | KubeJS `kubejs/data` is applied at world creation (preset override visible in Create World) | same |
| 3 | Mekanism, IE and NC ores generate (osmium, lead, uranium, …) | `biome_modifier/wasteland_ores.json` |
| 4 | Unbound recipe types accept `replaceInput` (see the `[SD-DISCOVERY]` log) | `recipes/unbound_gating.js` |
| 5 | Unbound 0.17: `unbound:thalassia` exists and Thalassia ore IDs match the wiki slugs used in `tags.js` | `tags.js`, `quests-work/design.md` |
| 6 | Inferred roles: rocket parts (hull/engine/fin/avionics) feed the lunar rocket; helium canisters fuel the heavy rocket | quest text in chapter 7 / 11 |
| 7 | FTB Quests loads the book: `/ftbquests reload`, then open each chapter | `quests-work/json`, regenerate |
| 9 | Act I systems: salvage, outpost placement, cutscene, recipe JSON. Full list in `quests-work/design.md` | `server_scripts/act1/`, `recipes/act1.js` |
| 8 | KubeJS 7 API names (`EntityEvents.checkSpawn`, `ItemEvents.modifyTooltips`, `player.stages`) | scripts |

After testing, set `global.SD.debugDiscovery = false` in `00_config.js`.

## Balance notes
- Toxic air hurts but can't kill. The first hour is meant to be harsh until quest 1.1 hands out a respirator.
- Food before Chapter 2: Canned Rations from the starter kit and lockers. After that: potatoes on hydroponic beds.
