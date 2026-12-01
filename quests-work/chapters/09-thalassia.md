# Thalassia

Act III: Second Dawn · Act III · Chapter 9 (92-100 h): a radio signal from another star leads to a second Earth.

Kind: progression. Entry: `radio`. Generated from `json/09-thalassia.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `radio` | Radio Telescope | unbound:radio_receiver ×1, unbound:radio_mast ×3, unbound:radio_dish ×48 | — | — |
| `pontus` | Parallax on Pontus | checkmark | radio | — |
| `thalassia-landing` | Thalassia | visit unbound:thalassia | pontus | 1500 XP |
| `thalassians` | The Thalassians *(optional)* | checkmark | thalassia-landing | 300 XP |
| `crew` | Crew *(optional)* | unbound:crew_contract ×1 | thalassians | `/restoration bonus grant thalassian_crew` |
| `second-earth` | Living Samples | seconddawn:thalassian_biosample ×2 | thalassia-landing | 500 XP |
