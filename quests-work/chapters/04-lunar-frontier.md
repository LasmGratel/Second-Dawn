# Lunar Frontier

Act II: The Inner Worlds · Act II · Chapter 4 (32-42 h): mine the Moon, beat its guardian and build the interplanetary rocket.

Kind: progression. Entry: `regolith`. Generated from `json/04-lunar-frontier.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `regolith` | Grey Harvest | unbound:moon_regolith ×64, unbound:raw_ilmenite ×16, unbound:selenite_shard ×8 | — | 100 XP |
| `titanium` | Lunar Titanium | unbound:titanium_ingot ×16 | regolith | — |
| `lunarians` | The Lunarians *(optional)* | checkmark | regolith | 100 XP |
| `colossus` | The Selenite Colossus | kill unbound:selenite_colossus | titanium | 500 XP |
| `reflector` | Reflector Telescope | unbound:reflector_telescope ×1 | titanium | — |
| `targets` | New Targets | checkmark | reflector | — |
| `navigation` | Navigation Crystal | unbound:navigation_crystal ×1 | regolith | — |
| `heat-shields` | Re-entry | unbound:heat_shield ×3, unbound:booster ×6, unbound:fuel_tank ×3 | titanium | — |
| `interplanetary` | Interplanetary Rocket | unbound:interplanetary_rocket ×1 | colossus, targets, navigation, heat-shields | 500 XP |
