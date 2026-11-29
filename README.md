# Second Dawn (working title)

A NeoForge 1.21.1 wasteland-survival modpack. Escape a dead Earth with **Unbound** rockets, mine the main planets
(Moon → Mars → Venus → Europa/Titan → Thalassia), and restore Earth through five KubeJS-driven restoration stages.
Tech: NuclearCraft Neohaul, QMD: Decay, Mekanism, Immersive Engineering. Quests: FTB Quests.

Full design, mod list and the **Phase 0 verification checklist** are in [docs/DESIGN.md](docs/DESIGN.md).

## Layout
```
pack/                     packwiz root (everything that ships)
  kubejs/startup_scripts/   custom items + Gaia Seed block
  kubejs/server_scripts/    00_config.js (all tunables), restoration/, hazards/, recipes/, tags.js, discovery.js
  kubejs/client_scripts/    tooltips
  kubejs/assets/seconddawn/ lang + placeholder textures
  config/ftbquests/quests/  GENERATED, do not hand-edit (see below)
tools/
  mods.txt                  mod list (source + slug)
  setup_pack.sh             packwiz init + add all mods
  quests/*.yaml             quest source (edit these)
  gen_quests.py             YAML → FTB Quests SNBT
  make_placeholder_textures.py
```

## Build
```sh
paru -S packwiz-bin              # once
./tools/setup_pack.sh            # creates pack/pack.toml, adds mods, refreshes the index
python3 tools/gen_quests.py      # regenerate quests after editing tools/quests/*.yaml (needs PyYAML)
cd pack && packwiz refresh       # after any file change in pack/
```
Test in Prism Launcher: point a NeoForge 1.21.1 instance at the pack with
[packwiz-installer](https://packwiz.infra.link/tutorials/installing/packwiz-installer/), or run
`packwiz curseforge export` and import the zip.

**World type:** create the world with NuclearCraft Neohaul's wasteland world type. On a dedicated server, set
`level-type` in `server.properties` to its preset ID (find the ID in Phase 0).

## Admin and testing commands
| Command | Effect |
|---|---|
| `/restoration` | Show the current stage |
| `/restoration reach <n>` | Raise the stage to at least `n` (used by quest rewards) |
| `/restoration set <n>` | Force the stage (can lower it, for testing) |
| `/restoration bonus grant <key>` | +1 Gaia Seed radius, once per key |

## Quests workflow
Edit `tools/quests/*.yaml`, then run `gen_quests.py`. IDs are hashed from the quest keys, so progress survives regeneration.
If you edit quests in-game, the generator will overwrite those edits on the next run, so pick one workflow per change.
Placeholders like `{unbound_lunar_rocket}` resolve through `tools/quests/_ids.yaml`. Anything still `null` becomes a
checkmark task until verified. `python3 tools/gen_quests.py --check` lists what's still unresolved.
