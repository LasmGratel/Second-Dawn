package dev.lasm.seconddawn.world;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.jetbrains.annotations.Nullable;

import dev.lasm.seconddawn.Config;
import dev.lasm.seconddawn.SecondDawn;
import dev.lasm.seconddawn.mixin.FluidStatusAccessor;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.BiomeSource;
import net.minecraft.world.level.biome.Climate;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.Aquifer;
import net.minecraft.world.level.levelgen.NoiseBasedChunkGenerator;
import net.minecraft.world.level.levelgen.SurfaceRules;

/**
 * Shared wasteland state. The overworld's biome source, noise settings and chunk generator are marked when the
 * overworld loads ({@link #mark}); the mixins consult {@link #isActiveAt} for marked instances only.
 *
 * <ul>
 *   <li>Biomes: inside the disc, every biome lookup returns the wasteland biome. Structure placement, /locate and
 *       spawning go through the same lookup, so no structures generate inside.</li>
 *   <li>Surface: a rule for the wasteland biome is put in front of the overworld's surface rule.</li>
 *   <li>Fluids: inside the disc, water from the sea and aquifers becomes {@link Config#SEA_FLUID}.</li>
 * </ul>
 * Terrain shape is never touched: the wasteland has the same hills and seas the living world would have.
 */
public final class Wasteland {
    private static volatile @Nullable WastelandRegion region;
    /** Cleared by the finale when vividAfterReform is on: new chunks generate as the living world. */
    private static volatile boolean generating = true;
    /** The finale has run on this world (mirrors WastelandData, readable from any thread). */
    private static volatile boolean reformed;
    private static volatile @Nullable Holder<Biome> biome;
    private static volatile @Nullable ResourceKey<Biome> biomeKey;
    private static volatile @Nullable SurfaceRules.RuleSource surfaceRule;
    private static volatile BlockState seaFluid = Blocks.WATER.defaultBlockState();
    private static final Map<Integer, Aquifer.FluidStatus> SEA_STATUS = new ConcurrentHashMap<>();
    /** Set while asking the biome source for the true (living) biome. */
    private static final ThreadLocal<Boolean> BYPASS = ThreadLocal.withInitial(() -> false);

    private Wasteland() {}

    // ---- setup ----

    /**
     * Reads the config and marks the overworld's generator. Called from LevelEvent.Load for the overworld, which
     * NeoForge fires before the spawn chunks generate.
     */
    public static void mark(ServerLevel overworld, boolean reformed) {
        SEA_STATUS.clear();
        Wasteland.reformed = reformed;
        surfaceRule = null;
        if (!Config.ENABLED.getAsBoolean()) {
            region = null;
            SecondDawn.LOGGER.info("[SecondDawn] Wasteland disabled in config; the overworld generates normally");
            return;
        }
        ResourceKey<Biome> key = ResourceKey.create(Registries.BIOME, ResourceLocation.parse(Config.BIOME.get()));
        var biomes = overworld.registryAccess().registryOrThrow(Registries.BIOME);
        var holder = biomes.getHolder(key);
        if (holder.isEmpty()) {
            region = null;
            SecondDawn.LOGGER.error("[SecondDawn] Wasteland biome {} doesn't exist; the overworld generates normally", key.location());
            return;
        }
        biome = holder.get();
        biomeKey = key;
        seaFluid = blockOr(Config.SEA_FLUID.get(), Blocks.WATER).defaultBlockState();
        region = new WastelandRegion(Config.CENTER_X.get(), Config.CENTER_Z.get(), Config.RADIUS.get(), Config.EDGE_JITTER.get());
        generating = !(reformed && Config.VIVID_AFTER_REFORM.getAsBoolean());

        ChunkGenerator generator = overworld.getChunkSource().getGenerator();
        mark(generator.getBiomeSource());
        if (generator instanceof NoiseBasedChunkGenerator noise) {
            mark(noise);
            mark(noise.generatorSettings().value());
        } else {
            SecondDawn.LOGGER.warn("[SecondDawn] The overworld uses {}, not a noise generator: wasteland biomes only, no ash surface or corium sea",
                    generator.getClass().getName());
        }
        SecondDawn.LOGGER.info("[SecondDawn] Wasteland: {} ({}), biome source {}, new chunks {}", region, key.location(),
                generator.getBiomeSource().getClass().getSimpleName(), generating ? "dead" : "living");
    }

    private static void mark(Object o) {
        if (o instanceof WastelandMarkable m) m.seconddawn$setWasteland(true);
    }

    public static boolean isReformed() {
        return reformed;
    }

    static void setReformed() {
        reformed = true;
    }

    public static void setGenerating(boolean value) {
        generating = value;
    }

    public static boolean isGenerating() {
        return generating;
    }

