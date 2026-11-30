---
name: ftb-quests
description: >-
  Create and edit FTB Quests quest books for Minecraft modpacks: chapter SNBT,
  localization, tasks, rewards, dependency progression, KubeJS custom rewards,
  and themes. Use for files under config/ftbquests/, versioned SNBT/schema
  validation, content-only JSON conversion, automatic DAG layout, and reviewing
  quest layouts with Node.js helpers.
---

# FTB Quests

Author quest content and review its layout using the pack's existing conventions. The examples and references target Minecraft 1.21+ component-based items; inspect the installed FTB Quests and integration versions before applying them to another version.

For a complete quest book designed from scratch, start with the target instance's `/kubejs export debug` output in a directory ending in `local/kubejs/export`. Research gameplay before designing item milestones, then write Markdown under `quests-work/`, author one JSON file per chapter, and convert to native SNBT. Follow the [from-scratch workflow](references/from-scratch-quest-book.md).

## Start with the pack

Locate the actual quest directory and inspect a nearby chapter, its localization, and relevant defaults before editing:

```text
config/ftbquests/quests/
├── data.snbt                 # Global defaults and progression settings
├── chapter_groups.snbt       # Chapter groups
├── chapters/<chapter>.snbt   # Each chapter contains its quests
└── lang/<locale>.snbt        # Chapter, quest, and task text
```

Preserve existing IDs, filenames, grouping, text, and coordinates outside the requested change. Keep a chapter's `filename` field consistent with its file basename. Check dependencies against the whole quest book, since they may reference another chapter.

Read only the references needed for the task:

