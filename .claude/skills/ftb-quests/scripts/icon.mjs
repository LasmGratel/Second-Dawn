#!/usr/bin/env node
// Resolve a Minecraft item id -> a real icon PNG, using textures from the mods in the instance.
//   node icon.mjs <modid:item> <out.png> [sizePx]
// Flat items (item/generated) render EXACTLY (their layer0 texture). Block-model items render
// their representative texture FLAT (real pixels, recognizable) — a standalone tool can't
// reproduce Minecraft's 3D isometric inventory render of arbitrary block models.
import fs from "fs";
import { execFileSync } from "child_process";

const INST = `${process.env.HOME}/.local/share/PrismLauncher/instances/SMP 2026/minecraft/mods`;
const [id, out, sizeArg] = process.argv.slice(2);
const SIZE = parseInt(sizeArg) || 64;
if (!id || !out) { console.error("usage: icon.mjs <modid:item> <out.png> [size]"); process.exit(1); }
const [mod, item] = id.includes(":") ? id.split(":") : ["minecraft", id];

const IDX = "/tmp/ftbq_jaridx.json";            // persist namespace->jars across invocations
let jarsCache = {}; try { jarsCache = JSON.parse(fs.readFileSync(IDX)); } catch {}
function jarsFor(modid) {                       // all jars carrying this namespace, mod-named jar first
  if (jarsCache[modid]) return jarsCache[modid];
  const hits = [];
  for (const f of fs.readdirSync(INST).filter(f => f.endsWith(".jar"))) {
    try { if (execFileSync("jar", ["tf", `${INST}/${f}`]).toString().includes(`assets/${modid}/`)) hits.push(`${INST}/${f}`); } catch {}
  }
  hits.sort((a, b) => (b.toLowerCase().includes(modid.replace(/_/g, "")) ? 1 : 0) - (a.toLowerCase().includes(modid.replace(/_/g, "")) ? 1 : 0));
  jarsCache[modid] = hits; try { fs.writeFileSync(IDX, JSON.stringify(jarsCache)); } catch {}
  return hits;
}
function readEntry(modid, entry) {              // extract from whichever candidate jar actually has it
  const dst = `/tmp/iconwork/${entry}`;
  for (const jar of jarsFor(modid)) {
    try { fs.rmSync(dst, { force: true }); } catch {}
    try { execFileSync("jar", ["xf", jar, entry], { cwd: "/tmp/iconwork" }); } catch {}
    if (fs.existsSync(dst)) return fs.readFileSync(dst);
  }
  return null;
}
fs.rmSync("/tmp/iconwork", { recursive: true, force: true }); fs.mkdirSync("/tmp/iconwork", { recursive: true });

function texPath(ref) { const [m, p] = ref.includes(":") ? ref.split(":") : [mod, ref]; return { m, entry: `assets/${m}/textures/${p}.png` }; }

const split = (ref, defm) => ref.includes(":") ? [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)] : [defm, ref];
// resolve an item model -> {flat, tex}; follows item->item and item->block parents
function resolveModel(modid, name) {
  const buf = readEntry(modid, `assets/${modid}/models/item/${name}.json`); if (!buf) return null;
  let j; try { j = JSON.parse(buf.toString()); } catch { return null; }
  const parent = j.parent || "", tex = j.textures || {};
  if (/item\/(generated|handheld)/.test(parent) || (!parent && tex.layer0)) return { flat: true, tex };
  if (parent) {
    const [pm, pp] = split(parent, modid);          // pp like "block/cogwheel" or "item/foo"
    if (pp.startsWith("block/")) return { flat: false, tex: { ...resolveBlock(pm, pp), ...tex } };
    if (pp.startsWith("item/")) { const r = resolveModel(pm, pp.replace(/^item\//, "")); if (r) return { flat: r.flat, tex: { ...r.tex, ...tex } }; }
  }
  return { flat: !!tex.layer0, tex };
}
// collect textures up a block model's parent chain
function resolveBlock(modid, blockPath) {
  let path = blockPath.replace(/^block\//, ""), acc = {};
  for (let hop = 0; hop < 6; hop++) {
    const buf = readEntry(modid, `assets/${modid}/models/block/${path}.json`); if (!buf) break;
    let j; try { j = JSON.parse(buf.toString()); } catch { break; }
    acc = { ...(j.textures || {}), ...acc };
    if (!j.parent) break;
    const [pm, pp] = split(j.parent, modid);
    if (!pp.startsWith("block/")) break;
    modid = pm; path = pp.replace(/^block\//, "");
  }
  return acc;
}
function deref(tex, val) { let v = val; for (let i = 0; i < 5 && v && v.startsWith("#"); i++) v = tex[v.slice(1)]; return v; }

const m = resolveModel(mod, item);
let chosen = null;
if (m) {
  const t = m.tex;
  const pick = m.flat ? ["layer0"] : ["particle", "all", "texture", "side", "up", "0", "end", "cross", "top"];
  for (const k of [...pick, ...Object.keys(t)]) { const v = deref(t, t[k]); if (v && !v.startsWith("#")) { chosen = v; break; } }
}
if (!chosen) { console.error(`no texture for ${id}`); process.exit(2); }
const { m: tm, entry } = texPath(chosen);
const buf = readEntry(tm, entry);
if (!buf) { console.error(`texture missing: ${entry}`); process.exit(3); }
fs.writeFileSync("/tmp/iconwork/_t.png", buf);
// crop to first (top) frame if animated (texture taller than wide), then scale nearest-neighbor
execFileSync("magick", ["/tmp/iconwork/_t.png", "-background", "none",
  "-crop", "%[fx:w]x%[fx:w]+0+0", "+repage", "-filter", "point", "-resize", `${SIZE}x${SIZE}`, out]);
console.log(`${id} -> ${out}  (${m.flat ? "flat/exact" : "block-texture flat"}, tex ${chosen})`);
