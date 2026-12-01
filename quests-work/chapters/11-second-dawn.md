# Second Dawn

Act III: Second Dawn · Act III · Chapter 11 (alongside 8-10, ends ~130 h): seed life, reclaim the land, build the Planetary Reformation Machine and bring Earth back.

Kind: progression. Entry: none (independent starts only; no automatic link from the previous chapter). Generated from `json/11-second-dawn.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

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
| `terraforming-core` | Terraforming Core | seconddawn:terraforming_core ×1 | catalyst, threshold/star-seed | — |
| `reformation-machine` | Planetary Reformation Machine | seconddawn:planetary_reformation_machine ×1 | terraforming-core | — |
| `stage-5` | Second Dawn | advancement seconddawn:second_dawn | reformation-machine | 5000 XP |
| `beyond-the-wall` | Beyond the Wall *(optional)* | advancement seconddawn:beyond_the_wall | stage-5 | 1000 XP |
