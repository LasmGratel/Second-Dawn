// The finale: the Planetary Reformation Machine.
// Build it (it eats the Terraforming Core), place it on Earth under the open sky, and right-click it with an empty hand
// once Earth has reached Restoration Stage 4. It then:
//  - raises the restoration stage to 5 (Earth Reborn),
//  - runs /seconddawn reform: the Quarantine border opens over ten minutes, chunks generated from now on are the living
//    world, and every dead chunk is reclaimed as it loads (true biome, ground, water, trees),
//  - grants seconddawn:second_dawn to everyone (the final quest's task).
// Walking past where the border stood grants seconddawn:beyond_the_wall (the epilogue quest).

const SD_REFORMED_KEY = 'sdReformed'

const sdReformationCutscene = (player, x, y, z) => {
  if (typeof DirectorsCamera === 'undefined') return
  try {
    const cs = DirectorsCamera.cutscene()
    cs.id('seconddawn:reformation')
    cs.setDurationSeconds(14)
    cs.setCurve('CATMULLROM')
    cs.setEasing('EASE_IN_OUT')
    const path = cs.getPath()
    path.addPoint(x + 0.5, y + 3, z + 6, 180, 20)      // the machine, from the front
    path.addPoint(x + 8, y + 10, z + 2, 100, 35)      // circling up
    path.addPoint(x + 2, y + 30, z - 10, 10, 60)      // high above, looking down
    path.addPoint(x - 30, y + 60, z - 40, -40, 25)     // out over the land
    path.addPoint(player.x, player.y + 1.62, player.z, player.yRot, 0)
    cs.soundAtSecond(0, 'minecraft:block.beacon.activate', { volume: 1.0 })
    cs.soundAtSecond(4, 'minecraft:block.end_portal.spawn', { volume: 0.6 })
    cs.soundAtSecond(10, 'minecraft:ui.toast.challenge_complete', { volume: 0.8 })
    DirectorsCamera.play(player, cs)
  } catch (e) {
    console.warn(`[SecondDawn] reformation cutscene failed: ${e}`)
  }
}

BlockEvents.rightClicked(global.SD.reformation.machine, event => {
  if (String(event.hand) !== 'MAIN_HAND') return
  const player = event.player
  const server = event.server
  const cfg = global.SD.reformation
  const block = event.block
  event.cancel()

  if (!event.item.isEmpty()) {
    player.setStatusMessage(Text.gray('The controls want a bare hand.'))
    return
  }
  if (String(event.level.dimension) !== 'minecraft:overworld') {
    player.setStatusMessage(Text.gold('It was built for one world. Bring it home to Earth.'))
    return
  }
  if (server.persistentData.getBoolean(SD_REFORMED_KEY)) {
    player.setStatusMessage(Text.green('The machine hums quietly. Its work is done; the world is doing the rest.'))
    return
  }
  if (global.sdGetStage(server) < cfg.requiredStage) {
    player.setStatusMessage(Text.gold(`The biosphere can't hold it yet. Reach Restoration Stage ${cfg.requiredStage} first (Biome Reclamation).`))
    return
  }
  if (!event.level.canSeeSky(block.pos.above())) {
    player.setStatusMessage(Text.gold('It needs the open sky above it.'))
    return
  }

  server.persistentData.putBoolean(SD_REFORMED_KEY, true)
  const x = block.x, y = block.y, z = block.z
  const at = `execute in minecraft:overworld positioned ${x} ${y} ${z} run`
  console.info(`[SecondDawn] ${player.username} started the Planetary Reformation at ${x} ${y} ${z}`)

  global.sdSetStage(server, 5, true)
  server.runCommandSilent('seconddawn reform')
  server.runCommandSilent('time set day')
  server.runCommandSilent('weather clear 12000')
  server.runCommandSilent(`${at} particle minecraft:end_rod ~0.5 ~2 ~0.5 1.5 6 1.5 0.08 600 force`)
  server.runCommandSilent(`${at} particle minecraft:happy_villager ~0.5 ~1 ~0.5 8 2 8 0 400 force`)
  server.runCommandSilent(`${at} playsound minecraft:block.beacon.power_select master @a ~ ~ ~ 4 0.5`)
  server.runCommandSilent(`advancement grant @a only ${cfg.advancement}`)
  server.players.forEach(p => {
    if (String(p.level.dimension) === 'minecraft:overworld') sdReformationCutscene(p, x, y, z)
  })
  server.scheduleInTicks(200, () => {
    server.tell(Text.green('[Second Dawn] The Quarantine is falling. Beyond it, the world kept living without us.'))
    server.tell(Text.gray('Dead land is reclaimed as it loads. Walk out past where the border stood.'))
  })
})

// Late joiners still get the finale advancement.
PlayerEvents.loggedIn(event => {
  if (event.server.persistentData.getBoolean(SD_REFORMED_KEY)) {
    event.server.runCommandSilent(`advancement grant ${event.player.username} only ${global.SD.reformation.advancement}`)
  }
})

// Epilogue: step past where the Quarantine stood.
PlayerEvents.tick(event => {
  const player = event.player
  const cfg = global.SD.reformation
  if (player.age % cfg.beyondCheckTicks !== 0) return
  if (player.persistentData.getBoolean('sdBeyondWall')) return
  if (!player.server.persistentData.getBoolean(SD_REFORMED_KEY)) return
  if (String(player.level.dimension) !== 'minecraft:overworld') return
  const w = global.SD.world
  const d = Math.max(Math.abs(player.x - w.center[0]), Math.abs(player.z - w.center[1]))
  if (d <= w.borderRadius + 16) return
  player.persistentData.putBoolean('sdBeyondWall', true)
  player.server.runCommandSilent(`advancement grant ${player.username} only ${cfg.beyondAdvancement}`)
})
