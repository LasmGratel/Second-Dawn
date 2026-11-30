// Gate Unbound's space-program tiers behind the Earth tech mods, matching the quest order:
// Act I: Mekanism + IE parts for the lunar tier; later tiers belong to later acts.
// Approach: swap common vanilla ingredients in Unbound recipes for tech-mod parts, by tier.
// Output IDs are verified in export/. Whether KubeJS can rewrite Unbound's recipe types still needs an
// in-game check: see the [SD-DISCOVERY] recipe-type log from discovery.js. If replaceInput has no
// effect, rewrite those recipes with event.custom({...}).

const SD_UNBOUND_TIERS = [
  {
    // Tier 1: lunar rocket and the Earth-side ground segment → steel + Mekanism circuits (Act I mods)
    outputs: ['unbound:lunar_rocket', 'unbound:refractor_telescope', 'unbound:refinery', 'unbound:charging_station',
      'unbound:launch_pad', 'unbound:dressing_table', 'unbound:spacesuit_helmet', 'unbound:spacesuit_chestplate',
      'unbound:spacesuit_leggings', 'unbound:spacesuit_boots', 'unbound:suit_cooler', 'unbound:suit_heater',
      'unbound:rocket_hull', 'unbound:rocket_engine', 'unbound:rocket_fin', 'unbound:avionics'],
    swaps: [
      ['minecraft:iron_ingot', '#c:plates/steel'],
      ['minecraft:redstone', 'immersiveengineering:component_electronic'],
      ['minecraft:gold_ingot', 'mekanism:basic_control_circuit']
    ]
  },
  {
    // Tier 2: interplanetary rocket, reflector telescope, acid coating → Mekanism + NC plating
    outputs: ['unbound:interplanetary_rocket', 'unbound:reflector_telescope', 'unbound:suit_coating'],
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_infused'],
      ['minecraft:gold_ingot', 'mekanism:advanced_control_circuit'],
      ['minecraft:redstone', 'nuclearcraftneohaul:basic_plating']
    ]
  },
  {
    // Tier 3: heavy rocket, astrograph, antigravity unit → elite tier
    outputs: ['unbound:heavy_rocket', 'unbound:astrograph', 'unbound:suit_antigrav'],
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_reinforced'],
      ['minecraft:gold_ingot', 'mekanism:elite_control_circuit'],
      ['minecraft:diamond', 'nuclearcraftneohaul:advanced_plating']
    ]
  },
  {
    // Tier 4: deep-space rocket, graviscope → ultimate tier
    outputs: ['unbound:deep_space_rocket', 'unbound:graviscope'],
    swaps: [
      ['minecraft:iron_ingot', 'mekanism:alloy_atomic'],
      ['minecraft:gold_ingot', 'mekanism:ultimate_control_circuit'],
      ['minecraft:diamond', 'nuclearcraftneohaul:elite_plating']
    ]
  }
]

ServerEvents.recipes(event => {
  SD_UNBOUND_TIERS.forEach(tier => {
    tier.outputs.forEach(output => {
      tier.swaps.forEach(swap => event.replaceInput({ output: output }, swap[0], swap[1]))
    })
  })
})
