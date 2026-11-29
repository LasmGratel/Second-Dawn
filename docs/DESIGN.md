# Second Dawn: Design Document

> Working title. NeoForge 1.21.1 · FTB Quests · Medium difficulty (~40–60 h)

## Premise
The bombs fell long ago. You wake in a cracked bunker on a dead Earth: grey sky, ash soil, toxic air, no animals, no rain.
Nothing on Earth can save Earth. You have to rebuild industry, get into space, and bring back what the home world lost:
filters from the Moon, oxidizers from Mars, acid chemistry from Venus, water from Europa, nitrogen from Titan, and life itself
from Thalassia, the "second Earth". Then the final push with antimatter and particle physics lights the Terraforming Core.

## 1. Mod list (core)
| Role | Mod | Notes |
|---|---|---|
| Loader | NeoForge 21.1.x (latest stable) | |
| Space | **Unbound** 0.17.0 (Moltea) + GeckoLib | Beta, ARR license. Link it through CurseForge metadata and never re-host the jar. 4 rocket tiers: lunar, interplanetary, heavy, deep space. Coal-canister fuel, then helium for heavy/deep. Suit modules: cooling, heating, acid coating, antigravity. Has its own Star Journal. |
| Nuclear / worldgen | **NuclearCraft Neohaul** 0.10.10 + TerraBlender + ZeroCore 2 | Fission, MSR, turbines, radiation. Its **wasteland world type/biome** is the starting Earth. |
| Particle physics | **QMD: Decay** (lacuda55) | Neohaul port of QMD. Accelerators and decay chambers make the endgame exotic materials. Check that a 1.21.1 file exists. |
| Tech | **Mekanism** + Generators + Tools | Ore multiplication, chemistry (O₂, H₂, sulfuric acid, etc.), fusion, SPS/antimatter. |
| Tech | **Immersive Engineering** | Early/mid "scrap-age" industry: coke oven, blast furnace, steel, wires, excavator, diesel, garden cloche. |
| Quests | FTB Quests, FTB Library, FTB Teams, FTB XMod Compat | XMod Compat links quests to KubeJS stages. |
| Scripting | KubeJS (+ Rhino) | Recipe gating, restoration system, hazards, custom items. |
| Survival | Tough As Nails | Thirst and temperature add wasteland pressure. |
| QoL | JEI (or EMI), Jade, GuideME/Patchouli (NC deps), FTB Chunks (optional) | |
| Performance | ModernFix, FerriteCore, Sodium (NeoForge) | Iris optional (Unbound degrades its effects gracefully). |

To evaluate later: ruin/structure packs that work with NC's world type, Serene Seasons, Distant Horizons.

## 2. Progression and FTB Quests chapters
Rocket tier → destination mapping and planet item IDs have to be checked in-game (Phase 0) before the recipes are final.

