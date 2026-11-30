# Second Dawn (working title)

A NeoForge 1.21.1 wasteland-survival modpack in three acts. **Act I**: wake in Outpost-07 on a dead Earth, scavenge
the ruins, build a RadAway lifeline with NuclearCraft Neohaul, Industrial Foregoing and IE, industrialize with Mekanism,
and leave with **Unbound** to make the Moon your new main base. **Act II**: Mars, Venus, Mercury, a starship and an
orbital station; Earth gets its air and rain back. **Act III**: the giants, Thalassia, the stars, and Earth reborn.
Quests use FTB Quests.

Design: [docs/DESIGN.md](docs/DESIGN.md) · quest book design: [quests-work/design.md](quests-work/design.md)

## Layout
```
pack/                         packwiz root (everything that ships)
  kubejs/startup_scripts/       00_config.js (tunables, global.SD), restoration_state.js (stage helpers), act1.js, items.js
  kubejs/server_scripts/        act1/, hazards/, recipes/, restoration/, tags.js
  kubejs/data/                  world preset, biome modifiers (ores, feature removal), loot tables, scrap piles, intro cutscene,
                                structure/outpost_07.nbt.md (build spec for the spawn shelter)
  kubejs/assets/seconddawn/     lang + placeholder textures
  config/ftbquests/quests/      GENERATED quest book (do not hand-edit; see below)
quests-work/                  quest book source (ftb-quests skill workflow)
  design.md, chapters/*.md      design docs
  unbound_integration_guide.md  Unbound 0.17 reference: every Unbound quest step follows it
  json/book.json, json/*.json   authoring source of truth
  id-map.json                   stable FTB IDs (keep it, or player progress breaks)
tools/
  setup_pack.sh                 build the packwiz pack from the reference instance's mods folder
  check_quest_ids.py            check quest IDs against a KubeJS export
  make_placeholder_textures.py
export/                       (not in git) `/kubejs export debug` output from the reference instance
```

## Build
```sh
paru -S packwiz-bin                                  # once
./tools/setup_pack.sh ~/.local/share/PrismLauncher/instances/<instance>/minecraft/mods
cd pack && packwiz refresh                           # after any change in pack/
```
Test with [packwiz-installer](https://packwiz.infra.link/tutorials/installing/packwiz-installer/) in a NeoForge 1.21.1
instance, or with `packwiz curseforge export`. New worlds default to the wasteland: NuclearCraft's wasteland terrain,
a corium sea, ores, and no structures or other features.

## Editing quests
Uses the `ftb-quests` skill (`.claude/skills/ftb-quests`; helper deps: `npm install` in its `ftbquests-helper/`).
1. Edit `quests-work/json/*.json` and keep `quests-work/design.md` in sync.
2. `python3 -I tools/check_quest_ids.py`: every objective ID must exist in `export/`.
3. Convert into a **new** directory, validate, then copy into the pack:
   ```sh
   cd .claude/skills/ftb-quests
   node ftbquests-helper/convert.mjs ../../../quests-work/json/book.json --out ../../../quests-work/generated/run-N/ftbquests \
        --version 1.21.1 --preview ../../../quests-work/layout-acts.svg
   node ftbquests-helper/validate.mjs ../../../quests-work/generated/run-N/ftbquests --version 1.21.1
   rm -rf ../../../pack/config/ftbquests/quests && cp -r ../../../quests-work/generated/run-N/ftbquests/quests ../../../pack/config/ftbquests/
   ```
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
