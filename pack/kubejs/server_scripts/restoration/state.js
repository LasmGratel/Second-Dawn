// Earth Restoration: global stage state, effects and the /restoration command.
//
// The stage is server-wide (one Earth) and lives in server.persistentData.
// It is mirrored to every player as KubeJS stages sd_restore_0..sd_restore_N so FTB Quests
// (via FTB XMod Compat "gamestage" tasks) can react to it.

const $IntegerArgumentType = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')

const SD_BONUS_KEY = global.SD.keys.bonusRadius
const SD_BONUS_KEYS = global.SD.keys.bonusKeys
const $StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

// sdGetStage, sdGetGaiaBonus, sdSyncPlayerStages, sdApplyWorldRules and sdSetStage are defined on `global` in
// startup_scripts/restoration_state.js (KubeJS 7 only allows setting `global` from startup scripts).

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
