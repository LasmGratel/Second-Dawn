package dev.lasm.seconddawn.world;

import dev.lasm.seconddawn.Config;
import dev.lasm.seconddawn.SecondDawn;
import dev.lasm.seconddawn.mixin.WorldBorderInvoker;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.border.BorderChangeListener;
import net.minecraft.world.level.border.WorldBorder;

/**
 * The Quarantine: the overworld border around the dead zone.
 * Vanilla copies every overworld border change to all other dimensions; that would wall in the Moon and Unbound's
 * open space too. {@link #onServerStarted} unhooks those copies so the border only exists on Earth.
 */
public final class Quarantine {
    private Quarantine() {}

    public static void onServerStarted(MinecraftServer server) {
        if (!Config.MANAGE_BORDER.getAsBoolean()) return;
        ServerLevel overworld = server.overworld();
        WorldBorder border = overworld.getWorldBorder();
        int removed = 0;
        for (BorderChangeListener l : ((WorldBorderInvoker) border).seconddawn$getListeners()) {
            if (l instanceof BorderChangeListener.DelegateBorderChangeListener) {
                border.removeListener(l);
                removed++;
            }
        }
        for (ServerLevel level : server.getAllLevels()) {
            if (level.dimension() != Level.OVERWORLD) level.getWorldBorder().applySettings(WorldBorder.DEFAULT_SETTINGS);
        }

        WastelandData data = WastelandData.get(overworld);
        // Close it on new worlds, and again whenever the border is back at the vanilla default before the finale
        // (level.dat restored from a backup, /worldborder reset). Turn [border] manage off to run without it.
        boolean atDefault = border.getSize() >= WorldBorder.DEFAULT_SETTINGS.getSize();
        if (!data.reformed && (!data.borderSet || atDefault)) {
            close(overworld);
            data.borderSet = true;
            data.setDirty();
            SecondDawn.LOGGER.info("[SecondDawn] Quarantine border set: {} blocks wide", border.getSize());
        }
        SecondDawn.LOGGER.debug("[SecondDawn] Unhooked {} dimension border copies", removed);
    }

    /** Sets the closed Quarantine border (new worlds, and /seconddawn border close). */
    public static void close(ServerLevel overworld) {
        WorldBorder border = overworld.getWorldBorder();
        border.setCenter(Config.CENTER_X.get() + 0.5, Config.CENTER_Z.get() + 0.5);
        border.setSize(Config.BORDER_RADIUS.get() * 2.0);
        border.setDamagePerBlock(Config.BORDER_DAMAGE.get());
        border.setDamageSafeZone(1.0);
        border.setWarningBlocks(32);
    }

    /** Opens the border over Config.OPEN_SECONDS (the finale). */
    public static void open(ServerLevel overworld) {
        WorldBorder border = overworld.getWorldBorder();
        double target = Config.OPEN_SIZE.get();
        long ms = Config.OPEN_SECONDS.get() * 1000L;
        if (ms > 0) border.lerpSizeBetween(border.getSize(), target, ms);
        else border.setSize(target);
        border.setDamagePerBlock(WorldBorder.DEFAULT_SETTINGS.getDamagePerBlock());
        border.setWarningBlocks(WorldBorder.DEFAULT_SETTINGS.getWarningBlocks());
    }
}
