package dev.lasm.seconddawn.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;

import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Aquifer;

@Mixin(Aquifer.FluidStatus.class)
public interface FluidStatusAccessor {
    @Accessor("fluidLevel")
    int seconddawn$fluidLevel();

    @Accessor("fluidType")
    BlockState seconddawn$fluidType();
}
