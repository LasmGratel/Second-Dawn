// Second Dawn: custom restoration project items and the Gaia Seed block.
// Names live in kubejs/assets/seconddawn/lang/en_us.json; textures in kubejs/assets/seconddawn/textures/.

const SD_COMPONENTS = [
  // Stage 1: Breathable Air (Moon + Mars)
  'lunar_filter_matrix',
  'martian_oxidizer_core',
  // Stage 2: Hydrosphere (Venus + Europa)
  'acid_neutralizer',
  'europan_ice_core',
  // Stage 3: Biosphere Seeding (Titan + Thalassia)
  'titan_nitrogen_cell',
  'thalassian_biosample',
  // Stage 5: Earth Reborn (QMD: Decay + Mekanism antimatter)
  'gaia_catalyst'
]

const SD_PROJECTS = [
  'atmospheric_processor_array', // Stage 1
  'hydro_condenser',             // Stage 2
  'bio_seeder',                  // Stage 3
  'terraforming_core'            // Stage 5: goes into the Planetary Reformation Machine
]

StartupEvents.registry('item', event => {
  SD_COMPONENTS.forEach(id => {
    event.create(`seconddawn:${id}`).rarity('uncommon')
  })
  SD_PROJECTS.forEach(id => {
    event.create(`seconddawn:${id}`).maxStackSize(1).rarity('epic').glow(true)
  })
})

StartupEvents.registry('block', event => {
  event.create('seconddawn:gaia_seed')
    .soundType('grass')
    .hardness(1.5)
    .resistance(6)
    .tagBlock('minecraft:mineable/hoe')
    .item(item => item.rarity('epic'))

  // The finale (server_scripts/restoration/reformation.js): place on Earth, right-click with an empty hand at Stage 4+.
  event.create('seconddawn:planetary_reformation_machine')
    .soundType('metal')
    .hardness(8)
    .resistance(1200)
    .requiresTool(true)
    .tagBlock('minecraft:mineable/pickaxe')
    .item(item => item.rarity('epic').maxStackSize(1))
})