| # | Chapter | Where | Core content | Gate out |
|---|---|---|---|---|
| 0 | **Fallout** | Earth | Scavenge, shelter, TaN water purification, NC radiation basics (Rad-X/RadAway, rad shielding), first hazmat | Hazmat set and a safe bunker |
| 1 | **Scrap Age** | Earth | IE coke oven → blast furnace → steel, water/wind power, wires, garden cloche (the only working farm before stage 2) | IE steel and power grid |
| 2 | **Atomic Rebuild** | Earth | Mekanism ore processing, NC ore/isotope processing, first fission reactor, radiation scrubbers | Stable 10k+ FE/t |
| 3 | **Eyes on the Sky** | Earth | Unbound refractor telescope, Fuel Plant, Charging Station, Launch Pad, spacesuit plus cooling/heating units, **lunar rocket**. KubeJS changes its recipe to need IE steel, Mekanism circuits and NC parts | First launch |
| 4 | **Moon** ★main | Moon | Lunar resources plus Helium-3 theme → NC/Mekanism fusion fuel. Interplanetary rocket parts | Restoration Stage 1 parts |
| 5 | **Red Harvest** ★main | Mars | Ice/oxides → Mekanism electrolysis oxygen chain. Mars materials for atmospheric processors | Stage 1 complete |
| 6 | **Acid Skies** ★main | Venus | Acid-proof coating. Sulfur/acid chemistry → atmospheric catalysts | Stage 2 parts |
| 7 | **Giants & Ice** ★main | Jupiter/Europa (heavy rocket, antigravity) and Saturn/Titan | Europa ice → hydrosphere. Titan hydrocarbons/nitrogen → fertilizer and biomass. Helium for deep-space fuel | Stages 2–3 |
| 8 | **Second Earth** ★main | Thalassia (deep space, via Jupiter's trojans) | Breathable "second Earth": living biosphere samples (seeds, saplings, mob DNA) | Stage 4 parts |
| 9 | **Gaia Protocol** | Earth | QMD: Decay accelerators + Mekanism SPS antimatter → Gaia Catalyst → Terraforming Core | **Stage 5: Earth Reborn** |
| S | **Side ventures** (optional) | Mercury, Ceres, Io, Enceladus, Miranda, Triton, Pluto/Charon, Uranus/Neptune, The Wanderer, interstellar; Fire Road (Nether) and Dark Road (End) worlds | Each gives rewards: faster restoration (+radius), QoL gear, rocket modules (Kick Stage, Cargo Bay), cosmetics, lore | none |

Main chapters link with FTB Quests dependencies. Side chapters show up once you can reach them and never gate the main line. The Unbound Star Journal stays on as a mod guide. Quests point to it instead of copying it.

## 3. Earth Restoration system (KubeJS)
- **State:** server-wide `server.persistentData.restorationStage` (0–5), mirrored to KubeJS player stages `restore_N` so FTB Quests and XMod Compat can read it.
- **Advancing a stage:** the player crafts a project component (custom KubeJS item from machines across all 4 tech mods plus off-world materials) → turns it in to an FTB Quests item task → the command reward runs a custom `/restoration advance` KubeJS command → server broadcast, title, sound, effects applied.

| Stage | Name | Project item | World effect |
|---|---|---|---|
| 0 | Dead Earth | n/a | Toxic surface air: exposed to the sky in the overworld without hazmat/sealed suit → damage/radiation. Weather locked clear (`doWeatherCycle false`). Passive mobs can't spawn. Tilling dirt is cancelled (only the IE cloche farms) |
| 1 | Breathable Air | Atmospheric Processor Array (Moon + Mars) | Toxic-air damage removed. Radiation lowered |
| 2 | Hydrosphere | Hydro-Condenser (Venus + Europa) | Weather cycle on (rain returns). Tilling allowed |
| 3 | Biosphere Seeding | Bio-Seeder (Titan + Thalassia) | Passive mob spawning on. Grass spread allowed |
| 4 | Biome Reclamation | **Gaia Seed** block, placeable | Each placed seed slowly converts a radius: `fillbiome` to a target healthy biome, plus surface block swaps chunk by chunk on a scheduled tick budget. Side-planet rewards raise the radius |
| 5 | Earth Reborn | Terraforming Core (QMD + antimatter) | All hazards off everywhere. Ending quest and credits |

Performance: conversion runs a few chunks per second from a server-tick queue saved in persistentData, so it resumes after a restart.

## 4. Phase 0 verification checklist
These facts couldn't be confirmed from mod pages and must be checked in-game. Each one lists where the answer goes.

| # | Check | How | Update |
|---|---|---|---|
| 1 | QMD: Decay has a NeoForge 1.21.1 file, and its CurseForge slug | CurseForge page | `tools/mods.txt` |
| 2 | NC Neohaul wasteland world preset ID | Create World → World Type; or `level-type` in server.properties | README, server.properties |
| 3 | NC wasteland biome ID and surface block IDs | F3 screen in the wasteland | `00_config.js` → `gaia.replaceBiome`, `gaia.surfaceSwaps` |
| 4 | Unbound item IDs (rockets, telescopes, suit, modules, planet materials) | `[SD-DISCOVERY]` lines in `logs/kubejs/server.log` | `tools/quests/_ids.yaml`, `tags.js`, `unbound_gating.js` |
| 5 | Unbound recipe types (can KubeJS `replaceInput` edit them?) | `[SD-DISCOVERY] recipe types in unbound` | `unbound_gating.js` |
| 6 | Unbound dimension IDs | `[SD-DISCOVERY] dimension ...` | `_ids.yaml` (`dim_*`) |
| 7 | Rocket tier → reachable planets | Star Journal / test flights | Quest deps in chapters 4–8 |
| 8 | NC Neohaul item IDs (geiger, Rad-X, RadAway, scrubber, plates, fission controller, hazmat) | Discovery log / JEI | `_ids.yaml`, `restoration_items.js`, `tags.js` |
| 9 | QMD: Decay item IDs (accelerators, decay chamber, exotic outputs) | Discovery log / JEI | `_ids.yaml`, `tags.js` |
| 10 | Tough As Nails purified water ID | JEI | `_ids.yaml` |
| 11 | FTB Quests 1.21 accepts the generated SNBT (`gamestage` task type, lang keys, `version: 13`) | Open the quest book; check `logs/latest.log` | `tools/gen_quests.py` |
| 12 | KubeJS 7 API names (`EntityEvents.checkSpawn`, `ItemEvents.modifyTooltips`, `player.stages`) | `logs/kubejs/*.log` | scripts |

After Phase 0, set `global.SD.debugDiscovery = false`.

## 5. Balance notes
- Stage 0 toxic air uses poison + hunger: it hurts but can't kill. It pushes players underground and toward a hazmat suit
  (Mekanism, chapter 2) without being a death spiral. For a harder variant, set `toxic.effect` to `minecraft:wither`.
- Before stage 2, food only comes from the IE Garden Cloche (no tilling). The chapter 1 cloche quest hands out starter seeds.
- Project items are **consumed** at their quest turn-in, so no project is an ingredient for a later one.
- Side ventures each give `/restoration bonus grant <key>` (+1 Gaia Seed radius, once per world, max 16 chunks).
