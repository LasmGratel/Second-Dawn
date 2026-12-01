package dev.lasm.seconddawn.mixin;

import java.util.HashSet;
import java.util.Set;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;

import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandMarkable;
import net.minecraft.core.Holder;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.BiomeSource;

/**
 * Adds the wasteland biome to the marked biome source's possible biomes. Feature decoration only runs features of
 * biomes in this set, and the feature order is built from it.
 */
@Mixin(BiomeSource.class)
public abstract class BiomeSourceMixin implements WastelandMarkable {
    @Unique
    private volatile boolean seconddawn$wasteland;

    @Override
    public boolean seconddawn$isWasteland() {
        return seconddawn$wasteland;
    }

    @Override
    public void seconddawn$setWasteland(boolean wasteland) {
        seconddawn$wasteland = wasteland;
    }

    @ModifyReturnValue(method = "possibleBiomes", at = @At("RETURN"))
    private Set<Holder<Biome>> seconddawn$addWasteland(Set<Holder<Biome>> original) {
        if (!seconddawn$wasteland) return original;
        Holder<Biome> biome = Wasteland.biome();
        if (biome == null || original.contains(biome)) return original;
        Set<Holder<Biome>> set = new HashSet<>(original);
        set.add(biome);
        return Set.copyOf(set);
    }
}