| Task | Reference |
| --- | --- |
| Design an entire modpack quest book from scratch | [From-scratch quest-book workflow](references/from-scratch-quest-book.md) |
| SNBT syntax, item components, IDs, or localization | [SNBT format](references/snbt-format.md) |
| Task/reward fields, reward-table behavior, or KubeJS events | [Tasks and rewards](references/tasks-and-rewards.md) |
| Theme properties, tag filters, icons, or custom shapes | [Styling](references/styling.md) |
| JSON conversion, automatic layout, or structural validation | [Helper setup and scope](../ftbquests-helper/README.md) |
| Running the bundled helpers in a new environment | [Script setup](README.md#script-setup) |

## Authoring invariants

- Generate new object IDs as 16-character uppercase hexadecimal strings, and check for collisions across all object types. For 1.21.1, use `0000000000000002`–`7FFFFFFFFFFFFFFF`: 0 and 1 are reserved, and Java's reference reader rejects unsigned values above the signed-long range. The converter filters the ID utility's random output to this range. Preserve IDs when editing existing objects.
- Use the pack's SNBT formatting: newline-separated fields and list entries, commas within inline objects, typed numbers such as `8L` and `0.0d`, and lowercase booleans. Do not rewrite SNBT as JSON.
- **Escape every literal `&` as `\&`.** FTB Library's text parser treats `&` as a formatting prefix (`&0`–`&9`, `&a`–`&f`, `&k`–`&o`, `&r`, `&z`, `&#RRGGBB`). Any other character after an unescaped `&`, including a space or the end of the string, replaces the whole line in-game with an error such as *"Invalid formatting! You must escape whitespace after & with \&!"*. So `"Rations & Fermentation"` must be stored as `Rations \& Fermentation`. In SNBT source the backslash itself is escaped: `"Rations \\& Fermentation"`. The parser also drops every other unescaped backslash. The converter escapes literal ampersands for you, and the validator reports unescaped ones.
- Put localized titles, subtitles, descriptions, and task labels in the requested `lang/*.snbt` files. Keys follow `chapter.<ID>.title`, `chapter_group.<ID>.title`, `quest.<ID>.title`, `quest.<ID>.quest_subtitle`, `quest.<ID>.quest_desc`, and `task.<ID>.title`.
- Model each **act** (or other large story arc) as an FTB Quests **chapter group**. Its chapters sit in `chapter_groups.snbt` order, and each chapter's `group` and `order_index` place it inside that group.
- A progression chapter may have **several meaningful starts**. One quest, the *entry*, continues from the previous chapter's finale. Other root quests can be *independent starts* with no dependencies, which the player can begin at any time because they don't need anything from an earlier chapter. Use them for parallel tracks that make sense on their own, not to hide missing dependencies.
- For 1.21+ items, use an item object such as `item: { count: 1, id: "minecraft:copper_ingot" }`. An item task's outer `count: 8L` is its required total; `consume_items` controls submission consumption.
- Reward types are plain strings such as `"item"`, `"command"`, and `"custom"`. A custom reward needs a matching `FTBQuestsEvents.customReward('<REWARD_ID>', event => { ... })` handler in `kubejs/server_scripts/`, with KubeJS and FTB XMod Compat installed.
- Theme files use `[filter]` sections and `key: value` lines in resource-pack `ftbquests/ftb_quests_theme.txt`. Read the styling reference before changing theme syntax or custom shapes.

### Minimal chapter and localization

Use the pack's existing chapter structure where available. This example shows one item quest with an XP reward; generate fresh IDs when using it for a new chapter.

`chapters/784A70C90F6F5A49.snbt`:

```snbt
{
	filename: "784A70C90F6F5A49"
	id: "784A70C90F6F5A49"
	order_index: 0
	quests: [
		{
			id: "7942A6A571A4C5EB"
			x: 0.0d
			y: 0.0d
			tasks: [
				{
					id: "58920EE9A298549B"
					type: "item"
					item: { count: 1, id: "minecraft:copper_ingot" }
					count: 8L
					consume_items: true
				}
			]
			rewards: [
				{
					id: "446F1F89BEB12116"
					type: "xp"
					xp: 500
				}
			]
		}
	]
}
```

Merge matching entries into the requested locale, for example `lang/zh_cn.snbt`:

```snbt
{
	chapter.784A70C90F6F5A49.title: "电力入门"
	quest.7942A6A571A4C5EB.title: "收集铜锭"
	quest.7942A6A571A4C5EB.quest_subtitle: "提交 8 个铜锭"
	quest.7942A6A571A4C5EB.quest_desc: ["准备基础材料，开始电力之旅。"]
}
```

Add `dependencies: ["<EXISTING_QUEST_ID>"]` to dependent quests. Inspect visibility and `dependency_requirement` settings when changing progression; a visual connection alone does not establish the intended unlock behavior.

### Progression and appearance

- Dependency requirement modes are `"all_completed"`, `"one_completed"`, `"all_started"`, and `"one_started"`.
- Visibility fields include `hide_dependency_lines`, `hide_dependent_lines`, `hide_until_deps_visible`, `invisible_until_completed`, `hide_details_until_startable`, and `hide_text_until_complete`. Inspect inherited chapter defaults before overriding individual quests.
- Other quest controls include `optional`, `can_repeat`, `progression_mode`, `sequential_tasks`, `disable_jei`, `ignore_reward_blocking`, `shape`, `size`, `icon_scale`, and `min_width`. Omit unrelated fields to retain defaults.
- Use `icon: { id: "minecraft:diamond" }` for an item icon. A custom PNG uses `icon: { components: { "ftbquests:icon": "mymod:textures/gui/icon.png" }, id: "ftbquests:custom_icon" }`.
- Chapter decorations belong in `images`, with entries like the following. The preview scripts do not reproduce these images:

```snbt
{
	image: "mymod:textures/gui/decoration.png"
	width: 3.0d
	height: 3.0d
	x: -7.0d
	y: 1.5d
	rotation: 0.0d
	order: -1
	hover: ["Tooltip text"]
	click: "https://example.com"
}
```

For loot crates on 1.20.5+, the item command is `/give @s ftbquests:lootcrate[ftbquests:loot_crate="table_id"]`. Recognized preset rarity names are `common`, `uncommon`, `rare`, `epic`, and `legendary`. Inspect existing reward tables and the installed version before creating table definitions.

Useful in-game commands include `/ftbquests editing_mode [true|false] [player]`, `/ftbquests open_book [quest_id]`, and `/ftbquests change_progress <player> <reset|complete> <quest_id>`. Use progress changes only when requested for testing or progression behavior.

## Choose a helper

Commands below run from the skill directory. Chapter arguments are file basenames without `.snbt`. **Configure the paths before running chapter or icon tools** as described below; changing the working directory alone does not configure the quest root.

| Helper | Invocation | Use |
| --- | --- | --- |
| Quest-book conversion | `node ../ftbquests-helper/convert.mjs <book.json> --out <new-or-empty-directory> --version 1.21.1 --preview <new-layout.svg>` | Validate author JSON and DAG, allocate IDs, place quests, and generate native SNBT |
| Quest validation | `node ../ftbquests-helper/validate.mjs <quests-directory> --version 1.21.1` | Parse SNBT and check the schema for Minecraft 1.20.1 or 1.21.1 |
| ID utilities | `node scripts/ftbq.mjs ids 3` | Print random IDs; check them against the pack |
| Table ID conversion | `node scripts/ftbq.mjs tolong FFFFFFFFFFFFFFFF` | Print signed 64-bit SNBT long (`-1L`) |
| Reverse conversion | `node scripts/ftbq.mjs tohex "-1L"` | Print uppercase hex (`FFFFFFFFFFFFFFFF`) |
| Layout check | `node scripts/layout-check.mjs <chapter> --pad 6` | Report node overlaps, nodes on unrelated edges, and edge crossings |
| SVG preview | `node scripts/render.mjs <chapter> preview.svg` | Review positions, shapes, sizes, labels, and in-chapter edges |
| Sprite preview | `node scripts/render-ftbq.mjs <chapter> preview.html` | Review a chapter using the bundled FTB Quests sprites |
| Interactive browser | `node scripts/quest-browser.mjs quest-browser.html` | Browse grouped chapters, pan/zoom, and inspect quest text |
| Icon extraction | `node scripts/icon.mjs create:wrench wrench.png 96` | Extract a representative texture and resize it to PNG |
| In-process icons | Import `resolveTexture(id)` from `scripts/iconlib.mjs` | Return raw PNG bytes or `null`; used by the browser |

Use `tolong`/`tohex` when a reward-table field expects a numeric long rather than a quoted hexadecimal ID. Preserve the target field's required type.

The sibling helper project has its own dependencies: run `npm ci` in `../ftbquests-helper/` before first use. Its converter targets Minecraft 1.21.1 and requires a new or empty output directory. The ID map defaults to `../id-map.json` relative to the manifest; retain it for stable IDs. Its validator accepts the quest root directly and reads every `.snbt` and language `.snbt_merged` file without modifying input, with separate schemas for Minecraft 1.20.1 and 1.21.1. Inspect parse/schema diagnostics before relying on a layout preview. See its README for extension handling, long precision, and checks that require separate game verification.

### Setup and limitations

The older helpers under `scripts/` were imported from a specific Linux/PrismLauncher instance. They contain source constants rather than root, locale, or instance CLI options. The sibling converter and validator accept explicit input and output paths and do not need these launcher-path adaptations:

- Chapter tools compute `ROOT` four directories above the script directory, then read `config/ftbquests/quests`. They always read `lang/en_us.snbt`; the browser also needs `chapter_groups.snbt`. Inspect `ROOT`/`QD` and the locale read for the target pack before execution. Do not invent `--root` or `--lang` flags.
- The scripts use URL `.pathname` for filesystem paths, which needs adaptation on Windows or paths containing spaces; use Node's `fileURLToPath(import.meta.url)` when adapting this code. Do not edit scripts or add an English locale merely to satisfy a preview unless that work is within the request.
- `icon.mjs` and `iconlib.mjs` point to `$HOME/.local/share/PrismLauncher/instances/SMP 2026/minecraft/mods`; `iconlib.mjs` also points to a Minecraft 1.21.1 client JAR. Adapt those paths to the actual asset sources.
- The browser and `iconlib.mjs` need `adm-zip`. Standalone `icon.mjs` needs JDK `jar` and ImageMagick `magick`; `render-ftbq.mjs` invokes it for optional icons. See the README for cache and scratch-directory behavior.
- Chapter parsing uses regular expressions and bracket scanning, including tab-sensitive fields and `d`-suffixed coordinates. Check parsed quest counts against the source; a zero-node or incomplete preview is not successful validation. Do not reformat unrelated content to fit these parsers.
- HTML output references local sprite files under `assets/ftbq` and icons under `/tmp/ftbq_icons`; it is not a portable, self-contained HTML export. Icons are representative flat textures, not full Minecraft model renders. Custom `icon` fields and resource-pack overrides are not fully reproduced.

If a helper is unsuitable in the current environment, perform the requested content work directly and report the verification limit. Do not treat missing local tooling as a reason to abandon the edit.

## Review layout and behavior

For content-only author JSON, use the sibling converter's automatic placement: left-to-right Sugiyama for progression, a grid with row bands by dependency rank for collections, and a plain grid for tips, with per-kind JavaScript configuration. For focused edits to existing SNBT, arrange `x`/`y` coordinates around progression and readable branches. Positive `y` goes downward. Use the older checker and previews when configured; adjust coordinates and review again as needed.

`layout-check.mjs` uses 76 pixels per coordinate unit, a circular radius of `24 * size`, and a default padding of 6 pixels. It returns 0 for no detected collisions, 1 for collisions, and 2 for a missing chapter argument. Read errors are failures, not clean layouts. Its geometry matches the SVG renderer; the HTML previews use a different scale.

The checker excludes dependencies outside the current chapter and does not validate labels, complete SNBT syntax, ID uniqueness, dependency cycles, task/reward correctness, theme fidelity, or in-game visibility. Review these separately where relevant. Keep intentional layout choices when they serve the requested design, and explain remaining crossings rather than changing progression to silence a warning.

Finish with the changed files and checks actually performed. When game verification is needed, use or recommend `/ftbquests reload`; reload changed server scripts with `/kubejs reload server-scripts`. Distinguish static checks and previews from confirmed in-game behavior.
