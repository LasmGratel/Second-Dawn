package dev.lasm.seconddawn.world;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentLinkedQueue;

import dev.lasm.seconddawn.Config;
import dev.lasm.seconddawn.SecondDawn;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.HolderSet;
import net.minecraft.core.QuartPos;
import net.minecraft.core.SectionPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BiomeTags;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.BiomeSource;
import net.minecraft.world.level.biome.Climate;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SnowyDirtBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.chunk.LevelChunkSection;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.levelgen.GenerationStep;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.levelgen.RandomSupport;
import net.minecraft.world.level.levelgen.WorldgenRandom;
import net.minecraft.world.level.levelgen.XoroshiroRandomSource;
import net.minecraft.world.level.levelgen.placement.PlacedFeature;
import net.neoforged.neoforge.common.Tags;

/**
 * Turns wasteland chunks back into the living world:
 * <ol>
 *   <li>every wasteland biome cell becomes the biome the living world has there ({@link Wasteland#trueBiome});</li>
 *   <li>the ash crust and the soil under it become that biome's ground (grass, sand, red sand, mycelium, ...);</li>
 *   <li>the sea fluid (corium) becomes water;</li>
 *   <li>the true biomes' vegetation (grass, flowers, trees) is planted, as worldgen would have done.</li>
 * </ol>
 * Work is queued and done a chunk at a time on the server thread. Gaia Seed jobs are saved with the world; chunks
 * queued by the finale are re-queued whenever they load, so nothing needs saving for them.
 */
public final class Reclaimer {
    private static final int SURFACE_SCAN = 10;
    private static final ConcurrentLinkedQueue<Long> LOADED = new ConcurrentLinkedQueue<>();
    private static final Set<Long> QUEUED = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private static final Map<Integer, int[][]> ORDER = new HashMap<>();
    private static boolean warnedFeature;

    private Reclaimer() {}

    // ---- queueing ----

    /** Queue a disc of chunks around a block position (a Gaia Seed). */
    public static int addJob(ServerLevel overworld, BlockPos center, int radiusChunks) {
        int r = Math.max(0, Math.min(radiusChunks, Config.MAX_RADIUS.get()));
        WastelandData data = WastelandData.get(overworld);
        data.jobs.add(new WastelandData.Job(SectionPos.blockToSectionCoord(center.getX()), SectionPos.blockToSectionCoord(center.getZ()), r, 0));
        data.setDirty();
        return order(r).length;
    }

    /** Queue a loaded chunk (after the finale). Safe to call from any thread. */
    public static void queueLoaded(ChunkPos pos) {
        long key = pos.toLong();
        if (QUEUED.add(key)) LOADED.add(key);
    }

    public static int queuedLoaded() {
        return QUEUED.size();
    }

    public static void clear() {
        LOADED.clear();
        QUEUED.clear();
    }

    /** Chunk offsets in a disc of radius r, nearest first, so the land greens outward. */
    static int[][] order(int r) {
        synchronized (ORDER) {
            return ORDER.computeIfAbsent(r, radius -> {
                List<int[]> out = new ArrayList<>();
                for (int dx = -radius; dx <= radius; dx++) {
                    for (int dz = -radius; dz <= radius; dz++) {
                        if (dx * dx + dz * dz <= radius * radius + radius) out.add(new int[] {dx, dz});
                    }
                }
                out.sort((a, b) -> Integer.compare(a[0] * a[0] + a[1] * a[1], b[0] * b[0] + b[1] * b[1]));
                return out.toArray(new int[0][]);
            });
        }
    }

    /** Called every server tick for the overworld. */
    public static void tick(ServerLevel overworld) {
        if (overworld.getGameTime() % Config.CYCLE_TICKS.get() != 0) return;
        int budget = Config.CHUNKS_PER_CYCLE.get();
        List<ChunkAccess> changed = new ArrayList<>();
        WastelandData data = WastelandData.get(overworld);

        // Gaia Seed jobs first: someone is waiting for them.
        while (budget > 0 && !data.jobs.isEmpty()) {
            WastelandData.Job job = data.jobs.getFirst();
            int[][] offsets = order(job.r);
            if (job.next >= offsets.length) {
                data.jobs.removeFirst();
                data.setDirty();
                announceDone(overworld, job);
                continue;
            }
            int cx = job.cx + offsets[job.next][0];
            int cz = job.cz + offsets[job.next][1];
            job.next++;
            data.setDirty();
            LevelChunk chunk = overworld.getChunk(cx, cz); // loads (or generates) it if needed
            if (reclaim(overworld, chunk)) changed.add(chunk);
            budget--;
        }

        // Then the finale's sweep of loaded chunks.
        while (budget > 0 && !LOADED.isEmpty()) {
            long key = LOADED.poll();
            QUEUED.remove(key);
            LevelChunk chunk = overworld.getChunkSource().getChunkNow(ChunkPos.getX(key), ChunkPos.getZ(key));
            if (chunk == null || !hasWasteland(chunk)) continue;
            if (reclaim(overworld, chunk)) changed.add(chunk);
            budget--;
        }

        if (!changed.isEmpty()) overworld.getChunkSource().chunkMap.resendBiomesForChunks(changed);
    }

