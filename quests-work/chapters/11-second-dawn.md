# Second Dawn

Act III: Second Dawn · Act III · Chapter 11 (alongside 8-10, ends ~130 h): seed life, reclaim the land and bring Earth back.

Kind: progression. Entry: none (independent starts only; no automatic link from the previous chapter). Generated from `json/11-second-dawn.json`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `nitrogen-cell` | Titan Nitrogen Cell **(independent start)** | seconddawn:titan_nitrogen_cell ×1 | giants/titan-resources | — |
| `stage-3` | Biosphere Seeding | seconddawn:bio_seeder ×1 (consumed) | nitrogen-cell, thalassia/thalassia-landing | `/restoration reach 3`, 2000 XP |
| `polonium` | Polonium **(independent start)** | mekanism:pellet_polonium ×4 | — | — |
| `gaia-seeds` | Biome Reclamation | seconddawn:gaia_seed ×8 | stage-3, polonium | `/restoration reach 4`, 1500 XP |
| `first-meadow` | The First Meadow *(optional)* | checkmark | gaia-seeds | `/restoration bonus grant first_meadow` |
| `antimatter` | Antimatter | mekanism:pellet_antimatter ×4 | polonium | — |
| `exotic` | Exotic Matter **(independent start)** | qmd:cell_antihydrogen ×4 | — | — |
| `catalyst` | Gaia Catalyst | seconddawn:gaia_catalyst ×1 | gaia-seeds, antimatter, exotic | — |
| `stage-5` | Second Dawn | seconddawn:terraforming_core ×1 (consumed) | catalyst, threshold/star-seed | `/restoration reach 5`, 5000 XP |
