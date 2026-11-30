// priority: 1000
// Second Dawn: shared configuration, read by the server scripts as global.SD.
// It lives in startup_scripts because KubeJS 7 only lets startup scripts set values on `global`.
// Changes here need a game restart; /reload doesn't re-run startup scripts.
// Everything marked VERIFY must be confirmed in-game during Phase 0 (see docs/DESIGN.md).

global.SD = {
  // persistentData keys for the restoration state (server.persistentData)
  keys: {
    stage: 'sdRestorationStage',
    bonusRadius: 'sdGaiaBonusRadius',
    bonusKeys: 'sdGaiaBonusKeys'
  },

  // Print mod item IDs, recipe types and dimension IDs to logs/kubejs/server.log on load.
  // Turn this off for release builds.
  debugDiscovery: true,

  maxStage: 5,
  stageNames: [
    'Dead Earth',
    'Breathable Air',
    'Hydrosphere',
    'Biosphere Seeding',
    'Biome Reclamation',
    'Earth Reborn'
  ],

  // --- Toxic atmosphere (active while stage < 1) ---
  toxic: {
    checkIntervalTicks: 40,
    effect: 'minecraft:poison',   // poison never kills (stops at half a heart): medium difficulty
    effectDuration: 80,
    effectAmplifier: 0,
    extraEffect: 'minecraft:hunger',
    // A player is protected by a respirator in the head slot (seconddawn:respirators), or by ALL four
    // armor slots holding items tagged seconddawn:toxic_protection.
    respiratorTag: 'seconddawn:respirators',
    protectionTag: 'seconddawn:toxic_protection',
    dimension: 'minecraft:overworld'
  },

  // --- Act I ---
  act1: {
    // Outpost-07 spawn shelter. The template is built by hand: see
    // kubejs/data/seconddawn/structure/outpost_07.nbt.md for the spec these numbers must match.
    outpost: {
      template: 'seconddawn:outpost_07',
      size: [31, 24, 31],           // x, y, z
      groundLine: 12,               // template y level that sits at the surface (y 0-11 is underground)
      spawn: [15, 13, 15],          // player spawn inside the terminal room (template-relative)
      anchorId: 'seconddawn:outpost_07', // Director's Camera anchor inside the template
      landSearchStep: 48,           // move this far per try when spawn is over water
      landSearchTries: 12
    },
    // Opening cutscene (Director's Camera). Anchored file: kubejs/data/seconddawn/directorscamera/cutscenes/intro.json
    intro: {
      cutscene: 'seconddawn:intro',
      // FTB Quests ID of Chapter 1 quest "Awakening in the Ash" (quests-work/id-map.json: the-last-shelter/awakening).
      // Completed for the player when the cutscene ends or is skipped. null = leave it as a manual checkmark.
      awakeningQuestId: '2FFDE729BEB9EBD4',
      subtitle: 'Containment breach duration: 4,382 days. Restore life support immediately.'
    },
    // Ash clouds: these solar generators can't be placed in the overworld.
    noSolarDimension: 'minecraft:overworld',
    solarBlocks: [
      'mekanismgenerators:solar_generator', 'mekanismgenerators:advanced_solar_generator',
      'nuclearcraftneohaul:solar_panel_basic', 'nuclearcraftneohaul:solar_panel_advanced',
      'nuclearcraftneohaul:solar_panel_du', 'nuclearcraftneohaul:solar_panel_elite',
      'pneumaticcraft:solar_compressor',
      'unbound:solar_panel_mk1', 'unbound:solar_panel_mk2', 'unbound:solar_panel_mk3', 'unbound:solar_panel_mk4',
      // Charges rocket batteries from daylight with no power input (integration guide 4.2.2)
      'unbound:charging_station'
    ],
    salvage: {
      tool: 'seconddawn:salvage_crowbar',
      // block id -> loot table rolled at the block when it's pried apart
      tables: {
        'seconddawn:scrap_pile': 'seconddawn:salvage/scrap_pile',
        'seconddawn:broken_server_rack': 'seconddawn:salvage/server_rack',
        'seconddawn:rusted_wreck': 'seconddawn:salvage/wreck'
      }
    }
  },

  // --- Stage gates (restoration stages are raised by Act II and III quest rewards) ---
  stageAllowTilling: 2,
  stageWeatherCycle: 2,
  stagePassiveSpawns: 3,
  stageGaiaSeed: 4,

  // --- Gaia Seed biome conversion ---
  gaia: {
    baseRadiusChunks: 6,          // radius in chunks; side-quest bonuses add to this
    maxRadiusChunks: 16,
    cycleTicks: 10,               // run the conversion queue every N ticks
    chunksPerCycle: 2,            // chunk columns converted per cycle (server-wide)
    targetBiome: 'minecraft:plains',
    // Only biomes matching this are converted (null = convert any biome). Verified in export/.
    replaceBiome: 'nuclearcraftneohaul:nuclear_wasteland',
    // Surface block swaps, applied in a 128-tall band (the vanilla /fill limit is 32768 blocks per call).
    surfaceMinY: 40,
    surfaceMaxY: 167,
    // [from, to] pairs. wasteland_earth verified in export/; check the in-game surface too.
    surfaceSwaps: [
      ['nuclearcraftneohaul:wasteland_earth', 'minecraft:grass_block'],
      ['minecraft:coarse_dirt', 'minecraft:grass_block'],
      ['minecraft:dead_bush', 'minecraft:short_grass']
    ]
  }
}
