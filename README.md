# Second Dawn (working title)

A NeoForge 1.21.1 wasteland-survival modpack in three acts. **Act I**: wake in Outpost-07 inside the Quarantine, a
4,096-block dead zone walled off by a world border. Scavenge the ruins, build a RadAway lifeline with NuclearCraft
Neohaul, Industrial Foregoing and IE, industrialize with Mekanism, and leave with **Unbound** to make the Moon your new
main base. **Act II**: Mars, Venus, Mercury, a starship and an orbital station; Earth gets its air and rain back.
**Act III**: the giants, Thalassia, the stars, Gaia Seeds, and the **Planetary Reformation Machine**: the Quarantine
falls, the dead zone turns back into the living world, and the normal modded overworld beyond the wall opens up.
Quests use FTB Quests.

Design: [docs/DESIGN.md](docs/DESIGN.md) · quest book design: [quests-work/design.md](quests-work/design.md)

## Layout
```
coremod/                      the `seconddawn` NeoForge mod: dead-zone worldgen, Quarantine border, reclamation
                                (see "The world" below; GameTests in src/main/java/.../gametest)
pack/                         packwiz root (everything that ships)
  kubejs/startup_scripts/       00_config.js (tunables, global.SD), restoration_state.js (stage helpers), act1.js, items.js
  kubejs/server_scripts/        act1/, hazards/, recipes/, restoration/, tags.js
  kubejs/data/                  biome modifiers (ores, feature removal), loot tables, scrap piles, intro cutscene, advancements,
                                structure/outpost_07.nbt (generated) + outpost_07.nbt.md (its spec)
  kubejs/assets/seconddawn/     lang + placeholder textures
  config/ftbquests/quests/      GENERATED quest book (do not hand-edit; see below)
quests-work/                  quest book source (ftb-quests skill workflow)
  design.md, chapters/*.md      design docs
  unbound_integration_guide.md  Unbound 0.17 reference: every Unbound quest step follows it
  json/book.json, json/*.json   authoring source of truth
  id-map.json                   stable FTB IDs (keep it, or player progress breaks)
tools/
  setup_pack.sh                 build the packwiz pack from the reference instance's mods folder (+ the coremod jar)
  check_quest_ids.py            check quest IDs against a KubeJS export
  chapter_tables.py             regenerate quests-work/chapters/*.md from the quest JSON
  make_outpost.py, nbt.py       generate the Outpost-07 structure template
  make_placeholder_textures.py
export/                       (not in git) `/kubejs export debug` output from the reference instance
```

## Build
```sh
(cd coremod && ./gradlew build)                      # the seconddawn coremod (JDK 21)
(cd coremod && ./gradlew runGameTestServer)          # its GameTests, headless
paru -S packwiz-bin                                  # once
./tools/setup_pack.sh ~/.local/share/PrismLauncher/instances/<instance>/minecraft/mods
cd pack && packwiz refresh                           # after any change in pack/
```
Test with [packwiz-installer](https://packwiz.infra.link/tutorials/installing/packwiz-installer/) in a NeoForge 1.21.1
instance, or with `packwiz curseforge export`. For a quick test, drop `coremod/build/libs/seconddawn-1.0.0.jar` into the
reference instance's `mods/` and copy `pack/kubejs` and `pack/config` over the instance's.

## The world
New worlds use the **normal** world type: the full modded overworld (Tectonic terrain, Terralith, Biomes O' Plenty,
Oh The Biomes We've Gone). The coremod turns a disc of radius 3,600 around (0, 0) into the dead zone:
- every biome in it is `nuclearcraftneohaul:nuclear_wasteland` (no structures, villages, trees or animals, since
  structure and spawn checks see the same biome);
- the surface is an ash crust (`wasteland_earth` over coarse dirt, gravel sea floors);
- seas and aquifers are **corium** instead of water;
- the terrain itself is the living world's terrain, so the land matches up when it's reclaimed.

The **Quarantine** is the overworld's world border, 4,096 blocks wide, centred on (0, 0). The dead zone reaches past
its corners by more than a render distance, so the living world is never visible from inside. Other dimensions have
no border (vanilla would copy it to them; the coremod unhooks that).

Reclamation (Gaia Seeds, the finale) gives each chunk the biome the living world has there, with its ground, water and
vegetation. The finale opens the border over ten minutes, makes new chunks generate alive (structures included), and
reclaims every dead chunk as it loads. Settings: `config/seconddawn-common.toml` (the KubeJS copy of the border radius
is `global.SD.world` in `startup_scripts/00_config.js`).

## Editing quests
Uses the `ftb-quests` skill (`.claude/skills/ftb-quests`; helper deps: `npm install` in its `ftbquests-helper/`).
1. Edit `quests-work/json/*.json` and keep `quests-work/design.md` in sync.
2. `python3 -I tools/check_quest_ids.py`: every objective ID must exist in `export/`.
3. Convert into a **new** directory (the preview path must be new too), validate, then copy into the pack:
   ```sh
   cd .claude/skills/ftb-quests
   node ftbquests-helper/convert.mjs ../../../quests-work/json/book.json --out ../../../quests-work/generated/run-N/ftbquests \
        --version 1.21.1 --preview ../../../quests-work/generated/run-N/layout-acts.svg
   node ftbquests-helper/validate.mjs ../../../quests-work/generated/run-N/ftbquests --version 1.21.1
   rm -rf ../../../pack/config/ftbquests/quests && cp -r ../../../quests-work/generated/run-N/ftbquests/quests ../../../pack/config/ftbquests/
   cp ../../../quests-work/generated/run-N/layout-acts.svg ../../../quests-work/layout-acts.svg
   ```
4. `python3 -I tools/chapter_tables.py` to refresh the chapter tables.
In game: `/ftbquests reload`. If the "Awakening in the Ash" quest ID ever changes, update
`global.SD.act1.intro.awakeningQuestId` in `startup_scripts/00_config.js` and restart the game (look it up in `id-map.json`).

## Admin and testing commands
Quest rewards in Acts II and III raise the restoration stage. The commands also work for testing.
| Command | Effect |
|---|---|
| `/restoration` | Show the current stage |
| `/restoration reach <n>` | Raise the stage to at least `n` (used by quest rewards) |
| `/restoration set <n>` | Force the stage (can lower it, for testing) |
| `/restoration bonus grant <key>` | +1 Gaia Seed radius, once per key |
| `/seconddawn status` | Dead-zone shape, border size, finale state, reclamation queue |
| `/seconddawn biome [pos]` | Current biome and the living world's biome at a position |
| `/seconddawn reclaim <pos> <radiusChunks>` | Queue reclamation of a disc of chunks (Gaia Seeds use this). Radius 0 = that chunk, now |
| `/seconddawn reform` | The finale's world effects (open border, living new chunks, reclaim on load). It can't be undone: test in a copy |
| `/seconddawn border close\|open` | Set the Quarantine border by hand (e.g. on a world made before the coremod) |

The finale itself is the Planetary Reformation Machine: place it on Earth under open sky and right-click it with an
empty hand at Restoration Stage 4 (`/restoration set 4` to test).
