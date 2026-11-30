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

// The overworld is a single nuclearcraftneohaul:nuclear_wasteland biome (see kubejs/data world presets).
// That biome isn't tagged as overworld, so mods that place ores or structures by
// #minecraft:is_overworld / #c:is_overworld would skip it. AE2 meteorites (certus quartz) use
// is_overworld. Tag it so the dead Earth still has its resources and ruins.
ServerEvents.tags('worldgen/biome', event => {
  const wasteland = 'nuclearcraftneohaul:nuclear_wasteland'
  ;[
    'minecraft:is_overworld',
    'c:is_overworld',
    // Ruins of the old world. Ancient cities also hold Deeper Darker's portal to the Otherside.
    'minecraft:has_structure/mineshaft',
    'minecraft:has_structure/ancient_city',
    'minecraft:has_structure/ruined_portal_desert',
    'minecraft:has_structure/desert_pyramid',
    'minecraft:has_structure/pillager_outpost',
    'minecraft:has_structure/trail_ruins',
    'minecraft:stronghold_biased_to'
  ].forEach(tag => event.add(tag, wasteland))
})