    private static void announceDone(ServerLevel level, WastelandData.Job job) {
        BlockPos pos = new BlockPos(SectionPos.sectionToBlockCoord(job.cx, 8), 0, SectionPos.sectionToBlockCoord(job.cz, 8));
        level.players().forEach(p -> {
            if (p.blockPosition().distManhattan(pos.atY(p.getBlockY())) < 16 * (job.r + 8)) {
                p.sendSystemMessage(net.minecraft.network.chat.Component.translatable("message.seconddawn.reclaim_done")
                        .withStyle(net.minecraft.ChatFormatting.GREEN));
            }
        });
    }

    // ---- the work ----

    /** True if the chunk's surface still has wasteland biome cells. */
    public static boolean hasWasteland(ChunkAccess chunk) {
        for (int lx = 2; lx < 16; lx += 4) {
            for (int lz = 2; lz < 16; lz += 4) {
                int y = chunk.getHeight(Heightmap.Types.WORLD_SURFACE, lx, lz);
                int qx = QuartPos.fromBlock(chunk.getPos().getMinBlockX() + lx);
                int qz = QuartPos.fromBlock(chunk.getPos().getMinBlockZ() + lz);
                if (Wasteland.isWastelandBiome(chunk.getNoiseBiome(qx, QuartPos.fromBlock(y), qz))) return true;
            }
        }
        return false;
    }

    /** Reclaims one loaded chunk. Returns true if its biomes changed. */
    public static boolean reclaim(ServerLevel level, LevelChunk chunk) {
        Holder<Biome> wasteland = Wasteland.biome();
        if (wasteland == null) return false;
        BiomeSource source = level.getChunkSource().getGenerator().getBiomeSource();
        Climate.Sampler sampler = level.getChunkSource().randomState().sampler();
        boolean[] changed = {false};

        // 1. Biomes
        chunk.fillBiomesFromNoise((qx, qy, qz, s) -> {
            Holder<Biome> current = chunk.getNoiseBiome(qx, qy, qz);
            if (!Wasteland.isWastelandBiome(current)) return current;
            changed[0] = true;
            return Wasteland.trueBiome(source, qx, qy, qz, sampler);
        }, sampler);
        if (!changed[0]) return false;
        chunk.setUnsaved(true);

        // 2. Ground
        Block top = Wasteland.blockOr(Config.TOP_BLOCK.get(), Blocks.COARSE_DIRT);
        Block under = Wasteland.blockOr(Config.UNDER_BLOCK.get(), Blocks.COARSE_DIRT);
        BlockPos.MutableBlockPos pos = new BlockPos.MutableBlockPos();
        Set<Holder<Biome>> surfaceBiomes = new LinkedHashSet<>();
        int minX = chunk.getPos().getMinBlockX();
        int minZ = chunk.getPos().getMinBlockZ();
        for (int lx = 0; lx < 16; lx++) {
            for (int lz = 0; lz < 16; lz++) {
                int x = minX + lx, z = minZ + lz;
                int surface = chunk.getHeight(Heightmap.Types.WORLD_SURFACE, lx, lz);
                Holder<Biome> biome = chunk.getNoiseBiome(QuartPos.fromBlock(x), QuartPos.fromBlock(surface), QuartPos.fromBlock(z));
                surfaceBiomes.add(biome);
                Ground ground = Ground.of(biome);
                boolean topDone = false;
                for (int y = surface; y > surface - SURFACE_SCAN && y > level.getMinBuildHeight(); y--) {
                    pos.set(x, y, z);
                    BlockState state = chunk.getBlockState(pos);
                    if (state.is(top)) {
                        BlockState aboveState = chunk.getBlockState(pos.above());
                        boolean wet = !aboveState.getFluidState().isEmpty();
                        level.setBlock(pos, wet ? ground.underwater : ground.top, Block.UPDATE_CLIENTS);
                        if (!wet && !topDone && aboveState.isAir() && biome.value().coldEnoughToSnow(pos.above())) {
                            level.setBlock(pos.above(), Blocks.SNOW.defaultBlockState(), Block.UPDATE_CLIENTS);
                            if (ground.top.hasProperty(SnowyDirtBlock.SNOWY)) level.setBlock(pos, ground.top.setValue(SnowyDirtBlock.SNOWY, true), Block.UPDATE_CLIENTS);
                        }
                        topDone = true;
                    } else if (state.is(under)) {
                        level.setBlock(pos, ground.under, Block.UPDATE_CLIENTS);
                    }
                }
            }
        }

        // 3. Corium seas become water again
        BlockState sea = Wasteland.seaFluid();
        if (!sea.is(Blocks.WATER)) {
            Block seaBlock = sea.getBlock();
            LevelChunkSection[] sections = chunk.getSections();
            for (int i = 0; i < sections.length; i++) {
                LevelChunkSection section = sections[i];
                if (section.hasOnlyAir() || !section.maybeHas(s -> s.is(seaBlock))) continue;
                int baseY = SectionPos.sectionToBlockCoord(chunk.getSectionYFromSectionIndex(i));
                for (int y = 0; y < 16; y++) {
                    for (int z = 0; z < 16; z++) {
                        for (int x = 0; x < 16; x++) {
                            if (section.getBlockState(x, y, z).is(seaBlock)) {
                                level.setBlock(pos.set(minX + x, baseY + y, minZ + z), Blocks.WATER.defaultBlockState(), Block.UPDATE_CLIENTS);
                            }
                        }
                    }
                }
            }
        }

        // 4. Vegetation
        if (Config.PLANT_VEGETATION.getAsBoolean()) plant(level, chunk, surfaceBiomes);
        return true;
    }

