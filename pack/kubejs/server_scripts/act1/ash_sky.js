// Ash clouds block the sun over the dead zone: solar generators can't be placed where the biome is still the
// wasteland. They work in orbit, on the Moon, and on land a Gaia Seed (or the finale) has brought back.

BlockEvents.placed(event => {
  const cfg = global.SD.act1
  if (String(event.level.dimension) !== cfg.noSolarDimension) return
  if (cfg.solarBlocks.indexOf(String(event.block.id)) < 0) return
  const player = event.player
  if (player && player.isCreative()) return
  let dead = true
  try {
    dead = global.sdBiomeId(event.level, event.block.pos) === global.SD.world.wastelandBiome
  } catch (e) {
    console.warn(`[SecondDawn] biome check failed, treating as wasteland: ${e}`)
  }
  if (!dead) return
  if (player) player.setStatusMessage(Text.gray('Ash blots out the sun. A solar panel is useless down here.'))
  event.cancel()
})
