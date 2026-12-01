package dev.lasm.seconddawn.world;

import dev.lasm.seconddawn.Config;
import dev.lasm.seconddawn.SecondDawn;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.ChunkPos;

/**
 * The finale. Opens the Quarantine, lets new chunks generate as the living world, and reclaims every wasteland chunk
 * as it loads, starting with the ones around players.
 */
public final class Reformation {
    private Reformation() {}

    /** Returns false if it already happened. */
    public static boolean start(ServerLevel overworld) {
        WastelandData data = WastelandData.get(overworld);
        if (data.reformed) return false;
        data.reformed = true;
        data.reformedAt = overworld.getGameTime();
        data.setDirty();
        Wasteland.setReformed();
        if (Config.VIVID_AFTER_REFORM.getAsBoolean()) Wasteland.setGenerating(false);
        if (Config.MANAGE_BORDER.getAsBoolean()) Quarantine.open(overworld);
        int view = overworld.getServer().getPlayerList().getViewDistance();
        for (ServerPlayer player : overworld.players()) {
            ChunkPos c = player.chunkPosition();
            // nearest rings first
            for (int r = 0; r <= view; r++) {
                for (int dx = -r; dx <= r; dx++) {
                    for (int dz = -r; dz <= r; dz++) {
                        if (Math.max(Math.abs(dx), Math.abs(dz)) == r) Reclaimer.queueLoaded(new ChunkPos(c.x + dx, c.z + dz));
                    }
                }
            }
        }
        SecondDawn.LOGGER.info("[SecondDawn] Reformation started; {} chunks queued", Reclaimer.queuedLoaded());
        return true;
    }

    public static boolean isReformed(ServerLevel overworld) {
        return WastelandData.get(overworld).reformed;
    }
}
