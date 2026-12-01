# The Last Shelter

Act I: Escape the Wasteland & Settle the Sea of Tranquility · Act I · Chapter 1 (0-3 h): seal Outpost-07, restore power and scrub the air.

Kind: progression. Entry: `awakening`. Generated from `json/01-the-last-shelter.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `awakening` | Awakening in the Ash | checkmark | — | seconddawn:salvage_crowbar ×1, seconddawn:canned_rations ×4, nuclearcraftneohaul:radaway ×2 |
| `scavenging` | Scavenging the Old World | seconddawn:scrap_metal ×16, seconddawn:rusted_circuitry ×8, immersiveengineering:plate_lead ×8 | awakening | nuclearcraftneohaul:geiger_counter ×1, mekanism:hazmat_mask ×1 |
| `hammer` | Engineer's Hammer *(optional)* | immersiveengineering:hammer ×1 | awakening | immersiveengineering:manual ×1 |
| `quarantine` | The Quarantine *(optional)* | checkmark | awakening | — |
| `sealing` | Sealing the Breach | immersiveengineering:concrete_leaded ×16, minecraft:iron_door ×1 | scavenging | immersiveengineering:lantern ×8, immersiveengineering:crate ×2 |
| `spark` | First Spark of Power | mekanismgenerators:heat_generator ×1, immersiveengineering:capacitor_lv ×1 | scavenging | immersiveengineering:wirecoil_copper ×8, immersiveengineering:connector_lv ×4 |
| `breathable-air` | Breathable Air | nuclearcraftneohaul:radiation_scrubber ×1 | sealing, spark | minecraft:red_bed ×1, seconddawn:dormant_kelp_sample ×1, 100 XP |
