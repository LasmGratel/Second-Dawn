package dev.lasm.seconddawn.command;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;

import dev.lasm.seconddawn.world.Quarantine;
import dev.lasm.seconddawn.world.Reclaimer;
import dev.lasm.seconddawn.world.Reformation;
import dev.lasm.seconddawn.world.Wasteland;
import dev.lasm.seconddawn.world.WastelandData;
import dev.lasm.seconddawn.world.WastelandRegion;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.coordinates.BlockPosArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.chunk.LevelChunk;

/**
 * /seconddawn: world tools used by the KubeJS scripts (Gaia Seed, Planetary Reformation Machine) and by admins.
 * <pre>
 * /seconddawn status                         disc, border, finale and queue state
 * /seconddawn biome [pos]                    current biome and the true (living) biome at a position
 * /seconddawn reclaim &lt;pos&gt; &lt;radiusChunks&gt;   queue a disc of chunks for reclamation (Gaia Seed)
 * /seconddawn reform                         the finale: open the border, reclaim the dead zone as it loads
 * /seconddawn border close|open              set the Quarantine border by hand
 * </pre>
 * Everything but status and biome needs permission level 2. They always act on the overworld.
 */
public final class SecondDawnCommand {
    private SecondDawnCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("seconddawn")
                .then(Commands.literal("status").executes(SecondDawnCommand::status))
                .then(Commands.literal("biome")
                        .executes(ctx -> biome(ctx, BlockPos.containing(ctx.getSource().getPosition())))
                        .then(Commands.argument("pos", BlockPosArgument.blockPos())
                                .executes(ctx -> biome(ctx, BlockPosArgument.getBlockPos(ctx, "pos")))))
                .then(Commands.literal("reclaim").requires(s -> s.hasPermission(2))
                        .then(Commands.argument("pos", BlockPosArgument.blockPos())
                                .then(Commands.argument("radius", IntegerArgumentType.integer(0, 256))
                                        .executes(SecondDawnCommand::reclaim))))
                .then(Commands.literal("reform").requires(s -> s.hasPermission(2)).executes(SecondDawnCommand::reform))
                .then(Commands.literal("border").requires(s -> s.hasPermission(2))
                        .then(Commands.literal("close").executes(ctx -> {
                            Quarantine.close(ctx.getSource().getServer().overworld());
                            ctx.getSource().sendSuccess(() -> Component.literal("Quarantine border closed"), true);
                            return 1;
                        }))
                        .then(Commands.literal("open").executes(ctx -> {
                            Quarantine.open(ctx.getSource().getServer().overworld());
                            ctx.getSource().sendSuccess(() -> Component.literal("Quarantine border opening"), true);
                            return 1;
                        }))));
    }

    private static int status(CommandContext<CommandSourceStack> ctx) {
        ServerLevel overworld = ctx.getSource().getServer().overworld();
        WastelandData data = WastelandData.get(overworld);
        WastelandRegion region = Wasteland.region();
        String disc = region == null ? "off" : region.toString();
        ctx.getSource().sendSuccess(() -> Component.literal(
                "Wasteland: " + disc
                        + "\nNew chunks: " + (Wasteland.isGenerating() ? "dead" : "living")
                        + "\nBorder: " + Math.round(overworld.getWorldBorder().getSize()) + " blocks"
                        + "\nReformed: " + data.reformed()
                        + "\nReclaim jobs: " + data.pendingJobs() + ", loaded chunks queued: " + Reclaimer.queuedLoaded()), false);
        return 1;
    }

    private static int biome(CommandContext<CommandSourceStack> ctx, BlockPos pos) {
        ServerLevel level = ctx.getSource().getServer().overworld();
        Holder<Biome> current = level.getBiome(pos);
        Holder<Biome> truth = Wasteland.trueBiome(level.getChunkSource().getGenerator().getBiomeSource(),
                QuartPos.fromBlock(pos.getX()), QuartPos.fromBlock(pos.getY()), QuartPos.fromBlock(pos.getZ()),
                level.getChunkSource().randomState().sampler());
        ctx.getSource().sendSuccess(() -> Component.literal("At " + pos.toShortString() + ": " + name(current) + ", living world: " + name(truth)
                + (Wasteland.isInsideDisc(pos.getX(), pos.getZ()) ? " (inside the dead zone)" : "")), false);
        return 1;
    }

    private static String name(Holder<Biome> b) {
        return b.unwrapKey().map(k -> k.location().toString()).orElse("?");
    }

    private static int reclaim(CommandContext<CommandSourceStack> ctx) throws CommandSyntaxException {
        BlockPos pos = BlockPosArgument.getBlockPos(ctx, "pos");
        int radius = IntegerArgumentType.getInteger(ctx, "radius");
        ServerLevel overworld = ctx.getSource().getServer().overworld();
        if (radius == 0) {
            LevelChunk chunk = overworld.getChunkAt(pos);
            boolean changed = Reclaimer.reclaim(overworld, chunk);
            if (changed) overworld.getChunkSource().chunkMap.resendBiomesForChunks(java.util.List.of(chunk));
            ctx.getSource().sendSuccess(() -> Component.literal(changed ? "Chunk reclaimed" : "Nothing to reclaim in that chunk"), true);
            return changed ? 1 : 0;
        }
        int chunks = Reclaimer.addJob(overworld, pos, radius);
        ctx.getSource().sendSuccess(() -> Component.literal("Reclaiming " + chunks + " chunks around " + pos.toShortString()), true);
        return chunks;
    }

    private static int reform(CommandContext<CommandSourceStack> ctx) {
        boolean started = Reformation.start(ctx.getSource().getServer().overworld());
        ctx.getSource().sendSuccess(() -> Component.literal(started ? "The Reformation has begun" : "The Reformation already happened"), true);
        return started ? 1 : 0;
    }
}
