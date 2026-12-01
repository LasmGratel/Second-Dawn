# Quest book design: Acts I–III

The book holds **three acts** (FTB chapter groups in `json/book.json`), 11 chapters and 121 quests. Act I follows the
user's draft. Acts II and III follow the world plan in [unbound_integration_guide.md](unbound_integration_guide.md)
(section 3.3) and reuse the restoration items that were already in the pack. **Every Unbound step (IDs, multiblocks,
fuel, modules, bosses, worlds) is taken from that guide**, which was written against the Unbound 0.17 datapack.

| Act | Chapter | Hours | Entry → exit | Quests | Table |
|---|---|---|---|---|---|
| I | 1 · The Last Shelter | 0–3 | Awakening in the Ash → Breathable Air | 7 | [01](chapters/01-the-last-shelter.md) |
| I | 2 · Self-Sustaining Lifeline | 3–14 | Darkness Over Earth → RadAway Mass Production | 13 | [02](chapters/02-lifeline.md) |
| I | 3 · Heavy Industry \& Exodus | 14–32 | Industrial Backbone → Tranquility Base | 16 | [03](chapters/03-exodus.md) |
| II | 4 · Lunar Frontier | 32–42 | Grey Harvest → Interplanetary Rocket | 9 | [04](chapters/04-lunar-frontier.md) |
| II | 5 · Red Dust, Acid Clouds | 42–55 | Red Dust → Heavy Rocket | 12 | [05](chapters/05-red-dust.md) |
| II | 6 · Starward | 55–68 | Twilight World → Above the Ash (orbital station) | 10 | [06](chapters/06-starward.md) |
| II | 7 · Air and Rain | alongside 4–6 | starts only → Rain (restoration stage 2) | 9 | [07](chapters/07-air-and-rain.md) |
| III | 8 · The Giants | 75–92 | Antigravity → The Outer Dark, Charted | 17 | [08](chapters/08-the-giants.md) |
| III | 9 · Thalassia | 92–100 | Radio Telescope → Living Samples | 6 | [09](chapters/09-thalassia.md) |
| III | 10 · Beyond the Threshold | 100–115 | Jump Drive → A Seed of a Star | 10 | [10](chapters/10-threshold.md) |
| III | 11 · Second Dawn | alongside 8–10, ends ~130 | starts only → Second Dawn (Planetary Reformation) | 12 | [11](chapters/11-second-dawn.md) |

Layout preview: [layout-acts.svg](layout-acts.svg).

## How the acts fit together
- **Act I: Escape the Wasteland \& Settle the Sea of Tranquility.** Earth → Moon. The world stays at restoration stage 0.
- **Act II: The Inner Worlds.** The Moon is the launchpad. Its guardian's heart builds the interplanetary rocket;
  Mars's and Venus's hearts build the fusion-driven heavy rocket; Mercury's Warden unlocks the first starship; the
  asteroid belt and Trojans pay for an **orbital station over Earth** (moved here from Act I, see below). In parallel,
  chapter 7 builds the first two restoration projects: **stage 1** ends the toxic air, **stage 2** brings back rain
  and tillable soil.
- **Act III: Second Dawn.** Jupiter's Storm Heart builds the deep-space rocket for Saturn, Uranus and Neptune (and Titan
  by starship). A radio telescope finds Pontus and leads to **Thalassia**, the second Earth. Pluto's Gatekeeper gives the
  Threshold Key for the interstellar drive and Orion's Star Seed. Chapter 11 builds the last three restoration projects:
  **stage 3** (life returns), **stage 4** (Gaia Seeds turn wasteland into grassland) and **stage 5** (Earth Reborn).
