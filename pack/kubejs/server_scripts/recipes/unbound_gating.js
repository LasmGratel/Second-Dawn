// Gate Unbound's space-program tiers behind the Earth tech mods.
// Approach: swap common vanilla ingredients in Unbound recipes for tech-mod parts, by tier.
// This only works on recipe types KubeJS can rewrite. Check discovery.js output for Unbound's
// recipe types. If Unbound uses its own workbench recipe type, rewrite with event.custom({...}).
//
// VERIFY in Phase 0: the output regexes (Unbound's real item IDs) and the ingredients swapped.

const SD_UNBOUND_TIERS = [
  {
    // Tier 1: lunar rocket, telescope, fuel plant, charging station, basic suit → IE steel age
    outputs: /^unbound:.*(lunar|refractor|fuel_plant|charging_station|launch_pad|spacesuit|cooling_unit|heating_unit).*/,
    swaps: [
      ['minecraft:iron_ingot', '#c:plates/steel'],
      ['minecraft:redstone', 'immersiveengineering:component_electronic']
    ]
  },
  {
    // Tier 2: interplanetary rocket, reflector telescope, acid coating → Mekanism + NC fission age
    outputs: /^unbound:.*(interplanetary|reflector|acid).*/,
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_infused'],
      ['minecraft:gold_ingot', 'mekanism:advanced_control_circuit'],
      ['minecraft:redstone', 'mekanism:basic_control_circuit']
    ]
  },
  {
    // Tier 3: heavy rocket, astrograph, antigravity → elite Mekanism / NC
    outputs: /^unbound:.*(heavy|astrograph|antigrav).*/,
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_reinforced'],
      ['minecraft:gold_ingot', 'mekanism:elite_control_circuit'],
      ['minecraft:diamond', 'mekanism:alloy_reinforced']
    ]
  },
  {
    // Tier 4: deep-space rocket, graviscope → fusion era
    outputs: /^unbound:.*(deep_space|graviscope).*/,
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_atomic'],
      ['minecraft:gold_ingot', 'mekanism:ultimate_control_circuit'],
      ['minecraft:diamond', 'mekanism:pellet_polonium']
    ]
  }
]

ServerEvents.recipes(event => {
  SD_UNBOUND_TIERS.forEach(tier => {
    tier.swaps.forEach(swap => {
      event.replaceInput({ mod: 'unbound', output: tier.outputs }, swap[0], swap[1])
    })
  })
})
