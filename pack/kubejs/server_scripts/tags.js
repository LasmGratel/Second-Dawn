// Item and biome tags used by Second Dawn. IDs are verified against the KubeJS export in export/
// (Unbound 0.15.4). The Thalassia entries come from the Unbound 0.17 wiki and are added only if they exist.

const sdExisting = ids => ids.filter(id => {
  try { return !Item.of(id).isEmpty() } catch (e) { return false }
})

ServerEvents.tags('item', event => {
  // Full-set protection against the stage-0 toxic atmosphere (all four slots must be tagged).
  event.add('seconddawn:toxic_protection', [
    'mekanism:hazmat_mask', 'mekanism:hazmat_gown', 'mekanism:hazmat_pants', 'mekanism:hazmat_boots',
    'nuclearcraftneohaul:hazmat_helmet', 'nuclearcraftneohaul:hazmat_chestplate',
    'nuclearcraftneohaul:hazmat_leggings', 'nuclearcraftneohaul:hazmat_boots'
  ])

  // Respirators: one in the head slot is enough against the toxic air.
  event.add('seconddawn:respirators', ['mekanism:hazmat_mask', 'nuclearcraftneohaul:hazmat_helmet'])

  // Off-world materials for the restoration recipes (same items the quests ask for).
  const planets = {
    moon: ['unbound:raw_ilmenite', 'unbound:selenite_shard', 'unbound:moonstone', 'unbound:moon_regolith'],
    mars: ['unbound:perchlorate_salt', 'unbound:dry_ice'],
    venus: ['unbound:sulfur', 'unbound:raw_galena', 'unbound:bismuth_crystal'],
    europa: ['unbound:europa_ice', 'unbound:brine_ice'],
    titan: ['unbound:methane_crystal', 'unbound:titan_ice'],
    // Unbound 0.17 (wiki item slugs). Not in the 0.15.4 export: VERIFY on 0.17.
    thalassia: sdExisting([
      'unbound:tide_iron_ore', 'unbound:tide_copper_ore', 'unbound:tide_gold_ore', 'unbound:tide_diamond_ore',
      'unbound:tide_emerald_ore', 'unbound:aquamarine_ore', 'unbound:peacock_ore', 'unbound:electrum_ore'
    ])
  }
  Object.keys(planets).forEach(p => {
    if (planets[p].length > 0) event.add(`seconddawn:materials/${p}`, planets[p])
    else console.warn(`[SecondDawn] #seconddawn:materials/${p} is empty; its recipes can't be crafted`)
  })

  // Endgame exotic matter from QMD: Decay.
  event.add('seconddawn:materials/exotic', ['qmd:cell_antihydrogen', 'qmd:cell_antihelium3', 'qmd:cell_positronium'])
})

// The overworld is the normal modded overworld. The coremod (seconddawn) turns a disc around the origin into the
// nuclearcraftneohaul:nuclear_wasteland biome with an ash crust and corium seas; outside it is the living world.
// The biome is deliberately NOT tagged #minecraft:is_overworld / #c:is_overworld: mods use those tags to add
// structures, plants, lakes and mobs. Inside the disc only terrain, the corium sea and ores generate:
//  - data/seconddawn/neoforge/biome_modifier/strip_wasteland.json removes NC's portal lakes, lava lakes,
//    fossils, dungeons and glow lichen (amethyst geodes stay: Unbound optics need amethyst)
//  - data/seconddawn/neoforge/biome_modifier/wasteland_ores.json adds Mekanism, IE and NC ores explicitly
//  - data/seconddawn/neoforge/biome_modifier/scrap_piles.json adds the salvage scrap piles

// The dead zone has no AE2 meteorites (the wasteland biome isn't tagged). Fallen Silent Protocol satellites land on the Moon
// and Mars instead (quest chapter "Air and Rain"). Biome IDs from the 0.15.4 export; VERIFY on Unbound 0.17.
ServerEvents.tags('worldgen/biome', event => {
  event.add('ae2:has_meteorites', [
    'unbound:moon_maria', 'unbound:moon_highlands', 'unbound:moon_crater',
    'unbound:mars_plains', 'unbound:mars_dunes', 'unbound:mars_canyons'
  ])
})