- **The Silent Protocol** (Act I's antagonist) runs through the text: their Orbital Enforcer (Act I boss stub), their
  fallen satellites on the Moon and Mars (AE2 meteorites, chapter 7), their dark relays seen from the station, and the
  epilogue of the final quest.

### Chapter links
Chapters chain automatically: each chapter's **entry** depends on the previous chapter's exit.
- The restoration chapters (7 and 11) have **only independent starts**. Each start links to the planet quest that
  supplies its materials (for example `oxidizer` ← `red-dust/mars-resources`), so restoration runs alongside the
  exploration chapters. Act III's first chapter continues from chapter 7's exit (stage 2) and also from chapter 6's
  orbital station.
- Other independent starts: Chapter 2's soil, waterworks and greenhouse; Chapter 3's Star Journal; Chapter 5's
  Helium-3 stockpile; Chapter 8's Astrograph; Chapter 10's Graviscope; Chapter 11's polonium and exotic matter.
- The converter allows at most one shared quest between two chapters, which shaped two links: the Acid Neutralizer
  follows stage 1 inside chapter 7, and Biosphere Seeding links to the Thalassia landing.

Text: a literal `&` in titles is written `\&` in the SNBT. The converter does this automatically; the `&e…&r` color
codes stay as they are.

## The world in the quests
The overworld is the living modded overworld with a dead zone cut into it by the coremod, walled in by the
**Quarantine** world border (README, *The world*). Act I's optional `the-last-shelter/quarantine` introduces the wall.
Gaia Seeds (stage 4) reclaim land into the biome the living world has there. The finale (`second-dawn/stage-5`) is an
advancement task, `seconddawn:second_dawn`, granted when someone switches on the Planetary Reformation Machine; the
optional epilogue `second-dawn/beyond-the-wall` (`seconddawn:beyond_the_wall`) asks the player to walk out past where
the border stood.

## Restoration (resumed)
The KubeJS restoration system (`server_scripts/restoration/`) is back in use. Quest rewards run
`/restoration reach <n>` (permission level 2) for stages 1–4; stage 5 is set by the machine itself. The project items and recipes are in `startup_scripts/items.js` and
`recipes/restoration_items.js`.

| Stage | Quest | Hand in | Components (world) | Effect on Earth |
|---|---|---|---|---|
| 1 Breathable Air | `air-and-rain/stage-1` | Atmospheric Processor Array | Lunar Filter Matrix (Moon), Martian Oxidizer Core (Mars), 2 AE2 Engineering Processors (Moon/Mars meteorites) | Toxic air ends |
| 2 Hydrosphere | `air-and-rain/stage-2` | Hydro-Condenser | Acid Neutralizer (Venus), Europan Ice Core (Europa) | Weather cycle, hoes till |
| 3 Biosphere Seeding | `second-dawn/stage-3` | Bio-Seeder | Titan Nitrogen Cell (Titan), Thalassian Biosample (Thalassia), black diamonds (Neptune) | Passive mobs can spawn |
| 4 Biome Reclamation | `second-dawn/gaia-seeds` | (craft 8 Gaia Seeds) | moss, biosample, polonium | Gaia Seeds work |
| 5 Earth Reborn | `second-dawn/stage-5` | (switch on the Planetary Reformation Machine) | Terraforming Core: Gaia Catalyst (antimatter + QMD exotic cells), Star Seed (Orion); machine: AE2 quantum rings, Mekanism fusion controller + ultimate induction cells, IE heavy engineering, IF supreme frames | The Quarantine opens; the dead zone is reclaimed as it loads |

Optional quests `thalassia/crew` and `second-dawn/first-meadow` grant Gaia Seed radius bonuses
(`/restoration bonus grant <key>`).

Recipe changes for this world: the Bio-Seeder uses Neptune's black diamonds instead of Botania terrasteel, and the
Terraforming Core uses one catalyst and a Star Seed instead of four catalysts and a Draconic awakened core. Botania
needs wild flowers and Draconic needs the Ender Dragon; neither exists on this Earth (no structures, so no strongholds).

## Survival pressure in Act I
- **Toxic air** (KubeJS, `hazards/toxic_air.js`): under open sky in the overworld you get poison and hunger, until
  restoration stage 1. A respirator in the head slot stops it. Unbound spacesuits sit on the Dressing Table layer and
  **don't** stop it; the quest text says so.
- **Radiation** (NuclearCraft's own system): the Geiger counter, RadAway, Rad-X and the Radiation Scrubber.
- **No sun** (`act1/ash_sky.js`): solar generators from Mekanism, NC, PneumaticCraft and Unbound, and Unbound's
  Charging Station, can't be placed in the overworld.
- **No water**: the sea is corium. Water comes from an IF Water Condensator or an NC Infinite Water Source (quest
  `lifeline/water`).
- **Dead soil and no animals** until stages 2 and 3.

## Unbound integration (from the guide)
| Guide item | What the pack does |
|---|---|
| Fix 1: `unbound_gating.js` swapped vanilla ingredients that Unbound's recipes don't use | Rewritten. Gates now sit on intermediates: hull plate (iron → IE steel plate), circuit board (redstone → IE electronic component, quartz → Mekanism basic circuit), avionics (gold → Mekanism basic circuit, repeater → NC basic plating); cabins: interplanetary (hull plates → NC advanced plating), heavy (→ NC elite plating), deep space (avionics → Mekanism ultimate circuit) |
| Fix 2: the lunar rocket recipe has 2 avionics, the boss gives 1 core | `recipes/act1.js` rewrites it: hull plates, optical glass, **1 Orbital Guidance Core**, 1 avionics, NC basic plating, wiring |
| Fix 3: `station_core` can't be crafted; stations come from the Orbital Emitter | Option B: the station moved to Act II (`starward/orbital-station`), after the belt and Trojans that supply its tetrataenite and osmiridium. Act I has no station quest |
| 4.2.2: the Charging Station charges batteries from daylight for free | Added to the no-solar list. Act I charges batteries in a Battery Block fed with FE (`exodus/charging`) |
| 4.2.3: spacesuits don't stop toxic air | Quest text in `exodus/life-support` |
| 4.2.3: the Air Blower can pull air out of Earth's atmosphere | Not blocked. Act I teaches the Bioreactor (kelp → oxygen) instead |
| 4.2.5: mail stations only work inside one dimension | Removed from Tranquility Base. Act I ferries goods by rocket cargo bay; cross-dimension cargo nodes need Neptune's black diamonds and come later |
| 4.2.6: water evaporates on most planets | Quest text on the Moon landing |
| Discovery lock: only worlds you've focused on in a telescope appear on the star map | Checkmark quests after each telescope: `moon-sighted`, `targets`, `giants-sighted`, `pontus` |

Earth-side supplies Unbound needs that the wasteland lacks: amethyst geodes are back in worldgen; clay comes from dirt
+ water in an NC Fluid Infuser; moss from dirt, kelp and bone meal; wool from wreck salvage; sand from crushing gravel.

## Systems built for Act I
| System | Files |
|---|---|
| Custom items and blocks: crowbar, scrap, circuitry, rations, carbon filter, kelp sample, kelp ash, Signal Beacon, Guidance Core; wreck blocks | `startup_scripts/act1.js` |
| Salvage: crowbar + right-click on `#seconddawn:salvageable` → loot table | `server_scripts/act1/salvage.js`, `data/seconddawn/loot_table/salvage/` |
| Scrap piles across the wasteland surface (about 2 per chunk) | `data/seconddawn/worldgen/*/scrap_pile.json`, `data/seconddawn/neoforge/biome_modifier/scrap_piles.json` |
| Outpost-07 placed at spawn on new worlds, plus world spawn | `server_scripts/act1/outpost.js`, spec `data/seconddawn/structure/outpost_07.nbt.md` |
| Opening cutscene (Director's Camera), anchored or fallback; completes quest 1.0 when it ends | `act1/outpost.js`, `data/seconddawn/directorscamera/cutscenes/intro.json` |
| Outpost and ruin loot | `data/seconddawn/loot_table/chests/` |
| Recipe chains | `server_scripts/recipes/act1.js` |

### Recipe chains (`recipes/act1.js`)
- Scrap Metal → smelt/blast → 3 iron nuggets. 4 Rusted Circuitry → 2 redstone.
- **Radiation Scrubber**: lead plates, Activated Carbon Filter (paper + coal), rusted circuitry, iron component, scrap.
- **Wasteland Earth** → NC Rock Crusher → lead (30%), thorium (15%), uranium (12%) dust.
- **Dormant Kelp Sample** + 1000 mB water → NC Fluid Infuser → 4 kelp. Dried kelp → smelt → Kelp Ash.
- 4 Kelp Ash + 500 mB water → IF Dissolution Chamber → 1 iodine (`qmd:dust_iodine`).
- **RadAway**: 2 iodine + 1 plastic + 250 mB IE ethanol → Dissolution Chamber.
- **Signal Beacon**: NC basic plating, Mekanism advanced circuits, steel, lightning rod.
- **Lunar rocket cabin**: see the table above. **Clay** and **moss** recipes for Unbound.

## Changes from the Act I draft
| Draft | Built | Why |
|---|---|---|
| Kelp grown on IF Hydroponic Beds (2.B3) | Kelp revived in an NC Fluid Infuser and grown in water. The Hydroponic Beds moved to the potato track (2.C2) | Hydroponic beds grow crops, not water plants |
| Iodine Crystals | `qmd:dust_iodine` | It already exists, and QMD uses it later |
| Bio-Ethanol (Mekanism/IF) | IE ethanol from the Fermenter | No potato → bioethanol recipe found in Mekanism or IF. The IE Fermenter takes potatoes |
| NC "Centrifuge" for isotopes | NC Rock Crusher (soil → dusts) + Isotope Separator | Neohaul's centrifuge only handles fluids |
| "Store 10,000 FE", "4,000 mB" tasks | Item tasks with the amount in the text | The converter supports item, checkmark, kill, advancement and dimension tasks |
| Respirator Mask, Airtight Bunker Door, Industrial Lamp, Storage Crate, Sleep Mat, Copper Cable | `mekanism:hazmat_mask`, `minecraft:iron_door`, IE lantern, IE crate, red bed, IE copper wire + LV connectors | Existing items cover them |
| Starter Generator | Mekanism Heat Generator | Burns coal and lava. No sun needed |
| 16× Reinforced Concrete | 16× IE Leaded Concrete | Reinforced concrete needs steel (Chapter 3) |
| Boss 1: Orbital Enforcer | **Stub**: hand in a Signal Beacon → Orbital Guidance Core | The fight comes later |
| LEO station at the end of Act I | Moved to Act II (`starward/orbital-station`) | Guide Fix 3: the Orbital Emitter needs osmiridium, pallasite, fusion coils and a ship core |
| Main base on the Moon with cross-dimension logistics | Sealed room, solar panels, hydroponic beds. No logistics quest | Guide 4.2.5: mail stations are same-dimension only |
| Solar 0–5% on Earth, 100–150% in space | 0% on Earth (can't be placed). Elsewhere Unbound's per-world multipliers | Unbound already scales solar per world (Mercury 258%, Mars 66%, …) |
| Ore unification (`#c:*`) | Not done | No unification mod in the instance |
| Ruined Waterworks, Greenhouse Bunker, nuclear plant sites | Loot tables only | Only Outpost-07 has a build spec |

## Not yet checked in-game
1. KubeJS 7 API calls: block `.box/.notSolid/.noDrops`, `item.damageValue`, `server.scheduleInTicks`, `level.getHeight`,
   `getStructureManager()`.
2. Director's Camera: `playAnchored`, JSON `anchor` and keyframe format, `DirectorsCameraEvents.ended` fields.
3. `ftbquests change_progress <player> complete <id>` syntax on FTB Quests 2101.1.38.
4. Machine recipe JSON (NC rock crusher and infuser, IF dissolution chamber) loads without errors
   (`logs/kubejs/server.log`).
5. Unbound recipes accept `replaceInput`/`remove` (they're expected to be vanilla crafting JSON). Check the hull plate,
   circuit board, avionics and the three cabins in JEI.
6. AE2 meteorites generate in the Unbound Moon and Mars biomes (`tags.js`, `ae2:has_meteorites`). If they don't, AE2
   and restoration stage 1 have no certus or presses: give the presses as a quest reward instead.
7. Unbound 0.17 on the pack: `unbound:thalassia`, the Moon/Mars biome IDs, and every guide recipe. The reference
   export is 0.15.4.
8. Boss kill tasks register for the Unbound bosses (multi-part entities can need the `unbound:*` root entity).
9. Where Hawking Sparks and the Radio Telescope blueprint come from (the quest text points to the Star Journal).
10. NC radiation: does the Radiation Scrubber clear a sealed room? Is wasteland earth radioactive in Neohaul?
11. Obsidian and lava on Earth (no lava lakes, no aquifers). Nether access isn't needed by any quest.
