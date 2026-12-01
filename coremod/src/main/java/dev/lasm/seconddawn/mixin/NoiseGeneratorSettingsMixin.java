package dev.lasm.seconddawn.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;

import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandMarkable;
import net.minecraft.world.level.levelgen.NoiseGeneratorSettings;
import net.minecraft.world.level.levelgen.SurfaceRules;

/** Puts the wasteland surface rule in front of the overworld's surface rule (TerraBlender's included). */
@Mixin(NoiseGeneratorSettings.class)
public abstract class NoiseGeneratorSettingsMixin implements WastelandMarkable {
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

    @WrapMethod(method = "surfaceRule")
    private SurfaceRules.RuleSource seconddawn$surfaceRule(Operation<SurfaceRules.RuleSource> original) {
        SurfaceRules.RuleSource base = original.call();
        if (!seconddawn$wasteland) return base;
        SurfaceRules.RuleSource wasteland = Wasteland.surfaceRule();
        return wasteland == null ? base : SurfaceRules.sequence(wasteland, base);
    }
}
