// Act I recipes. Machine recipe formats copied from each mod's generated datapack JSON:
//  NC Neohaul: github.com/nathanrreed/Nuclearcraft-Neohaul (src/generated/.../recipe/{rock_crusher,fluid_infuser})
//  Industrial Foregoing: github.com/InnovativeOnlineIndustries/Industrial-Foregoing (1.21, recipe/dissolution_chamber)

ServerEvents.recipes(event => {
  // --- Chapter 1: salvage ---
  event.shaped('seconddawn:salvage_crowbar', [' II', ' I ', 'I  '], { I: 'minecraft:iron_ingot' }).id('seconddawn:salvage_crowbar')
  event.smelting('3x minecraft:iron_nugget', 'seconddawn:scrap_metal').id('seconddawn:smelting/scrap_metal')
  event.blasting('3x minecraft:iron_nugget', 'seconddawn:scrap_metal').id('seconddawn:blasting/scrap_metal')
  event.shapeless('2x minecraft:redstone', ['4x seconddawn:rusted_circuitry']).id('seconddawn:rusted_circuitry_to_redstone')
  event.shapeless('seconddawn:canned_rations', ['2x minecraft:baked_potato', 'minecraft:iron_nugget']).id('seconddawn:canned_rations')

  // Air scrubber: built from salvage instead of NC's mid-game recipe, so Chapter 1 can finish in ~3 hours.
  event.shaped('seconddawn:activated_carbon_filter', [' P ', 'CCC', ' P '], {
    P: 'minecraft:paper', C: '#minecraft:coals'
  }).id('seconddawn:activated_carbon_filter')
  event.remove({ output: 'nuclearcraftneohaul:radiation_scrubber' })
  event.shaped('nuclearcraftneohaul:radiation_scrubber', ['LFL', 'CMC', 'LSL'], {
    L: 'immersiveengineering:plate_lead',
    F: 'seconddawn:activated_carbon_filter',
    C: 'seconddawn:rusted_circuitry',
    M: 'immersiveengineering:component_iron',
    S: 'seconddawn:scrap_metal'
  }).id('seconddawn:radiation_scrubber')

  // --- Chapter 2, Track A: trace isotopes from wasteland soil ---
  event.custom({
    type: 'nuclearcraftneohaul:rock_crusher_recipe',
    itemIngredients: [{ count: 1, ingredient: { item: 'nuclearcraftneohaul:wasteland_earth' } }],
    itemProducts: [
      { chancePercent: 30, count: 1, ingredient: { item: 'nuclearcraftneohaul:lead_dust' } },
      { chancePercent: 15, count: 1, ingredient: { item: 'nuclearcraftneohaul:thorium_dust' } },
      { chancePercent: 12, count: 1, ingredient: { item: 'nuclearcraftneohaul:uranium_dust' } }
    ],
    powerModifier: 1.0, radiation: 0.0, timeModifier: 1.0
  }).id('seconddawn:rock_crusher/wasteland_earth')

  // --- Chapter 2, Track B: kelp -> kelp ash -> iodine ---
  event.custom({
    type: 'nuclearcraftneohaul:infuser_recipe',
    fluidIngredients: [{ amount: 1000, ingredient: { fluid: 'minecraft:water' } }],
    itemIngredients: [{ count: 1, ingredient: { item: 'seconddawn:dormant_kelp_sample' } }],
    itemProducts: [{ count: 4, ingredient: { item: 'minecraft:kelp' } }],
    powerModifier: 1.0, radiation: 0.0, timeModifier: 2.0
  }).id('seconddawn:fluid_infuser/revive_kelp')
  event.smelting('seconddawn:kelp_ash', 'minecraft:dried_kelp').id('seconddawn:smelting/kelp_ash')
  event.custom({
    type: 'industrialforegoing:dissolution_chamber',
    input: [{ item: 'seconddawn:kelp_ash' }, { item: 'seconddawn:kelp_ash' }, { item: 'seconddawn:kelp_ash' }, { item: 'seconddawn:kelp_ash' }],
    inputFluid: { amount: 500, fluid: 'minecraft:water' },
    output: { count: 1, id: 'qmd:dust_iodine' },
    processingTime: 200
  }).id('seconddawn:dissolution_chamber/iodine')

  // --- Chapter 2 finale: RadAway = 2 iodine + plastic + 250 mB ethanol (IE Fermenter, from potatoes) ---
  event.remove({ output: 'nuclearcraftneohaul:radaway' })
  event.custom({
    type: 'industrialforegoing:dissolution_chamber',
    input: [{ item: 'qmd:dust_iodine' }, { item: 'qmd:dust_iodine' }, { item: 'industrialforegoing:plastic' }],
    inputFluid: { amount: 250, fluid: 'immersiveengineering:ethanol' },
    output: { count: 1, id: 'nuclearcraftneohaul:radaway' },
    processingTime: 100
  }).id('seconddawn:dissolution_chamber/radaway')

  // --- Chapter 3: Signal Beacon (boss stub) and the Guidance Core gate on the lunar rocket ---
  event.shaped('seconddawn:signal_beacon', ['PCP', 'SLS', 'PCP'], {
    P: 'nuclearcraftneohaul:basic_plating',
    C: 'mekanism:advanced_control_circuit',
    S: 'mekanism:ingot_steel',
    L: 'minecraft:lightning_rod'
  }).id('seconddawn:signal_beacon')
  // Lunar rocket cabin (quests-work/unbound_integration_guide.md, Fix 2). Unbound's recipe is PGP / AHA / PWP with
  // two avionics; one becomes the Orbital Guidance Core (only quest "Warning from Above" gives one) and the leather
  // becomes NC basic plating.
  event.remove({ output: 'unbound:lunar_rocket' })
  event.shaped('unbound:lunar_rocket', ['PGP', 'OHA', 'PWP'], {
    P: 'unbound:hull_plate',
    G: 'unbound:optical_glass',
    O: 'seconddawn:orbital_guidance_core',
    H: 'nuclearcraftneohaul:basic_plating',
    A: 'unbound:avionics',
    W: 'unbound:wiring'
  }).id('seconddawn:lunar_rocket_gated')

  // --- Earth supplies for Unbound (the wasteland has no clay disks under the corium sea, and no moss) ---
  // Clay for Unbound's glass blend: dirt soaked in condensed water.
  event.custom({
    type: 'nuclearcraftneohaul:infuser_recipe',
    fluidIngredients: [{ amount: 1000, ingredient: { fluid: 'minecraft:water' } }],
    itemIngredients: [{ count: 1, ingredient: { item: 'minecraft:dirt' } }],
    itemProducts: [{ count: 1, ingredient: { item: 'minecraft:clay' } }],
    powerModifier: 1.0, radiation: 0.0, timeModifier: 1.0
  }).id('seconddawn:fluid_infuser/clay')
  // Moss for Unbound's hydroponic bed (and later the Gaia Seed): dirt, revived kelp and bone meal (compost the kelp).
  event.shapeless('minecraft:moss_block', ['minecraft:dirt', 'minecraft:kelp', 'minecraft:kelp', 'minecraft:bone_meal'])
    .id('seconddawn:moss_block')
})
