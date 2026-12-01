package dev.lasm.seconddawn.mixin;

import org.spongepowered.asm.mixin.Mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;

import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandMarkable;
import net.minecraft.core.Holder;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.Climate;
import net.minecraft.world.level.biome.MultiNoiseBiomeSource;

/**
 * Inside the disc, the overworld's biome source answers with the wasteland biome. @WrapMethod wraps the whole method,
 * including TerraBlender's and Biolith's own HEAD injections, so it wins regardless of mixin order.
 */
@Mixin(MultiNoiseBiomeSource.class)
public abstract class MultiNoiseBiomeSourceMixin {
    @WrapMethod(method = "getNoiseBiome(IIILnet/minecraft/world/level/biome/Climate$Sampler;)Lnet/minecraft/core/Holder;")
    private Holder<Biome> seconddawn$wasteland(int x, int y, int z, Climate.Sampler sampler, Operation<Holder<Biome>> original) {
        if (((WastelandMarkable) this).seconddawn$isWasteland()) {
            Holder<Biome> biome = Wasteland.biomeAt(x, z);
            if (biome != null) return biome;
        }
        return original.call(x, y, z, sampler);
    }
}
