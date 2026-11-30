# Create a Modpack Quest Book from Scratch

Use this workflow when the user wants to design an entire modpack quest book from the beginning. Establish its scope, then work through **Markdown design → one JSON file per chapter → conversion to the target SNBT version through ftbquests-helper**. A focused edit to existing quests does not require restarting this workflow.

## 1. Obtain the KubeJS Debug Export

First ask the user to run `/kubejs export debug` once in Minecraft for the target instance and provide the resulting directory. Its path must end with `local/kubejs/export` (accept Windows or Unix separators and an optional trailing separator). Check that the directory is readable and belongs to the target instance. If the user has already provided a usable export, use it directly. If the directory is missing or the suffix is wrong, ask for the export directory before choosing modded objectives.

Read the exported registries to confirm exact item, block, and other resource IDs. Use the exported advancement data or index when available, and `mods.json` to identify installed versions. A registered ID establishes that the resource exists. Establish its gameplay role and availability separately before making it a progression gate.

## 2. Establish Scope and Research Gameplay

Ask whether the user wants a **small, medium, or large** modpack, and briefly explain the differences. If the user has already chosen a size, use it.

| Size | Design requirements |
| --- | --- |
| Small | Keep the design concise and focused on one clear goal, with a fixed, understandable progression path. Chapters and quests should serve that goal; avoid unrelated branches that distract from the experience. |
| Medium | Provide a complete introduction to the pack. Design multiple quest lines that progress in stages, or independent objectives spanning several mods. The quest count may exceed 100, but add quests for their value rather than to meet a numerical quota. |
| Large | Provide a complete early-, mid-, and late-game experience, plus a collection-completion objective involving selected rare items, such as endgame completion items or rare finds from world exploration. |

Use the available context to establish the target directory, Minecraft and FTB Quests versions, installed mods and recipe changes, main gameplay goals, and language. Read reliable information directly from the workspace; ask only for missing details that affect the design and cannot be inferred. Record the user's chosen mods, gameplay direction, and end goal.

Use public mod pages, player guides, wikis, and gameplay documentation to understand what each mod adds. Do not download mod source repositories, decompile mod binaries, or inspect mod textures or other visual assets. Use the KubeJS registry export to confirm identifiers for deliberately designed quests. Never turn a registry dump, namespace listing, or name pattern directly into a quest list. For every chosen item, understand or make a reasoned inference about what it represents, how it fits the player's progression, and why obtaining it is a meaningful milestone. Record inferences in the design and use in-game recipe or guide checks where the exact acquisition path matters.

## 3. Include Introduction and Getting Started Pages at Every Size

**Every quest book must include at least one Introduction page and one Getting Started page.** List both explicitly in the chapter architecture, with distinct purposes:

- **Introduction:** Explain the pack's theme, main goals, how to use the quest book, and the overall progression, so players understand what they can look forward to.
- **Getting Started:** Begin from the player's actual starting conditions. Gradually introduce essential actions, early resources, and a first achievable goal, then connect these steps to later quest lines.

A mod list alone is not a complete introduction. Getting Started should not assume knowledge of mid- or late-game systems. Scale both pages' length and quest counts to the pack and its gameplay.

For a large modpack, also define:

- How the early game establishes survival and basic production, how the midgame develops systems and cooperation between mods, and how the late game leads to the final objectives.
- The specific collection checklist, the source of each item, and how completion of the entire checklist is detected. Collection completion refers to this defined list; it does not automatically require every item from every mod.
- How rare items connect to endgame crafting, exploration, or other gameplay. Verify item IDs, recipes, drops, and other acquisition methods for the target version. Mark unsupported information for verification instead of inventing drop rates. State whether collection checks consume items so players do not unknowingly lose their collection.

## 4. Create quests-work in the Target Directory

Use the user's specified target directory as the working root, and create or continue using `quests-work/` inside it. Store the quest-book design and intermediate files there. Do not place them in the skill directory or the ftbquests-helper project merely because those tools are located elsewhere.

The following organization is suggested; filenames may be adapted to the project:

```text
<user-target-directory>/
└── quests-work/
    ├── design.md           # Architecture, size, versions, goals, chapter relationships
    ├── chapters/
    │   └── <chapter>.md    # Quest design and player-facing text for each chapter
    ├── json/
    │   ├── book.json       # Version, locale, title, and ordered chapter filenames
    │   └── <chapter>.json  # One file per chapter, with its name and all its quests
    ├── id-map.json         # Converter-created persistent FTB ID assignments
    └── layout.svg          # Generated layout preview
```

