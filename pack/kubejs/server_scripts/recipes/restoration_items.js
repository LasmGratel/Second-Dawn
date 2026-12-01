// Recipes for the restoration project chain. Each step pulls in several tech/magic mods plus
// off-world materials (the #seconddawn:materials/* tags from tags.js). All IDs verified in export/.

ServerEvents.recipes(event => {
  const ncPlateBasic = 'nuclearcraftneohaul:basic_plating'
  const ncPlateAdv = 'nuclearcraftneohaul:advanced_plating'
  const ncPlateElite = 'nuclearcraftneohaul:elite_plating'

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
    S: 'ae2:engineering_processor'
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
    L: 'unbound:black_diamond', // Neptune (Act III, The Giants)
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
  // One catalyst (4 antimatter pellets + 4 exotic cells) and a Star Seed from Orion (Act III, Beyond the Threshold).
  event.shaped('seconddawn:terraforming_core', [' S ', 'BCB', ' N '], {
    C: 'seconddawn:gaia_catalyst',
    S: 'mekanism:ultimate_control_circuit',
    B: 'seconddawn:thalassian_biosample',
    N: 'unbound:star_seed'
  })

  // ---- Finale: Planetary Reformation Machine ----
  // The whole industrial base in one block: AE2, Mekanism fusion and storage, IE heavy engineering, IF supreme frames.
  event.shaped('seconddawn:planetary_reformation_machine', ['QFQ', 'ITI', 'HSH'], {
    Q: 'ae2:quantum_ring',
    F: 'mekanismgenerators:fusion_reactor_controller',
    I: 'mekanism:ultimate_induction_cell',
    T: 'seconddawn:terraforming_core',
    H: 'immersiveengineering:heavy_engineering',
    S: 'industrialforegoing:machine_frame_supreme'
  }).id('seconddawn:planetary_reformation_machine')
})
