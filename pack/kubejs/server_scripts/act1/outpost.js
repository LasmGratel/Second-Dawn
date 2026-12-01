// Outpost-07: place the spawn shelter on a fresh world and play the opening cutscene on first join.
//  - Placement runs once, only on a new world (game time < 1200 ticks) and only if the template
//    kubejs/data/seconddawn/structure/outpost_07.nbt exists. Spec: outpost_07.nbt.md next to it.
//  - The cutscene is anchored to the Director's Camera anchor inside the template. Without the outpost
//    (or without the anchor) a simple fallback flyover around the player plays instead.

const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')

const SD_OUTPOST_DONE = 'sdOutpostDone'
const SD_OUTPOST_SPAWN = 'sdOutpostSpawn' // "x,y,z"

const sdHasTemplate = (server, id) => {
  try {
    return server.getStructureManager().get($ResourceLocation.parse(id)).isPresent()
  } catch (e) {
    console.warn(`[SecondDawn] structure lookup failed: ${e}`)
    return false
  }
}

// Search for dry land, starting at world spawn, or at the centre of the dead zone if spawn landed too far out
// (it must stay well inside the Quarantine border). Returns the top solid block.
const sdFindLand = (level, cfg) => {
  const w = global.SD.world
  let start = level.getSharedSpawnPos()
  if (Math.max(Math.abs(start.x - w.center[0]), Math.abs(start.z - w.center[1])) > w.maxSpawnDistance) {
    start = { x: w.center[0], z: w.center[1] }
  }
  for (let i = 0; i < cfg.landSearchTries; i++) {
    // walk a square spiral outward: east, south, west, north, ...
    const ring = Math.ceil(i / 4)
    const dir = i % 4
    const x = start.x + (dir === 0 ? ring : dir === 2 ? -ring : 0) * cfg.landSearchStep
    const z = start.z + (dir === 1 ? ring : dir === 3 ? -ring : 0) * cfg.landSearchStep
    const y = level.getHeight($HeightmapTypes.WORLD_SURFACE, x, z) - 1
    // The wasteland sea is corium, not water: reject any fluid surface.
    if (level.getBlock(x, y, z).blockState.fluidState.isEmpty() && y > 62) return { x: x, y: y, z: z }
  }
  return { x: start.x, y: level.getHeight($HeightmapTypes.WORLD_SURFACE, start.x, start.z) - 1, z: start.z }
}

ServerEvents.loaded(event => {
  const server = event.server
  const data = server.persistentData
  if (data.getBoolean(SD_OUTPOST_DONE)) return
  const cfg = global.SD.act1.outpost
  const level = server.overworld()

  if (level.getGameTime() > 1200) {
    // Existing world: never drop a building onto someone's base.
    data.putBoolean(SD_OUTPOST_DONE, true)
    return
  }
  if (!sdHasTemplate(server, cfg.template)) {
    console.warn(`[SecondDawn] ${cfg.template} not found: no spawn shelter. See kubejs/data/seconddawn/structure/outpost_07.nbt.md`)
    return
  }

  const land = sdFindLand(level, cfg)
  const ox = land.x - Math.floor(cfg.size[0] / 2)
  const oy = land.y - cfg.groundLine // template ground line replaces the surface block
  const oz = land.z - Math.floor(cfg.size[2] / 2)
  const x1 = ox + cfg.size[0] - 1, z1 = oz + cfg.size[2] - 1
  const run = cmd => server.runCommandSilent(`execute in minecraft:overworld run ${cmd}`)
  run(`forceload add ${ox} ${oz} ${x1} ${z1}`)
  // Solid ground under the site: fill caves, corium and slopes below the ground line, then place the template
  // (it clears everything above ground itself and carves its own basement).
  run(`fill ${ox} ${oy} ${oz} ${x1} ${oy + cfg.groundLine - 1} ${z1} minecraft:stone replace minecraft:air`)
  run(`fill ${ox} ${oy} ${oz} ${x1} ${oy + cfg.groundLine - 1} ${z1} minecraft:stone replace nuclearcraftneohaul:corium`)
  run(`place template ${cfg.template} ${ox} ${oy} ${oz}`)
  run(`forceload remove ${ox} ${oz} ${x1} ${z1}`)

  const sx = ox + cfg.spawn[0], sy = oy + cfg.spawn[1], sz = oz + cfg.spawn[2]
  run(`setworldspawn ${sx} ${sy} ${sz}`)
  server.runCommandSilent('gamerule spawnRadius 0')
  data.putString(SD_OUTPOST_SPAWN, `${sx},${sy},${sz}`)
  data.putBoolean(SD_OUTPOST_DONE, true)
  console.info(`[SecondDawn] Outpost-07 placed at ${ox} ${oy} ${oz}, spawn ${sx} ${sy} ${sz}`)
})

