package dev.lasm.seconddawn.world;

import net.minecraft.util.RandomSource;
import net.minecraft.world.level.levelgen.LegacyRandomSource;
import net.minecraft.world.level.levelgen.synth.SimplexNoise;

/**
 * The wasteland disc: centre, radius and a noisy edge. Pure math, so it is safe to call from worldgen threads.
 * The edge noise uses a fixed seed: the shape is the same in every world, which keeps it independent of the level seed
 * (the biome source doesn't know the seed).
 */
public final class WastelandRegion {
    private static final double EDGE_SCALE = 1.0 / 384.0;
    private final int centerX;
    private final int centerZ;
    private final int radius;
    private final int jitter;
    private final long innerSq;
    private final long outerSq;
    private final SimplexNoise noise;

    public WastelandRegion(int centerX, int centerZ, int radius, int jitter) {
        this.centerX = centerX;
        this.centerZ = centerZ;
        this.radius = radius;
        this.jitter = Math.min(jitter, radius - 1);
        long inner = Math.max(0, radius - this.jitter);
        long outer = (long) radius + this.jitter;
        this.innerSq = inner * inner;
        this.outerSq = outer * outer;
        RandomSource random = new LegacyRandomSource(0x5EC0_DDA7L);
        this.noise = new SimplexNoise(random);
    }

    public int centerX() { return centerX; }
    public int centerZ() { return centerZ; }
    public int radius() { return radius; }
    public int jitter() { return jitter; }

    /** True if the block column (x, z) is inside the wasteland. */
    public boolean contains(int x, int z) {
        long dx = x - centerX;
        long dz = z - centerZ;
        long d2 = dx * dx + dz * dz;
        if (d2 <= innerSq) return true;
        if (d2 > outerSq) return false;
        double edge = radius + jitter * noise.getValue(x * EDGE_SCALE, z * EDGE_SCALE);
        return d2 <= edge * edge;
    }

    @Override
    public String toString() {
        return "centre (" + centerX + ", " + centerZ + "), radius " + radius + " ±" + jitter;
    }
}
