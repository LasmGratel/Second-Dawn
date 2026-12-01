# Red Dust, Acid Clouds

Act II: The Inner Worlds · Act II · Chapter 5 (42-55 h): Mars and Venus, their guardians, and a fusion-driven heavy rocket.

Kind: progression. Entry: `mars-landing`. Generated from `json/05-red-dust.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `mars-landing` | Red Dust | visit unbound:mars | — | 200 XP |
| `mars-resources` | Salts and Dry Ice | unbound:perchlorate_salt ×16, unbound:dry_ice ×16 | mars-landing | — |
| `tyrant` | The Hematite Tyrant | kill unbound:hematite_tyrant | mars-landing | 600 XP |
| `acid-gear` | Acid-Proof | unbound:suit_coating ×1, unbound:acid_scrubber_mk1 ×1 | mars-landing | — |
| `venus-landing` | Under the Acid Clouds | visit unbound:venus | acid-gear | 200 XP |
| `venus-resources` | Venusian Minerals | unbound:sulfur ×16, unbound:raw_galena ×16, unbound:bismuth_crystal ×8, unbound:metal_frost ×4 | venus-landing | — |
| `matriarch` | The Acid Matriarch | kill unbound:acid_matriarch | venus-landing | 600 XP |
| `helium-3` | Helium-3 **(independent start)** | unbound:helium_canister ×28 | — | — |
| `cryo` | Helium Tanks | unbound:cryo_lining ×6, unbound:helium_tank ×4 | mars-resources | — |
| `fusion` | Fusion Engine | unbound:fusion_coil ×2, unbound:fusion_engine ×1 | venus-resources | — |
| `heavy-parts` | Heavy Lift | unbound:launch_pad ×16, unbound:booster ×16, unbound:rocket_hull ×2, unbound:heat_shield ×1 | mars-landing | — |
| `heavy-rocket` | Heavy Rocket | unbound:heavy_rocket ×1 | tyrant, matriarch, helium-3, cryo, fusion, heavy-parts | 800 XP |
