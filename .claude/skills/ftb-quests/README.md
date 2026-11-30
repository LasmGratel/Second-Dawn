# ftb-quests

An agent skill for authoring [FTB Quests](https://www.curseforge.com/minecraft/mc-mods/ftb-quests) quest books, with Node.js helpers for IDs, layout checks, previews, and item textures.

The authoring references target Minecraft 1.21+ and component-based items. The older preview and icon scripts under `scripts/` were imported from a Linux/PrismLauncher setup and need path configuration before use in another pack.

## Capabilities

- **Quest content:** chapters, dependency progression, visibility, localized text, and SNBT item components.
- **Tasks and rewards:** templates for item submission, exploration, combat, XP, commands, and other supported types, plus reward-table behavior and loot-crate usage notes.
- **KubeJS integration:** custom rewards through `FTBQuestsEvents.customReward()`.
- **Appearance:** theme properties, tag filters, custom icons, and quest shapes.
- **ID utilities:** random 16-character uppercase hexadecimal IDs and signed 64-bit table-ID conversion.
- **Quest-book generation:** Markdown design, a content-only JSON manifest and chapter files, stable ID allocation, automatic DAG placement, and native Minecraft 1.21.1 SNBT output through the sibling `ftbquests-helper` project.
- **Structural validation:** read-only SNBT parsing with `snbt-js` and separate JSON Schemas for Minecraft 1.20.1 and 1.21.1.
- **Layout review:** collision reports, an SVG overview, a sprite-based HTML preview, and a chapter browser with pan, zoom, and quest details.
- **Item textures:** extraction from local mod assets, with vanilla and nested-JAR lookup in the browser's resolver.

The sibling converter automatically places progression chapters with a left-to-right Sugiyama layout, collections on a grid with row bands by dependency rank, and tips on a plain grid. The older preview helpers under `scripts/` inspect existing coordinates and leave quest files unchanged.

## Install

Install this repository's skill with the [Skills CLI](https://skills.sh/):

```bash
npx skills add LasmGratel/ftbquests-skill -g -y
```

Or with Bun:

```bash
bunx skills add LasmGratel/ftbquests-skill -g -y
```

The skill name is `ftb-quests`. Installation makes its instructions available to a compatible agent; it does not configure Minecraft paths or install the helpers' runtime dependencies.

## Use with an agent

Ask for an FTB Quests change, or invoke `$ftb-quests` explicitly. Provide the pack location and Minecraft/FTB Quests version when the agent cannot infer them from the workspace.

Example requests:

- "Create a chapter with five quests, a branching dependency tree, and Chinese localization."
- "Add a repeatable exchange quest that consumes eight copper ingots and rewards XP."
- "Add a KubeJS custom reward that gives emeralds based on the player's level."
- "Inspect this chapter for overlapping nodes and crossing dependency lines, then improve its layout."
- "Generate an SVG preview of this chapter and an interactive browser for the quest book."
- "Style quests tagged boss_quest with red accents and gold dependency lines."

## Script setup

The [converter and quest validator](../ftbquests-helper/README.md) are an independent Node.js package in the sibling `../ftbquests-helper/` directory. Install its dependencies with `npm ci` there, then run from this skill's directory:

```powershell
node ../ftbquests-helper/convert.mjs "<target>/quests-work/json/book.json" --out "<target>/generated/ftbquests" --version 1.21.1 --preview "<target>/quests-work/layout.svg"
node ../ftbquests-helper/validate.mjs "<quests-directory>" --version 1.21.1
```

The converter accepts a manifest and one author JSON file per chapter, with semantic keys, objectives, rewards, and dependencies but no coordinates or FTB IDs. It requires a new or empty output directory and a new preview filename. Keep the generated `quests-work/id-map.json` for stable IDs across iterations. The [from-scratch workflow](references/from-scratch-quest-book.md) describes the schemas, DAG rules, layout configuration, and complete authoring sequence. Conversion currently targets 1.21.1.

The validator takes an explicit input directory and requires no launcher-path edits. It checks chapter, task/reward, reward-table, settings, group, and localization structures without modifying the quest files. Select `--version 1.20.1` or `--version 1.21.1` to match the pack. See the helper README for JSON reporting and validation scope.

The remaining examples describe the older helpers under `scripts/`. Run them from this skill's directory. The ID utility works with Node.js alone. Chapter and icon tools need local quest files or game assets, and their current path assumptions must be adapted first. These older helpers have no package manifest.

### Runtime dependencies

| Tool | Requirements |
| --- | --- |
| `ftbq.mjs`, `layout-check.mjs`, `render.mjs` | Node.js with ES module and BigInt support; no npm packages |
| `quest-browser.mjs`, `iconlib.mjs` | Node.js and `adm-zip` resolvable from `scripts/iconlib.mjs` |
| `icon.mjs` | Node.js, JDK `jar`, and ImageMagick `magick` on `PATH` |
| `render-ftbq.mjs` | Node.js; icon extraction additionally uses `icon.mjs` and its requirements |

For the browser's ZIP dependency, one option is to run this in the skill directory:

```bash
npm install --no-save --package-lock=false adm-zip
```

### Configure local paths

The scripts have no `--root`, `--lang`, or `--instance` options. Configure the source constants and file reads for your environment:

| Location | Current assumption | What to configure |
| --- | --- | --- |
| `ROOT` / `QD` in `layout-check.mjs`, `render.mjs`, `render-ftbq.mjs`, `quest-browser.mjs` | Pack root is four directories above the script directory; quests are under `config/ftbquests/quests` | Point to the target pack's quest directory |
| Locale reads in those four scripts | `lang/en_us.snbt` | Point to an existing locale; there is no locale-selection flag |
| `INST` in `icon.mjs` | `$HOME/.local/share/PrismLauncher/instances/SMP 2026/minecraft/mods` | Use your instance's mod directory |
| `PL`, `INST`, `VANILLA` in `iconlib.mjs` | Same PrismLauncher instance plus its Minecraft 1.21.1 client JAR | Use your launcher, instance, and client-JAR paths |
| Temporary/cache paths in the icon and HTML tools | `/tmp/ftbq_icons`, `/tmp/ftbq_jaridx.json`, `/tmp/iconwork`; browser output defaults to `/tmp/quest_browser.html` | Use suitable writable paths on your OS |

Changing the shell's working directory does not change `ROOT`. The current scripts also turn `new URL(import.meta.url).pathname` directly into filesystem paths, which is unreliable on Windows and for paths containing spaces. When adapting them, use `fileURLToPath(import.meta.url)` from `node:url` before calling `path.dirname` and form asset URLs with `pathToFileURL`.

Chapter tools expect `chapters/<chapter>.snbt` and the configured locale file. The interactive browser also reads `chapter_groups.snbt`. Keep `assets/ftbq/` beside `scripts/` as shipped, or update the HTML tools' asset paths.

## Script reference

### IDs and reward-table conversion

These commands need no Minecraft instance or path setup:

```bash
node scripts/ftbq.mjs ids 3
node scripts/ftbq.mjs tolong FFFFFFFFFFFFFFFF
node scripts/ftbq.mjs tohex "-1L"
```

`ids [n]` prints one random ID per line, defaulting to one. Check generated IDs against existing objects; the script does not inspect the pack for duplicates.

`tolong` converts a hexadecimal ID to a signed 64-bit decimal with an SNBT `L` suffix; the example prints `-1L`. `tohex` converts back to a padded 16-character uppercase ID; the example prints `FFFFFFFFFFFFFFFF`. Use the representation required by the specific reward-table field.

### Layout checks and chapter previews

After configuring paths, supply the chapter's file basename without `.snbt`:

```bash
node scripts/layout-check.mjs 784A70C90F6F5A49 --pad 6
node scripts/render.mjs 784A70C90F6F5A49 chapter.svg
node scripts/render-ftbq.mjs 784A70C90F6F5A49 chapter.html
```

| Command | Output and behavior |
| --- | --- |
| `layout-check.mjs <chapter> [--pad <px>]` | Reports node-to-node overlaps, nodes on unrelated dependency edges, and crossings between edges without a shared endpoint. Padding defaults to 6 px. Exit codes: 0 = no detected collisions, 1 = collisions, 2 = missing chapter argument. File/read errors also fail. |
| `render.mjs <chapter> [out.svg]` | Writes a simple SVG with shapes, sizes, titles, and in-chapter dependency lines. Default output: `<chapter>.svg` in the working directory. |
| `render-ftbq.mjs <chapter> [out.html]` | Writes a Canvas preview using bundled FTB Quests sprites, dependency chevrons, and available item textures. Default output: `<chapter>.html` in the working directory. Icon extraction failures are skipped. |

The checker and SVG renderer use 76 px per coordinate unit and a base node radius of 24 px, multiplied by quest size. The HTML previews use 80 px and 26 px. The checker approximates nodes as circles; it does not check text overlap, theme rendering, dependency cycles, or game behavior. Cross-chapter dependency targets are skipped by the checker and previews.

A useful layout workflow is to adjust `x`/`y`, run the checker, inspect a preview, and repeat where needed. Positive `y` points downward. These tools leave quest files unchanged.

### Interactive quest browser

```bash
node scripts/quest-browser.mjs quest-browser.html
```

The browser provides a group/chapter sidebar, chapter ordering by `order_index`, scroll-to-zoom, drag-to-pan, hover titles, and a detail panel with the selected quest's title, subtitle, and description. Omitting the output argument writes `/tmp/quest_browser.html`.

Both HTML tools reference local `file://` sprite and icon paths. Open the output in a browser that permits those local resources and keep the referenced files available. The HTML is not a self-contained shareable export; copying it alone or serving it over HTTP will not make the local assets portable.

### Item textures

```bash
node scripts/icon.mjs create:wrench wrench.png 96
```

`icon.mjs <modid:item> <out.png> [sizePx]` follows item/block model references in mod JARs, selects a texture, crops the top animation frame, and scales it with nearest-neighbor sampling. Size defaults to 64 px. It uses the mod directory only, without the browser resolver's explicit vanilla-client or nested-JAR lookup.

`iconlib.mjs` is a library rather than a CLI. It exports `resolveTexture(id)`, returning raw PNG bytes or `null`. It uses `adm-zip` in-process to search the configured vanilla client JAR, mod JARs, and one level of `META-INF/jarjar/*.jar` entries; the browser crops/scales the resulting texture.

These are representative flat textures. Block items do not get Minecraft's 3D inventory rendering, and multi-layer items, custom quest `icon` fields, and resource-pack overrides are not fully reproduced. Chapter previews choose the first matching simple inline `item: { ... id: "..." }` object in a quest.

### Caches and parsing limits

- `quest-browser.mjs` and `render-ftbq.mjs` share `/tmp/ftbq_icons`. The browser's `_tried.json` also caches unsuccessful lookups. After changing asset sources, remove affected generated icons and stale lookup entries if you need to retry resolution.
- `icon.mjs` caches namespace-to-JAR lookups in `/tmp/ftbq_jaridx.json`. It clears and recreates `/tmp/iconwork` on every run; reserve that directory for the tool and avoid concurrent standalone icon runs.
- Chapter readers use regular expressions and bracket scanning rather than a general SNBT parser. They depend on tab indentation, fields such as `quests: [`, and `d`-suffixed coordinates. Valid SNBT with different formatting may be partially read or skipped. Check the reported quest count against the source.
- A successful preview or clean collision report does not validate SNBT syntax, unique IDs, task/reward definitions, hidden-quest behavior, or runtime progression. Confirm those separately; use `/ftbquests reload` for in-game verification and `/kubejs reload server-scripts` after changing reward handlers.

## Repository structure

```text
├── SKILL.md                     # Agent instructions and workflow
├── README.md                    # Installation and helper usage
├── references/
│   ├── from-scratch-quest-book.md # Markdown → author JSON → native SNBT workflow
│   ├── snbt-format.md            # SNBT, IDs, item components, localization
│   ├── tasks-and-rewards.md      # Task/reward templates and KubeJS
│   └── styling.md                # Themes, filters, and custom shapes
├── scripts/
│   ├── ftbq.mjs                  # Random IDs and signed-long conversions
│   ├── layout-check.mjs          # Collision reporting
│   ├── render.mjs                # SVG chapter preview
│   ├── render-ftbq.mjs           # Sprite-based HTML chapter preview
│   ├── quest-browser.mjs         # Interactive HTML quest-book browser
│   ├── icon.mjs                  # Standalone texture extraction
│   └── iconlib.mjs               # In-process ZIP-based texture resolver
├── assets/ftbq/                  # Background, dependency, and shape PNGs
└── evals/evals.json              # Authoring evaluation scenarios
```

The separate sibling project `../ftbquests-helper/` contains `convert.mjs`, `validate.mjs`, the authoring and versioned native schemas, DAG/layout configuration, and a complete example under `examples/simple-1.21.1/`.

## Compatibility

- Authoring guidance: FTB Quests for Minecraft 1.21+; check the installed mod version before using version-specific fields.
- Custom reward handlers: KubeJS and FTB XMod Compat.
- Agents: compatible with the [Skills](https://skills.sh/) ecosystem.
- Converter: Node.js 20+; Minecraft 1.21.1 author JSON and native output, explicit paths, persistent ID mappings, and configurable DAG placement.
- Structural validator: Node.js 20+; Minecraft 1.20.1 and 1.21.1 schemas, explicit input paths, and no launcher-specific configuration.
- Older preview/icon helpers: Node.js plus the dependencies above. Their paths are Linux-specific; Windows and other launcher layouts require adaptation. The icon library's default vanilla asset path targets 1.21.1 specifically.

## Credits

- [PartinG](https://github.com/ParticleG/ftb-quests) for creating the original skill.
- [izzy](https://git.is.horse/modpacks/smp-2026) for the rendering scripts.
- [Lasm Gratel](https://github.com/LasmGratel/ftbquests-skill) for layout and placement contributions.

## License

[MIT](LICENSE)
