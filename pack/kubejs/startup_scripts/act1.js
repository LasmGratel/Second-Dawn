// Act I custom content: salvage loop, survival items and the Signal Beacon stub.
// Names: kubejs/assets/seconddawn/lang/en_us.json. Textures: tools/make_placeholder_textures.py.

StartupEvents.registry('item', event => {
  // Starter tool: right-click wreckage (#seconddawn:salvageable) to strip it for parts (server_scripts/act1/salvage.js).
  event.create('seconddawn:salvage_crowbar').maxStackSize(1).maxDamage(250)

  // Salvage materials
  event.create('seconddawn:scrap_metal')
  event.create('seconddawn:rusted_circuitry')

  // Pre-war tinned food: the only reliable meal before Chapter 2's potatoes.
  event.create('seconddawn:canned_rations').food(food => food.nutrition(6).saturation(0.6))

  // Chapter 1 scrubber filter, Chapter 2 iodine chain
  event.create('seconddawn:activated_carbon_filter')
  event.create('seconddawn:dormant_kelp_sample').rarity('uncommon')
  event.create('seconddawn:kelp_ash')

  // Chapter 3 boss stub: hand the beacon in to the quest, get the core. The fight comes later.
  event.create('seconddawn:signal_beacon').maxStackSize(1).rarity('rare')
  event.create('seconddawn:orbital_guidance_core').maxStackSize(1).rarity('epic').glow(true)
})

StartupEvents.registry('block', event => {
  // Wreckage. It drops nothing when broken; salvage it with the crowbar instead.
  // scrap_pile also generates on the wasteland surface (kubejs/data/seconddawn/worldgen).
  event.create('seconddawn:scrap_pile')
    .soundType('metal').hardness(2).resistance(3)
    .box(1, 0, 1, 15, 7, 15).notSolid().noDrops()
    .tagBlock('seconddawn:salvageable').tagBlock('minecraft:mineable/pickaxe')
  ;['broken_server_rack', 'rusted_wreck'].forEach(id => {
    event.create(`seconddawn:${id}`)
      .soundType('metal').hardness(3).resistance(6).noDrops()
      .tagBlock('seconddawn:salvageable').tagBlock('minecraft:mineable/pickaxe')
  })
})
