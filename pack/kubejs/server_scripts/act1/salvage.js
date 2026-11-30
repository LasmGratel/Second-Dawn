// Salvage: right-click wreckage with the Salvage Crowbar to pry it apart. The block is removed and its
// loot table (global.SD.act1.salvage.tables) is rolled where it stood. Wreckage drops nothing otherwise.

BlockEvents.rightClicked(event => {
  const cfg = global.SD.act1.salvage
  const item = event.item
  if (item.isEmpty() || String(item.id) !== cfg.tool) return
  if (String(event.hand) !== 'MAIN_HAND') return
  const table = cfg.tables[String(event.block.id)]
  if (!table) return

  const player = event.player
  const block = event.block
  const dim = String(event.level.dimension)
  const pos = `${block.x + 0.5} ${block.y + 0.5} ${block.z + 0.5}`
  block.set('minecraft:air')
  event.server.runCommandSilent(`execute in ${dim} run loot spawn ${pos} loot ${table}`)
  event.server.runCommandSilent(`execute in ${dim} run playsound minecraft:block.chain.break block @a ${pos} 1 0.7`)

  if (!player.isCreative()) {
    item.damageValue = item.damageValue + 1
    if (item.damageValue >= item.maxDamage) {
      item.shrink(1)
      event.server.runCommandSilent(`execute in ${dim} run playsound minecraft:entity.item.break player @a ${pos}`)
    }
  }
  player.swing()
  event.cancel()
})
