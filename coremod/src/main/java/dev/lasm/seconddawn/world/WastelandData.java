package dev.lasm.seconddawn.world;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

/** Per-world state, stored in the overworld's data folder (data/seconddawn.dat). */
public final class WastelandData extends SavedData {
    private static final String NAME = "seconddawn";

    /** The Quarantine border has been set up on this world. */
    boolean borderSet;
    /** The finale has run: the border is open and wasteland chunks are reclaimed as they load. */
    boolean reformed;
    /** Game time when the finale ran. */
    long reformedAt;
    /** Pending reclaim jobs (Gaia Seeds). */
    final List<Job> jobs = new ArrayList<>();

    /** A disc of chunks around (cx, cz). next = index into the chunk order for radius r. */
    static final class Job {
        final int cx;
        final int cz;
        final int r;
        int next;

        Job(int cx, int cz, int r, int next) {
            this.cx = cx;
            this.cz = cz;
            this.r = r;
            this.next = next;
        }
    }

    public static WastelandData get(ServerLevel overworld) {
        return overworld.getDataStorage().computeIfAbsent(new SavedData.Factory<>(WastelandData::new, WastelandData::load), NAME);
    }

    public boolean reformed() {
        return reformed;
    }

    public int pendingJobs() {
        return jobs.size();
    }

    private static WastelandData load(CompoundTag tag, HolderLookup.Provider registries) {
        WastelandData data = new WastelandData();
        data.borderSet = tag.getBoolean("borderSet");
        data.reformed = tag.getBoolean("reformed");
        data.reformedAt = tag.getLong("reformedAt");
        ListTag list = tag.getList("jobs", Tag.TAG_INT_ARRAY);
        for (int i = 0; i < list.size(); i++) {
            int[] a = list.getIntArray(i);
            if (a.length == 4) data.jobs.add(new Job(a[0], a[1], a[2], a[3]));
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        tag.putBoolean("borderSet", borderSet);
        tag.putBoolean("reformed", reformed);
        tag.putLong("reformedAt", reformedAt);
        ListTag list = new ListTag();
        for (Job job : jobs) list.add(new net.minecraft.nbt.IntArrayTag(new int[] {job.cx, job.cz, job.r, job.next}));
        tag.put("jobs", list);
        return tag;
    }
}
