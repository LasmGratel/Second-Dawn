# FTB Quests Helper

Write content-only chapter JSON, check its DAG, arrange quests automatically, and generate native **Minecraft 1.21.1** FTB Quests files. The separate read-only validator uses [`snbt-js`](https://www.npmjs.com/package/snbt-js) and [Ajv](https://ajv.js.org/) with versioned SNBT Schemas for **Minecraft 1.20.1 and 1.21.1**.

## Create a quest book

Requires Node.js 20 or newer. From this directory:

```powershell
npm ci
node convert.mjs examples/simple-1.21.1/quests-work/json/book.json --out .work/my-example/ftbquests --version 1.21.1 --preview .work/my-example.svg
node validate.mjs .work/my-example/ftbquests --version 1.21.1
```

The output directory must be new or empty. The converter refuses existing content; it does not merge into an installed pack. It validates author JSON, dependencies, layout, and generated SNBT in memory before emitting files. Conversion currently supports **1.21.1 only**; 1.20.1 has its own validation schema but no authoring converter.

The complete [simple example](examples/simple-1.21.1/README.md) contains Markdown design, five chapter JSON files, 19 quests, an SVG preview, and the final `config/ftbquests/quests/` files. It uses vanilla Minecraft objectives and Chinese text, with Introduction, Getting Started, a diamond-pickaxe finale, optional collections, and isolated tips. Copy its final `config/ftbquests` into a test instance to review it in-game.

### Content-only JSON contract

Design the book in Markdown first under your target's `quests-work/`, then write one JSON per chapter. [book.schema.json](schemas/authoring/book.schema.json) validates the manifest; [chapter.schema.json](schemas/authoring/chapter.schema.json) validates each chapter. Unknown fields, including `x`, `y`, and native `id`, are rejected.

`quests-work/json/book.json`:

```json
{
  "title": "My pack",
  "minecraftVersion": "1.21.1",
  "locale": "en_us",
  "chapters": ["introduction.json", "getting-started.json"]
}
```

Chapter filenames are relative to the manifest and must stay inside its directory, including after symlink resolution. Their array order sets chapter order and progression bridges. To split the book into acts, replace `chapters` with `groups: [{ "key": "act-1", "title": "Act I", "chapters": [...] }, ...]`. Each group becomes a native chapter group (ID key `group:<key>`), and chapter `order_index` counts within its group. A flat manifest keeps a single implicit group (`group:book`). The manifest's optional `description` is design metadata; player-facing introductions belong in chapter and quest descriptions.

`quests-work/json/introduction.json`:

```json
{
  "key": "introduction",
  "name": "Introduction",
  "description": "Learn how this pack works.",
  "kind": "progression",
  "quests": [
    {
      "key": "welcome",
      "title": "Welcome",
      "description": ["Read the book, then check this task."],
      "objectives": [{"type": "checkmark"}]
    },
    {
      "key": "ready",
      "title": "Ready to begin",
      "dependencies": ["welcome"],
      "objectives": [{"type": "checkmark"}],
      "rewards": [{"type": "xp", "amount": 10}],
      "optional": false
    }
  ]
}
```

The second chapter follows the same schema. `key` is a stable, lowercase semantic identifier, for example `getting-started` or `wooden-pickaxe`. Quest dependencies use a local quest key or `chapter-key/quest-key`. Descriptions accept a string or an array of strings. Every quest needs at least one objective; rewards and dependencies may be omitted. Resource IDs require an explicit namespace such as `minecraft:stone`.

| Objective | Content fields |
| --- | --- |
| `checkmark` | No additional fields |
| `item` | `item`, `count`, optional `consume` (defaults to `false`) |
| `advancement` | `advancement` |
| `kill` | `entity`, `count` |
| `dimension` | `dimension` |

| Reward | Content fields |
| --- | --- |
| `item` | `item`, `count` |
| `xp`, `xp_levels` | `amount` |
| `command` | `command`, optional `permissionLevel` (0–4, defaults to 2) |

Progression chapters accept a chapter-level `"entry": "<quest-key>"` and a quest-level `"start": true`; see the graph rules below.

Player-facing text (chapter names and descriptions, quest titles and descriptions, group titles) goes through FTB Library's formatter in-game. Keep `&` formatting codes such as `&e…&r`. The converter escapes every other `&` to `\&`, because an unescaped `&` before a space or another non-code character breaks the whole line. Write `\&` yourself to force a literal ampersand before a code letter (`R\&D`).

Command rewards are serialized as configured; the converter does not execute them. Add objective/reward types by updating both the authoring schema and the version-specific native mapping, with a conversion check.

### Graph rules and chapter connections

- **`progression`:** At least two quests and one required final goal. The *entry* (required) continues from the previous progression chapter; every other root must be marked `"start": true` as an *independent start* with no local dependencies. With several unmarked roots, name the entry in the chapter's `"entry"`. A chapter may be all independent starts and no entry. The entry and the starts together must reach every quest. Every required quest must lead to that final goal. Optional side branches may end separately. A required quest cannot depend on an optional quest. Required quests default to `optional: false`.
- **`collection`:** A DAG with longest path of **one or two edges** (root → final is depth 1). Every node must participate in an edge; dependencies stay within the chapter. Quests default to optional.
- **`tips`:** Isolated quests with no dependencies or incoming references. Quests default to optional.

Native FTB `optional` excludes a quest from chapter-completion progress; it does not remove its unlock dependencies. A chapter with only optional quests can display 100% immediately. Set a collection's aggregate goal to `optional: false` when it should track that page's completion, and leave it disconnected from the main progression. The example uses this pattern.

All references must resolve, keys must be unique, and cycles are rejected across the entire book. Explicit cross-chapter edges are allowed only between progression chapters. Before layout, the converter connects the required final goal of each progression chapter to the required entry of the next progression chapter in manifest order, skipping collections and tips, and across chapter groups. These are real unlock dependencies. Independent starts never receive one, and a chapter without an entry receives none. The final progression chapter has no automatically added successor.

Any two chapters may share **at most one quest**, used for continuation. Compare the quest identities visible in each chapter: its own quests plus the targets of its `quest_links`. Repeated links to the same quest count once; link marker IDs and matching titles do not establish quest identity. Authoring validation checks these sets after adding automatic chapter bridges, including intersections between chapters that have no direct dependency edge.

Native `quest_links` show incoming dependencies only: the next chapter displays the previous chapter's final quest, while the previous chapter keeps its own final quest. Their sole shared quest is that continuation target. A link has its own ID and points to the original quest; it does not duplicate the quest or replace the unlock dependency. Multiple links must not make a chapter pair share two or more quests.

### Layout configuration

[config/layouts.mjs](config/layouts.mjs) separates presentation from authored content:

- Progression uses left-to-right **Sugiyama**: longest-path ranks, dummy vertices for long edges, alternating barycentric sweeps to reduce crossings, then coordinate assignment.
- Collection and tip chapters use **grids**. Collections reserve separate row bands for dependency ranks; tips use an ordinary row-major grid.
- Cross-chapter links sit outside each chapter's quest bounds. SVG previews show positions, arrows, titles, optional quests, and links; they do not reproduce Minecraft textures or GUI behavior.

To customize spacing without adding fields to chapter JSON, create a module such as `my-layouts.mjs`:

```js
export default {
  progression: { rankSpacing: 4, nodeSpacing: 3, sweeps: 12 },
  collection: { columns: 3, columnSpacing: 3, rowSpacing: 3 },
  tips: { columns: 2, columnSpacing: 4 }
};
```

Pass `--layout-config my-layouts.mjs`. JavaScript consumers can call `layoutBook(graph, overrides)` or register an additional algorithm with `registerLayout(name, function)`, then select it using a kind's `algorithm` config. Sugiyama reduces crossings heuristically; arbitrary DAGs are not guaranteed to be planar.

### IDs, output, and regeneration

The converter invokes **`node lib/ftbq.mjs ids <count>`** for every new chapter, quest, task, reward, group, and visual quest-link ID, then filters the random results to `0000000000000002`–`7FFFFFFFFFFFFFFF`. The 1.21.1 loader parses references with Java's signed `Long.parseLong(hex, 16)`; IDs 0 and 1 are reserved. It checks collisions against the complete saved mapping and rejects incompatible maps. It saves stable semantic-key → hexadecimal mappings to `quests-work/id-map.json` by default (`../id-map.json` relative to `book.json`). Use `--ids <path>` to choose another location outside the native output directory.

Keep this map when revising a book: regenerate into a new or empty directory using the same map, then review the changes. Chapter and quest keys preserve their IDs; task and reward IDs use their array positions, so reordering those arrays changes their identity. Removed keys remain reserved in the mapping. Deleting the map creates new IDs, which can invalidate saved player progress.

Generated layout:

```text
<output>/                         # The ftbquests directory to install
└── quests/
    ├── data.snbt                 # Native migration version 13; selected fallback locale
    ├── chapter_groups.snbt
    ├── chapters/<chapter-id>.snbt
    └── lang/<locale>.snbt        # Chapter titles/subtitles and quest titles/descriptions
```

Coordinates are explicit SNBT doubles; item/kill objective totals are lossless long tags. Items use the component-era 1.21.1 stack format. Every generated file is serialized, parsed through `snbt-js`, and checked against the 1.21.1 SNBT schema before writing. DAG checks establish reference integrity for this generated book; the independent directory validator below checks file structure and the shared-quest limit for existing packs. Registry existence, modified recipes, completion timing, and actual GUI appearance still need review in the target instance.

Native mappings were checked against FTB Quests 2101.1.19 for Minecraft 1.21.1. Text supports Chinese, emoji, quotes, and normal escaped newlines/tabs. Unsupported C0 controls and lone UTF-16 surrogates are rejected because FTB's SNBT reader does not decode JSON's `\uXXXX` escapes.

`node convert.mjs --help` lists options. `npm run convert -- ...` invokes the same CLI. Conversion exits with 0 on success and 1 on input, configuration, or generation failure. `--preview <new-file.svg>` writes a standalone SVG alongside your design files.

## Run

Requires Node.js 20 or newer. From this directory:

```shell
npm ci
node validate.mjs "config/ftbquests/quests" --version 1.21.1
```

Or use `npm run validate -- "<directory>" --version 1.21.1`. Supply the outer `ftbquests` directory, its `quests` directory containing `data.snbt`, `chapters/`, etc., or one of the standard subdirectories: `chapters`, `reward_tables`, or `lang`. The outer directory and subdirectories are identified by their directory names. All discovered SNBT files are checked; reports use paths relative to the supplied input. No launcher path or English locale is hardcoded.

For Minecraft 1.20.1, including the complete configuration directory:

```powershell
node validate.mjs "E:\Games\Minecraft\instances\GregTech Leisure-增强版 2.9.2\minecraft\config\ftbquests" --version 1.20.1
```

The validator only enumerates and reads input files. It does not rewrite SNBT, repair files, create caches, or write reports in the input directory. Use shell redirection to save the JSON report somewhere else:

```shell
node validate.mjs "<quests-directory>" --version 1.21.1 --json > report.json
```

Exit codes:

| Code | Meaning |
| --- | --- |
| `0` | Every discovered SNBT file passed validation, including any explicitly noted optional empty locales |
| `1` | At least one file has a read, parse, classification, or schema error |
| `2` | Invalid CLI arguments, unsupported version, inaccessible/empty input directory, or setup failure |

Text output shows totals, optional empty-locale counts, and up to 50 issues. `--json` includes every result, with relative filenames, validation stages, JSON Pointer paths, schema diagnostics, and per-file compatibility notes. `--help` shows usage.

## What is checked

| Input path | Schema definition |
| --- | --- |
| `data.snbt` | Global quest-book settings |
| `chapter_groups.snbt` | Chapter group registry |
| `chapters/*.snbt` | Chapters, quests, tasks, rewards, images, and quest links |
| `reward_tables/*.snbt` | Reward tables, weighted entries, and loot-crate settings |
| `lang/**/*.snbt` | Localization strings and string lists |
| `lang/**/*.snbt_merged` | Language-splitter fragments, checked as localization |

Both SNBT extensions are included recursively. With an outer `ftbquests` input, the paths in this table have the `quests/` prefix. When the input is a standard subdirectory, they are interpreted relative to its parent quest book. Non-SNBT files are listed as ignored, and symbolic links are not followed. An SNBT file outside the supported layout fails explicitly instead of silently being skipped. Missing individual optional files are allowed; an entirely empty directory fails.

### Empty 1.20.1 language placeholders

FTB Quests 1.20.1 stores its text inline and its [quest-book loader](https://github.com/FTBTeam/FTB-Quests/blob/a74ee04bf80e7fba2c8475112a07ace4a4abd0a6/common/src/main/java/dev/ftb/mods/ftbquests/quest/BaseQuestFile.java) does not load `lang/`. As a compatibility rule, this validator treats blank language files for **1.20.1 only** as empty translation dictionaries. It reports their filenames in `emptyLanguageFiles` and adds an `empty_optional_locale` note to each file result. This is an explicit placeholder policy; empty source is not valid SNBT.

The rule applies only to empty or whitespace-only locale files, including a possible BOM. Nonempty locale files still undergo normal parsing and schema validation. Empty chapters, reward tables, settings, unknown files, and empty 1.21.1 locales continue to fail. No source files are filled in or rewritten.

The schema checks object structure, ID syntax, common field types, documented enums, and the payloads of known task/reward types. Mod-specific types and additional fields remain extensible; this is necessary for addon tasks and opaque item components.

After reading the directory, `validateDirectory` also compares every pair of successfully parsed, schema-valid chapters. A chapter's quest set contains its own quest IDs and its `quest_links[*].linked_quest` targets, deduplicated by quest identity. If a pair shares more than one quest, both chapter results fail with a `semantic` issue identifying the chapter pair and shared IDs. This check applies to the chapters included in the selected input directory; `validateDocument` alone cannot check a relationship between chapters.

Passing does not prove that an item, entity, advancement, reward table, or dependency exists in the installed pack. Complete cross-file reference resolution, dependency cycles, localization completeness, and gameplay behavior remain outside this directory validator.

### SNBT parsing and 64-bit values

FTB's SNBT files commonly omit commas. A token adapter handles optional separators, comments, `=` assignments, unquoted values, and numeric typed arrays, then delegates tag parsing to `snbt-js`. It preserves quoted text and checks NBT list element types. Malformed delimiters, real newlines inside quoted strings, and trailing input are rejected.

`snbt-js` stores numeric tags as JavaScript numbers. To avoid rounding table IDs and other long values, the adapter preserves explicit `L`/`l` tags as an internal JSON representation:

```text
table_id: -9223372036854775808L
    ↓
{ "table_id": { "$nbtLong": "-9223372036854775808" } }
```

The schema accepts that representation in long-capable fields. Parsing checks the signed 64-bit range; ordinary quoted numeric strings remain strings. The representation exists in memory only and is never written back to quest files. The source compound key `$nbtLong` is reserved and rejected to prevent ordinary compounds from impersonating numeric tags.

Explicit `f` values retain float32 precision; unsuffixed values outside int32 are promoted to doubles, following FTB's reader. Non-finite numbers (NaN, infinity, or floating overflow) fail because JSON Schema cannot represent them. Use explicit `L` tags when an integer must retain all 64 bits.

## Versioned schemas

```text
schemas/
├── 1.20.1/
│   └── ftbquests.schema.json
└── 1.21.1/
    └── ftbquests.schema.json
```

Each supported Minecraft target has its own JSON Schema, with definitions for the five document kinds. `--version` selects the target explicitly and defaults to `1.21.1`. Unknown versions fail; there is no fallback to another version's schema. `data.snbt`'s integer `version` is an internal FTB migration value and does not select the Minecraft schema.

The 1.20.1 schema handles legacy item strings and `id`/`Count`/`tag` compounds, inline quest-book text, chapter subtitle lists, and the earlier NBT-matching task fields. Chapter subtitles are lists; individual quest subtitles remain strings. To catch version mistakes, this schema rejects the known newer item keys `count`/`components` and item-task key `match_components`; use `Count`/`tag` and `match_nbt`/`weak_nbt_match` instead. Unknown addon fields and task types remain extensible in both versions.

To support another version, add its own schema directory, check its corresponding documentation/source, register it in `lib/validator.mjs`, and add regression fixtures for that version. Do not merely point the new version at the 1.21.1 schema.

The 1.20.1 schema follows the [FTB Quests 1.20.1 source](https://github.com/FTBTeam/FTB-Quests/tree/a74ee04bf80e7fba2c8475112a07ace4a4abd0a6/common/src/main/java/dev/ftb/mods/ftbquests/quest). The 1.21.1 schema follows the [official developer guide](https://docs.feed-the-beast.com/mod-docs/1.21.1/mods/suite/Quests/Developer/Quests/) and its corresponding [FTB Quests source](https://github.com/FTBTeam/FTB-Quests/tree/c4e3bac40eb303ac58ecef45642c639042fa3ab2/common/src/main/java/dev/ftb/mods/ftbquests/quest), including serialization defaults that the guide does not enumerate. SNBT compatibility is checked against the [FTB Library parser](https://github.com/FTBTeam/FTB-Library/blob/1.21.1/main/common/src/main/java/dev/ftb/mods/ftblibrary/snbt/SNBTParser.java).

## Tests

```powershell
npm test
```

Tests use synthetic fixtures in temporary directories and the self-authored example. They cover content-only schemas, reachable progression and optional branches, shallow collections, isolated tips, chapter bridges, chapter groups (acts), entries and independent starts, ampersand escaping, Sugiyama/grid placement, extensible layouts, native type mappings, signed-range unique IDs and regeneration, protected output, multilingual text, exact long values, SNBT parsing, version selection, and preservation of input contents. No existing modpack quest files are copied into this repository.