Read and continue maintaining existing work files, preserving content unrelated to the current request. Record the working directory and final game-configuration output directory separately so design drafts do not become game configuration files.

## 5. Complete the Architecture and Quest Design in Markdown First

Write `.md` files first. Do not skip design and move directly to bulk JSON or SNBT generation. The Markdown stage should produce a complete, understandable design that can be reviewed:

- **Overall architecture:** Chosen size, theme and end goal, Introduction and Getting Started pages, chapter order, main quest lines, relationships between chapters, and stage milestones.
- **Chapter design:** Each chapter's name and purpose, the act (chapter group) it belongs to, its entry from the previous chapter and any independent starts (meaningful beginnings that need nothing earlier), all quests and their dependencies, and where the chapter leads next.
- **Individual quests:** What players do, why they do it, how completion is detected, required items or events and quantities, prerequisites, rewards, and necessary guidance. Distinguish informational quests, detection, and submission; make consumption behavior explicit.
- **Collection completion for large packs:** Include the checklist, acquisition hints, and final completion objective in the chapter and quest designs, rather than mentioning them only in the overview.

Let quests follow actual gameplay and explain important transitions. Avoid mechanically turning every recipe into a quest. Check that objectives are achievable with the installed mods, modified recipes, and available resources, and avoid dependency cycles or completion conditions that block normal progression.

Prefer non-consuming item detection for progression and collection milestones. Use verified advancements when the milestone is an action an inventory check cannot represent. Keep manual checkmarks rare in the main progression and reserve them primarily for stand-alone informational tips. For a finale or chapter handoff, choose an item or verified advancement that represents the accomplishment.

Use stable semantic keys for chapters and quests so references can be tracked. The converter maps these keys to final FTB hexadecimal IDs and preserves the assignments in `id-map.json`. Record unverified items, recipes, or detection capabilities in Markdown; do not pass them to conversion as established facts.

## 6. Develop the Markdown into One JSON File per Chapter

Once the Markdown architecture and quest content are complete, write the JSON against the implemented authoring schemas in the sibling `../ftbquests-helper/` project:

- [Book manifest schema](../../ftbquests-helper/schemas/authoring/book.schema.json): the title, target version, locale, and ordered chapter filenames, either flat (`chapters`) or grouped into acts (`groups`).
- [Chapter schema](../../ftbquests-helper/schemas/authoring/chapter.schema.json): one chapter's semantic key, name, kind, description, and all quests.

These schemas are distinct from the helper's native SNBT schemas. Unknown fields are rejected. Keep the Markdown and JSON synchronized; preserve text, quantities, dependencies, rewards, and item-consumption behavior.

Create `quests-work/json/book.json`, for example:

```json
{
  "title": "My Modpack",
  "minecraftVersion": "1.21.1",
  "locale": "en_us",
  "chapters": [
    "01-introduction.json",
    "02-getting-started.json",
    "03-finale.json",
    "04-collection.json",
    "05-tips.json"
  ]
}
```

For a book told in **acts**, group the chapters instead. Each group becomes an FTB Quests chapter group in the quest book's sidebar. Use `groups` *instead of* `chapters`:

```json
{
  "title": "My Modpack",
  "minecraftVersion": "1.21.1",
  "locale": "en_us",
  "groups": [
    { "key": "act-1", "title": "Act I: Escape", "chapters": ["01-shelter.json", "02-lifeline.json"] },
    { "key": "act-2", "title": "Act II: Expansion", "chapters": ["03-moon.json", "04-tips.json"] }
  ]
}
```

Group keys follow the same pattern as chapter keys and receive stable IDs (`group:<key>` in `id-map.json`). A flat `chapters` manifest gets one implicit group titled with the book title. Progression bridges continue across group boundaries in manifest order, so Act II's entry follows Act I's finale.

`description` is optional on the book, chapter, and quest, and may be a string or an array of strings. Chapter paths must be relative to the manifest and stay inside its directory, including after resolving symbolic links. Manifest order determines chapter order and the automatic connections between progression chapters.

A chapter file has this content-only form:

