package dev.lasm.seconddawn.gametest;

import dev.lasm.seconddawn.Config;
import dev.lasm.seconddawn.SecondDawn;
import dev.lasm.seconddawn.world.Reclaimer;
import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandMarkable;
import dev.lasm.seconddawn.world.WastelandRegion;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.MultiNoiseBiomeSource;
import net.minecraft.world.level.biome.MultiNoiseBiomeSourceParameterLists;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.border.WorldBorder;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.Aquifer;
import net.minecraft.world.level.levelgen.NoiseGeneratorSettings;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.SurfaceRules;
import net.neoforged.neoforge.gametest.GameTestHolder;
import net.neoforged.neoforge.gametest.PrefixGameTestTemplate;

/**
 * GameTests for the wasteland. Run with ./gradlew runGameTestServer.
 * The GameTest world is superflat, so these build an overworld biome source and noise settings by hand, mark them the
 * way {@link Wasteland#mark} marks the real overworld's, and check what the mixins return.
 */
@GameTestHolder(SecondDawn.MODID)
@PrefixGameTestTemplate(false)
public class WastelandTests {
    private static final int FAR = 100_000;

    @GameTest(template = "empty")
    public static void regionShape(GameTestHelper helper) {
        WastelandRegion r = new WastelandRegion(0, 0, 3600, 96);
        helper.assertTrue(r.contains(0, 0), "origin inside");
        helper.assertTrue(r.contains(3400, 0), "well inside the edge");
        helper.assertFalse(r.contains(3800, 0), "well outside the edge");
        helper.assertFalse(r.contains(FAR, FAR), "far away");
        // the edge wanders: somewhere on the ring at r = 3600 is inside and somewhere is outside
        boolean in = false, out = false;
        for (int a = 0; a < 360; a++) {
            double t = Math.toRadians(a);
            if (r.contains((int) (3600 * Math.cos(t)), (int) (3600 * Math.sin(t)))) in = true; else out = true;
        }
        helper.assertTrue(in && out, "edge is jittered");
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void configuredState(GameTestHelper helper) {
        // Wasteland.mark() ran for the GameTest overworld at load
        helper.assertTrue(Wasteland.region() != null, "wasteland region configured");
        helper.assertTrue(Wasteland.biome() != null, "wasteland biome " + Config.BIOME.get() + " exists");
        helper.assertTrue(Wasteland.seaFluid().is(BuiltInRegistries.BLOCK.get(ResourceLocation.parse(Config.SEA_FLUID.get()))), "sea fluid resolved");
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void biomeSourceOverride(GameTestHelper helper) {
        ServerLevel level = helper.getLevel();
        var lists = level.registryAccess().lookupOrThrow(Registries.MULTI_NOISE_BIOME_SOURCE_PARAMETER_LIST);
        MultiNoiseBiomeSource source = MultiNoiseBiomeSource.createFromPreset(lists.getOrThrow(MultiNoiseBiomeSourceParameterLists.OVERWORLD));
        NoiseGeneratorSettings settings = level.registryAccess().lookupOrThrow(Registries.NOISE_SETTINGS).getOrThrow(NoiseGeneratorSettings.OVERWORLD).value();
        RandomState random = RandomState.create(settings, level.registryAccess().lookupOrThrow(Registries.NOISE), 12345L);
        Holder<Biome> wasteland = Wasteland.biome();

        Holder<Biome> before = source.getNoiseBiome(0, 16, 0, random.sampler());
        helper.assertFalse(Wasteland.isWastelandBiome(before), "unmarked source is untouched");

        ((WastelandMarkable) source).seconddawn$setWasteland(true);
        helper.assertTrue(Wasteland.isWastelandBiome(source.getNoiseBiome(0, 16, 0, random.sampler())), "origin is wasteland");
        helper.assertTrue(Wasteland.isWastelandBiome(source.getNoiseBiome(QuartPos.fromBlock(2000), 0, QuartPos.fromBlock(-1500), random.sampler())), "inside the disc is wasteland");
        helper.assertFalse(Wasteland.isWastelandBiome(source.getNoiseBiome(QuartPos.fromBlock(FAR), 16, 0, random.sampler())), "outside is living");
        helper.assertTrue(source.possibleBiomes().contains(wasteland), "possibleBiomes includes the wasteland");
        helper.assertTrue(source.getBiomesWithin(0, 64, 0, 8, random.sampler()).contains(wasteland), "getBiomesWithin sees the wasteland");

        Holder<Biome> truth = Wasteland.trueBiome(source, 0, 16, 0, random.sampler());
        helper.assertFalse(Wasteland.isWastelandBiome(truth), "true biome at origin is living");
        helper.assertTrue(truth.equals(before), "true biome matches the unmarked source");

        Wasteland.setGenerating(false);
        try {
            helper.assertFalse(Wasteland.isWastelandBiome(source.getNoiseBiome(0, 16, 0, random.sampler())), "after the finale new chunks are living");
        } finally {
            Wasteland.setGenerating(true);
        }
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void surfaceRuleWrapped(GameTestHelper helper) {
        NoiseGeneratorSettings settings = helper.getLevel().registryAccess().lookupOrThrow(Registries.NOISE_SETTINGS)
                .getOrThrow(NoiseGeneratorSettings.OVERWORLD).value();
        WastelandMarkable mark = (WastelandMarkable) (Object) settings;
        boolean was = mark.seconddawn$isWasteland();
        try {
            mark.seconddawn$setWasteland(false);
            SurfaceRules.RuleSource original = settings.surfaceRule();
            mark.seconddawn$setWasteland(true);
            SurfaceRules.RuleSource wrapped = settings.surfaceRule();
            helper.assertTrue(Wasteland.surfaceRule() != null, "wasteland surface rule built");
            helper.assertTrue(wrapped.equals(SurfaceRules.sequence(Wasteland.surfaceRule(), original)), "wasteland rule runs first: " + wrapped);
        } finally {
            mark.seconddawn$setWasteland(was);
        }
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void seaFluid(GameTestHelper helper) {
        Aquifer.FluidStatus water = new Aquifer.FluidStatus(63, Blocks.WATER.defaultBlockState());
        Aquifer.FluidStatus lava = new Aquifer.FluidStatus(-54, Blocks.LAVA.defaultBlockState());
        Aquifer.FluidPicker picker = Wasteland.wrapFluidPicker((x, y, z) -> y < -54 ? lava : water);
        helper.assertTrue(picker.computeFluid(0, 40, 0).at(40).equals(Wasteland.seaFluid()), "sea inside is " + Wasteland.seaFluid());
        helper.assertTrue(picker.computeFluid(0, 63, 0).at(63).isAir(), "sea level unchanged");
        helper.assertTrue(picker.computeFluid(0, -60, 0).at(-60).is(Blocks.LAVA), "deep lava unchanged");
        helper.assertTrue(picker.computeFluid(FAR, 40, 0).at(40).is(Blocks.WATER), "sea outside is water");
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void reclaimChunk(GameTestHelper helper) {
        ServerLevel level = helper.getLevel();
        Holder<Biome> wasteland = Wasteland.biome();
        BlockPos ground = helper.absolutePos(new BlockPos(1, 0, 1));
        BlockPos pool = helper.absolutePos(new BlockPos(3, 0, 3));
        LevelChunk chunk = level.getChunkAt(ground);
        Holder<Biome> living = level.getBiome(ground);

        // make the chunk dead
        chunk.fillBiomesFromNoise((x, y, z, s) -> wasteland, level.getChunkSource().randomState().sampler());
        Block top = BuiltInRegistries.BLOCK.get(ResourceLocation.parse(Config.TOP_BLOCK.get()));
        level.setBlock(ground, top.defaultBlockState(), Block.UPDATE_CLIENTS);
        level.setBlock(pool, Wasteland.seaFluid(), Block.UPDATE_CLIENTS);
        helper.assertTrue(Reclaimer.hasWasteland(chunk), "chunk is dead");

        helper.assertTrue(Reclaimer.reclaim(level, chunk), "reclaim changed the chunk");
        helper.assertFalse(Reclaimer.hasWasteland(chunk), "no wasteland left");
        helper.assertTrue(level.getBiome(ground).equals(living), "biome is back to " + living.getRegisteredName());
        BlockState g = level.getBlockState(ground);
        helper.assertTrue(g.is(Blocks.GRASS_BLOCK) || g.is(Blocks.DIRT), "ash became grass: " + g);
        helper.assertTrue(level.getBlockState(pool).is(Blocks.WATER), "sea fluid became water: " + level.getBlockState(pool));
        helper.assertFalse(Reclaimer.reclaim(level, chunk), "second reclaim is a no-op");
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void quarantineBorder(GameTestHelper helper) {
        var server = helper.getLevel().getServer();
        double size = server.overworld().getWorldBorder().getSize();
        helper.assertTrue(size == Config.BORDER_RADIUS.get() * 2.0, "overworld border is " + size);
        ServerLevel nether = server.getLevel(Level.NETHER);
        if (nether != null) {
            helper.assertTrue(nether.getWorldBorder().getSize() == WorldBorder.DEFAULT_SETTINGS.getSize(), "nether border untouched: " + nether.getWorldBorder().getSize());
        }
        helper.succeed();
    }
}
