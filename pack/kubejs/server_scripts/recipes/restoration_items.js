// Recipes for the restoration project chain. Each step pulls in at least two of the
// four tech mods plus off-world materials (the #seconddawn:materials/* tags from tags.js).
// pick() takes the first item ID that exists, so a renamed NC/QMD item never breaks loading;
// a barrier in JEI means none of the candidates exist and the IDs need fixing (Phase 0).

const sdPick = function () {
  for (let i = 0; i < arguments.length; i++) {
    try {
      if (!Item.of(arguments[i]).isEmpty()) return arguments[i]
    } catch (e) { /* unknown id */ }
  }
  console.warn(`[SecondDawn] none of [${Array.prototype.join.call(arguments, ', ')}] exist; using barrier`)
  return 'minecraft:barrier'
}

ServerEvents.recipes(event => {
  // VERIFY NuclearCraft Neohaul part IDs; Mekanism equivalents are the fallback.
  const ncPlateBasic = sdPick('nuclearcraft:plate_basic', 'nuclearcraft:basic_plating', 'mekanism:alloy_infused')
  const ncPlateAdv = sdPick('nuclearcraft:plate_advanced', 'nuclearcraft:advanced_plating', 'mekanism:alloy_reinforced')
  const ncPlateElite = sdPick('nuclearcraft:plate_elite', 'nuclearcraft:elite_plating', 'mekanism:alloy_atomic')

  // ---- Stage 1: Atmospheric Processor Array ----
  event.shaped('seconddawn:lunar_filter_matrix', ['RPR', 'PEP', 'RPR'], {
    R: '#seconddawn:materials/moon',
    P: 'mekanism:hdpe_sheet',
    E: 'immersiveengineering:component_electronic'
  })
  event.shaped('seconddawn:martian_oxidizer_core', ['MAM', 'NCN', 'MAM'], {
    M: '#seconddawn:materials/mars',
    A: 'mekanism:alloy_infused',
    N: ncPlateBasic,
    C: 'mekanism:advanced_control_circuit'
  })
  event.shaped('seconddawn:atmospheric_processor_array', ['AFA', 'CHC', 'SOS'], {
    A: 'mekanism:alloy_reinforced',
    F: 'seconddawn:lunar_filter_matrix',
    O: 'seconddawn:martian_oxidizer_core',
    C: 'mekanism:elite_control_circuit',
    H: 'immersiveengineering:heavy_engineering',
    S: 'immersiveengineering:plate_steel'
  })

  // ---- Stage 2: Hydro-Condenser ----
  event.shaped('seconddawn:acid_neutralizer', ['VSV', 'NCN', 'VSV'], {
    V: '#seconddawn:materials/venus',
    S: 'immersiveengineering:sheetmetal_steel',
    N: ncPlateAdv,
    C: 'mekanism:elite_control_circuit'
  })
  event.shaped('seconddawn:europan_ice_core', ['IHI', 'HCH', 'IHI'], {
    I: '#seconddawn:materials/europa',
    H: 'mekanism:hdpe_sheet',
    C: 'mekanism:ultimate_control_circuit'
  })
  // Project items are consumed by their quest turn-in, so later projects don't use them as ingredients.
  event.shaped('seconddawn:hydro_condenser', ['ANA', 'RHR', 'ENE'], {
    A: 'mekanism:alloy_atomic',
    N: 'seconddawn:acid_neutralizer',
    E: 'seconddawn:europan_ice_core',
    R: 'immersiveengineering:rs_engineering',
    H: 'immersiveengineering:heavy_engineering'
  })

  // ---- Stage 3: Bio-Seeder ----
  event.shaped('seconddawn:titan_nitrogen_cell', ['TPT', 'PCP', 'TPT'], {
    T: '#seconddawn:materials/titan',
    P: ncPlateElite,
    C: 'mekanism:ultimate_control_circuit'
  })
  event.shaped('seconddawn:thalassian_biosample', ['TST', 'SBS', 'TST'], {
    T: '#seconddawn:materials/thalassia',
    S: '#minecraft:saplings',
    B: 'minecraft:bone_block'
  })
  event.shaped('seconddawn:bio_seeder', ['NBN', 'LXL', 'NBN'], {
    N: 'seconddawn:titan_nitrogen_cell',
    B: 'seconddawn:thalassian_biosample',
    L: 'immersiveengineering:light_engineering',
    X: 'mekanism:alloy_atomic'
  })

  // ---- Stage 4: Gaia Seed (placeable, crafted in bulk) ----
  event.shaped('2x seconddawn:gaia_seed', ['MBM', 'BPB', 'MBM'], {
    M: 'minecraft:moss_block',
    B: 'seconddawn:thalassian_biosample',
    P: 'mekanism:pellet_polonium'
  })

  // ---- Stage 5: Terraforming Core ----
  event.shaped('seconddawn:gaia_catalyst', ['XAX', 'AGA', 'XAX'], {
    X: '#seconddawn:materials/exotic',
    A: 'mekanism:pellet_antimatter',
    G: 'seconddawn:gaia_seed'
  })
  event.shaped('seconddawn:terraforming_core', ['CSC', 'BNB', 'CSC'], {
    C: 'seconddawn:gaia_catalyst',
    S: 'mekanism:ultimate_control_circuit',
    B: 'seconddawn:thalassian_biosample',
    N: 'minecraft:nether_star'
  })
})
