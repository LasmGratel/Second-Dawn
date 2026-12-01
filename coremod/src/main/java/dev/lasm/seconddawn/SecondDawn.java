package dev.lasm.seconddawn;

import org.slf4j.Logger;

import com.mojang.logging.LogUtils;

import dev.lasm.seconddawn.command.SecondDawnCommand;
import dev.lasm.seconddawn.world.Quarantine;
import dev.lasm.seconddawn.world.Reclaimer;
import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.chunk.LevelChunk;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.config.ModConfig;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.level.ChunkEvent;
import net.neoforged.neoforge.event.level.LevelEvent;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.LevelTickEvent;

/**
 * Second Dawn core mod: the bordered wasteland inside a living overworld, and its reclamation.
 * Everything gameplay-facing (stages, quests, machines) lives in the pack's KubeJS scripts; they drive this mod
 * through the /seconddawn command.
 */
@Mod(SecondDawn.MODID)
public class SecondDawn {
    public static final String MODID = "seconddawn";
    public static final Logger LOGGER = LogUtils.getLogger();

    public SecondDawn(IEventBus modEventBus, ModContainer modContainer) {
        modContainer.registerConfig(ModConfig.Type.COMMON, Config.SPEC);
        NeoForge.EVENT_BUS.addListener(SecondDawn::onLevelLoad);
        NeoForge.EVENT_BUS.addListener(SecondDawn::onServerStarted);
        NeoForge.EVENT_BUS.addListener(SecondDawn::onServerStopped);
        NeoForge.EVENT_BUS.addListener(SecondDawn::onChunkLoad);
        NeoForge.EVENT_BUS.addListener(SecondDawn::onLevelTick);
        NeoForge.EVENT_BUS.addListener((RegisterCommandsEvent e) -> SecondDawnCommand.register(e.getDispatcher()));
    }

    private static void onLevelLoad(LevelEvent.Load event) {
        // NeoForge fires this for the overworld before its spawn chunks generate.
        if (event.getLevel() instanceof ServerLevel level && level.dimension() == Level.OVERWORLD) {
            Wasteland.mark(level, WastelandData.get(level).reformed());
        }
    }

    private static void onServerStarted(ServerStartedEvent event) {
        Quarantine.onServerStarted(event.getServer());
    }

    private static void onServerStopped(ServerStoppedEvent event) {
        Wasteland.reset();
        Reclaimer.clear();
    }

    private static void onChunkLoad(ChunkEvent.Load event) {
        if (!(event.getLevel() instanceof ServerLevel level) || level.dimension() != Level.OVERWORLD) return;
        if (!(event.getChunk() instanceof LevelChunk chunk)) return;
        // May run off the server thread: only touch volatile state here; the queue is concurrent.
        if (Wasteland.region() == null || !Wasteland.isReformed()) return;
        var pos = chunk.getPos();
        if (!Wasteland.isInsideDisc(pos.getMiddleBlockX(), pos.getMiddleBlockZ())
                && !Wasteland.isInsideDisc(pos.getMinBlockX(), pos.getMinBlockZ())
                && !Wasteland.isInsideDisc(pos.getMaxBlockX(), pos.getMaxBlockZ())) return;
        Reclaimer.queueLoaded(pos);
    }

    private static void onLevelTick(LevelTickEvent.Post event) {
        if (event.getLevel() instanceof ServerLevel level && level.dimension() == Level.OVERWORLD) Reclaimer.tick(level);
    }
}
