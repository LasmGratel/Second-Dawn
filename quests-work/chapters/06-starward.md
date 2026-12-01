# Starward

Act II: The Inner Worlds · Act II · Chapter 6 (55-68 h): Mercury's twilight, your first starship, the asteroid belt and an orbital station.

Kind: progression. Entry: `mercury-landing`. Generated from `json/06-starward.json` by `tools/chapter_tables.py`; edit the JSON, not this file.

| Key | Quest | Objectives | Depends on | Rewards |
|---|---|---|---|---|
| `mercury-landing` | Twilight World | visit unbound:mercury | — | 300 XP |
| `iridium` | Iridium | unbound:iridium_ingot ×8 | mercury-landing | — |
| `warden` | The Terminator Warden | kill unbound:terminator_warden | mercury-landing | 800 XP |
| `shipyard` | Shipyard | unbound:shipyard_console ×1, unbound:shipyard_slip ×45, unbound:shipyard_crane ×8 | warden | — |
| `starship` | The Swift | unbound:ship_frame ×2, unbound:ship_drive ×2, unbound:ship_cockpit ×1, unbound:ship_core ×1 | shipyard, iridium | — |
| `space` | Open Space | visit unbound:solar_system | starship | 300 XP |
| `belt-metals` | The Main Belt | unbound:tetrataenite_ingot ×32, unbound:pallasite_olivine ×2 | space | — |
| `trojans` | The Trojans | unbound:osmiridium_ingot ×12 | space | — |
| `devourer` | Belt Devourer *(optional)* | kill unbound:belt_devourer | space | 800 XP |
| `orbital-station` | Above the Ash | unbound:orbital_heart ×1, unbound:orbital_plate ×48, unbound:orbital_pylon ×12, unbound:station_seed ×1 | belt-metals, trojans | 1000 XP |