```json
{
  "key": "getting-started",
  "name": "Getting Started",
  "description": "Build the tools for your first expedition.",
  "kind": "progression",
  "quests": [
    {
      "key": "gather-logs",
      "title": "Gather oak logs",
      "description": "Find an oak tree and gather four logs. You keep the items.",
      "objectives": [
        { "type": "item", "item": "minecraft:oak_log", "count": 4, "consume": false }
      ],
      "rewards": [{ "type": "xp", "amount": 10 }],
      "optional": false
    },
    {
      "key": "crafting-table",
      "title": "Make a crafting table",
      "dependencies": ["gather-logs"],
      "objectives": [
        { "type": "item", "item": "minecraft:crafting_table", "count": 1, "consume": false }
      ]
    }
  ]
}
```

Use chapter and quest `key` values matching `^[a-z][a-z0-9_-]*$`, with at most 64 characters. Chapter keys must be unique in the book; quest keys must be unique within their chapter. A dependency such as `gather-logs` refers to the current chapter; `getting-started/crafting-table` is a fully qualified reference. Keys express authorship and relationships; do not put FTB IDs, `x`, `y`, icon settings, or other presentation fields in this JSON.

Supported objective and reward forms are:

| Content | JSON form |
| --- | --- |
| Manual acknowledgement | `{ "type": "checkmark" }` |
| Item detection or submission | `{ "type": "item", "item": "minecraft:oak_log", "count": 4, "consume": false }` |
| Advancement | `{ "type": "advancement", "advancement": "minecraft:story/mine_diamond" }` |
| Entity kills | `{ "type": "kill", "entity": "minecraft:zombie", "count": 5 }` |
| Dimension visit | `{ "type": "dimension", "dimension": "minecraft:the_nether" }` |
| Item reward | `{ "type": "item", "item": "minecraft:bread", "count": 3 }` |
| Experience reward | `{ "type": "xp", "amount": 10 }` |
| Experience-level reward | `{ "type": "xp_levels", "amount": 1 }` |
| Command reward | `{ "type": "command", "command": "say Quest complete", "permissionLevel": 2 }` |

Counts and reward amounts are positive safe integers. Item `consume` defaults to `false`; write it explicitly to document the gameplay intent. Command `permissionLevel` accepts 0–4 and defaults to 2. Every quest needs at least one objective; rewards are optional. If a needed mechanic is unsupported, resolve it before conversion rather than adding arbitrary native fields or substituting an unrelated objective.

### Model the quest book as a DAG

Choose each chapter's `kind` based on its function:

| Kind | Graph rules | Generated layout |
| --- | --- | --- |
| `progression` | At least two quests. At most one **entry**, which must be required: the quest that continues from the previous progression chapter. Any other root quest must be marked `"start": true` as an **independent start**. The entry and the starts together reach every quest. The subgraph of required quests has exactly one exit, and every required quest leads to it. Optional branches may end independently. | Left-to-right Sugiyama layers; independent starts share the first column with the entry |
| `collection` | Longest local dependency path is one or two edges. No isolated quests; for example, several item checks feed a collection-completion quest. | Grid with separate row bands for dependency ranks |
| `tips` | All quests are isolated: no incoming or outgoing dependencies, including cross-chapter references. | Grid |

The converter rejects missing references, self-dependencies, cycles, and duplicate normalized dependencies. Cross-chapter dependencies may connect progression chapters only. A required progression quest cannot depend on an optional quest. `optional` defaults to `false` in progression chapters and `true` in collection and tips chapters; set it explicitly when the design calls for a different value.

Native FTB Quests excludes optional quests from chapter completion progress. An all-optional collection chapter can therefore display 100% before the challenge is completed. Keep individual collection checks optional when appropriate, but set the final aggregate quest to `optional: false` to track completion of that page. The required flag tracks the collection page; collection chapters remain independent of the main progression and do not gate its finale.

#### Entries and independent starts

A chapter rarely has only one sensible beginning. An entry continues the story from the previous chapter. An **independent start** is a meaningful beginning *inside* this chapter: a parallel track the player can pick up at any time because it needs nothing from earlier chapters. For example, digging radioactive soil or salvaging a potato from loot can begin as soon as the player finds them.

- With exactly one unmarked root, that root is the entry. Mark every other root `"start": true`.
- To name the entry explicitly, set the chapter's `"entry": "<quest-key>"`. Every other root must then be a start.
- A chapter may consist only of independent starts (no entry). It then receives no bridge from the previous chapter, but the next chapter still continues from its exit.
- A start has no dependencies inside its own chapter. It may still have an explicit cross-chapter dependency when the design really needs one.
- Don't mark a quest as a start just to silence the validator. A root that should wait for earlier content needs a dependency.

