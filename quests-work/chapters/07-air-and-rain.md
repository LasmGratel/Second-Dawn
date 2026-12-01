# Air and Rain

Act II: The Inner Worlds · Act II · Chapter 7 (alongside 4-6): the first two restoration projects give Earth back its air and its rain.

Kind: progression. Entry: none (independent starts only; no automatic link from the previous chapter). Generated from `json/07-air-and-rain.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `satellites` | Fallen Satellites **(independent start)** | ae2:sky_stone_block ×8, ae2:certus_quartz_crystal ×8 | lunar-frontier/regolith | — |
| `processors` | Salvaged Logic | ae2:inscriber ×1, ae2:engineering_processor ×2 | satellites | — |
| `filter-matrix` | Lunar Filter Matrix **(independent start)** | seconddawn:lunar_filter_matrix ×1 | lunar-frontier/regolith | — |
| `oxidizer` | Martian Oxidizer Core **(independent start)** | seconddawn:martian_oxidizer_core ×1 | red-dust/mars-resources | — |
| `stage-1` | Breathable Air | seconddawn:atmospheric_processor_array ×1 (consumed) | filter-matrix, oxidizer, processors | `/restoration reach 1`, 1000 XP |
| `neutralizer` | Acid Neutralizer | seconddawn:acid_neutralizer ×1 | stage-1 | — |
| `europa` | Europa **(independent start)** | visit unbound:europa | starward/space | 300 XP |
| `europa-core` | Europan Ice Core | unbound:europa_ice ×16, seconddawn:europan_ice_core ×1 | europa | — |
| `stage-2` | Rain | seconddawn:hydro_condenser ×1 (consumed) | stage-1, neutralizer, europa-core | `/restoration reach 2`, 2000 XP |
