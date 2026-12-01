package dev.lasm.seconddawn.world;

/**
 * Implemented by mixins on the overworld's biome source, noise settings and chunk generator. Only marked instances get
 * the wasteland; every other dimension (and any other world) is untouched. Object.clone() copies the mark, so
 * TerraBlender's per-chunk clones of the biome source keep it.
 */
public interface WastelandMarkable {
    boolean seconddawn$isWasteland();

    void seconddawn$setWasteland(boolean wasteland);
}
