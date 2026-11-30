# Quest book design: Act I, Escape the Wasteland & Settle the Sea of Tranquility

Source: the user's Act I draft. The book now holds **only Act I** (3 chapters, 32 quests). The old 16-chapter book was
removed; its keys stay reserved in `id-map.json`. Later acts get designed separately, and so does the restoration-stage
system, which is paused: no Act I quest changes the stage.

| Chapter | Hours | Entry → exit | Quests | Table |
|---|---|---|---|---|
| 1 · The Last Shelter | 0–3 | Awakening in the Ash → Breathable Air | 6 (1 optional) | [chapters/01-the-last-shelter.md](chapters/01-the-last-shelter.md) |
| 2 · Self-Sustaining Lifeline | 3–14 | Darkness Over Earth → RadAway Mass Production | 12 | [chapters/02-lifeline.md](chapters/02-lifeline.md) |
| 3 · Heavy Industry & Exodus | 14–32 | Industrial Backbone → Tranquility Base | 14 (1 optional) | [chapters/03-exodus.md](chapters/03-exodus.md) |

The three chapters form the chapter group **Act I** (`groups` in `json/book.json`). Each later act will be its own group.
Chapters chain automatically: each chapter's **entry** depends on the previous chapter's exit. Some quests are
**independent starts** (`"start": true`): meaningful beginnings that need nothing from the earlier chapter.
- Chapter 2: entry *Darkness Over Earth* (leads to Synthetic Polymers). Independent starts: *Harvesting the Poison*
  (dig wasteland soil), *Ruined Waterworks* (kelp samples) and *Underground Greenhouse* (seed potatoes). All three can
  be found or dug before the shelter is finished.
- Chapter 3: entry *Industrial Backbone*. Independent start: *Eyes on the Sky*. The telescope recipe is still gated by
  steel and Mekanism circuits (`unbound_gating.js`).

Text: a literal `&` in titles is written `\&` in the SNBT. The converter does this automatically; the `&e…&r` color
codes stay as they are.

## Survival pressure in Act I
- **Toxic air** (KubeJS, `hazards/toxic_air.js`): under open sky in the overworld you get poison and hunger. Poison can't
  kill. A respirator in the head slot (`#seconddawn:respirators`: Mekanism hazmat mask, NC hazmat helmet) or a full hazmat
  set stops it. Quest 1.1 rewards a mask. A roof also stops it, which is why sealing the shelter matters.
- **Radiation** (NuclearCraft's own system): the Geiger counter, RadAway, Rad-X and the Radiation Scrubber.
- **No sun** (`act1/ash_sky.js`): solar generators from Mekanism, NC, PneumaticCraft and Unbound can't be placed in the
  overworld. On the Moon they work normally.
- **Dead soil and no animals**: the restoration world rules stay at stage 0. Hoes don't till, so crops grow on IF
  Hydroponic Beds. Passive mobs don't spawn.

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
- **Radiation Scrubber**: NC's recipe is replaced with lead plates, Activated Carbon Filter (paper + coal), rusted
  circuitry, iron component and scrap, so Chapter 1 fits in ~3 h.
- **Wasteland Earth** → NC Rock Crusher → lead (30%), thorium (15%), uranium (12%) dust.
- **Dormant Kelp Sample** + 1000 mB water → NC Fluid Infuser → 4 kelp. Dried kelp → smelt → Kelp Ash.
- 4 Kelp Ash + 500 mB water → IF Dissolution Chamber → 1 iodine (`qmd:dust_iodine`, so it carries into QMD later).
- **RadAway** (NC's recipes removed): 2 iodine + 1 plastic + 250 mB IE ethanol → Dissolution Chamber. The ethanol comes
  from the IE Fermenter (potatoes).
- **Signal Beacon**: NC basic plating, Mekanism advanced circuits, steel, lightning rod.
- **Lunar Rocket**: its `unbound:avionics` input becomes the **Orbital Guidance Core**, which only the boss quest
  gives out. The Unbound tier-1 gating (`unbound_gating.js`) now uses Mekanism circuits instead of AE2.

## Changes from the draft
| Draft | Built | Why |
|---|---|---|
| Kelp grown on IF Hydroponic Beds (2.B3) | Kelp revived in an NC Fluid Infuser and grown in water. The Hydroponic Beds moved to the potato track (2.C2) | Hydroponic beds grow crops, not water plants |
| Iodine Crystals | `qmd:dust_iodine` | It already exists, and QMD uses it later |
| Bio-Ethanol (Mekanism/IF) | IE ethanol from the Fermenter | I found no potato → bioethanol recipe in Mekanism or IF (not checked in-game). The IE Fermenter does take potatoes |
| NC "Centrifuge" for isotopes | NC Rock Crusher (soil → dusts) + Isotope Separator | Neohaul's centrifuge only handles fluids |
| "Store 10,000 FE", "4,000 mB" tasks | Item tasks (capacitor, 4 ethanol buckets), with the amount in the text | The quest converter only supports item, checkmark, kill, advancement and dimension tasks |
| Respirator Mask, Airtight Bunker Door, Industrial Lamp, Storage Crate, Sleep Mat, Copper Cable | `mekanism:hazmat_mask`, `minecraft:iron_door`, IE lantern, IE crate, red bed, IE copper wire + LV connectors | Existing items cover them |
| Starter Generator | Mekanism Heat Generator | Burns coal and lava. No sun needed |
| 16× Reinforced Concrete | 16× IE Leaded Concrete | Reinforced concrete needs steel (Chapter 3). Leaded concrete also shields radiation |
| Boss 1: Orbital Enforcer | **Stub**: hand in a Signal Beacon (consumed) → Orbital Guidance Core | Per your answer. The fight comes later |
| LEO station required | `Low Earth Orbit` is **optional** | Unbound's station-core recipe and tier haven't been checked. If it turns out to be cheap, make it required |
| Main base on the Moon | Final quest: oxygen dome, 4 Unbound solar panels, 2 mail stations | Mail stations are Unbound's cross-dimension logistics |
| Solar 0–5% on Earth, 100–150% in space | 0% on Earth (can't be placed). Space output stays at mod defaults | No per-dimension output setting is shared across the four solar mods |
| Ore unification (`#c:*`) | Not done | The instance has no unification mod. Doing it in KubeJS needs a separate pass |
| Ruined Waterworks, Greenhouse Bunker, nuclear plant sites | Loot tables only. The items are also available elsewhere (see the structure spec) | Only Outpost-07 has a build spec for now |

## Not yet checked in-game
1. KubeJS 7 API calls: block `.box/.notSolid/.noDrops`, `item.damageValue`, `server.scheduleInTicks`, `level.getHeight`,
   `getStructureManager()`.
2. Director's Camera: `playAnchored`, JSON `anchor` and keyframe format, and the `DirectorsCameraEvents.ended` fields
   (`id`, `player`).
3. `ftbquests change_progress <player> complete <id>` syntax on FTB Quests 2101.1.38.
4. The machine recipe JSON (NC rock crusher and infuser, IF dissolution chamber) loads without errors. Look for recipe
   errors in `logs/kubejs/server.log`.
5. The lunar rocket recipe uses `unbound:avionics`: check JEI after the Guidance Core swap.
6. NC radiation: does the Radiation Scrubber clear a sealed room? Is wasteland earth radioactive in Neohaul?
7. Scrap-pile density (`count: 2` in the placed feature).
