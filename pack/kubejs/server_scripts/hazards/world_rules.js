// Stage-gated world rules for the dead Earth.
//  - stage < stagePassiveSpawns: passive animals cannot spawn naturally in the overworld
//  - stage < stageAllowTilling: dirt cannot be tilled in the overworld (use the IE Garden Cloche)
// Weather is handled in restoration/state.js (sdApplyWorldRules).

const $Animal = Java.loadClass('net.minecraft.world.entity.animal.Animal')

const SD_TILLABLE = [
  'minecraft:dirt', 'minecraft:grass_block', 'minecraft:coarse_dirt',
  'minecraft:rooted_dirt', 'minecraft:dirt_path'
]

const sdInOverworld = level => String(level.dimension) === 'minecraft:overworld'

EntityEvents.checkSpawn(event => {
  const level = event.level
  if (!sdInOverworld(level)) return
  if (!(event.entity instanceof $Animal)) return
  if (global.sdGetStage(level.server) >= global.SD.stagePassiveSpawns) return
  event.cancel()
})

BlockEvents.rightClicked(event => {
  const item = event.item
  if (item.isEmpty() || !item.hasTag('minecraft:hoes')) return
  if (SD_TILLABLE.indexOf(String(event.block.id)) < 0) return
  if (!sdInOverworld(event.level)) return
  if (global.sdGetStage(event.server) >= global.SD.stageAllowTilling) return
  event.player.setStatusMessage(Text.gold('This soil is dead. Nothing will grow here yet, so try a Garden Cloche.'))
  event.cancel()
})
