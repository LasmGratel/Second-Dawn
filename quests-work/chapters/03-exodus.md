# Heavy Industry & Exodus

Act I: Escape the Wasteland & Settle the Sea of Tranquility · Act I · Chapter 3 (14-32 h): industrialize, split the atom, and move the main base to orbit and the Moon.

Kind: progression. Entry: `backbone`. Generated from `json/03-exodus.json`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `backbone` | Industrial Backbone | mekanism:enrichment_chamber ×1, mekanism:metallurgic_infuser ×1, mekanism:ingot_steel ×32 | — | — |
| `laser-drill` | Deep Core Extraction | industrialforegoing:ore_laser_base ×1, industrialforegoing:laser_drill ×1 | backbone | — |
| `fission` | Splitting the Atom | nuclearcraftneohaul:solid_fuel_fission_controller ×1, nuclearcraftneohaul:fission_fuel_cell ×1, nuclearcraftneohaul:leu_235_ox ×1 | backbone | — |
| `warning` | Warning from Above | seconddawn:signal_beacon ×1 (consumed) | fission | seconddawn:orbital_guidance_core ×1 |
| `telescope` | Eyes on the Sky **(independent start)** | unbound:refractor_telescope ×1 | — | — |
| `propellant` | Propellant | unbound:refinery ×1, unbound:fuel_canister ×8 | telescope, fission | — |
| `charging` | Charging Station | unbound:charging_station ×1, unbound:battery_mk1 ×1 | telescope | — |
| `life-support` | Life Support | unbound:dressing_table ×1, unbound:spacesuit_helmet ×1, unbound:spacesuit_chestplate ×1, unbound:spacesuit_leggings ×1, unbound:spacesuit_boots ×1, unbound:oxygen_tank_mk1 ×1, unbound:suit_station_mk1 ×1, unbound:suit_cooler ×1, unbound:suit_heater ×1 | telescope | — |
| `pad` | Launch Pad | unbound:launch_pad ×1, unbound:module_return_stage ×1, unbound:module_landing_gear ×1 | telescope | — |
| `rocket-parts` | Rocket Parts | unbound:rocket_hull ×1, unbound:rocket_engine ×1, unbound:rocket_fin ×1 | laser-drill, telescope | — |
| `ash-veil` | Piercing the Ash Veil | unbound:lunar_rocket ×1 | rocket-parts, pad, propellant, charging, life-support, warning | 250 XP |
| `orbit` | Low Earth Orbit *(optional)* | unbound:station_core ×1 | ash-veil | — |
| `landing` | The Sea of Tranquility | enter unbound:moon | ash-veil | — |
| `tranquility-base` | Tranquility Base | unbound:oxygen_dome_mk1 ×1, unbound:solar_panel_mk1 ×4, unbound:mail_station_mk1 ×2 | landing | 1000 XP |
