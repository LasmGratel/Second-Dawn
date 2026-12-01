// Stage 4+: Gaia Seed reclamation.
// Placing a Gaia Seed on Earth asks the coremod to reclaim a disc of chunks around it (/seconddawn reclaim). Each
// chunk gets back the biome the living world has there, with its ground, water and natural vegetation, nearest
// chunks first. The job queue lives in the coremod's world data, so it survives restarts.

BlockEvents.placed('seconddawn:gaia_seed', event => {
  const server = event.server
  const player = event.player
  if (String(event.level.dimension) !== 'minecraft:overworld') {
    if (player) player.setStatusMessage(Text.gold('The seed only answers to Earth.'))
    event.cancel()
    return
  }
  if (global.sdGetStage(server) < global.SD.stageGaiaSeed) {
    if (player) player.setStatusMessage(Text.gold('The seed lies dormant. Earth is not ready yet (Restoration Stage 4).'))
    event.cancel()
    return
  }
  const g = global.SD.gaia
  const radius = Math.min(g.maxRadiusChunks, g.baseRadiusChunks + global.sdGetGaiaBonus(server))
  const pos = event.block.pos
  server.runCommandSilent(`seconddawn reclaim ${pos.x} ${pos.y} ${pos.z} ${radius}`)
  server.runCommandSilent(`execute in minecraft:overworld positioned ${pos.x} ${pos.y} ${pos.z} run particle minecraft:happy_villager ~ ~1 ~ 1 1 1 0 60`)
  server.runCommandSilent(`execute in minecraft:overworld positioned ${pos.x} ${pos.y} ${pos.z} run playsound minecraft:block.azalea.place block @a ~ ~ ~ 1 0.6`)
  if (player) player.tell(Text.green(`The Gaia Seed takes root. Reclaiming a ${radius}-chunk radius...`))
})
