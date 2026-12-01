# The Giants

Act III: Second Dawn · Act III · Chapter 8 (75-92 h): Jupiter, the deep-space rocket, and the ice and gas giants beyond.

Kind: progression. Entry: none (independent starts only; no automatic link from the previous chapter). Generated from `json/08-the-giants.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `jupiter-gear` | Antigravity | unbound:suit_antigrav ×1 | starward/orbital-station | — |
| `jupiter-landing` | The Storm Giant | visit unbound:jupiter | jupiter-gear | 300 XP |
| `leviathan` | Spot Leviathan | kill unbound:spot_leviathan | jupiter-landing | 1000 XP |
| `astrograph` | Astrograph **(independent start)** | unbound:astrograph ×1, unbound:observatory_plating ×9, unbound:telescope_pier ×1 | — | — |
| `giants-sighted` | The Outer Planets | checkmark | astrograph | — |
| `deep-parts` | Deep-Space Stack | unbound:fusion_engine ×5, unbound:helium_tank ×17, unbound:heat_shield ×5, unbound:habitat_module ×2, unbound:reactor_shielding ×2 | giants-sighted | — |
| `deep-space-rocket` | Deep-Space Rocket | unbound:deep_space_rocket ×1, unbound:helium_canister ×40 | deep-parts, leviathan | 1000 XP |
| `saturn` | The Ringed World | visit unbound:saturn | deep-space-rocket | — |
| `sovereign` | The Hexagon Sovereign | kill unbound:hexagon_sovereign | saturn | 1200 XP |
| `titan` | Titan | visit unbound:titan | saturn | — |
| `titan-resources` | Methane and Nitrogen | unbound:methane_crystal ×16, unbound:titan_ice ×16 | titan | — |
| `uranus` | The Tilted Giant | visit unbound:uranus | deep-space-rocket | — |
| `monarch` | The Cryo Monarch | kill unbound:cryo_monarch | uranus | 1200 XP |
| `neptune` | The Windy Giant | visit unbound:neptune | deep-space-rocket | — |
| `gale` | The Abyssal Gale | kill unbound:abyssal_gale | neptune | 1200 XP |
| `black-diamond` | Black Diamonds | unbound:black_diamond ×4 | neptune | — |
| `outer-charted` | The Outer Dark, Charted | checkmark | sovereign, titan-resources, monarch, gale, black-diamond | 1500 XP |
