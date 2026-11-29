// priority: 900
// Earth Restoration: global stage state, effects and the /restoration command.
//
// The stage is server-wide (one Earth) and lives in server.persistentData.
// It is mirrored to every player as KubeJS stages sd_restore_0..sd_restore_N so FTB Quests
// (via FTB XMod Compat "gamestage" tasks) can react to it.

const $IntegerArgumentType = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')

const SD_STAGE_KEY = 'sdRestorationStage'
const SD_BONUS_KEY = 'sdGaiaBonusRadius'
const SD_BONUS_KEYS = 'sdGaiaBonusKeys'
const $StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

global.sdGetStage = server => server.persistentData.getInt(SD_STAGE_KEY)
global.sdGetGaiaBonus = server => server.persistentData.getInt(SD_BONUS_KEY)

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
  server.persistentData.putInt(SD_STAGE_KEY, clamped)
  global.sdApplyWorldRules(server, clamped)
  if (announce && clamped > previous) sdAnnounce(server, clamped)
  console.info(`[SecondDawn] Restoration stage ${previous} -> ${clamped}`)
  return clamped
}

ServerEvents.loaded(event => {
  global.sdApplyWorldRules(event.server, global.sdGetStage(event.server))
})

PlayerEvents.loggedIn(event => {
  global.sdSyncPlayerStages(event.player, global.sdGetStage(event.server))
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  const stageArg = () => $IntegerArgumentType.integer(0, global.SD.maxStage)
  const reply = (ctx, msg) => ctx.source.sendSystemMessage(Text.of(msg))

  event.register(
    Commands.literal('restoration')
      .executes(ctx => {
        const s = global.sdGetStage(ctx.source.server)
        reply(ctx, `Earth Restoration Stage ${s}/${global.SD.maxStage}: ${global.SD.stageNames[s]}`)
        return 1
      })
      // /restoration reach <n>: raise the stage to at least n. It never lowers the stage, so it is
      // safe for FTB Quests command rewards, which every team may claim.
      .then(Commands.literal('reach')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('stage', stageArg()).executes(ctx => {
          const target = $IntegerArgumentType.getInteger(ctx, 'stage')
          const server = ctx.source.server
          if (target > global.sdGetStage(server)) global.sdSetStage(server, target, true)
          return 1
        })))
      // /restoration set <n>: admin/testing only, and it can lower the stage.
      .then(Commands.literal('set')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('stage', stageArg()).executes(ctx => {
          const s = global.sdSetStage(ctx.source.server, $IntegerArgumentType.getInteger(ctx, 'stage'), true)
          reply(ctx, `Restoration stage set to ${s}`)
          return 1
        })))
      // /restoration bonus grant <key>: +1 Gaia Seed radius, once per unique key (side-quest
      // rewards). Keyed so that several teams claiming the same quest don't stack it.
      .then(Commands.literal('bonus')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('grant')
          .then(Commands.argument('key', $StringArgumentType.word()).executes(ctx => {
            const server = ctx.source.server
            const key = $StringArgumentType.getString(ctx, 'key')
            const granted = server.persistentData.getString(SD_BONUS_KEYS).split(',').filter(k => k)
            if (granted.indexOf(key) >= 0) return 1
            granted.push(key)
            server.persistentData.putString(SD_BONUS_KEYS, granted.join(','))
            server.persistentData.putInt(SD_BONUS_KEY, granted.length)
            server.tell(Text.aqua(`[Second Dawn] Gaia Seed reach increased (+${granted.length} chunks total).`))
            return 1
          }))))
  )
})
