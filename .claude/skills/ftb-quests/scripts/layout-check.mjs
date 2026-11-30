#!/usr/bin/env node
// Detect layout collisions in an FTB Quests chapter WITHOUT launching Minecraft.
// Reports three classes of problem, using the SAME coordinate math as render.mjs:
//   1. node ↔ node overlap        (two quest icons sitting on top of each other)
//   2. node ↔ edge overlap        (a quest icon lying on a dependency line it's not part of)
//   3. edge ↔ edge crossing       (two dependency lines that don't share an endpoint cross)
// Usage: node layout-check.mjs <chapter-name> [--pad <px>]
// Exit code 0 = clean, 1 = collisions found (so it can gate a layout edit loop).
import fs from "fs";
import path from "path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../..");
const QD = `${ROOT}/config/ftbquests/quests`;
const name = process.argv[2];
if (!name) { console.error("usage: layout-check.mjs <chapter> [--pad <px>]"); process.exit(2); }
const padArg = process.argv.indexOf("--pad");
const PAD = padArg > -1 ? parseFloat(process.argv[padArg + 1]) : 6;   // px slack before it counts

// --- parse chapter (mirrors render.mjs) ---
const txt = fs.readFileSync(`${QD}/chapters/${name}.snbt`, "utf8");
const chShape = (txt.match(/default_quest_shape: "([a-z]*)"/) || [])[1] || "circle";
function objs(body){const o=[];let d=0,s=-1;for(let i=0;i<body.length;i++){if(body[i]==="{"){if(d++===0)s=i;}else if(body[i]==="}"){if(--d===0)o.push(body.slice(s,i+1));}}return o;}
const qi = txt.indexOf("quests: [");
let i = txt.indexOf("[", qi), d = 0, st = i, en;
for (; i < txt.length; i++) { if (txt[i] === "[") d++; else if (txt[i] === "]") { if (--d === 0) { en = i; break; } } }
const lang = fs.readFileSync(`${QD}/lang/en_us.snbt`, "utf8");
const title = id => { const m = lang.match(new RegExp(`quest\\.${id}\\.title: "([^"]*)"`)); const s = lang.match(new RegExp(`quest\\.${id}\\.quest_subtitle: "([^"]*)"`)); return (m?m[1]:(s?s[1]:"")).replace(/&[0-9a-fk-or]/g,"").trim(); };

const quests = [];
for (const o of objs(txt.slice(st + 1, en))) {
  const id = (o.match(/^\t\t\tid: "([0-9A-F]+)"/m) || [])[1]; if (!id) continue;
  const num = (re, def) => { const m = o.match(re); return m ? parseFloat(m[1]) : def; };
  const deps = [...((o.match(/dependencies: \[([^\]]*)\]/) || [])[1] || "").matchAll(/"([0-9A-F]+)"/g)].map(m => m[1]);
  quests.push({ id, x: num(/\n\t\t\tx: (-?[\d.]+)d/, 0), y: num(/\n\t\t\ty: (-?[\d.]+)d/, 0), size: num(/\n\t\t\tsize: ([\d.]+)d/, 1), deps, label: title(id) || id.slice(0,6) });
}
const byId = Object.fromEntries(quests.map(q => [q.id, q]));

// --- same px placement as render.mjs ---
const S = 76, R0 = 24;
const xs = quests.map(q=>q.x), ys = quests.map(q=>q.y);
const minX = Math.min(...xs), minY = Math.min(...ys);
const P = q => ({ x:(q.x-minX)*S, y:(q.y-minY)*S, r:R0*q.size });
const pos = Object.fromEntries(quests.map(q=>[q.id,P(q)]));
const nm = q => `${q.label}`;

// --- geometry helpers ---
const dist2 = (ax,ay,bx,by)=>{const dx=ax-bx,dy=ay-by;return dx*dx+dy*dy;};
function ptSeg(px,py,ax,ay,bx,by){ // distance point->segment
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  let t = l2===0?0:((px-ax)*dx+(py-ay)*dy)/l2; t=Math.max(0,Math.min(1,t));
  return Math.hypot(px-(ax+t*dx), py-(ay+t*dy));
}
function segInt(a,b,c,e){ // do segments ab & ce properly intersect?
  const o=(p,q,r)=>Math.sign((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x));
  const o1=o(a,b,c),o2=o(a,b,e),o3=o(c,e,a),o4=o(c,e,b);
  return o1!==o2 && o3!==o4 && o1!==0 && o2!==0 && o3!==0 && o4!==0;
}

const edges=[];
for (const q of quests) for (const dep of q.deps) if (byId[dep]) edges.push([dep,q.id]);

const warn = [];
// 1. node-node
for (let a=0;a<quests.length;a++) for (let b=a+1;b<quests.length;b++){
  const A=pos[quests[a].id],B=pos[quests[b].id];
  const d=Math.sqrt(dist2(A.x,A.y,B.x,B.y));
  if (d < A.r+B.r+PAD) warn.push(`NODE↔NODE  "${nm(quests[a])}" & "${nm(quests[b])}"  (gap ${(d-A.r-B.r).toFixed(0)}px)`);
}
// 2. node-edge
for (const [u,v] of edges){ const U=pos[u],V=pos[v];
  for (const q of quests){ if(q.id===u||q.id===v) continue; const C=pos[q.id];
    const dd=ptSeg(C.x,C.y,U.x,U.y,V.x,V.y);
    if (dd < C.r+PAD) warn.push(`NODE↔EDGE  "${nm(q)}" sits on edge "${nm(byId[u])}"→"${nm(byId[v])}"  (${dd.toFixed(0)}px)`);
  }
}
// 3. edge-edge
for (let a=0;a<edges.length;a++) for (let b=a+1;b<edges.length;b++){
  const [u1,v1]=edges[a],[u2,v2]=edges[b];
  if (u1===u2||u1===v2||v1===u2||v1===v2) continue; // share endpoint
  if (segInt(pos[u1],pos[v1],pos[u2],pos[v2]))
    warn.push(`EDGE↔EDGE  "${nm(byId[u1])}"→"${nm(byId[v1])}"  crosses  "${nm(byId[u2])}"→"${nm(byId[v2])}"`);
}

if (!warn.length) { console.log(`${name}: layout clean — ${quests.length} nodes, ${edges.length} edges, no collisions (pad ${PAD}px).`); process.exit(0); }
console.log(`${name}: ${warn.length} collision(s) [pad ${PAD}px]:`);
for (const w of warn) console.log("  "+w);
process.exit(1);
