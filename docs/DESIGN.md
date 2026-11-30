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
  type: vanilla overworld terrain, but every column is the `nuclearcraftneohaul:nuclear_wasteland` biome. There's also an
  experimental preset, **"Wasteland (NC terrain, experimental)"**, that uses NC's own wasteland noise settings. NC Neohaul
  itself has no world type, only a portal dimension.
- **Biome tags** (`server_scripts/tags.js`): the wasteland biome is added to `#minecraft:is_overworld` and `#c:is_overworld`,
  which mods use to place ores and structures (for example, AE2 meteorites → certus quartz). It's also added to a few
  ruin-type structure tags: mineshafts, ancient cities (Deeper Darker's Otherside portal), desert pyramids, pillager
  outposts, trail ruins, strongholds.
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
| 1 | Default world is the wasteland biome; what the surface looks like under overworld noise (grass vs wasteland earth); whether the experimental NC-terrain preset generates without errors | `kubejs/data/.../world_preset/*.json` |
| 2 | KubeJS `kubejs/data` is applied at world creation (preset override visible in Create World) | same |
| 3 | AE2 meteorites, ores and tagged structures appear in the wasteland | `tags.js` (worldgen/biome) |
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