    private static void plant(ServerLevel level, LevelChunk chunk, Set<Holder<Biome>> biomes) {
        int step = GenerationStep.Decoration.VEGETAL_DECORATION.ordinal();
        Set<PlacedFeature> features = new LinkedHashSet<>();
        for (Holder<Biome> biome : biomes) {
            if (Wasteland.isWastelandBiome(biome)) continue;
            List<HolderSet<PlacedFeature>> steps = level.getChunkSource().getGenerator().getBiomeGenerationSettings(biome).features();
            if (step < steps.size()) steps.get(step).forEach(h -> features.add(h.value()));
        }
        if (features.isEmpty()) return;
        BlockPos origin = SectionPos.of(chunk.getPos(), level.getMinSection()).origin();
        WorldgenRandom random = new WorldgenRandom(new XoroshiroRandomSource(RandomSupport.generateUniqueSeed()));
        long seed = random.setDecorationSeed(level.getSeed(), origin.getX(), origin.getZ());
        int index = 0;
        for (PlacedFeature feature : features) {
            random.setFeatureSeed(seed, index++, step);
            try {
                feature.placeWithBiomeCheck(level, level.getChunkSource().getGenerator(), random, origin);
            } catch (Exception e) {
                if (!warnedFeature) {
                    warnedFeature = true;
                    SecondDawn.LOGGER.warn("[SecondDawn] A vegetation feature failed while reclaiming {} (further failures are not logged)", chunk.getPos(), e);
                }
            }
        }
    }

    /** What a reclaimed column is made of. */
    record Ground(BlockState top, BlockState under, BlockState underwater) {
        static final Ground GRASS = new Ground(Blocks.GRASS_BLOCK.defaultBlockState(), Blocks.DIRT.defaultBlockState(), Blocks.DIRT.defaultBlockState());
        static final Ground SAND = new Ground(Blocks.SAND.defaultBlockState(), Blocks.SANDSTONE.defaultBlockState(), Blocks.SAND.defaultBlockState());
        static final Ground SHORE = new Ground(Blocks.SAND.defaultBlockState(), Blocks.SAND.defaultBlockState(), Blocks.SAND.defaultBlockState());
        static final Ground SEABED = new Ground(Blocks.SAND.defaultBlockState(), Blocks.GRAVEL.defaultBlockState(), Blocks.GRAVEL.defaultBlockState());
        static final Ground BADLANDS = new Ground(Blocks.RED_SAND.defaultBlockState(), Blocks.TERRACOTTA.defaultBlockState(), Blocks.RED_SAND.defaultBlockState());
        static final Ground MUSHROOM = new Ground(Blocks.MYCELIUM.defaultBlockState(), Blocks.DIRT.defaultBlockState(), Blocks.DIRT.defaultBlockState());
        static final Ground PEAK = new Ground(Blocks.SNOW_BLOCK.defaultBlockState(), Blocks.STONE.defaultBlockState(), Blocks.STONE.defaultBlockState());

        static Ground of(Holder<Biome> b) {
            if (b.is(BiomeTags.IS_OCEAN) || b.is(Tags.Biomes.IS_OCEAN)) return SEABED;
            if (b.is(BiomeTags.IS_BEACH) || b.is(BiomeTags.IS_RIVER)) return SHORE;
            if (b.is(BiomeTags.IS_BADLANDS)) return BADLANDS;
            if (b.is(Tags.Biomes.IS_DESERT) || b.is(Tags.Biomes.IS_SANDY) && !b.is(Tags.Biomes.IS_SAVANNA)) return SAND;
            if (b.is(Tags.Biomes.IS_MUSHROOM)) return MUSHROOM;
            if (b.is(Tags.Biomes.IS_MOUNTAIN_PEAK)) return PEAK;
            return GRASS;
        }
    }

    // Visible for tests
    static int[] offsetsFor(int r, int i) {
        return Arrays.copyOf(order(r)[i], 2);
    }
}
