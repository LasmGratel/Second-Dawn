// Ash clouds block the sun on Earth: solar generators can't be placed in the overworld.
// They work normally in orbit and on the Moon, which is the point of moving there (Act I, Chapter 3).

BlockEvents.placed(event => {
  const cfg = global.SD.act1
  if (String(event.level.dimension) !== cfg.noSolarDimension) return
  if (cfg.solarBlocks.indexOf(String(event.block.id)) < 0) return
  const player = event.player
  if (player && player.isCreative()) return
  if (player) player.setStatusMessage(Text.gray('Ash blots out the sun. A solar panel is useless down here.'))
  event.cancel()
})
