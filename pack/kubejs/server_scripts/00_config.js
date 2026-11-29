// priority: 1000
// Second Dawn: shared server-side configuration.
// Everything marked VERIFY must be confirmed in-game during Phase 0 (see docs/DESIGN.md).

global.SD = {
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
    // A player is protected when ALL four armor slots hold an item tagged seconddawn:toxic_protection.
    protectionTag: 'seconddawn:toxic_protection',
    dimension: 'minecraft:overworld'
  },

  // --- Stage gates ---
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
    // Only biomes matching this are converted (null = convert any biome). VERIFY NC wasteland biome ID.
    replaceBiome: 'nuclearcraft:wasteland',
    // Surface block swaps, applied in a 128-tall band (the vanilla /fill limit is 32768 blocks per call).
    surfaceMinY: 40,
    surfaceMaxY: 167,
    // [from, to] pairs. VERIFY NC wasteland surface block IDs.
    surfaceSwaps: [
      ['nuclearcraft:wasteland_earth', 'minecraft:grass_block'],
      ['minecraft:coarse_dirt', 'minecraft:grass_block'],
      ['minecraft:dead_bush', 'minecraft:short_grass']
    ]
  }
}
