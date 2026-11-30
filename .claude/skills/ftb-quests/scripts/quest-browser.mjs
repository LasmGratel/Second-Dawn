#!/usr/bin/env node
// Build a self-contained interactive quest browser (one HTML): sidebar of chapters grouped like
// in-game, pan/zoom canvas tree using FTBQ's real sprites + real item icons, click a node for its
// title/subtitle/description. Nodes are icon-only (text lives in the detail panel), like in-game.
//   node quest-browser.mjs [out.html]
import fs from "fs";
import path from "path";
import { resolveTexture } from "./iconlib.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, "../../../..");
const ASSETS = `file://${path.resolve(HERE, "../assets/ftbq")}`;
const QD = `${ROOT}/config/ftbquests/quests`;
const out = process.argv[2] || `${QD.replace(/.*\//, "")}_browser.html`.replace(/^_/, "quest_browser.");
const OUT = process.argv[2] || "/tmp/quest_browser.html";

const lang = fs.readFileSync(`${QD}/lang/en_us.snbt`, "utf8");
const strip = s => s.replace(/&[0-9a-fk-or]/g, "");
const langStr = (key) => { const m = lang.match(new RegExp(`${key.replace(/[.$]/g, "\\$&")}: "([^"]*)"`)); return m ? strip(m[1]) : ""; };
function langDesc(id) {                          // multi-line quest_desc: [ "a" "b" ]
  const m = lang.match(new RegExp(`quest\\.${id}\\.quest_desc: \\[([\\s\\S]*?)\\n\\t\\]`)) || lang.match(new RegExp(`quest\\.${id}\\.quest_desc: \\[([^\\]]*)\\]`));
  if (!m) return [];
  return [...m[1].matchAll(/"([^"]*)"/g)].map(x => strip(x[1]));
}
const SH = new Set(["circle","square","rsquare","hexagon","octagon","pentagon","gear"]);
function objs(b){const o=[];let d=0,s=-1;for(let i=0;i<b.length;i++){if(b[i]==="{"){if(d++===0)s=i;}else if(b[i]==="}"){if(--d===0)o.push(b.slice(s,i+1));}}return o;}

// chapter group order
const cg = fs.readFileSync(`${QD}/chapter_groups.snbt`, "utf8");
const groupOrder = [...cg.matchAll(/id: "([0-9A-F]+)"/g)].map(m => m[1]);

const chapters = [];
for (const f of fs.readdirSync(`${QD}/chapters`).filter(f => f.endsWith(".snbt"))) {
  const txt = fs.readFileSync(`${QD}/chapters/${f}`, "utf8");
  const id = (txt.match(/\n\tid: "([0-9A-F]+)"/) || [])[1];
  const group = (txt.match(/group: "([0-9A-F]*)"/) || [])[1] || "";
  const order = parseFloat((txt.match(/order_index: (\d+)/) || [])[1] || 0);
  const chShape = (txt.match(/default_quest_shape: "([a-z]*)"/) || [])[1] || "circle";
  const qi = txt.indexOf("quests: ["); if (qi < 0) continue;
  let i = txt.indexOf("[", qi), d = 0, st = i, en;
  for (; i < txt.length; i++) { if (txt[i]==="[") d++; else if (txt[i]==="]") { if (--d===0){en=i;break;} } }
  const quests = [];
  for (const o of objs(txt.slice(st+1, en))) {
    const qid = (o.match(/^\t\t\tid: "([0-9A-F]+)"/m) || [])[1]; if (!qid) continue;
    const n = (re,def)=>{const m=o.match(re);return m?parseFloat(m[1]):def;};
    let shape = (o.match(/\n\t\t\tshape: "([a-z]*)"/)||[])[1] || chShape; if (!SH.has(shape)) shape = "circle";
    quests.push({ id:qid, x:n(/\n\t\t\tx: (-?[\d.]+)d/,0), y:n(/\n\t\t\ty: (-?[\d.]+)d/,0),
      size:n(/\n\t\t\tsize: ([\d.]+)d/,1), shape, optional:/optional: true/.test(o),
      deps:[...(((o.match(/dependencies: \[([^\]]*)\]/)||[])[1])||"").matchAll(/"([0-9A-F]+)"/g)].map(m=>m[1]),
      item:(o.match(/item: \{[^{}]*id: "([a-z0-9_]+:[a-z0-9_\/]+)"/)||[])[1] || null,
      title: langStr(`quest.${qid}.title`), subtitle: langStr(`quest.${qid}.quest_subtitle`), desc: langDesc(qid) });
  }
  chapters.push({ name: f.replace(".snbt",""), id, group, order, title: strip(langStr(`chapter.${id}.title`)) || f.replace(".snbt",""), quests });
}

