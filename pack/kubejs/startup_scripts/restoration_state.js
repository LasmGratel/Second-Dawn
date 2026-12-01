// priority: 900
// Earth Restoration: shared stage helpers, used by the server scripts (restoration/, hazards/, act1/).
// They're defined here because KubeJS 7 only lets startup scripts set values on `global`.
// The functions only run later, inside server events, with the server or player passed in.
// The stage is server-wide (one Earth) and lives in server.persistentData. It is mirrored to every player as
// KubeJS stages sd_restore_0..sd_restore_N so FTB Quests can react to it.
// The /restoration command and the load/login hooks stay in server_scripts/restoration/state.js.


global.sdGetStage = server => server.persistentData.getInt(global.SD.keys.stage)
global.sdGetGaiaBonus = server => server.persistentData.getInt(global.SD.keys.bonusRadius)

global.sdSyncPlayerStages = (player, stage) => {
  for (let i = 0; i <= global.SD.maxStage; i++) {
    const name = `sd_restore_${i}`
    if (i <= stage) {
      if (!player.stages.has(name)) player.stages.add(name)
    } else if (player.stages.has(name)) {
      player.stages.remove(name)
    }
  }
}

// Apply world rules that depend on the stage. These are safe to call repeatedly.
global.sdApplyWorldRules = (server, stage) => {
  if (stage >= global.SD.stageWeatherCycle) {
    server.runCommandSilent('gamerule doWeatherCycle true')
  } else {
    server.runCommandSilent('gamerule doWeatherCycle false')
    server.runCommandSilent('weather clear')
  }
  server.players.forEach(p => global.sdSyncPlayerStages(p, stage))
}

const sdAnnounce = (server, stage) => {
  const name = global.SD.stageNames[stage]
  server.runCommandSilent(`title @a times 20 100 30`)
  server.runCommandSilent(`title @a subtitle {"text":"Restoration Stage ${stage}","color":"gray"}`)
  server.runCommandSilent(`title @a title {"text":"${name}","color":"green"}`)
  server.runCommandSilent('playsound minecraft:ui.toast.challenge_complete master @a')
  server.tell(Text.green(`[Second Dawn] Earth has reached Restoration Stage ${stage}: ${name}.`))
}

global.sdSetStage = (server, stage, announce) => {
  const clamped = Math.max(0, Math.min(global.SD.maxStage, stage))
  const previous = global.sdGetStage(server)
  server.persistentData.putInt(global.SD.keys.stage, clamped)
  global.sdApplyWorldRules(server, clamped)
  if (announce && clamped > previous) sdAnnounce(server, clamped)
  console.info(`[SecondDawn] Restoration stage ${previous} -> ${clamped}`)
  return clamped
}

// Biome ID at a position, as a string ("" if unknown). Used by ash_sky.js and reformation.js.
global.sdBiomeId = (level, pos) => {
  const key = level.getBiome(pos).unwrapKey()
  return key.isPresent() ? String(key.get().location()) : ''
}
