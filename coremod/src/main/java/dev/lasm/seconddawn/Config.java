package dev.lasm.seconddawn;

import net.neoforged.neoforge.common.ModConfigSpec;

/**
 * Second Dawn world settings (config/seconddawn-common.toml).
 * The wasteland shape is read when a world loads. Changing it on an existing world only affects chunks generated
 * afterwards, so pick the numbers before the first world is created.
 */
public final class Config {
    private static final ModConfigSpec.Builder BUILDER = new ModConfigSpec.Builder();

    static {
        BUILDER.comment("The dead zone: a disc of wasteland around the world origin, inside the normal (modded) overworld.").push("wasteland");
    }

    public static final ModConfigSpec.BooleanValue ENABLED = BUILDER
            .comment("Generate the wasteland disc in the overworld. When false, the overworld generates normally everywhere.")
            .define("enabled", true);
    public static final ModConfigSpec.IntValue CENTER_X = BUILDER.defineInRange("centerX", 0, -29_000_000, 29_000_000);
    public static final ModConfigSpec.IntValue CENTER_Z = BUILDER.defineInRange("centerZ", 0, -29_000_000, 29_000_000);
    public static final ModConfigSpec.IntValue RADIUS = BUILDER
            .comment("Radius of the wasteland disc in blocks. Keep it at least borderRadius * 1.42 + your render distance in",
                    "blocks, so nobody inside the border can see the living world in the corners.")
            .defineInRange("radius", 3600, 64, 1_000_000);
    public static final ModConfigSpec.IntValue EDGE_JITTER = BUILDER
            .comment("How far (blocks) the wasteland edge wanders in and out, so it isn't a perfect circle.")
            .defineInRange("edgeJitter", 96, 0, 4096);
    public static final ModConfigSpec.ConfigValue<String> BIOME = BUILDER
            .comment("Biome used inside the disc.")
            .define("biome", "nuclearcraftneohaul:nuclear_wasteland");
    public static final ModConfigSpec.ConfigValue<String> SEA_FLUID = BUILDER
            .comment("Block that replaces water (seas and aquifers) inside the disc.")
            .define("seaFluid", "nuclearcraftneohaul:corium");
    public static final ModConfigSpec.ConfigValue<String> TOP_BLOCK = BUILDER
            .comment("Top surface block inside the disc.")
            .define("topBlock", "nuclearcraftneohaul:wasteland_earth");
    public static final ModConfigSpec.ConfigValue<String> UNDER_BLOCK = BUILDER
            .comment("The few blocks under the top block inside the disc.")
            .define("underBlock", "minecraft:coarse_dirt");
    public static final ModConfigSpec.BooleanValue VIVID_AFTER_REFORM = BUILDER
            .comment("After /seconddawn reform (the finale), chunks generated for the first time inside the disc generate as",
                    "the normal overworld, structures included. Chunks that already exist are reclaimed as they load.")
            .define("vividAfterReform", true);

    static {
        BUILDER.pop();
        BUILDER.comment("The Quarantine: the world border that keeps players inside the dead zone until the finale.").push("border");
    }

    public static final ModConfigSpec.BooleanValue MANAGE_BORDER = BUILDER
            .comment("Set the overworld border on new worlds and open it at the finale. Other dimensions are never bordered.")
            .define("manage", true);
    public static final ModConfigSpec.IntValue BORDER_RADIUS = BUILDER
            .comment("Half the side of the square border, centred on the wasteland centre.")
            .defineInRange("radius", 2048, 16, 1_000_000);
    public static final ModConfigSpec.DoubleValue BORDER_DAMAGE = BUILDER
            .comment("Damage per block per second past the border (vanilla default 0.2).")
            .defineInRange("damagePerBlock", 2.0, 0.0, 100.0);
    public static final ModConfigSpec.IntValue OPEN_SECONDS = BUILDER
            .comment("How long the border takes to open at the finale, in seconds.")
            .defineInRange("openSeconds", 600, 0, 86_400);
    public static final ModConfigSpec.DoubleValue OPEN_SIZE = BUILDER
            .comment("Border size after the finale (vanilla default 59999968).")
            .defineInRange("openSize", 59_999_968.0, 16.0, 59_999_968.0);

    static {
        BUILDER.pop();
        BUILDER.comment("Reclamation: turning wasteland chunks back into their true biomes (Gaia Seeds and the finale).").push("reclaim");
    }

    public static final ModConfigSpec.IntValue CHUNKS_PER_CYCLE = BUILDER
            .comment("Chunks reclaimed per cycle, server-wide.")
            .defineInRange("chunksPerCycle", 1, 1, 64);
    public static final ModConfigSpec.IntValue CYCLE_TICKS = BUILDER
            .comment("Ticks between cycles.")
            .defineInRange("cycleTicks", 2, 1, 200);
    public static final ModConfigSpec.BooleanValue PLANT_VEGETATION = BUILDER
            .comment("Grow each reclaimed chunk's natural vegetation (grass, flowers, trees) from its true biome.")
            .define("plantVegetation", true);
    public static final ModConfigSpec.IntValue MAX_RADIUS = BUILDER
            .comment("Largest radius, in chunks, a single /seconddawn reclaim job may cover.")
            .defineInRange("maxRadiusChunks", 32, 0, 256);

    static {
        BUILDER.pop();
    }

    static final ModConfigSpec SPEC = BUILDER.build();

    private Config() {}
}