// generate icons for every unique task item (cached on disk)
const ICODIR = "/tmp/ftbq_icons"; fs.mkdirSync(ICODIR, { recursive: true });
const TRIED = `${ICODIR}/_tried.json`;          // negative cache: items already attempted (resolved or not)
let tried = {}; try { tried = JSON.parse(fs.readFileSync(TRIED)); } catch {}
const items = [...new Set(chapters.flatMap(c => c.quests.map(q => q.item)).filter(Boolean))];
const todo = items.filter(it => !fs.existsSync(`${ICODIR}/${it.replace(/[^a-z0-9]/gi,"_")}.png`) && !tried[it]);
process.stderr.write(`${items.length} items, ${todo.length} new to resolve...\n`);
const iconOf = {};
for (const it of items) {                         // all in-process — no subprocess/JVM/magick
  const png = `${ICODIR}/${it.replace(/[^a-z0-9]/gi,"_")}.png`;
  if (!fs.existsSync(png) && !tried[it]) {
    try { const buf = resolveTexture(it); if (buf) fs.writeFileSync(png, buf); } catch {}
    tried[it] = 1;
  }
  if (fs.existsSync(png)) iconOf[it] = `file://${png}`;
}
fs.writeFileSync(TRIED, JSON.stringify(tried));
for (const c of chapters) for (const q of c.quests) q.icon = q.item ? iconOf[q.item] || null : null;

// sidebar: groups (ordered) -> chapters (by order_index)
const groups = [];
const known = new Set();
for (const gid of [...groupOrder, ""]) {
  const chs = chapters.filter(c => c.group === gid).sort((a,b)=>a.order-b.order);
  if (!chs.length) continue;
  groups.push({ id: gid, title: strip(langStr(`chapter_group.${gid}.title`)) || (gid ? gid.slice(0,6) : "Ungrouped"), chapters: chs.map(c=>({name:c.name,title:c.title})) });
  chs.forEach(c=>known.add(c.name));
}
const data = { groups, chapters: Object.fromEntries(chapters.map(c => [c.name, c.quests])) };
const shapesUsed = [...new Set(chapters.flatMap(c=>c.quests.map(q=>q.shape)))];

