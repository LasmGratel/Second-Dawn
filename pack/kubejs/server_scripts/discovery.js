// Phase 0 helper: writes the IDs needed to finish the pack to logs/kubejs/server.log.
// Search the log for "[SD-DISCOVERY]". Turn this off with global.SD.debugDiscovery = false.

const SD_DISCOVERY_MODS = ['unbound', 'nuclearcraftneohaul', 'qmd']

ServerEvents.recipes(event => {
  if (!global.SD.debugDiscovery) return
  SD_DISCOVERY_MODS.forEach(mod => {
    const types = {}
    event.forEachRecipe({ mod: mod }, r => {
      const t = String(r.type)
      types[t] = (types[t] || 0) + 1
    })
    console.info(`[SD-DISCOVERY] recipe types in ${mod}: ${JSON.stringify(types)}`)
  })
  event.forEachRecipe({ mod: 'unbound' }, r => {
    console.info(`[SD-DISCOVERY] unbound recipe ${r.getId()} (${r.type})`)
  })
})

ServerEvents.loaded(event => {
  if (!global.SD.debugDiscovery) return
  const server = event.server
  server.getAllLevels().forEach(level => console.info(`[SD-DISCOVERY] dimension ${level.dimension}`))
  SD_DISCOVERY_MODS.forEach(mod => {
    try {
      const ids = Ingredient.of(`@${mod}`).getItemIds()
      console.info(`[SD-DISCOVERY] ${ids.length} items in ${mod}: ${ids.join(', ')}`)
    } catch (e) {
      console.warn(`[SD-DISCOVERY] could not list items for ${mod}: ${e}. Use /kubejs dump_registry minecraft:item`)
    }
  })
})