const sdIntroEnd = player => {
  const cfg = global.SD.act1.intro
  const name = player.username
  const server = player.server
  server.runCommandSilent(`title ${name} times 10 90 30`)
  server.runCommandSilent(`title ${name} subtitle {"text":"${cfg.subtitle}","color":"gray"}`)
  server.runCommandSilent(`title ${name} title {"text":"OUTPOST-07","color":"red"}`)
  if (cfg.awakeningQuestId) server.runCommandSilent(`ftbquests change_progress ${name} complete ${cfg.awakeningQuestId}`)
}

const sdFallbackIntro = player => {
  const x = player.x, z = player.z, eye = player.y + 1.62
  const cs = DirectorsCamera.cutscene()
  cs.id('seconddawn:intro_fallback')
  cs.setDurationSeconds(12)
  cs.setCurve('CATMULLROM')
  cs.setEasing('EASE_IN_OUT')
  const path = cs.getPath()
  path.addPoint(x, eye + 12, z - 8, 0, 60)     // high, looking down on the shelter
  path.addPoint(x + 22, eye + 8, z + 4, 110, 12) // swing out over the wasteland
  path.addPoint(x + 6, eye + 3, z + 14, 160, 4)
  path.addPoint(x, eye, z, player.yRot, 0)       // back to the player's eyes
  cs.soundAtSecond(0, 'mekanism:item.geiger_fast', { volume: 0.7 })
  cs.soundAtSecond(1, 'immersiveengineering:klaxon', { volume: 0.4 })
  return DirectorsCamera.play(player, cs)
}

const sdPlayIntro = player => {
  if (typeof DirectorsCamera === 'undefined') {
    sdIntroEnd(player)
    return
  }
  const cfg = global.SD.act1
  let ok = false
  try {
    if (player.server.persistentData.getString(SD_OUTPOST_SPAWN)) {
      ok = DirectorsCamera.playAnchored(player, cfg.intro.cutscene, cfg.outpost.anchorId)
      if (ok) DirectorsCamera.shake(player.level, player.x, player.y, player.z, 8, DirectorsCamera.shakeData(10, 60, 30, 0.08, 1))
    }
    if (!ok) ok = sdFallbackIntro(player)
  } catch (e) {
    console.warn(`[SecondDawn] intro cutscene failed: ${e}`)
  }
  if (!ok) sdIntroEnd(player)
}

if (typeof DirectorsCameraEvents !== 'undefined') {
  DirectorsCameraEvents.ended(event => {
    if (String(event.id).indexOf('seconddawn:intro') !== 0) return
    sdIntroEnd(event.player)
  })
}

PlayerEvents.loggedIn(event => {
  const player = event.player
  if (player.persistentData.getBoolean('sdIntroSeen')) return
  player.persistentData.putBoolean('sdIntroSeen', true)
  const spawn = event.server.persistentData.getString(SD_OUTPOST_SPAWN)
  if (spawn) {
    const p = spawn.split(',')
    event.server.runCommandSilent(`execute in minecraft:overworld run tp ${player.username} ${p[0]}.5 ${p[1]} ${p[2]}.5`)
  }
  event.server.scheduleInTicks(40, () => sdPlayIntro(player))
})