const html = `<!doctype html><meta charset=utf8><title>SMP 2026 — Quest Browser</title>
<style>
*{box-sizing:border-box} html,body{margin:0;height:100%;font-family:sans-serif;background:#11161f;color:#e8edf3;overflow:hidden}
#app{display:flex;height:100vh}
#side{width:240px;flex:none;background:#1a2230;overflow-y:auto;border-right:1px solid #2c3849;padding:8px 0}
#side h3{margin:12px 14px 4px;font-size:12px;color:#ffd35e;text-transform:uppercase;letter-spacing:.5px}
#side a{display:block;padding:6px 18px;color:#c4ccd6;text-decoration:none;font-size:14px;cursor:pointer;border-left:3px solid transparent}
#side a:hover{background:#222c3c} #side a.on{color:#fff;border-left-color:#ffd35e;background:#26344a}
#main{flex:1;position:relative} #c{position:absolute;inset:0;width:100%;height:100%;cursor:grab} #c.drag{cursor:grabbing}
#detail{position:absolute;top:0;right:0;width:300px;height:100%;background:#1a2230ee;border-left:1px solid #2c3849;padding:16px;transform:translateX(100%);transition:.15s;overflow-y:auto}
#detail.show{transform:none} #detail h2{margin:.2em 0;font-size:18px} #detail .sub{color:#aab4c2;font-style:italic;margin:.3em 0}
#detail .desc{margin-top:10px;line-height:1.5;font-size:14px;color:#d2dae4;white-space:pre-wrap} #detail img{image-rendering:pixelated;width:48px;height:48px;float:right}
#detail .close{position:absolute;top:8px;right:12px;cursor:pointer;color:#889}
#hint{position:absolute;bottom:8px;left:10px;font-size:12px;color:#7c8aa0;background:#0006;padding:3px 8px;border-radius:4px}
#tip{position:absolute;pointer-events:none;background:#0b0f16ee;border:1px solid #344;padding:3px 7px;border-radius:4px;font-size:12px;display:none}
</style>
<div id=app>
 <div id=side></div>
 <div id=main><canvas id=c></canvas>
   <div id=hint>scroll = zoom · drag = pan · click a quest</div>
   <div id=tip></div>
   <div id=detail><span class=close onclick="document.getElementById('detail').classList.remove('show')">✕</span><div id=dbody></div></div>
 </div>
</div>
<script>
const ASSETS=${JSON.stringify(ASSETS)}, DATA=${JSON.stringify(data)}, SHAPES=${JSON.stringify(shapesUsed)};
const R=26, S=80;
const img={}; const tintCache={};
function tint(im,color){const k=im.src+color,c=tintCache[k];if(c)return c;const o=document.createElement("canvas");o.width=o.height=128;const x=o.getContext("2d");x.drawImage(im,0,0,128,128);x.globalCompositeOperation="source-in";x.fillStyle=color;x.fillRect(0,0,128,128);return tintCache[k]=o;}
function loadImg(src){return new Promise(r=>{if(img[src])return r();const im=new Image();im.onload=im.onerror=()=>{img[src]=im;r();};im.src=src;});}

const cv=document.getElementById("c"),g=cv.getContext("2d");
let cur=null, view={tx:60,ty:60,scale:1}, hover=null, drag=null;
function fit(){ if(!cur||!cur.length) return;
  const xs=cur.map(q=>q.x),ys=cur.map(q=>q.y),mnx=Math.min(...xs),mny=Math.min(...ys);
  cur.forEach(q=>{q.wx=(q.x-mnx)*S+S;q.wy=(q.y-mny)*S+S;});
  const W=(Math.max(...xs)-mnx)*S+2*S, H=(Math.max(...ys)-mny)*S+2*S;
  view.scale=Math.max(.25,Math.min(2.6, Math.min(cv.width/W, cv.height/H)*0.92));
  view.tx=(cv.width-W*view.scale)/2; view.ty=(cv.height-H*view.scale)/2; }
function resize(){ cv.width=cv.clientWidth; cv.height=cv.clientHeight; fit(); draw(); } window.onresize=resize;

async function setChapter(name){ cur=DATA.chapters[name];
  document.querySelectorAll("#side a").forEach(a=>a.classList.toggle("on",a.dataset.n===name));
  document.getElementById("detail").classList.remove("show");
  await Promise.all(cur.filter(q=>q.icon).map(q=>loadImg(q.icon)));
  fit(); draw(); }

function draw(){if(!cur)return;g.setTransform(1,0,0,1,0,0);g.fillStyle="#202833";g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(view.scale,0,0,view.scale,view.tx,view.ty);
  // grid
  const bg=img[ASSETS+"/background_squares.png"]; if(bg){const p=g.createPattern(bg,"repeat");g.fillStyle=p;
    const x0=-view.tx/view.scale,y0=-view.ty/view.scale; g.save();g.fillRect(x0,y0,cv.width/view.scale,cv.height/view.scale);g.restore();
    g.fillStyle="rgba(20,26,36,.45)";g.fillRect(x0,y0,cv.width/view.scale,cv.height/view.scale);}
  // edges
  const dep=img[ASSETS+"/dependency.png"]; const byId=Object.fromEntries(cur.map(q=>[q.id,q]));
  for(const q of cur)for(const dpid of q.deps){const p=byId[dpid];if(!p)continue;
    const dx=q.wx-p.wx,dy=q.wy-p.wy,len=Math.hypot(dx,dy),an=Math.atan2(dy,dx),st=14,n=Math.floor((len-R*2)/st);
    if(dep){const tn=tint(dep,"#9aa6b6");for(let k=1;k<n;k++){const t=(R+k*st)/len;if(t>1-R/len)break;const cx=p.wx+dx*t,cy=p.wy+dy*t;
      g.save();g.translate(cx,cy);g.rotate(an);g.globalAlpha=.8;g.drawImage(tn,-7,-7,14,14);g.restore();}}else{
      g.strokeStyle="#7a8aa0";g.lineWidth=2;g.beginPath();g.moveTo(p.wx,p.wy);g.lineTo(q.wx,q.wy);g.stroke();}}
  // nodes
  for(const q of cur){const r=R*q.size,w=r*2,s=q.shape,hl=hover===q;
    const fill=q.optional?"#7c8a5a":"#9398a1",ol=hl?"#ffd35e":(q.optional?"#aeb98a":"#e6ebf2");
    const sh=img[ASSETS+"/shapes/"+s+"/shape.png"],ou=img[ASSETS+"/shapes/"+s+"/outline.png"];
    g.save();g.translate(q.wx-r,q.wy-r);
    if(sh)g.drawImage(tint(sh,fill),0,0,w,w); if(ou)g.drawImage(tint(ou,ol),0,0,w,w); g.restore();
    if(q.icon&&img[q.icon]){const im=img[q.icon],iw=r*1.3,sw=Math.min(im.naturalWidth||im.width,im.naturalHeight||im.height)||16;g.imageSmoothingEnabled=false;g.drawImage(im,0,0,sw,sw,q.wx-iw/2,q.wy-iw/2,iw,iw);g.imageSmoothingEnabled=true;}}
}
function nodeAt(sx,sy){const wx=(sx-view.tx)/view.scale,wy=(sy-view.ty)/view.scale;
  return cur&&cur.find(q=>Math.hypot(q.wx-wx,q.wy-wy)<=R*q.size);}
cv.addEventListener("mousedown",e=>{drag={x:e.clientX,y:e.clientY,tx:view.tx,ty:view.ty,moved:0};cv.classList.add("drag");});
window.addEventListener("mouseup",e=>{if(drag&&drag.moved<4){const r=cv.getBoundingClientRect();const q=nodeAt(e.clientX-r.left,e.clientY-r.top);if(q)showDetail(q);}drag=null;cv.classList.remove("drag");});
cv.addEventListener("mousemove",e=>{const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
  if(drag){drag.moved+=Math.abs(e.movementX)+Math.abs(e.movementY);view.tx=drag.tx+(e.clientX-drag.x);view.ty=drag.ty+(e.clientY-drag.y);draw();return;}
  const q=nodeAt(sx,sy);const tip=document.getElementById("tip");
  if(q!==hover){hover=q;draw();}
  if(q&&(q.title||q.subtitle||q.item)){tip.style.display="block";tip.style.left=(sx+14)+"px";tip.style.top=(sy+8)+"px";tip.textContent=q.title||q.subtitle||q.item;}else tip.style.display="none";});
cv.addEventListener("wheel",e=>{e.preventDefault();const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
  const f=e.deltaY<0?1.12:1/1.12,ns=Math.max(.2,Math.min(4,view.scale*f));
  view.tx=sx-(sx-view.tx)*(ns/view.scale);view.ty=sy-(sy-view.ty)*(ns/view.scale);view.scale=ns;draw();},{passive:false});
function showDetail(q){const d=document.getElementById("detail"),b=document.getElementById("dbody");
  b.innerHTML=(q.icon?'<img src="'+q.icon+'">':'')+
    '<h2>'+esc(q.title||q.item||q.id)+'</h2>'+
    (q.subtitle?'<div class=sub>'+esc(q.subtitle)+'</div>':'')+
    (q.desc&&q.desc.length?'<div class=desc>'+q.desc.map(esc).join("\\n")+'</div>':'')+
    (q.item?'<div class=desc style="color:#7c8aa0;margin-top:14px">'+esc(q.item)+'</div>':'');
  d.classList.add("show");}
function esc(s){return (s||"").replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));}

// sidebar
const side=document.getElementById("side");
for(const grp of DATA.groups){const h=document.createElement("h3");h.textContent=grp.title;side.appendChild(h);
  for(const c of grp.chapters){const a=document.createElement("a");a.textContent=c.title;a.dataset.n=c.name;a.onclick=()=>setChapter(c.name);side.appendChild(a);}}

// preload chrome sprites, then open first chapter
const chrome=[ASSETS+"/background_squares.png",ASSETS+"/dependency.png"];
SHAPES.forEach(s=>["shape","outline"].forEach(l=>chrome.push(ASSETS+"/shapes/"+s+"/"+l+".png")));
Promise.all(chrome.map(loadImg)).then(()=>requestAnimationFrame(()=>{resize();const first=DATA.groups[0]?.chapters[0]?.name;if(first)setChapter(first);}));
</script>`;
fs.writeFileSync(OUT, html);
console.log(`wrote ${OUT}  (${chapters.length} chapters, ${items.length} items)`);
