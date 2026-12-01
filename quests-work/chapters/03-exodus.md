# Heavy Industry & Exodus

Act I: Escape the Wasteland & Settle the Sea of Tranquility · Act I · Chapter 3 (14-32 h): industrialize, split the atom, and move the main base to the Moon.

Kind: progression. Entry: `backbone`. Generated from `json/03-exodus.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `backbone` | Industrial Backbone | mekanism:enrichment_chamber ×1, mekanism:metallurgic_infuser ×1, mekanism:ingot_steel ×32 | — | — |
| `laser-drill` | Deep Core Extraction | industrialforegoing:ore_laser_base ×1, industrialforegoing:laser_drill ×1 | backbone | — |
| `fission` | Splitting the Atom | nuclearcraftneohaul:solid_fuel_fission_controller ×1, nuclearcraftneohaul:fission_fuel_cell ×1, nuclearcraftneohaul:leu_235_ox ×1 | backbone | — |
| `warning` | Warning from Above | seconddawn:signal_beacon ×1 (consumed) | fission | seconddawn:orbital_guidance_core ×1 |
| `star-journal` | The Star Journal **(independent start)** | unbound:star_journal ×1 | — | — |
| `optics` | Grinding Glass | unbound:optical_glass ×4, unbound:polished_lens ×2 | star-journal | — |
| `telescope` | Eyes on the Sky | unbound:refractor_telescope ×1 | optics | — |
| `moon-sighted` | First Light | checkmark | telescope | — |
| `propellant` | Propellant | unbound:refinery ×1, unbound:fuel_canister ×10 | backbone | — |
| `charging` | Charged Batteries | unbound:battery_mk1 ×1, unbound:charged_battery ×2 | backbone | — |
| `life-support` | Life Support | unbound:dressing_table ×1, unbound:spacesuit_helmet ×1, unbound:spacesuit_chestplate ×1, unbound:spacesuit_leggings ×1, unbound:spacesuit_boots ×1, unbound:bioreactor_mk1 ×1, unbound:oxygen_tank_mk1 ×1, unbound:suit_station_mk1 ×1, unbound:suit_cooler ×1, unbound:suit_heater ×1 | backbone | — |
| `pad` | Launch Pad | unbound:launch_pad ×9, unbound:module_landing_gear ×1, unbound:module_return_stage ×1 | backbone | — |
| `rocket-parts` | Rocket Parts | unbound:rocket_engine ×1, unbound:fuel_tank ×2, unbound:rocket_hull ×1, unbound:nose_cone ×1, unbound:rocket_fin ×4 | laser-drill | — |
| `ash-veil` | Piercing the Ash Veil | unbound:lunar_rocket ×1 | rocket-parts, pad, propellant, charging, life-support, warning, moon-sighted | 250 XP |
| `landing` | The Sea of Tranquility | visit unbound:moon | ash-veil | — |
| `tranquility-base` | Tranquility Base | unbound:oxygen_vent_mk1 ×1, unbound:airlock_door ×1, unbound:solar_panel_mk1 ×4, unbound:hydroponics ×2 | landing | 1000 XP |
