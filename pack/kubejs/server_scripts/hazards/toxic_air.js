// Stage 0 hazard: the overworld surface air is toxic.
// Exposure = in the overworld, sky visible above you, not in creative/spectator mode,
// and not wearing a respirator (#seconddawn:respirators) or a full set tagged seconddawn:toxic_protection (see tags.js).
// Note: the Unbound spacesuit is worn at its Dressing Table, separate from armor slots, so it
// does NOT count here. On Earth, players need a respirator (Act I quest 1.1 hands one out) or a full hazmat suit.

const sdIsProtected = player => {
  const cfg = global.SD.toxic
  const head = player.headArmorItem
  if (!head.isEmpty() && head.hasTag(cfg.respiratorTag)) return true
  const slots = [head, player.chestArmorItem, player.legsArmorItem, player.feetArmorItem]
  return slots.every(stack => !stack.isEmpty() && stack.hasTag(cfg.protectionTag))
}

PlayerEvents.tick(event => {
  const player = event.player
  const cfg = global.SD.toxic
  if (player.age % cfg.checkIntervalTicks !== 0) return
  if (player.isCreative() || player.isSpectator()) return
  if (global.sdGetStage(player.server) >= 1) return
  if (String(player.level.dimension) !== cfg.dimension) return
  if (!player.level.canSeeSky(player.blockPosition().above())) return
  if (sdIsProtected(player)) return

  player.potionEffects.add(cfg.effect, cfg.effectDuration, cfg.effectAmplifier, false, true)
  if (cfg.extraEffect) player.potionEffects.add(cfg.extraEffect, cfg.effectDuration, 0, false, false)
  player.setStatusMessage(Text.red('The air burns your lungs. Get under cover or wear a respirator.'))
})