    public static void reset() {
        region = null;
        biome = null;
        biomeKey = null;
        surfaceRule = null;
        generating = true;
        reformed = false;
        SEA_STATUS.clear();
    }

    // ---- queries ----

    public static @Nullable WastelandRegion region() {
        return region;
    }

    public static @Nullable Holder<Biome> biome() {
        return biome;
    }

    public static boolean isWastelandBiome(Holder<Biome> holder) {
        ResourceKey<Biome> key = biomeKey;
        return key != null && holder.is(key);
    }

    /** True if new terrain generated at this block column belongs to the wasteland. */
    public static boolean isActiveAt(int blockX, int blockZ) {
        WastelandRegion r = region;
        return r != null && generating && !BYPASS.get() && r.contains(blockX, blockZ);
    }

    /** True if the column lies inside the disc, whether or not the finale has happened. */
    public static boolean isInsideDisc(int blockX, int blockZ) {
        WastelandRegion r = region;
        return r != null && r.contains(blockX, blockZ);
    }

    /** The biome the living world would have at this quart position. */
    public static Holder<Biome> trueBiome(BiomeSource source, int quartX, int quartY, int quartZ, Climate.Sampler sampler) {
        boolean previous = BYPASS.get();
        BYPASS.set(true);
        try {
            return source.getNoiseBiome(quartX, quartY, quartZ, sampler);
        } finally {
            BYPASS.set(previous);
        }
    }

    /** Used by the biome-source mixin: the wasteland biome if this quart is inside, otherwise null. */
    public static @Nullable Holder<Biome> biomeAt(int quartX, int quartZ) {
        Holder<Biome> b = biome;
        if (b == null) return null;
        return isActiveAt(QuartPos.toBlock(quartX) + 2, QuartPos.toBlock(quartZ) + 2) ? b : null;
    }

    // ---- surface ----

    /**
     * Ash crust on dry land, gravel on the sea floor, coarse dirt under the crust. Wrapped in
     * abovePreliminarySurface so cave floors keep their stone. Anything it doesn't cover falls through to the
     * overworld's own rule (bedrock, deepslate, ...).
     */
    public static @Nullable SurfaceRules.RuleSource surfaceRule() {
        ResourceKey<Biome> key = biomeKey;
        if (key == null) return null;
        SurfaceRules.RuleSource rule = surfaceRule;
        if (rule == null) {
            SurfaceRules.RuleSource top = SurfaceRules.state(blockOr(Config.TOP_BLOCK.get(), Blocks.COARSE_DIRT).defaultBlockState());
            SurfaceRules.RuleSource under = SurfaceRules.state(blockOr(Config.UNDER_BLOCK.get(), Blocks.COARSE_DIRT).defaultBlockState());
            SurfaceRules.RuleSource seabed = SurfaceRules.state(Blocks.GRAVEL.defaultBlockState());
            SurfaceRules.ConditionSource dry = SurfaceRules.waterBlockCheck(-1, 0);
            rule = SurfaceRules.ifTrue(SurfaceRules.isBiome(key), SurfaceRules.ifTrue(SurfaceRules.abovePreliminarySurface(),
                    SurfaceRules.sequence(
                            SurfaceRules.ifTrue(SurfaceRules.ON_FLOOR, SurfaceRules.sequence(SurfaceRules.ifTrue(dry, top), seabed)),
                            SurfaceRules.ifTrue(SurfaceRules.UNDER_FLOOR, SurfaceRules.sequence(SurfaceRules.ifTrue(dry, under), seabed)))));
            surfaceRule = rule;
        }
        return rule;
    }

    // ---- fluids ----

    public static Aquifer.FluidPicker wrapFluidPicker(Aquifer.FluidPicker base) {
        return (x, y, z) -> {
            Aquifer.FluidStatus status = base.computeFluid(x, y, z);
            if (!isActiveAt(x, z)) return status;
            FluidStatusAccessor access = (FluidStatusAccessor) (Object) status;
            if (!access.seconddawn$fluidType().is(Blocks.WATER)) return status;
            int level = access.seconddawn$fluidLevel();
            return SEA_STATUS.computeIfAbsent(level, l -> new Aquifer.FluidStatus(l, seaFluid));
        };
    }

    public static BlockState seaFluid() {
        return seaFluid;
    }

    static Block blockOr(String id, Block fallback) {
        ResourceLocation rl = ResourceLocation.tryParse(id);
        if (rl == null || !BuiltInRegistries.BLOCK.containsKey(rl)) {
            SecondDawn.LOGGER.warn("[SecondDawn] Unknown block {}, using {}", id, BuiltInRegistries.BLOCK.getKey(fallback));
            return fallback;
        }
        return BuiltInRegistries.BLOCK.get(rl);
    }
}
