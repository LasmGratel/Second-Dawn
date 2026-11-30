// In-process item-icon resolver. Reads mod jars as ZIPs via adm-zip (NO `jar` CLI / JVM spawns),
// follows the item->block model/texture chain, and returns the RAW texture PNG bytes (no scaling —
// the browser scales/crops). resolveTexture(id) -> Buffer|null.
//
// Asset sources, in order: the vanilla Minecraft client jar (for minecraft: items), every mod jar,
// AND every nested jar-in-jar (META-INF/jarjar/*.jar — e.g. Create Aeronautics ships simulated/
// aeronautics/offroad as nested jars, so their assets are invisible without descending into them).
import fs from "fs";
import AdmZip from "adm-zip";

const PL = `${process.env.HOME}/.local/share/PrismLauncher`;
const INST = `${PL}/instances/SMP 2026/minecraft/mods`;
const VANILLA = `${PL}/libraries/com/mojang/minecraft/1.21.1/minecraft-1.21.1-client.jar`;

const sources = [];
if (fs.existsSync(VANILLA)) { try { sources.push(new AdmZip(VANILLA)); } catch {} }
if (fs.existsSync(INST)) for (const f of fs.readdirSync(INST).filter(f => f.endsWith(".jar"))) {
  try {
    const z = new AdmZip(`${INST}/${f}`); sources.push(z);
    for (const e of z.getEntries()) if (/^META-INF\/jarjar\/[^/]+\.jar$/.test(e.entryName)) {
      try { sources.push(new AdmZip(e.getData())); } catch {}
    }
  } catch {}
}

const nsCache = {};
function sourceFor(modid) {
  if (modid in nsCache) return nsCache[modid];
  for (const z of sources) {
    try { if (z.getEntries().some(e => e.entryName.startsWith(`assets/${modid}/models/`) || e.entryName.startsWith(`assets/${modid}/textures/`))) return nsCache[modid] = z; } catch {}
  }
  return nsCache[modid] = null;
}
function read(modid, entry) { const z = sourceFor(modid); if (!z) return null; const e = z.getEntry(entry); return e ? e.getData() : null; }
const split = (ref, dm) => ref.includes(":") ? [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)] : [dm, ref];

function resolveModel(modid, name) {
  const b = read(modid, `assets/${modid}/models/item/${name}.json`); if (!b) return null;
  let j; try { j = JSON.parse(b.toString()); } catch { return null; }
  const parent = j.parent || "", tex = j.textures || {};
  if (/item\/(generated|handheld)/.test(parent) || (!parent && tex.layer0)) return { flat: true, tex };
  if (parent) {
    const [pm, pp] = split(parent, modid);
    if (pp.startsWith("block/")) return { flat: false, tex: { ...resolveBlock(pm, pp), ...tex } };
    if (pp.startsWith("item/")) { const r = resolveModel(pm, pp.replace(/^item\//, "")); if (r) return { flat: r.flat, tex: { ...r.tex, ...tex } }; }
  }
  return { flat: !!tex.layer0, tex };
}
function resolveBlock(modid, blockPath) {
  let p = blockPath.replace(/^block\//, ""), acc = {};
  for (let h = 0; h < 6; h++) {
    const b = read(modid, `assets/${modid}/models/block/${p}.json`); if (!b) break;
    let j; try { j = JSON.parse(b.toString()); } catch { break; }
    acc = { ...(j.textures || {}), ...acc };
    if (!j.parent) break;
    const [pm, pp] = split(j.parent, modid); if (!pp.startsWith("block/")) break;
    modid = pm; p = pp.replace(/^block\//, "");
  }
  return acc;
}
const deref = (t, v) => { for (let i = 0; i < 5 && v && v.startsWith("#"); i++) v = t[v.slice(1)]; return v; };

export function resolveTexture(id) {
  const [mod, item] = split(id, "minecraft");
  let m = resolveModel(mod, item);
  // BlockItems often have no item model JSON — fall back to the block model of the same name
  if (!m) { const tex = resolveBlock(mod, "block/" + item); if (Object.keys(tex).length) m = { flat: false, tex }; }
  if (!m) return null;
  // try texture refs in priority order; return the FIRST that actually resolves to a PNG in a source
  const pick = m.flat ? ["layer0", "layer1"] : ["all", "texture", "particle", "side", "up", "0", "end", "cross", "top", "north", "front"];
  for (const k of [...pick, ...Object.keys(m.tex)]) {
    const v = deref(m.tex, m.tex[k]);
    if (!v || v.startsWith("#")) continue;
    const [tm, tp] = split(v, mod);
    const png = read(tm, `assets/${tm}/textures/${tp}.png`);
    if (png) return png;
  }
  return null;
}
