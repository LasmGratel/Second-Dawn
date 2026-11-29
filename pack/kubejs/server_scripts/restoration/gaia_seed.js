// Stage 4+: Gaia Seed biome reclamation.
// Placing a Gaia Seed queues a job that converts the surrounding chunk columns (nearest first):
//   1. /fillbiome to the target biome (optionally only replacing the wasteland biome)
//   2. /fill ... replace for each configured surface block swap
// The queue is stored as JSON in server.persistentData, so it resumes after a restart.
// Unloaded chunks are force-loaded for one cycle, converted, then released.

const SD_JOBS_KEY = 'sdGaiaJobs'
const sdOrderCache = {}

// Chunk offsets within radius r, sorted by ring (Chebyshev distance) so the land greens outward.
const sdChunkOrder = r => {
  if (sdOrderCache[r]) return sdOrderCache[r]
  const out = []
  for (let dx = -r; dx <= r; dx++) {
    for (let dz = -r; dz <= r; dz++) out.push([dx, dz])
  }
  out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])))
  sdOrderCache[r] = out
  return out
}

const sdLoadJobs = server => {
  const raw = server.persistentData.getString(SD_JOBS_KEY)
  if (!raw) return []
  try { return JSON.parse(raw) } catch (e) { console.error('[SecondDawn] Corrupt Gaia job queue, resetting'); return [] }
}
const sdSaveJobs = (server, jobs) => server.persistentData.putString(SD_JOBS_KEY, JSON.stringify(jobs))

const sdConvertChunk = (server, dim, cx, cz) => {
  const g = global.SD.gaia
  const x0 = cx * 16, z0 = cz * 16, x1 = x0 + 15, z1 = z0 + 15
  const run = cmd => server.runCommandSilent(`execute in ${dim} run ${cmd}`)
  const replace = g.replaceBiome ? ` replace ${g.replaceBiome}` : ''
  run(`fillbiome ${x0} -64 ${z0} ${x1} 319 ${z1} ${g.targetBiome}${replace}`)
  g.surfaceSwaps.forEach(pair => {
    run(`fill ${x0} ${g.surfaceMinY} ${z0} ${x1} ${g.surfaceMaxY} ${z1} ${pair[1]} replace ${pair[0]}`)
  })
}

BlockEvents.placed('seconddawn:gaia_seed', event => {
  const server = event.server
  if (global.sdGetStage(server) < global.SD.stageGaiaSeed) {
    if (event.player) event.player.setStatusMessage(Text.gold('The seed lies dormant. Earth is not ready yet (Restoration Stage 4).'))
    event.cancel()
    return
  }
  const g = global.SD.gaia
  const radius = Math.min(g.maxRadiusChunks, g.baseRadiusChunks + global.sdGetGaiaBonus(server))
  const pos = event.block.pos
  const jobs = sdLoadJobs(server)
  jobs.push({ dim: String(event.level.dimension), cx: pos.x >> 4, cz: pos.z >> 4, r: radius, n: 0, forced: null })
  sdSaveJobs(server, jobs)
  server.runCommandSilent(`execute in ${String(event.level.dimension)} positioned ${pos.x} ${pos.y} ${pos.z} run particle minecraft:happy_villager ~ ~1 ~ 1 1 1 0 60`)
  if (event.player) event.player.tell(Text.green(`The Gaia Seed takes root. Reclaiming a ${radius}-chunk radius...`))
})

ServerEvents.tick(event => {
  const server = event.server
  const g = global.SD.gaia
  if (server.tickCount % g.cycleTicks !== 0) return
  const raw = server.persistentData.getString(SD_JOBS_KEY)
  if (!raw || raw === '[]') return

  const jobs = sdLoadJobs(server)
  let budget = g.chunksPerCycle
  while (budget > 0 && jobs.length > 0) {
    const job = jobs[0]
    const order = sdChunkOrder(job.r)
    if (job.n >= order.length) {
      server.tell(Text.green('[Second Dawn] A Gaia Seed has finished reclaiming its land.'))
      jobs.shift()
      continue
    }
    const cx = job.cx + order[job.n][0]
    const cz = job.cz + order[job.n][1]
    const level = server.getLevel(job.dim)
    if (!level) { jobs.shift(); continue }

    if (!level.hasChunk(cx, cz)) {
      if (job.forced === null) {
        server.runCommandSilent(`execute in ${job.dim} run forceload add ${cx * 16} ${cz * 16}`)
        job.forced = [cx, cz]
      }
      break // wait a cycle for the chunk to load
    }

    sdConvertChunk(server, job.dim, cx, cz)
    if (job.forced !== null) {
      server.runCommandSilent(`execute in ${job.dim} run forceload remove ${job.forced[0] * 16} ${job.forced[1] * 16}`)
      job.forced = null
    }
    job.n++
    budget--
  }
  sdSaveJobs(server, jobs)
})
