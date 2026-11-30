#!/usr/bin/env node
// Render an FTB Quests chapter to SVG (layout-accurate; no Minecraft needed).
// Reads the chapter SNBT + lang, draws dependency edges + quest nodes (shape/size) + titles.
//   node render.mjs <chapter-name> [out.svg]
// Coordinates: FTBQ places quests on a grid (x,y); y grows DOWNWARD (screen coords), which is
// how SVG works too, so no flip needed.
import fs from "fs";
import path from "path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../..");
const QD = `${ROOT}/config/ftbquests/quests`;
const name = process.argv[2];
if (!name) { console.error("usage: render.mjs <chapter> [out.svg]"); process.exit(1); }
const out = process.argv[3] || `${name}.svg`;

const lang = fs.readFileSync(`${QD}/lang/en_us.snbt`, "utf8");
const title = (id) => {
  const m = lang.match(new RegExp(`quest\\.${id}\\.title: "([^"]*)"`));
  const s = lang.match(new RegExp(`quest\\.${id}\\.quest_subtitle: "([^"]*)"`));
  return (m ? m[1] : (s ? s[1] : "")).replace(/&[0-9a-fk-or]/g, "").trim();
};

const txt = fs.readFileSync(`${QD}/chapters/${name}.snbt`, "utf8");
const chShape = (txt.match(/default_quest_shape: "([a-z]*)"/) || [])[1] || "circle";
// walk top-level quest objects
function objs(body){const o=[];let d=0,s=-1;for(let i=0;i<body.length;i++){if(body[i]==="{"){if(d++===0)s=i;}else if(body[i]==="}"){if(--d===0)o.push(body.slice(s,i+1));}}return o;}
const qi = txt.indexOf("quests: [");
let i = txt.indexOf("[", qi), d = 0, st = i, en;
for (; i < txt.length; i++) { if (txt[i] === "[") d++; else if (txt[i] === "]") { if (--d === 0) { en = i; break; } } }

const quests = [];
for (const o of objs(txt.slice(st + 1, en))) {
  const id = (o.match(/^\t\t\tid: "([0-9A-F]+)"/m) || [])[1]; if (!id) continue;
  const num = (re, def) => { const m = o.match(re); return m ? parseFloat(m[1]) : def; };
  const deps = [...((o.match(/dependencies: \[([^\]]*)\]/) || [])[1] || "").matchAll(/"([0-9A-F]+)"/g)].map(m => m[1]);
  quests.push({
    id, x: num(/\n\t\t\tx: (-?[\d.]+)d/, 0), y: num(/\n\t\t\ty: (-?[\d.]+)d/, 0),
    size: num(/\n\t\t\tsize: ([\d.]+)d/, 1),
    shape: (o.match(/\n\t\t\tshape: "([a-z]*)"/) || [])[1] || chShape,
    optional: /optional: true/.test(o), deps, title: title(id),
  });
}
const byId = Object.fromEntries(quests.map(q => [q.id, q]));

// layout
const S = 76, R0 = 24, MARGIN = 90;
const xs = quests.map(q => q.x), ys = quests.map(q => q.y);
const minX = Math.min(...xs), minY = Math.min(...ys);
const W = (Math.max(...xs) - minX) * S + 2 * MARGIN, H = (Math.max(...ys) - minY) * S + 2 * MARGIN;
const px = q => (q.x - minX) * S + MARGIN, py = q => (q.y - minY) * S + MARGIN;

function nodeShape(q) {
  const cx = px(q), cy = py(q), r = R0 * q.size;
  const poly = (n, rot = -Math.PI / 2) => Array.from({ length: n }, (_, k) => {
    const a = rot + k * 2 * Math.PI / n; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  switch (q.shape) {
    case "square": return `<rect x="${cx-r}" y="${cy-r}" width="${2*r}" height="${2*r}"/>`;
    case "rsquare": return `<rect x="${cx-r}" y="${cy-r}" width="${2*r}" height="${2*r}" rx="${r*0.3}"/>`;
    case "hexagon": return `<polygon points="${poly(6,0)}"/>`;
    case "pentagon": return `<polygon points="${poly(5)}"/>`;
    case "octagon": return `<polygon points="${poly(8,Math.PI/8)}"/>`;
    case "gear": return `<polygon points="${poly(8,Math.PI/8)}"/>`;
    case "heart": return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
    default: return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
  }
}

let edges = "", nodes = "", labels = "";
for (const q of quests) for (const dep of q.deps) {
  const p = byId[dep]; if (!p) continue;
  edges += `<line x1="${px(p)}" y1="${py(p)}" x2="${px(q)}" y2="${py(q)}" stroke="#7a8aa0" stroke-width="2"/>`;
}
for (const q of quests) {
  const fill = q.optional ? "#5a6a52" : "#2f5d8a";
  const dash = q.optional ? ` stroke-dasharray="5,4"` : "";
  nodes += `<g fill="${fill}" stroke="#dfe6ef" stroke-width="2"${dash}>${nodeShape(q)}</g>`;
  const t = (q.title || q.id.slice(0, 6)).slice(0, 24);
  labels += `<text x="${px(q)}" y="${py(q) + R0 * q.size + 14}" text-anchor="middle" font-size="12" fill="#e8edf3" font-family="sans-serif">${t.replace(/[<>&]/g, "")}</text>`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(0)}" height="${H.toFixed(0)}" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}">
<rect width="100%" height="100%" fill="#1b2330"/>
<text x="${MARGIN/2}" y="34" font-size="22" fill="#ffd35e" font-family="sans-serif" font-weight="bold">${name}  (${quests.length} quests)</text>
${edges}${nodes}${labels}</svg>`;
fs.writeFileSync(out, svg);
console.log(`wrote ${out}  (${quests.length} quests, ${W.toFixed(0)}x${H.toFixed(0)})`);