The converter automatically connects the required exit of each progression chapter to the required entry of the next progression chapter in manifest order, skipping collection and tips chapters. Independent starts never receive this bridge. Optional leaves do not become chapter bridges or block the next chapter. The last progression chapter's required exit is the pack's final goal and receives no automatic successor. Avoid adding backward cross-chapter dependencies that would create a cycle. Keep collections and tips separate from progression gates.

Any two chapters may share **at most one quest**, used to continue progression. Count each chapter's own quests and the targets of its quest links as a set of quest identities; matching titles or different link-marker IDs do not create distinct quests. Authoring validation checks these chapter sets after automatic bridges are added, including pairs without a direct dependency edge. The converter places incoming links only: the next chapter displays the previous chapter's required exit, so that exit is the single shared quest. Do not also mirror the next chapter's entry into the previous chapter or add links that create a second shared quest.

## 7. Convert and Validate with ftbquests-helper

The implemented converter supports **Minecraft 1.21.1**. The read-only native SNBT validator supports **1.20.1 and 1.21.1**; support for validating 1.20.1 does not imply conversion to that version.

Install the helper's dependencies with `npm ci` inside `../ftbquests-helper/`. From the skill directory, run the converter with an explicit new or empty output directory:

```powershell
node ../ftbquests-helper/convert.mjs "<target>/quests-work/json/book.json" --out "<target>/generated/ftbquests" --version 1.21.1 --preview "<target>/quests-work/layout.svg"
node ../ftbquests-helper/validate.mjs "<target>/generated/ftbquests" --version 1.21.1
```

Replace `<target>` with the user's working directory. The preview path must also be new. For another iteration, choose a new output directory and preview filename while retaining the ID map. Do not direct generation into an existing game configuration directory: the converter refuses nonempty destinations.

Conversion validates the authoring JSON and DAG, calls `ftbq.mjs ids` to allocate unique FTB object IDs in the supported range `0000000000000002`–`7FFFFFFFFFFFFFFF`, computes coordinates, writes native SNBT and localization, and round-trips generated files through `snbt-js` and the 1.21.1 schema. IDs 0 and 1 are reserved; saved maps containing reserved, out-of-range, or duplicate IDs are rejected. Output includes `quests/data.snbt`, `quests/chapter_groups.snbt`, `quests/chapters/<ID>.snbt`, and `quests/lang/<locale>.snbt`. Incoming cross-chapter dependencies receive quest-link markers in the receiving chapter.

Directory validation compares the own-quest IDs and linked-quest target IDs of all successfully parsed, schema-valid chapters in the selected input. A pair sharing two or more quests produces a semantic validation error on both chapters, naming the pair and shared quest IDs. Repeated links to one target count once. A single-document schema check cannot enforce this limit across chapters.

The ID map defaults to `../id-map.json` relative to `book.json`, which is `quests-work/id-map.json` in this workflow. Keep it across runs to retain IDs for existing semantic keys. `--ids <path>` selects another map outside the generated output directory. Task and reward mappings use their array indexes, so keep existing entries in order when preserving their identities matters.

Layout configuration lives in the helper's `config/layouts.mjs`. To customize placement, supply `--layout-config "<target>/quests-work/layout-config.mjs"`; the module exports a default object with per-kind overrides, for example:

```javascript
export default {
  progression: { rankSpacing: 3, nodeSpacing: 2.5, sweeps: 8 },
  collection: { ranked: true, columns: 4, columnSpacing: 3, rowSpacing: 2.5 },
  tips: { ranked: false, columns: 3, columnSpacing: 3, rowSpacing: 2.5 }
};
```

Keep layout configuration out of authored quest JSON. Inspect the generated SVG for progression direction, branch readability, grid spacing, labels, and cross-chapter links. Compare generated chapter and quest counts with the design. Native schema validation and previews do not establish that items, recipes, advancements, or other completion conditions work in the installed pack; verify those in-game before claiming runtime completion.

The helper's [Minecraft 1.21.1 example](../../ftbquests-helper/examples/simple-1.21.1/README.md) demonstrates the complete Markdown → chapter JSON → native SNBT workflow with Introduction, Getting Started, branching progression, a collection, and isolated tips.

For version checks and conversion review, read [SNBT format](snbt-format.md), [Tasks and rewards](tasks-and-rewards.md), and [Styling](styling.md) as needed. Check their examples against the target version, especially legacy item NBT, newer item components, and where quest text is stored.
