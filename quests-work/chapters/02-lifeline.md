# Self-Sustaining Lifeline

Act I: Escape the Wasteland & Settle the Sea of Tranquility · Act I · Chapter 2 (3-14 h): RTG power, kelp iodine and potatoes, all feeding RadAway production.

Kind: progression. Entry: `darkness`. Generated from `json/02-lifeline.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `darkness` | Darkness Over Earth | checkmark | — | 50 XP |
| `harvest-poison` | Harvesting the Poison **(independent start)** | nuclearcraftneohaul:wasteland_earth ×64 | — | — |
| `isotopes` | Isotope Separation | nuclearcraftneohaul:rock_crusher ×1, nuclearcraftneohaul:separator ×1, nuclearcraftneohaul:uranium_dust ×16 | harvest-poison | — |
| `rtg` | Eternal Decay Power | nuclearcraftneohaul:rtg_uranium ×2 | isotopes | mekanism:basic_universal_cable ×16 |
| `waterworks` | Ruined Waterworks **(independent start)** | seconddawn:dormant_kelp_sample ×4 | — | — |
| `water` | Every Drop | industrialforegoing:water_condensator ×1 | darkness | — |
| `polymers` | Synthetic Polymers | industrialforegoing:fluid_extractor ×1, industrialforegoing:latex_processing_unit ×1, industrialforegoing:plastic ×16 | darkness | — |
| `revive-kelp` | Reviving the Samples | nuclearcraftneohaul:fluid_infuser ×1, minecraft:kelp ×32 | waterworks, water | — |
| `iodine` | Chemical Iodine Extraction | seconddawn:kelp_ash ×16, industrialforegoing:dissolution_chamber ×1, qmd:dust_iodine ×16 | revive-kelp, polymers | — |
| `greenhouse` | Underground Greenhouse **(independent start)** | minecraft:potato ×4 | — | — |
| `hydroponics` | Hydroponics | industrialforegoing:hydroponic_bed ×2 | greenhouse, polymers, water | — |
| `fermentation` | Staple Rations & Fermentation | minecraft:baked_potato ×64, immersiveengineering:ethanol_bucket ×4 | hydroponics | — |
| `radaway` | RadAway Mass Production | nuclearcraftneohaul:radaway ×32 | rtg, iodine, fermentation | nuclearcraftneohaul:rad_x ×4, 500 XP |
