package dev.lasm.seconddawn.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyArg;

import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandMarkable;
import net.minecraft.world.level.levelgen.Aquifer;
import net.minecraft.world.level.levelgen.NoiseBasedChunkGenerator;

/** Inside the disc, seas and aquifers fill with the wasteland's sea fluid instead of water. */
@Mixin(NoiseBasedChunkGenerator.class)
public abstract class NoiseBasedChunkGeneratorMixin implements WastelandMarkable {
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

    @ModifyArg(
            method = "createNoiseChunk",
            at = @At(value = "INVOKE", target = "Lnet/minecraft/world/level/levelgen/NoiseChunk;forChunk(Lnet/minecraft/world/level/chunk/ChunkAccess;Lnet/minecraft/world/level/levelgen/RandomState;Lnet/minecraft/world/level/levelgen/DensityFunctions$BeardifierOrMarker;Lnet/minecraft/world/level/levelgen/NoiseGeneratorSettings;Lnet/minecraft/world/level/levelgen/Aquifer$FluidPicker;Lnet/minecraft/world/level/levelgen/blending/Blender;)Lnet/minecraft/world/level/levelgen/NoiseChunk;"),
            index = 4)
    private Aquifer.FluidPicker seconddawn$wastelandFluid(Aquifer.FluidPicker picker) {
        return seconddawn$wasteland ? Wasteland.wrapFluidPicker(picker) : picker;
    }
}
