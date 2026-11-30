// Gate Unbound's space program behind the Earth tech mods, matching the quest order.
// Source for every Unbound recipe fact below: quests-work/unbound_integration_guide.md (Unbound 0.17 datapack),
// section 4.1. Unbound's finished parts are built from its own intermediates (hull plates, circuit boards,
// avionics), so the gates go on those intermediates and on the rocket cabins, not on vanilla ingredients.
// replaceInput keeps each recipe's pattern; an ingredient that isn't in the recipe is simply left alone.
// The lunar rocket cabin is rewritten in recipes/act1.js (it takes the Orbital Guidance Core).

const SD_UNBOUND_SWAPS = [
  // Act I: every hull plate needs IE steel plates (Mekanism steel, Chapter 3).
  ['unbound:hull_plate', 'minecraft:iron_ingot', '#c:plates/steel'],
  // Act I: circuit boards and avionics need IE and Mekanism electronics and NC plating.
  ['unbound:circuit_board', 'minecraft:redstone', 'immersiveengineering:component_electronic'],
  ['unbound:circuit_board', 'minecraft:quartz', 'mekanism:basic_control_circuit'],
  ['unbound:avionics', 'minecraft:gold_ingot', 'mekanism:basic_control_circuit'],
  ['unbound:avionics', 'minecraft:repeater', 'nuclearcraftneohaul:basic_plating'],
  // Act II: the interplanetary cabin (2 hull plates + Selenite Heart, ...) → NC advanced plating.
  ['unbound:interplanetary_rocket', 'unbound:hull_plate', 'nuclearcraftneohaul:advanced_plating'],
  // Act II: the heavy cabin (2 hull plates + Hematite and Caustic Hearts, ...) → NC elite plating.
  ['unbound:heavy_rocket', 'unbound:hull_plate', 'nuclearcraftneohaul:elite_plating'],
  // Act III: the deep-space cabin (2 avionics + Storm Heart, ...) → Mekanism ultimate circuits.
  ['unbound:deep_space_rocket', 'unbound:avionics', 'mekanism:ultimate_control_circuit']
]

ServerEvents.recipes(event => {
  SD_UNBOUND_SWAPS.forEach(s => event.replaceInput({ output: s[0] }, s[1], s[2]))
})
