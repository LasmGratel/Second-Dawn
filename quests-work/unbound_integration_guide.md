# Unbound Mod Technical & Progression Integration Guide (Second Dawn)

> **Verification & Data Provenance**: Every mechanic, numerical threshold, registry ID, recipe, ore mapping, boss heart, and dimension attribute in this document is extracted directly from [unbound_pack.jar](file:///g:/Second-Dawn/unbound_pack.jar) (**Unbound `0.17.0`** resources & datapack: `assets/unbound/guide/howto.json` [182 pages across 11 sections], `assets/unbound/lang/en_us.json` [29,648 keys], `data/unbound/recipe/` [2,075 recipes], `data/unbound/dimension/` [38 dimensions], `assets/unbound/ships.json`, `gates.json`, `gate_rules.json`, `ores.json`, `natives.json`, `stations.json`, and `research.json`), cross-referenced against [DESIGN.md](file:///g:/Second-Dawn/docs/DESIGN.md), [03-exodus.md](file:///g:/Second-Dawn/quests-work/chapters/03-exodus.md), [unbound_gating.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/recipes/unbound_gating.js), [act1.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/recipes/act1.js), [toxic_air.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/hazards/toxic_air.js), and [ash_sky.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/act1/ash_sky.js).

---

## 1. Unbound Core Mechanics Reference

Unbound `0.17.0` does **not** use Patchouli; its built-in guide lives inside the **Star Journal (`unbound:star_journal`)** (`assets/unbound/guide/howto.json`), organized into 11 sections (`start`, `instruments`, `power`, `life`, `logistics`, `transport`, `ships`, `space`, `worlds`, `gear`, `roads`). Progression spans three primary space "roads"—the **Solar/Planetary Road**, the **End Rift Road**, and the **Nether Vent Road**—plus late-game **Interstellar** and **Far Road** (`underweave` / `underdeep`) layers.

### 1.1 Astronomical Observation, Vehicle Assembly & Launch Workflow

#### Step 1: Sky Discovery Gate (Telescopes & Radio Astronomy)
* **Hard Discovery Lock**: In the rocket destination Star Map, **players can only select destinations they have personally discovered** via telescopes or instruments. Stargazing telescopes require **clear, open sky at night** (zero block obstructions above; glass does not block; player-built Space Station Observatories bypass night and weather requirements).
* **Telescope Progression**:
  1. **Refractor Telescope (`unbound:refractor_telescope`)**: Single-block tripod instrument. Connects bright constellations (`Ursa Major`, `Scorpius`, `Orion`) and focuses on **Moon** and **Mars** (hold attack ~1.5s on non-twinkling planets). Hints cost 2 Stardust.
  2. **Reflector Telescope (`unbound:reflector_telescope`)**: 3× zoom. Reveals constellations (`Taurus`, `Gemini`, `Leo`) and planets out to **Jupiter**. Hints cost 3 Stardust.
  3. **Astrograph (`unbound:astrograph`)**: Multiblock on a `3×3` base of `unbound:observatory_plating` with a central `unbound:telescope_pier`. 4.5× zoom. Reveals **Saturn**, **Uranus**, **Neptune**, and deep-sky targets (e.g., Orion Nebula with `unbound:imaging_plate`). Hints cost 4 Stardust.
  4. **Graviscope (`unbound:graviscope`)**: Upgrades the Astrograph multiblock by placing 4× `unbound:gravity_pylon` on the four corner plates of the `3×3` base. 6× zoom. Detects gravitational lensing (**Black Holes**) and Tabby's Star dips (with `unbound:coronagraph` in inventory). Hints cost 5 Stardust.
  5. **Radio Telescope (`unbound:radio_receiver` multiblock)**: 3× `unbound:radio_mast` stacked vertically, `unbound:radio_receiver` on top, ringed by 48× `unbound:radio_dish` panels forming a `7×7` horizontal ring at receiver height. Works day or night in any weather (needs open sky directly above receiver; nearby active machines within 24 blocks and thunderstorms slow accumulation up to 3×). Used to detect Pulsars (`pulsar_navigator`), Quasars (`quasar_reference`), Magnetar bursts, and **Pontus / Thalassia** parallax.
  6. **Spectrograph (`unbound:spectrograph`) & Spectral Lab (`unbound:spectral_lab_mk1..4`)**: Burns material samples (`120 ⚡`/spark) or captures solar/planetary light spectra to unlock Helium, Life Signs, and material recipes (`unknown_mineral`, `strange_alloy`, `alien_dust`, and mob weak-spot parts giving +15% damage / +8% vs bosses).

#### Step 2: Four-Tier Rocket Construction & Fueling
All four conventional rockets are **block-by-block multiblocks** stacked vertically from bottom to top on the center plate of a `Launch Pad` (`unbound:launch_pad`). Placing the final block auto-assembles the rocket entity (right-click empty-handed on the cabin to highlight missing blocks in white; `3×3` vertical clearance to sky required):

| Tier | Cabin ID | Pad Size | Vertical Stack (Bottom → Top) & Attachments | Fuel Type & Tank Cap | Module Slots | Max Vanilla Round-Trip Reach (from Earth) |
| :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| **T1 Lunar** | `unbound:lunar_rocket` | `3×3` | `rocket_engine` → 2× `fuel_tank` → `rocket_hull` → `lunar_rocket` → `nose_cone` + **4× `rocket_fin`** on engine sides | **Rocket Fuel** (`10` canisters) | `2` | **Moon** (4/way → 8 round-trip) |
| **T2 Interplanetary** | `unbound:interplanetary_rocket` | `3×3` | `rocket_engine` → 3× `fuel_tank` → `heat_shield` → `rocket_hull` → `interplanetary_rocket` → `nose_cone` + **2× stacks of 3 `booster`** on opposite sides & **2× `rocket_fin`** on the other 2 sides | **Rocket Fuel** (`20` canisters) | `3` | **Venus** (7/way), **Mars** (8/way → 16 round-trip) |
| **T3 Heavy** | `unbound:heavy_rocket` | `5×5` | `fusion_engine` → 4× `helium_tank` → `heat_shield` → 2× `rocket_hull` → `heavy_rocket` → `nose_cone` + **4× stacks of 4 `booster`** on all 4 sides | **Helium-3** (`28` canisters) | `4` | **Mercury** (10/way), **Jupiter** (12/way → 24 round-trip) |
| **T4 Deep Space** | `unbound:deep_space_rocket` | `5×5` | `fusion_engine` → 5× `helium_tank` → `heat_shield` → 2× `habitat_module` → `rocket_hull` → `deep_space_rocket` → `nose_cone` + **4 corners** each holding `fusion_engine` → 3× `helium_tank` → `heat_shield` | **Helium-3** (`40` canisters) | `6` | **Saturn** (14/way), **Uranus** (16/way), **Neptune** (18/way → 36 round-trip) |

* **Fuel Production & Handling (`1 Bucket = 1 Canister`)**:
  * **Fuel Plant (`unbound:refinery`)**: Requires **no power**. Crafts 1× `fuel_canister` from **2× Coal/Charcoal** (1 Coal Block counts as 9) in 10s, or 1× `helium_canister` from **4× Moon Regolith** or **2× Gas Giant Mist** in 10s.
  * **Electrolyzer (`unbound:electrolyzer_mk1..4`)**: Splits water into Oxygen + Hydrogen; **5 buckets of water** fill 1× `fuel_canister` alongside `10,000` Oxygen.
  * **Automated Pad Infrastructure**: Place **Fuel Depot (`fuel_depot_mk1..4`)** → **Fuel Pipe (`fuel_pipe`)** → **Launch Gantry (`launch_gantry_mk1..4`)** within 5 horizontal blocks (6 down, 12 up) of the assembled rocket to pump fuel automatically at 1 canister/sec (Mk1).
  * **Battery Consumption**: **Every rocket launch consumes 1× `unbound:charged_battery` (`8,000 ⚡`)**. Charge flat batteries via **Charging Station (`charging_station`)** (open sky daytime, 30s/battery, **no power beams needed**), **Battery Block (`battery_mk1..4`)** (1 battery/sec), or **Charging Gantry (`charging_gantry_mk1..4`)** within 5 blocks of the rocket.
* **Rocket Modules & Landing/Return Rules (Critical!)**:
  * Right-click hull sockets on the assembled rocket with modules (`sneak + use` empty-handed to remove).
  * **Without `unbound:module_landing_gear` (Landing Legs)**: All rocket stages burn up on descent; **only the cabin lands with an empty tank** (modules & cargo remain inside the cabin).
  * **Without `unbound:module_return_stage` (Return Stage)**: After landing off-world, **you cannot launch again** unless you dismantle the rocket and rebuild it on a `launch_pad` at that destination.
  * **Inter-world Fuel Math**: Traveling between two non-Earth bodies costs the **sum** of their Earth one-way costs (`Moon ↔ Mars = 4 + 8 = 12`). Each `unbound:module_booster_pack` (Kick Stage) reduces fuel cost by **20%** (2 packs = 40%, capped at 50% max reduction). `unbound:module_extra_tank` increases tank capacity by **1.5×**. `unbound:module_life_support` creates a breathable zone within **8 blocks** of a landed rocket while powered.
  * **Breaking any block of an assembled rocket** drops all constituent blocks, **destroys stored fuel and charge**, and leaves modules/cargo inside the cabin item/container.

#### Step 3: Starships, Rift Shuttles & Diving Bells
* **Starships & Shipyard (`unbound:shipyard_console`)**:
  * Defeating a road's first World Boss unlocks its scout starship blueprint (e.g., Mercury's **Terminator Warden** unlocks `unbound:ship_swift`; Hive's **Mother of the Comb** unlocks `unbound:ship_moth`; Ash's **Giant's Remnant** unlocks `unbound:ship_salamander`). Defeating the final boss unlocks hauler starships; other hulls require blueprints from caches, wrecks, or stations.
  * **Shipyard Multiblock (no power required)**: Place `shipyard_console` facing you; behind it lay a `9×5` rectangle of `unbound:shipyard_slip` (45 plates, console at long edge midpoint); build 2× 4-high pillars of `unbound:shipyard_crane` on the back-left and front-right corners of the slipway. Supply `ship_frame`, `ship_drive`, `ship_cockpit`, and `ship_core` (45–120s build time).
  * **Flight & Interplanetary Exploration**: Starships fly seamlessly from planet skies into open space (`solar_system`, `interrift`, `depths`), consume `1 bucket` of route fuel per `20,000` blocks of jump distance, and are the **only way** to reach Asteroid Belts, Dwarf Planets (`ceres`, `pluto`, `charon`), Outer Moons (`io`, `europa`, `titan`, `enceladus`, `miranda`, `triton`), `wanderer`, `thalassia`, and `interstellar` (requires `ship_module_star_drive_1..3` on an A-class+ Planetary Starship). Starships can only enter planetary skies you have **already landed on** via rocket/shuttle/bell.
  * **Starship Upgrading (`C → B → A → S`)**: Each class grants +12% speed, +25% hull/hold/jump, +10% scan range, and +1 module slot. Upgrading to **S-class** requires **Kin** trust (`420` points) with at least one native faction in that space.
* **Rift Shuttle (`unbound:rift_shuttle`)**: Built in **The End** under open sky on a `3×3` `unbound:void_plating` dock (`shuttle_keel` → `thread_reel` → `shuttle_hull` → `rift_shuttle` → `shuttle_prow`). Fueled by **Liquid Pearl** (`unbound:pearl_liquefier_mk1..4`, 2 Ender Pearls = 1 canister/1,000 mB) + 1× `unbound:rift_thread` per trip. Reaches the 4 Rift worlds (`facet`: 3 pearl/no module; `breath`: 5 + `module_glass_armour`; `hive`: 5 + `module_mirror_boards`; `eye`: 7 + `module_eyelid`). Returning to The End is **free**.
* **Diving Bell (`unbound:diving_bell`)**: Floats in **The Nether** over at least a `3×3` lava pool (`bell_skirt` placed on lava → `diving_bell` → `bell_crown` → `bell_winch`). Fueled by **Coolant** (`unbound:cryo_still_mk1..4`, Ice/Packed Ice/Blue Ice + Magma Cream) + 1× `unbound:ember_chain` per dive. Reaches the 4 Vent worlds (`forge`: 3 coolant/no module; `ash`: 5 + `module_heat_belt`; `mycelium`: 5 + `module_slag_jacket`; `lament`: 7 + `module_damper`). Returning to The Nether is **free**.

---

### 1.2 Orbital Space Station Creation & Deployment Mechanics

> [!IMPORTANT]
> **Critical 0.17.0 Architecture Finding**: Unbound `0.17.0` has **no separate `low_earth_orbit` dimension**, and `unbound:station_core` (referenced in [03-exodus.md](file:///g:/Second-Dawn/quests-work/chapters/03-exodus.md)) is **only an uncraftable rotating core block inside pre-built station templates** (`assets/unbound/blockstates/station_core.json`). Player-owned orbital stations are deployed into the corresponding space dimension (`unbound:solar_system`, `interrift`, `depths`) via the **Orbital Emitter** multiblock!

1. **Building the Orbital Emitter**:
   * Choose an open-sky spot on Earth, Moon, Mercury–Neptune, or a Rift/Vent world.
   * Place `unbound:orbital_heart` in the center, surround it with a `7×7` square (**48 blocks**) of `unbound:orbital_plate`, and stack **3-tall** pillars (**12 blocks** total) of `unbound:orbital_pylon` on the 4 corner plates.
2. **Launching the Station Seed**:
   * Right-click `orbital_heart` and insert: **1× `unbound:station_seed`**, **64× `unbound:stardust`**, **16× `unbound:tetrataenite_ingot`**, plus world-specific materials.
   * Hold Launch for 10s; ~30s later the **Outpost-tier Station** condenses in orbit inside `unbound:solar_system` above that planet.
   * **Limits**: 1 emitter & 1 station per player per world; max **8 stations** per planetary orbit (2 total in Rift/Vent space).
3. **Station Environment, Access & Growth**:
   * **Access**: Stand still on `orbital_heart` for 1s to beam up; use the hall lift pad to beam down (or dock a starship once a Dock module is attached).
   * **Atmosphere**: Built-in **breathable air and 1.0G Earth gravity**; indestructible outer hull; supports `/team` sharing up to 8 players.
   * **Tier Upgrades (`unbound:station_kit_tier`)**:
     * **Outpost (Initial)**: **3** module slots.
     * **Station**: Costs **16× `osmiridium_plate` + 8× `pallasite_lens`** + **Acquainted** (`60` trust) with 1 faction → **6** module slots (unlocks Orbital Yard, Workshop, Crew Quarters, Drone Bay, Zero-G Forge, Ringwoodite Still, Geodynamo).
     * **Bastion**: Costs **32× `osmiridium_plate` + 4× `comet_core`** + **Friend** (`180` trust) with 2 factions → **10** module slots.
     * **Ring**: Costs **16× `light_catcher` + 8× `comet_core` + 1× `pocket_sun`** + **Kin** (`420` trust) with 3 factions → **14** module slots (+25% speed across all station tasks when `pocket_sun` is installed).

---

### 1.3 Space Survival Mechanics (Suit, Oxygen, Sealing & Power)

#### A. Spacesuit System (`unbound:dressing_table` & `unbound:suit_station_mk1..4`)
* **Dedicated Layer**: You **cannot** equip Unbound spacesuits directly in vanilla armor slots. Put all 4 pieces (`spacesuit_helmet`, `spacesuit_chestplate`, `spacesuit_leggings`, `spacesuit_boots`) into the **Dressing Table (`unbound:dressing_table`)**—the suit is worn *underneath* your normal armor layer! All 4 pieces must be worn for protection to function.
* **Base Stats & Chestplate Module Slots (4 slots)**:
  * Unmodified suit holds **5 minutes of oxygen** (`300s` = `6,000` ticks at `1/tick`) and **`2,000 ⚡` charge**, and resists 60% of mild temperature damage (only lasts a few minutes in extreme climates).
  * **Oxygen Modules**: `suit_tank` (+10 min), `suit_tank_large` (+20 min), `suit_recycler` (-33% O₂ consumption). Identical tank/cell modules stack.
  * **Power Modules**: `suit_cell` (+8,000 ⚡, ~6.7 min), `suit_solar` (+3 ⚡/tick in open daytime sky). Cooling, Heating, and Antigrav each drain `1 ⚡/tick` when active.
  * **Hazard Modules**: `suit_cooler` (heat), `suit_heater` (cold), `suit_thermal` (combined cooling + heating; recipe unlocked by studying Io `peleite` in Spectral Lab), `suit_coating` (acid-proof, 0 ⚡), `suit_screen` (Io radiation screen, 0 ⚡), `suit_antigrav` (counteracts high gravity like Jupiter's `2.528G`, `1 ⚡/tick`).
  * **Zero-G EVA Modules**: `suit_mmu` (directional jetpack, `1 ⚡/tick` thrusting), `suit_mag_boots` (walk on metal hulls/asteroids), `suit_tether` (auto-reels at 32 blocks, snaps at 96 blocks).
* **Recharging & Refilling**:
  * **Oxygen Tank (`unbound:oxygen_tank_mk1..4`)**: Pipe O₂ in, wear suit, keep GUI open to fill oxygen.
  * **Suit Rack (`unbound:suit_station_mk1..4`)**: Pipe O₂ + connect power. Configures the 4 chestplate modules and refills **both O₂ and power** (Mk1: `40 O₂/tick` & `20 ⚡/tick`, full base suit in ~8s; internal buffer `20,000 O₂` & `20,000 ⚡`).
  * **Passive Refill Off-World**: On airless worlds, standing inside an **Oxygen Dome**, inside a **Sealed Room**, or within **8 blocks** of a powered rocket with `module_life_support` auto-refills your suit. (On Earth, you must use an Oxygen Tank or Suit Rack).
  * **Emergency & Backpack**: `unbound:oxygen_candle` instantly restores `1,500` O₂ on right-click. Placing `suit_tank` or `suit_cell` modules inside a `backpack_mk1..4` auto-tops up your suit when below 25%.

#### B. Oxygen Generation & Hydroponics
* **Bioreactor (`unbound:bioreactor_mk1..4`)**: Converts plant matter into O₂. Mk1 outputs **`4 O₂/tick`** at **`8 ⚡/tick`** (each Mk doubles speed; 1 player consumes `1 O₂/tick`).
  * O₂ yields: Kelp `1,200`, Dried Kelp Block `7,200`, Wheat `160`, Crops/Saplings `90`, Leaves/Flowers `60`, Seeds/Grass `30`. Venus Bladderwort processes at double speed (`8 O₂/tick` at `16 ⚡/tick`). Hot inputs cost 1.5× power; cold inputs run 25% slower; toxic inputs lose 20% O₂.
* **Electrolyzer (`unbound:electrolyzer_mk1..4`)**: Splits water/ice/regolith into O₂ (+ Hydrogen into `empty_canister` → `fuel_canister`).
  * Water: `1,000 mB` bucket = `2,000 O₂` (5 buckets = 1 fuel canister). Mk1 outputs **`4 O₂/tick`** at **`24 ⚡/tick`**. Water sources (`2×2` infinite) adjacent to any side auto-pump once per second.
  * Dry-world rock smelting (`2 O₂/tick` at `32 ⚡/tick`): Moon Regolith / Mars Rust Sand = `240 O₂` (+20–30% iron nugget), Hematite Gravel = `400 O₂` (+60% iron nugget), Dry Ice = `500 O₂` (`3 O₂/tick` at `36 ⚡`), Ilmenite = `800 O₂` + Titanium Ingot.
* **Hydroponic Bed (`unbound:hydroponics`)**: Grows crops & kelp **without soil, water, air, or light** at **2× wet farmland speed** (5 min for alien fruits, 12 min wheat/carrots/potatoes, 14 min kelp). Applying `unbound:phosphate_salt` fertilizes for ~2 harvests. ~14 kelp beds or ~13 Mars hematite-berry beds sustain 1 player or small room indefinitely.

#### C. Sealed Rooms (`oxygen_vent`) & Oxygen Domes (`oxygen_dome`)
* **Sealed Room Rules (`unbound:oxygen_vent_mk1..4` + `unbound:airlock_door`)**:
  * **Airtight Blocks**: Full solid blocks, glass, glass panes, O₂/fuel pipes, and **machine casings flush-mounted in walls**.
  * **Leaking Blocks**: Slabs, stairs, leaves, vanilla doors, trapdoors, chests, and **open** airlock doors.
  * **Placement Pitfall**: The Air Blower (`oxygen_vent_mk*`) **must be placed inside the room**, never embedded in an outer wall (embedding makes it blow outward and fail sealing). `airlock_door` requires a clear `2 wide × 3 high` doorway and auto-closes 3 seconds after opening.
  * **Volume & Power**: Mk1 seals `300` blocks (`600` Mk2, `1,200` Mk3, `2,400` Mk4; multiple blowers stack up to a `20,000`-block room cap). Minimum consumption: `1 O₂/tick` (`2` at ≥800 blocks) and `4 ⚡/tick` (doubles per Mk). Illuminated Earth plants inside return up to **50% O₂** (capped at 8% room volume).
  * **Open-Flame Restriction**: Outside sealed rooms/domes on airless worlds, torches, lanterns, candles, and campfires extinguish and flint & steel fails—use glowstone, sea lanterns, or station lamps.
  * **Reverse Air Intake**: On breathable worlds (`Earth`, `Thalassia`), toggling the Air Blower from "Filling" to **"Taking Air"** extracts `3 O₂/tick` at `18 ⚡/tick` directly from the atmosphere into pipes.
* **Oxygen Dome (`unbound:oxygen_dome_mk1..4`)**:
  * Generates an un-walled breathable sphere (radius 2 up to `6 / 9 / 12 / 15`; +25% with `upgrade_range`) that passes through walls/floors and blocks cold, heat, acid, and Io radiation.
  * **Heavy Drain**: At max radius `6 / 9 / 12 / 15`, drains **`2 / 8 / 18 / 35 O₂/tick`** and **`1.5 ⚡` per block of radius per tick**. Requires an Oxygen Tank on the pipe as buffer. Note: vanilla farmland still **cannot** grow crops under a dome on airless worlds (only saplings, sugarcane, kelp, or `hydroponics` work).

#### D. Unbound Power Grid (`⚡`) & Cross-Mod Compatibility
* **Grid Mechanics**: Adjacent blocks transfer power automatically (configure faces via "Faces" GUI), or connect machines wirelessly via **Grid Tuning Fork (`unbound:tuner`)** laser beams (`24 / 32 / 40 / 48` blocks by Mk; passes through glass/ice/bars and `wire_bushing` through sealed walls; max 6 beams/block).
* **Cross-Mod Conversion**: Unbound machines accept NeoForge FE directly from adjacent mod cables (Mekanism / IE / NC) or via **Energy Converter (`unbound:converter_mk1..4`)** at **`1 ⚡ = 1 FE`** (`100 / 200 / 400 / 800 ⚡/tick` throughput; ×1.5 with `upgrade_conduit`).
* **Solar Panel Multipliers (`unbound:solar_panel_mk1..4`)**: Base output at 100% light = **`4 / 8 / 16 / 32 ⚡/tick`** (+30% per `upgrade_reflector`). World multipliers: Mercury `258%`, Venus `138%`, Earth/Moon/Thalassia `100%`, Mars `66%`, Ceres `36%`, Jupiter/Io/Europa `19%`, Saturn/Titan/Enceladus `10%`, Uranus `5%`, Neptune `3%`; Rift/Vent worlds `15%–50%` (permanent dim light); Nether/End `0%` (Nether Sun `100%`).

---

## 2. Complete Registry ID & Recipe Catalog

All IDs and crafting recipes below are verified from `data/unbound/recipe/*.json` and `assets/unbound/lang/en_us.json`.

### 2.1 Launch Infrastructure & Orbital Station Hardware

| Item / Block Name | Exact Registry ID | Vanilla Crafting / Acquisition Summary |
| :--- | :--- | :--- |
| Launch Pad Plate | `unbound:launch_pad` | 3× `hull_plate` + 5× Smooth Stone + `copper_sheet` (yields 6; need 9 or 25) |
| Launch Gantry Mk1 | `unbound:launch_gantry_mk1` | 2× `copper_tube` + `valve` + 4× `hull_plate` + `compressor` + `circuit_board` |
| Charging Gantry Mk1 | `unbound:charging_gantry_mk1` | 3× `wiring` + `battery` + 4× `hull_plate` + `circuit_board` |
| Fuel Plant | `unbound:refinery` | 4× `hull_plate` + `copper_tube` + 2× `valve` + Blast Furnace + `combustion_chamber` |
| Fuel Depot Mk1 | `unbound:fuel_depot_mk1` | 4× `hull_plate` + `valve` + 2× `fuel_tank` + `compressor` + `circuit_board` |
| Fuel Pipe | `unbound:fuel_pipe` | 6× `heat_tile` + 3× `copper_tube` (yields 6) |
| Charging Station | `unbound:charging_station` | 3× `solar_cell` + 2× `wiring` + `battery` + 2× `hull_plate` + Redstone Block |
| Battery Block Mk1 | `unbound:battery_mk1` | 4× `hull_plate` + 2× `wiring` + 3× `battery` + Redstone Block (`100k ⚡`; `2×2×2` = 10× cap, `3×3×3` = 40× cap) |
| Landing Beacon | `unbound:landing_beacon` | `impact_glass` + `navigation_crystal` + 2× `avionics` + 2× `titanium_ingot` + `hull_plate` |
| Shipyard Console | `unbound:shipyard_console` | 2× `optical_glass` + `avionics` + 2× `circuit_board` + 2× `hull_plate` + `wiring` + road heart (`twilight_core` / `queen_jelly` / `giant_marrow`) |
| Slipway Plate | `unbound:shipyard_slip` | 3× `hull_plate` + 5× Smooth Stone + Glowstone Dust (yields 8; need 45 for `9×5`) |
| Crane Section | `unbound:shipyard_crane` | 6× Iron Ingot + Yellow Dye + `copper_gear` (yields 2; need 8) |
| Emitter Heart | `unbound:orbital_heart` | 4× `osmiridium_ingot` + `pallasite_olivine` + 2× `fusion_coil` + `ship_core` + `avionics` |
| Emitter Plate | `unbound:orbital_plate` | 4× `hull_plate` + 2× `tetrataenite_ingot` + 2× `wiring` + `optical_glass` (yields 8; need 48) |
| Emitter Pylon | `unbound:orbital_pylon` | `navigation_crystal` + 2× `fusion_coil` + `circuit_board` + `tetrataenite_ingot` + 2× `hull_plate` (yields 2; need 12) |
| Station Seed | `unbound:station_seed` | 4× `osmiridium_ingot` + 2× `optical_glass` + 2× `charged_battery` + `navigation_crystal` |
| Station Tier | `unbound:station_kit_tier` | 4× `ship_frame` + `hull_plate` + 2× `osmiridium_ingot` + `ship_core` |
| Station Module Kits | `unbound:station_kit_dock`, `station_kit_hangar`, `station_kit_cabin`, `station_kit_storage`, `station_kit_greenhouse`, `station_kit_observatory`, `station_kit_refinery`, `station_kit_shipyard`, `station_kit_workshop`, `station_kit_crew`, `station_kit_drone_bay`, `station_kit_forge`, `station_kit_light_catcher`, `station_kit_chrono_cell`, `station_kit_ringwoodite_still`, `station_kit_geodynamo` | Crafted from `hull_plate`, `ship_frame`, `avionics`, and the corresponding machine/station component |

### 2.2 Rocket Parts, Intermediate Components, Fuels & Route Vehicles

| Item / Block Name | Exact Registry ID | Vanilla Crafting / Acquisition Summary |
| :--- | :--- | :--- |
| Lunar Rocket Cabin | `unbound:lunar_rocket` | 4× `hull_plate` + `optical_glass` + **2× `avionics`** + Leather + `wiring` |
| Interplanetary Rocket Cabin | `unbound:interplanetary_rocket` | 2× `hull_plate` + `navigation_crystal` + 2× `avionics` + `lunar_rocket` + 2× `heat_shield` + `selenite_heart` |
| Heavy Rocket Cabin | `unbound:heavy_rocket` | 2× `hull_plate` + `hematite_heart` + 2× `avionics` + `interplanetary_rocket` + 2× `heat_shield` + `caustic_heart` |
| Deep Space Rocket Cabin | `unbound:deep_space_rocket` | 2× `reactor_shielding` + `navigation_crystal` + 2× `avionics` + `heavy_rocket` + 2× `fusion_coil` + `storm_heart` |
| Rocket Engine | `unbound:rocket_engine` | `turbopump` + 2× `valve` + `combustion_chamber` + `nozzle` |
| Fusion Engine | `unbound:fusion_engine` | `turbopump` + 2× `fusion_coil` + `combustion_chamber` + `nozzle` |
| Fuel Tank | `unbound:fuel_tank` | 8× `hull_plate` + `valve` (yields 2); or 8× `ferrotitanium_ingot` + `valve` (yields 4) |
| Helium-3 Tank | `unbound:helium_tank` | 6× `cryo_lining` + 2× `fuel_tank` (yields 2) |
| Instrument Bay | `unbound:rocket_hull` | 4× `hull_plate` + 4× `wiring` + `avionics` |
| Nose Cone | `unbound:nose_cone` | 3× `heat_tile` + 5× `hull_plate` |
| Stabilizer | `unbound:rocket_fin` | 5× `hull_plate` + `heat_tile` (yields 4; or 8 from `ferrotitanium_ingot`) |
| Booster | `unbound:booster` | 6× `hull_plate` + `heat_tile` + Gunpowder + `nozzle` (yields 2) |
| Heat Shield | `unbound:heat_shield` | 8× `heat_tile` + `impact_glass` (yields 2) |
| Habitat Module | `unbound:habitat_module` | 4× `hull_plate` + `optical_glass` + 2× `reactor_shielding` + Bed + `wiring` |
| Avionics | `unbound:avionics` | 4× `wiring` + Redstone Repeater + 2× Gold Ingot + `polished_lens` |
| Hull Plate | `unbound:hull_plate` | 3× Iron Ingot (yields 4) |
| Heat Tile | `unbound:heat_tile` | 2× Brick + 2× Flint (yields 4; or 8 from `basalt_scute` / `crawler_plate`) |
| Core Sub-parts (`nozzle`, `turbopump`, `combustion_chamber`, `valve`, `compressor`, `circuit_board`, `wiring`, `copper_sheet`, `copper_tube`, `copper_gear`, `solar_cell`) | `unbound:nozzle`, `turbopump`, `combustion_chamber`, `valve`, `compressor`, `circuit_board`, `wiring`, `copper_sheet`, `copper_tube`, `copper_gear`, `solar_cell` | Built from Iron Ingot/Nugget, Copper Ingot, Redstone, Quartz, Flint & Steel, Lever, Lapis, `hull_plate`, `optical_glass` |
| Advanced Rocket Sub-parts (`fusion_coil`, `cryo_lining`, `reactor_shielding`, `ferrotitanium_ingot`) | `unbound:fusion_coil`, `cryo_lining`, `reactor_shielding`, `ferrotitanium_ingot` | `fusion_coil` (`wiring`+`metal_frost`+`fire_opal`); `cryo_lining` (`dry_ice`+`hull_plate`); `reactor_shielding` (`scorched_crust`+`hollow_salt`+`twilight_core`); `ferrotitanium_ingot` (`titanium_ingot`+2×Iron+Charcoal) |
| Canisters & Batteries | `unbound:empty_canister`, `fuel_canister`, `helium_canister`, `pearl_canister`, `coolant_canister`, `battery`, `charged_battery` | `empty_canister`: 7× `hull_plate` + `valve` (×4). Fuel canisters filled in `refinery`/`electrolyzer`/`pearl_liquefier`/`cryo_still` (`fuel_canister` also shapeless via `hydrogen_cell` or `methane_crystal`+`perchlorate_salt`). `battery`: Gold Nugget + 4× `copper_sheet` + 4× Redstone (×2) |
| Rocket Modules | `unbound:module_landing_gear`, `module_return_stage`, `module_cargo_bay`, `module_passenger_seat`, `module_extra_tank`, `module_battery_pack`, `module_solar_array`, `module_life_support`, `module_booster_pack`, `module_surface_scanner` | Built from `hull_plate`, `avionics`, `rocket_engine`, `fuel_tank`, `booster`, `suit_tank`, `air_filter`, `solar_cell`, `battery`, `polished_lens` |
| Rift Shuttle & Diving Bell Parts | `unbound:rift_shuttle`, `shuttle_keel`, `thread_reel`, `shuttle_hull`, `shuttle_prow`, `rift_thread`, `module_glass_armour`, `module_mirror_boards`, `module_eyelid` / `unbound:diving_bell`, `bell_skirt`, `bell_crown`, `bell_winch`, `ember_chain`, `module_heat_belt`, `module_slag_jacket`, `module_damper` | End materials (`purpur_block`, `obsidian`, `ender_eye`, `void_shard`, `popped_chorus_fruit`) / Nether materials (`heat_tile`, `chain`, `deep_ember`, Vent world drops) |

### 2.3 Spacesuits, Protection & Life Support

| Item / Block Name | Exact Registry ID | Vanilla Crafting / Acquisition Summary |
| :--- | :--- | :--- |
| Spacesuit Set (Helmet/Torso/Trousers/Boots) | `unbound:spacesuit_helmet`, `spacesuit_chestplate`, `spacesuit_leggings`, `spacesuit_boots` | `hull_plate` base + `optical_glass`, `air_filter`, `compressor`, `valve`, `wiring`, `heat_tile` |
| Dressing Table | `unbound:dressing_table` | 2× `copper_gear` + `station_window` + 2× `copper_tube` + `wiring` + 3× `hull_plate` |
| Suit Rack Mk1 | `unbound:suit_station_mk1` | 4× `hull_plate` + `valve` + 2× `copper_tube` + `compressor` + `wiring` |
| Oxygen Tank Mk1 / Oxygen Pipe | `unbound:oxygen_tank_mk1` / `unbound:oxygen_pipe` | 5× `copper_sheet` + `valve` + `compressor` + `circuit_board` / 6× `copper_sheet` + 3× `copper_tube` (×6) |
| Bioreactor Mk1 | `unbound:bioreactor_mk1` | 4× `hull_plate` + `optical_glass` + 2× `air_filter` + `hydroponics` + `circuit_board` |
| Electrolyzer Mk1 | `unbound:electrolyzer_mk1` | 2× `optical_glass` + `valve` + 2× `wiring` + Cauldron + 2× `hull_plate` + `circuit_board` |
| Air Blower Mk1 / Airlock Door | `unbound:oxygen_vent_mk1` / `unbound:airlock_door` | `hull_plate` + 2× `air_filter` + 2× `copper_gear` + `compressor` + `wiring` / 3× `hull_plate` + 2× `station_window` + `circuit_board` |
| Oxygen Dome Mk1 / Acid Scrubber Mk1 | `unbound:oxygen_dome_mk1` / `unbound:acid_scrubber_mk1` | 2× `optical_glass` + `air_filter` + `compressor` + 2× `hull_plate` + `circuit_board` (+ `moonstone` for Dome, `wiring` for Scrubber) |
| Hydroponic Bed | `unbound:hydroponics` | 3× Moss Block + 2× `copper_tube` + Water Bucket + 3× `hull_plate` (yields 2) |
| Suit Life-Support & Hazard Modules | `unbound:suit_tank`, `suit_tank_large`, `suit_recycler`, `suit_cooler`, `suit_heater`, `suit_cell`, `suit_solar`, `suit_antigrav`, `suit_coating`, `suit_screen`, `suit_thermal` | `copper_sheet`, `wiring`, `battery`, `air_filter`, `compressor`, `circuit_board` + Packed Ice (`suit_cooler`), `heat_tile` (`suit_heater`), `fire_opal` (`suit_antigrav`), `lead_ingot`+`hydrogen_cell` (`suit_screen`), `peleite` (`suit_thermal`) |
| Suit Zero-G EVA Modules & Oxygen Candle | `unbound:suit_mmu`, `suit_mag_boots`, `suit_tether`, `unbound:oxygen_candle` | `nozzle`+`helium_canister`+`avionics` (`suit_mmu`); `tetrataenite_ingot` (`suit_mag_boots`); `lead`+`copper_gear` (`suit_tether`); 2× `perchlorate_salt`+`iron_dust`+Paper (`oxygen_candle` ×2) |
| Gravity Generator Mk1 | `unbound:gravity_generator_mk1` | 4× `hull_plate` + `gravity_pylon` + 2× `wiring` + `machine_core_mk2` + `circuit_board` |

### 2.4 Star Charts, Observation, Starships & Interstellar Navigation

| Item / Block Name | Exact Registry ID | Vanilla Crafting / Acquisition Summary |
| :--- | :--- | :--- |
| Star Journal / Optics Basics | `unbound:star_journal`, `glass_blend`, `optical_glass`, `lens_blank`, `grinding_paste`, `polished_lens` | Book + Lapis (`star_journal`); Sand+Amethyst+Clay → smelt `optical_glass` → ring `lens_blank` + `grinding_paste` + Wool → `polished_lens` |
| 4-Tier Telescopes & Observatory Base | `unbound:refractor_telescope`, `reflector_telescope`, `astrograph`, `graviscope`, `observatory_plating`, `telescope_pier`, `gravity_pylon` | Nested upgrades (`refractor` → `reflector` → `astrograph` → `graviscope`) using `eyepiece`, `optical_tube`, `mirror_coating`, `moonstone_lens`, `imaging_plate`, `resonance_ring`, `gravity_core` |
| Spectrograph / Spectral Lab Mk1 / Ore Scanner | `unbound:spectrograph`, `spectral_lab_mk1`, `ore_scanner` | Built from `polished_lens`, `beam_prism`, `optical_glass`, `copper_tube`, `circuit_board`, Lightning Rod |
| Radio Telescope & Deep-Space Instruments | `unbound:radio_receiver`, `radio_dish`, `radio_mast`, `hydrogen_maser`, `coronagraph` | Requires `radio_blueprint` / `interferometer_blueprint`, `navigation_crystal`, `titanium_ingot`, `hydrogen_cell`, `dark_grains` |
| Riftscope & Magmascope Multiblocks | `unbound:riftscope`, `void_plating`, `void_pier`, `rift_socket` / `unbound:magmascope`, `scorched_plating`, `heat_pier` | End Stone + Purpur + Obsidian / Blackstone + Basalt + Magma Block + `deep_bell` |
| Navigation Crystal / Threshold Keystone / Threshold Key | `unbound:navigation_crystal`, `edge_keystone`, `threshold_key` | 4× `stardust` + 4× Gold + `moonstone` / `heart_ice` + 3× `tetrataenite_ingot` + `osmiridium_ingot` / Pluto Gatekeeper Boss drop |
| Starship Structural Components | `unbound:ship_core`, `ship_drive`, `ship_cockpit`, `ship_frame` | 3 route variants each (`_space`, `_rift`, `_vent`); Space variant uses `stardust`, `bismuth_crystal`, `fusion_coil`, `iridium_ingot`, `titanium_ingot`, `impact_glass`, `navigation_crystal`, `avionics` |
| Starship Swift / Ship Beacon / Freighter Key | `unbound:ship_swift`, `ship_beacon`, `freighter_key` | Built in Shipyard (`2× ship_frame + 2× ship_drive + ship_cockpit + ship_core`) or repaired from scout wreck; `ship_beacon` crafted; `freighter_key` via distress rescue or Station Order Board |
| Jump Drive I–III (Intra-system) | `unbound:ship_module_jump_1`, `ship_module_jump_2`, `ship_module_jump_3` | Space variant: I = `navigation_crystal` + `titanium_ingot` + `stardust`; II += `tetrataenite_ingot`; III += `pallasite_olivine` |
| Interstellar Drive I–III | `unbound:ship_module_star_drive_1`, `ship_module_star_drive_2`, `ship_module_star_drive_3` | I: `threshold_key` + 2× `hawking_spark` + `heart_ice` + 2× `tetrataenite_ingot` + 3× `osmiridium_ingot`; II += `pulsar_navigator` + 2× `star_seed` + `ring_spark`; III += `quasar_reference` + `ring_spark` + 4× `neutron_dust` + 2× `disk_plasma` |
| Far-Road Hull Modules | `unbound:ship_module_spindle_keel_1..3` / `ship_module_crucible_jacket_1..3` | Built around `unbound:spindle` (The Spinner) or `unbound:last_ember` (The Last Giant) |
| Cross-Dimension Logistics & Power | `unbound:cargo_node_mk1..4`, `entangled_resonator`, `mail_station_mk1..4`, `mail_tube` | `cargo_node` & `entangled_resonator` require `black_diamond`, `void_shard`, `machine_core_mk4`; `mail_station` uses `mail_tube`, `compressor`, `circuit_board` (same-dimension only) |

---

## 3. Complete Dimensions & Celestial Bodies Catalog (`data/unbound/`)

`data/unbound/dimension/` contains **38 dimensions** (`37` `dimension_type` files; `thalassia_system` shares `solar_system`'s `dimension_type`). All physical and environmental parameters below are verified from `data/unbound/environment/dimension/*.json`, `ores.json`, `natives.json`, and `gates.json`.

### 3.1 Solar System Landable Bodies (18 Dimensions)

> **Common Properties**: All 18 bodies below have `breathable: false`, `bed_rule: never`, `respawn_anchor_works: false`, and natural day/night cycle (`fixed_time: null`) **except** `wanderer` (`fixed_time: 6000`). **Crucially**, all except `europa`, `enceladus`, and `wanderer` have **`water_evaporates: true`** (water evaporates on placement just like the Nether!).

| Dimension ID | Name | Gravity | Solar % | Hazards & Suit Requirements | Native Tribe (`natives.json`) | Boss & Heart (`gates.json`) | Ores (`ores.json`) | Access Tier & Fuel Cost (from Earth) |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| `unbound:moon` | Moon | `0.166` | 100% | Vacuum; hot day / freezing night (`suit_cooler` + `suit_heater`) | `lunarian` (Lunarians) | `selenite_colossus` → `selenite_heart` | `ilmenite_ore` (Titanium), `selenite_ore` (`selenite_shard`) | **T1 Lunar** (4 fuel) |
| `unbound:venus` | Venus | `0.904` | 138% | Extreme heat + **`acid: 1.0`** (`suit_cooler` + `suit_coating`); fast lava | `venusian` (Cloud Dwellers) | `acid_matriarch` → `caustic_heart` | `galena_ore` (Lead), `bismuth_ore`, `brimstone_ore` (Sulfur) | **T2 Interplanetary** (7 fuel) |
| `unbound:mars` | Mars | `0.379` | 66% | Cold/freezing nights (`suit_heater`); dust storms | `martian` (Martians) | `hematite_tyrant` → `hematite_heart` | `perchlorate_ore`, `olivine_ore` (Peridot), Dry Ice | **T2 Interplanetary** (8 fuel) |
| `unbound:mercury` | Mercury | `0.378` | 258% | 430℃ day / -180℃ night (`suit_cooler` + `suit_heater`) | `mercurian` (Terminator Folk) | `terminator_warden` → `twilight_core` | `cinnabar_ore` (Quicksilver), `iridium_ore` (Diamond pick) | **T3 Heavy** (10 He-3) |
| `unbound:jupiter` | Jupiter | `2.528` | 19% | Gas giant (no solid ground), freezing, **2.53G** (`suit_antigrav` + `suit_heater`), lightning | `jovian` (Belt Riders) | `spot_leviathan` → `storm_heart` | `ammonia_crystal_ore`, `phosphorus_cloud_ore` (cloud blocks) | **T3 Heavy** (12 He-3) |
| `unbound:saturn` | Saturn | `1.065` | 10% | Gas giant, freezing, slightly >1G (`suit_heater`) | `saturnian` (Ring Keepers) | `hexagon_sovereign` → `hexagon_core` | `helium_pearl_ore`, `tholin_amber_ore` (cloud blocks) | **T4 Deep Space** (14 He-3) |
| `unbound:uranus` | Uranus | `0.886` | 5% | Ice giant, extreme cold (`suit_heater`) | `uranian` (Frostwalkers) | `cryo_monarch` → `cryo_heart` | `diamond_hail_ore`, `methane_clathrate_ore` (cloud blocks) | **T4 Deep Space** (16 He-3) |
| `unbound:neptune` | Neptune | `1.137` | 3% | Ice giant, extreme cold, high winds, >1G (`suit_heater`) | `neptunian` (Windbearers) | `abyssal_gale` → `gale_heart` | `black_diamond_ore` (Diamond pick), `superionic_ice_ore` | **T4 Deep Space** (18 He-3) |
| `unbound:ceres` | Ceres | `0.06` | 36% | Microgravity dwarf planet, vacuum, cold (`suit_heater`) | None | None | `natron_ore` (`natron`) | **Starship** (Main Belt) |
| `unbound:io` | Io | `0.18` | 19% | Cold + lava heat + **open-sky radiation** (`suit_heater` + `suit_screen`) | None | None | `peleite_ore` (`peleite`) | **Starship** (Jupiter orbit) |
| `unbound:europa` | Europa | `0.13` | 19% | Cold (`suit_heater`); sub-ice ocean (`water_evaporates: false`) | None | None | `seafloor_sulfide_ore` | **Starship** (Jupiter orbit) |
| `unbound:titan` | Titan | `0.14` | 10% | Dense orange haze, liquid methane seas, cold (`suit_heater`) | None | None | `cocrystal_ore` (`benzene_cocrystal` → `titan_wings`) | **Starship** (Saturn orbit) |
| `unbound:enceladus` | Enceladus | `0.06` | 10% | Microgravity, cryo-geysers, sub-ice sea (`water_evaporates: false`, `suit_heater`) | None | None | `phosphate_rime` (`phosphate_salt`) | **Starship** (Saturn orbit) |
| `unbound:miranda` | Miranda | `0.06` | 5% | Microgravity, 270-block Verona Rupes cliff (`suit_heater`) | None | None | `chevronite_ore` (`chevronite`) | **Starship** (Uranus orbit) |
| `unbound:triton` | Triton | `0.08` | 3% | Retrograde moon, nitrogen geysers, cold (`suit_heater`) | None | None | `captive_ice_ore` (`captive_ice`) | **Starship** (Neptune orbit) |
| `unbound:pluto` | Pluto | `0.06` | — | Kuiper Belt extreme cold, hosts the **Threshold Ring** (`suit_heater`) | None | `gatekeeper` → `threshold_key` | `heart_ice_ore` (`heart_ice`) | **Starship** (Kuiper Belt) |
| `unbound:charon` | Charon | `0.06` | — | Tidally locked Kuiper moon (`suit_heater`) | None | None | Ammonia/ice features | **Starship** (Pluto orbit) |
| `unbound:wanderer` | The Wanderer | `0.60` | — | Rogue planet (`heat: -1.0`), **visits Kuiper Belt for 2 days every 10–14 days**; warm crater lakes (`water_evaporates: false`) | None | None | Relict Ice + Orphan Hall caches (5 logs) | **Astrograph** lock + **Starship** |

### 3.2 Exoplanet, Space Voids, Rift/Vent Roads & Interior Dimensions (20 Dimensions)

| Category | Dimension ID | Name | Grav | Breathable | Key Environment & Resources | Access Mechanism |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| **Exoplanet** | `unbound:thalassia` | Thalassia | `0.90` | **Yes** | **Second Earth**: beds work, 100% sun, `water_evaporates: false`, self-multiplying Tidewater, Sea Barley, **Hemera Oil** (`32,000` ticks furnace burn), 14 ores (`aquamarine` + 5 Flame Separator ores), `thalassian` tribe | Dual Radio Telescope parallax on Pontus → Starship into **Pontus Mouth** (Jupiter L4 Trojans) |
| **Space Void** | `unbound:solar_system` | Solar System Space | `0.10` | No | `heat: -1.0`; holds Asteroid Belt (`tetrataenite`, `pallasite_olivine`), Trojans (`osmiridium`), Kuiper Belt, Comets, Faction Stations, **Player Orbital Stations**, Boss: `belt_devourer` (`millstone_heart`) | Fly Starship out of planet sky or beam via `orbital_heart` |
| **Space Void** | `unbound:thalassia_system` | Hemera System | — | — | Open space around Hemera, Pontus, and Thalassia (shares `solar_system` `dim_type`) | Fly through Pontus Mouth |
| **Space Void** | `unbound:interstellar` | Interstellar Space | `0.10` | No | `heat: -1.0`; Pleiades, Orion (`star_seed`), Tabby's Swarm (`swarm_panel`), Crab Nebula (`neutron_dust`), Cygnus X-1 (`disk_plasma`), Magnetar (`magnetar_scale`), Sgr A* (`starless` → `swallowed_star`) | A-class+ Planetary Starship + `ship_module_star_drive_1..3` |
| **Rift Space** | `unbound:interrift` | The Interrift | `0.10` | No | `heat: -0.7`; End-route void (`condensed_void`, `chorus_quartz`), Sundered Shards, First Nest (`firstshell`), Enderhome (`messenger_nacre`), Boss: `spinner` → `spindle` | Void Ship (`moth` etc.) climbing past End sky ceiling |
| **Rift World** | `unbound:facet` | The Facet | `0.80` | **Yes** | 50% light; `resonant_ore`, `lumen_ore`; Tribe: `facetkin`; Boss: `prism_archon` → `archon_prism`; hosts Prism Gate | Riftscope + `rift_shuttle` (3 Pearl, no module) |
| **Rift World** | `unbound:breath` | The Breath | `0.90` | No | 40% light, **`acid: 1.0`**, high lightning; `storm_glass_ore`, `vapour_pearl_ore`; Tribe: `glassbreather`; Boss: `vapour_wyrm` → `wyrm_lung` | `rift_shuttle` + `module_glass_armour` (5 Pearl) |
| **Rift World** | `unbound:hive` | The Hive | `1.00` | **Yes** | 30% light; `hive_amber_ore`, `chitin_ore`; Tribe: `comb_keeper`; Boss: `hive_queen` → `queen_jelly` | `rift_shuttle` + `module_mirror_boards` (5 Pearl) |
| **Rift World** | `unbound:eye` | The Eye | `1.10` | **Yes** | 25% light; `lens_crystal_ore`, `pigment_ore`; Tribe: `lashkin`; Boss: `the_unblinking` → `unblinking_lens` | `rift_shuttle` + `module_eyelid` (7 Pearl) |
| **Far Rift** | `unbound:underweave` | The Underweave | `0.10` | No | `heat: -0.7`; Sargasso, Scarfield, Sheer, Sampler, First Thread (`sargasso_yarn`, `scar_thread`, `pattern_card`, `string_sinew`) | A-class+ Void Ship + `spindle_keel_1..3` |
| **Vent Space** | `unbound:depths` | The Depths | `0.10` | No | `heat: 1.0` extreme heat; Nether-route magma void (`ringwoodite_ore`, `great_fire_rose`), Boss: `last_giant` → `last_ember` | Depth Ship (`salamander` etc.) sneaking over Nether lava sea |
| **Vent World** | `unbound:forge` | The Forge | `1.00` | **Yes** | 40% light, **`heat: 0.9`** extreme heat, molten gold seas; `adamant_ore` (Diamond pick), `salamander_ore`; Tribe: `gilded`; Boss: `gilded_smith` → `living_gold_heart` | Magmascope + `diving_bell` (3 Coolant, no module) |
| **Vent World** | `unbound:ash` | The Ash | `1.00` | **Yes** | 15% light, **`heat: -0.8`** freezing cold; `marrow_ore`, `wraith_iron_ore`; Tribe: `giantkin`; Boss: `giant_remnant` → `giant_marrow` | `diving_bell` + `module_heat_belt` (5 Coolant) |
| **Vent World** | `unbound:mycelium` | The Mycelium | `0.90` | No | 20% light, `heat: 0.2` warm; `verdigris_ore`, `spore_gem_ore`; Tribe: `myconid`; Boss: `spore_mother` → `mother_spore` | `diving_bell` + `module_slag_jacket` (5 Coolant) |
| **Vent World** | `unbound:lament` | The Lament | `1.20` | **Yes** | 30% light, >1G; `dense_iron_ore`, `sorrow_quartz_ore`; Tribe: `mourner`; Boss: `tear_keeper` → `sorrow_heart` | `diving_bell` + `module_damper` (7 Coolant) |
| **Vent Secret** | `unbound:low_sun` | The Nether Sun | `0.60` | **Yes** | Only road world safe without spacesuit (`water_evaporates: false`); 18s solar flares every 4 min; yields `suncoal` | Magmascope 5th echo + Depth Ship |
| **Far Vent** | `unbound:underdeep` | The Underdeep | `0.10` | No | `heat: 1.0`; Ringwoodite Sea, Bridgmanite Halls, Buried World, Iron Ocean, Core Quarry (`bridgmanite`, `buried_core`, `core_iron`) | A-class+ Depth Ship + `crucible_jacket_1..3` |
| **Interiors** | `unbound:aboard`, `freighter_decks`, `overlook` | Ship/Freighter Decks, Overlook | `1.00` | **Yes** | Flat interior dimensions (`has_skylight: false`), indestructible boundaries, `water_evaporates: false` | Boarding starships, freighters, or Prism Gate epilogue |

---

### 3.3 Second Dawn Three-Act World Allocation Plan

Based on [DESIGN.md](file:///g:/Second-Dawn/docs/DESIGN.md) and the restoration items already registered in [items.js](file:///g:/Second-Dawn/pack/kubejs/startup_scripts/items.js) (`lunar_filter_matrix`, `martian_oxidizer_core`, `acid_neutralizer`, `europan_ice_core`, `titan_nitrogen_cell`, `thalassian_biosample`, `gaia_catalyst`):

* **Act I Finale (Heavy Industry → Moon & Orbit)**:
  * **`unbound:moon` (Tranquility Base)**: Escape Earth's ash sky to restore **100% solar power** (`unbound:solar_panel_mk1..4`), mine **Ilmenite (Titanium)** & **Selenite**, extract **Helium-3** from Moon Regolith, establish a dome/sealed hydroponics base, and gather `lunar_filter_matrix` precursors.
  * **Orbital Station (`unbound:solar_system` via `orbital_heart`)**: Optional Act I cap or Act II opening hub (see Section 4.1 regarding recipe rebalancing!).
* **Act II (Moon as Launchpad → Exoplanets, Resource Worlds, Narrative Worlds & Alien Settlements)**:
  * **Resource & Industrial Worlds**:
    * **`unbound:mars`** (T2): `peridot`, `perchlorate_salt` (oxygen candles), `dry_ice` (He-3 tank lining) → ties into `seconddawn:martian_oxidizer_core`.
    * **`unbound:venus`** (T2): Acid hazard gate (`suit_coating` + `acid_scrubber`); `galena_ore` (Lead), `bismuth_crystal`, `sulfur`, and `metal_frost` (fusion coils) → ties into `seconddawn:acid_neutralizer`.
    * **`unbound:mercury`** (T3): **258% solar farm world**, `iridium_ingot`, `quicksilver`, `reactor_shielding` materials.
    * **`unbound:solar_system` Asteroid Belts & Gas/Ice Giants (`jupiter`, `saturn`, `uranus`, `neptune`)**: `tetrataenite_ingot`, `osmiridium_ingot`, `pallasite_olivine`, `ammonia_crystal`, `helium_pearl`, `methane_crystal`, `black_diamond`.
    * **`unbound:io`**: High-radiation mining world for `peleite` (`suit_thermal`).
  * **Narrative, Ruins & Dungeon Worlds**:
    * **`unbound:moon`** & **`unbound:europa`**: Ringwright tablet puzzle start; Europa sub-ice ocean wrecks (`clipper_deep`, `sleeping_ark`) & `seconddawn:europan_ice_core`.
    * **`unbound:wanderer`**: Periodic 2-day Kuiper Belt visitor with the sealed **Orphan Hall** ruins and 5 lore logs—ideal for embedding pre-war Earth/exodus narrative logs.
    * **`unbound:pluto`**: Threshold Ring megastructure & Gatekeeper Boss (`threshold_key`), gating **Interstellar Drive** access into Act II climax / Act III.
    * **`unbound:interstellar` & Rift/Vent Roads (`facet`..`eye`, `forge`..`lament`)**: Ideal for Act III late-game exotic matter (`neutron_dust`, `disk_plasma`, QMD/Draconic Evolution endgame).
  * **Alien Settlements & Ecological Hope**:
    * **`unbound:thalassia` (Primary Act II Narrative/Biosphere Hub)**: Breathable `0.9G` second Earth with **Thalassians**, Sea Barley farming, self-multiplying Tidewater, and **Hemera Oil**. Directly fuels `seconddawn:thalassian_biosample` and the paused Earth Restoration system.
    * **Solar Faction Settlements (`moon`, `mars`, `venus`, `mercury`, `jupiter`, `saturn`, `uranus`, `neptune`)**: Complete Order Board contracts and Elder errands to raise trust (`60` Acquainted → `180` Friend → `420` Kin → `720` Sworn) for dungeon maps, trade discounts, Vault keys, and **recruiting alien crew** onto the player's station (`crew_contract`).

---

## 4. Modpack Gating & KubeJS Integration Recommendations

### 4.1 Critical Fixes & Recommended Gate Architecture

#### Fix 1: Repair [unbound_gating.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/recipes/unbound_gating.js) (Currently Broken No-Op Swaps!)
* **Root Cause**: `unbound_gating.js` runs `event.replaceInput({ output: 'unbound:lunar_rocket' }, 'minecraft:iron_ingot', '#c:plates/steel')` (and similarly for `gold_ingot`, `redstone`, `diamond` across `lunar_rocket`, `interplanetary_rocket`, `heavy_rocket`, `deep_space_rocket`, `refinery`, `charging_station`, `launch_pad`, `spacesuit_*`, `suit_cooler/heater`, etc.).
* **Verified Reality**: In Unbound `0.17.0`'s `data/unbound/recipe/` JSONs, **almost none of those outputs directly contain vanilla `iron_ingot`, `gold_ingot`, `redstone`, or `diamond`**! Instead, they use Unbound intermediate items (`hull_plate`, `copper_sheet`, `wiring`, `circuit_board`, `avionics`, `combustion_chamber`, `turbopump`, `compressor`, `machine_core_mk2..4`). Consequently, **nearly all `replaceInput` calls in `unbound_gating.js` currently match zero ingredients**.
* **Fix**: Gate the **underlying component recipes** (or rewrite the finished recipes with `event.shaped`) by tier:
  * **Act I Base Components (Mekanism + IE)**:
    * `unbound:hull_plate`: replace `minecraft:iron_ingot` with `#c:plates/steel`.
    * `unbound:circuit_board`: replace `minecraft:redstone` with `immersiveengineering:component_electronic` and `minecraft:quartz` with `mekanism:basic_control_circuit`.
    * `unbound:avionics`: replace `minecraft:gold_ingot` with `mekanism:basic_control_circuit` and `minecraft:repeater` with `nuclearcraftneohaul:basic_plating`.
    * `unbound:machine_core_mk2` / `mk3` / `mk4`: swap in `mekanism:alloy_infused` / `alloy_reinforced` / `alloy_atomic` + `nuclearcraftneohaul:basic_plating` / `advanced_plating` / `elite_plating`.

#### Fix 2: Fix the `unbound:lunar_rocket` Boss Gate in [act1.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/recipes/act1.js)
* **Root Cause**: Line 73 of `act1.js` runs:
  `event.replaceInput({ output: 'unbound:lunar_rocket' }, 'unbound:avionics', 'seconddawn:orbital_guidance_core')`
* **Verified Bug**: `data/unbound/recipe/lunar_rocket.json` uses **2× `unbound:avionics`** (`pattern: ['PGP', 'AHA', 'PWP']`). `replaceInput` replaces **both** `A` slots with `seconddawn:orbital_guidance_core`, while Chapter 3's `Warning from Above` quest (Orbital Enforcer boss stub) only awards **1× `seconddawn:orbital_guidance_core`**! Players would be softlocked unless they craft/cheat a second Signal Beacon.
* **Exact Fix**: Replace line 73 in `act1.js` with an explicit shaped override requiring **1× `seconddawn:orbital_guidance_core`** (Boss drop), **1× `unbound:avionics`**, and NuclearCraft fission plating:
```js
event.remove({ output: 'unbound:lunar_rocket' })
event.shaped('unbound:lunar_rocket', [
  'PGP',
  'OHA',
  'PWP'
], {
  P: 'unbound:hull_plate',
  G: 'unbound:optical_glass',
  O: 'seconddawn:orbital_guidance_core', // Chapter 3 Boss (Orbital Enforcer) drop
  H: 'nuclearcraftneohaul:basic_plating', // NuclearCraft Neohaul fission-tier gate
  A: 'unbound:avionics',
  W: 'unbound:wiring'
}).id('seconddawn:lunar_rocket_gated')
```

#### Fix 3: Realign Orbital Station Quest ([03-exodus.md](file:///g:/Second-Dawn/quests-work/chapters/03-exodus.md)) & `orbital_heart`
* **Root Cause**: `03-exodus.md` quest `orbit` checks `unbound:station_core ×1` (uncraftable in `0.17.0`), whereas real orbital stations use `unbound:orbital_heart` + `48× orbital_plate` + `12× orbital_pylon` + `unbound:station_seed`—whose vanilla recipes require `osmiridium_ingot`, `pallasite_olivine`, `fusion_coil`, and `ship_core` (post-Mars/Venus/Jupiter-Trojan tech!).
* **Recommended Design Choice**:
  * **Option A (Keep LEO Station at Act I Finale)**: Update `03-exodus.md` to track `unbound:orbital_heart` + `unbound:station_seed`, and override their KubeJS recipes to use Act I endgame materials (`nuclearcraftneohaul:advanced_plating`, `mekanism:advanced_control_circuit`, `seconddawn:orbital_guidance_core`, `unbound:titanium_ingot` or steel).
  * **Option B (Move Orbital Station to Early Act II)**: Remove the `orbit` quest from Act I and introduce `orbital_heart` + `shipyard_console` as the Act II mid-tier milestone after landing on Mars/Venus and mining the Main Asteroid Belt.

#### Suggested Progression Gate Matrix (Act I → Act III)
1. **T1 Lunar Gate**: `unbound:lunar_rocket` → **1× `seconddawn:orbital_guidance_core`** (Orbital Enforcer Boss) + **`nuclearcraftneohaul:basic_plating`** + Mekanism Basic Circuits + IE Steel Plates.
2. **T2 Interplanetary Gate (Mars & Venus)**: `unbound:interplanetary_rocket` → `unbound:selenite_heart` (Moon Boss) + **`nuclearcraftneohaul:advanced_plating`** + `mekanism:alloy_infused` + `mekanism:advanced_control_circuit`.
3. **T3 Heavy Fusion Gate (Mercury & Jupiter)**: `unbound:fusion_engine` & `unbound:heavy_rocket` → Mars `hematite_heart` + Venus `caustic_heart` + **`nuclearcraftneohaul:elite_plating`** + NuclearCraft Fusion/Fission isotopes + `mekanism:alloy_reinforced`.
4. **T4 Deep Space & Starship Core Gate**: `unbound:deep_space_rocket` & `unbound:ship_core` → Jupiter `storm_heart` + **`nuclearcraftneohaul:rtg_uranium`** (or NC Reactor Casing/Shielding) + `mekanism:pellet_polonium` + `mekanism:alloy_atomic`.
5. **Interstellar & Exoplanet Gate (`thalassia`)**: `unbound:ship_module_star_drive_1` → Pluto `threshold_key` + Black Hole `hawking_spark` + **`mekanism:pellet_antimatter`** / QMD exotic cells (`#seconddawn:materials/exotic`).

---

### 4.2 Potential Conflicts & Balance Pitfalls

1. **Mod Version Mismatch (`0.15.4` vs `0.17.0`)**:
   * [DESIGN.md](file:///g:/Second-Dawn/docs/DESIGN.md) states the reference instance currently runs Unbound `0.15.4`, while `unbound_pack.jar` is **`0.17.0`**. Features like `unbound:thalassia`, `orbital_heart`, `cargo_node_mk1..4`, `interrift`, and `depths` were added/reworked in `0.17.0`. **Ensure the actual Unbound mod jar in `mods/` is updated to `0.17.0`** before writing KubeJS scripts against these IDs.
2. **Earth "No-Sun" Bypass via Unbound Charging Station & Suit Solar**:
   * [ash_sky.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/act1/ash_sky.js) blocks placing `unbound:solar_panel_mk1..4` in `minecraft:overworld`, **but does NOT block**:
     * `unbound:charging_station` (charges 1× `8,000 ⚡` battery every 30s in open daytime sky **with zero power input**);
     * `unbound:suit_solar` (+3 ⚡/tick in daytime sky);
     * `unbound:rover_module_solar` (+60 ⚡/sec in daytime sky).
   * **Recommendation**: Add `'unbound:charging_station'` to `global.SD.act1.solarBlocks` in [00_config.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/00_config.js) so Earth players must charge `unbound:battery` inside an `unbound:battery_mk1` powered by Mekanism/IE/NC generators!
3. **Toxic Air vs. Unbound Spacesuits & Oxygen Domes**:
   * **Spacesuits do not stop Earth Toxic Air**: [toxic_air.js](file:///g:/Second-Dawn/pack/kubejs/server_scripts/hazards/toxic_air.js) checks vanilla armor slots for `#seconddawn:respirators` (`mekanism:hazmat_mask`, `nuclearcraftneohaul:hazmat_helmet`) or `#seconddawn:toxic_protection`. Since Unbound spacesuits sit on the Dressing Table layer, **players wearing an Unbound spacesuit on Earth's surface still take poison/hunger**. This is actually lore-friendly (a vacuum suit doesn't filter wasteland spores without a respirator over it), but quest tooltips should clarify that **respirators and spacesuits stack in separate slots**.
   * **Open-Sky Oxygen Dome on Earth**: `toxic_air.js` checks `player.level.canSeeSky(...)`. If a player places an `unbound:oxygen_dome_mk1` outdoors on Earth, Unbound marks them as breathing pure dome air, **yet `toxic_air.js` still poisons them** (and NC radiation is unaffected by Unbound domes). Sealed rooms with solid roofs avoid this conflict entirely.
   * **Earth Air-Intake Exploit**: `unbound:oxygen_vent_mk1` has a "Taking Air" mode on breathable worlds (`Earth`, `Thalassia`) that pumps `3 O₂/tick` straight from the atmosphere into tanks—letting players fill lunar oxygen tanks on Earth without ever building a `bioreactor` or kelp farm. Consider gating `oxygen_vent_mk1` behind Moon titanium or documenting that Earth air must be scrubbed before compression.
4. **Power Scaling (`1 ⚡ = 1 FE`)**:
   * Unbound's native energy economy is tiny (`coal_generator_mk1` = `10 ⚡/tick`; `electric_furnace` = `2,000 ⚡/item`; `charged_battery` = `8,000 ⚡`), whereas NuclearCraft fission and Mekanism produce `1,000–100,000+ FE/tick`. Because Unbound accepts FE directly at `1:1`, late-game Earth/Moon power trivializes every Unbound machine unless you gate machine cores (`machine_core_mk2..4`) or increase energy consumption on `orbital_heart`, `spectral_lab`, and `cargo_node`.
5. **Cross-Dimension Logistics Terminology Error in [03-exodus.md](file:///g:/Second-Dawn/quests-work/chapters/03-exodus.md)**:
   * `03-exodus.md` currently claims `unbound:mail_station_mk1` is Unbound's cross-dimension logistics block. In `0.17.0`, **`mail_station_mk1..4` only works within the same dimension** over `mail_tube` pipes (max 4,096 blocks); **cross-dimension storage linking is handled by `unbound:cargo_node_mk1..4`** (requires `entangled_resonator`, `black_diamond`, `void_shard`, `machine_core_mk4`). Update `tranquility-base` quest text accordingly.
6. **Water Evaporation on Planets**:
   * Most Solar System worlds (`moon`, `mars`, `venus`, `mercury`, `ceres`, `io`, `pluto`) set `water_evaporates: true`. Warn players in Moon/Mars quests **not to pour water buckets** for infinite water loops; instead feed Ice/Water Buckets directly into `unbound:electrolyzer_mk1..4`, or electrolyze local `moon_regolith` / Mars rust sand / dry ice.
