#!/usr/bin/env node
// High-fidelity FTB-Quests-look renderer → self-contained HTML (Canvas).
// Reproduces FTBQ's actual technique: tiled background_squares grid, per-shape sprites
// (background glow + shape face + outline) colour-MULTIPLIED, and chevron dependency lines —
// using the real sprites vendored in ../assets/ftbq/. (Item ICONS are not drawn — those are
// 3D MC model renders; this shows chrome + titles, which is what verifies layout/look.)
//   node render-ftbq.mjs <chapter> [out.html]
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, "../../../..");
const ASSETS = `file://${path.resolve(HERE, "../assets/ftbq")}`;
const QD = `${ROOT}/config/ftbquests/quests`;
const name = process.argv[2];
if (!name) { console.error("usage: render-ftbq.mjs <chapter> [out.html]"); process.exit(1); }
const out = process.argv[3] || `${name}.html`;

const lang = fs.readFileSync(`${QD}/lang/en_us.snbt`, "utf8");
const txt = fs.readFileSync(`${QD}/chapters/${name}.snbt`, "utf8");
const chShape = (txt.match(/default_quest_shape: "([a-z]*)"/) || [])[1] || "circle";
const text = (id) => {
  const m = lang.match(new RegExp(`quest\\.${id}\\.title: "([^"]*)"`)) ||
            lang.match(new RegExp(`quest\\.${id}\\.quest_subtitle: "([^"]*)"`));
  return (m ? m[1] : "").replace(/&[0-9a-fk-or]/g, "").trim();
};
function objs(b){const o=[];let d=0,s=-1;for(let i=0;i<b.length;i++){if(b[i]==="{"){if(d++===0)s=i;}else if(b[i]==="}"){if(--d===0)o.push(b.slice(s,i+1));}}return o;}
const qi = txt.indexOf("quests: ["); let i = txt.indexOf("[", qi), d = 0, st = i, en;
for (; i < txt.length; i++) { if (txt[i]==="[") d++; else if (txt[i]==="]") { if (--d===0){en=i;break;} } }
const SHAPES = new Set(["circle","square","rsquare","hexagon","octagon","pentagon","gear"]);
const Q = [];
for (const o of objs(txt.slice(st+1, en))) {
  const id = (o.match(/^\t\t\tid: "([0-9A-F]+)"/m)||[])[1]; if (!id) continue;
  const n = (re,def)=>{const m=o.match(re);return m?parseFloat(m[1]):def;};
  let shape = (o.match(/\n\t\t\tshape: "([a-z]*)"/)||[])[1] || chShape;
  if (!SHAPES.has(shape)) shape = "circle";
  Q.push({ id, x:n(/\n\t\t\tx: (-?[\d.]+)d/,0), y:n(/\n\t\t\ty: (-?[\d.]+)d/,0),
    size:n(/\n\t\t\tsize: ([\d.]+)d/,1), shape, optional:/optional: true/.test(o),
    deps:[...(((o.match(/dependencies: \[([^\]]*)\]/)||[])[1])||"").matchAll(/"([0-9A-F]+)"/g)].map(m=>m[1]),
    item:(o.match(/item: \{[^{}]*id: "([a-z0-9_]+:[a-z0-9_\/]+)"/)||[])[1] || null,
    title:text(id) });
}
const S=80, R=26, M=70;
const xs=Q.map(q=>q.x), ys=Q.map(q=>q.y), minX=Math.min(...xs), minY=Math.min(...ys);
const W=Math.round((Math.max(...xs)-minX)*S+2*M), H=Math.round((Math.max(...ys)-minY)*S+2*M);
for (const q of Q) { q.px=(q.x-minX)*S+M; q.py=(q.y-minY)*S+M; }

// generate real icons for each quest's task item (flat=exact, block=flat texture; vanilla/none skipped)
const ICODIR = "/tmp/ftbq_icons"; fs.mkdirSync(ICODIR, { recursive: true });
const iconOf = {};
for (const it of [...new Set(Q.map(q => q.item).filter(Boolean))]) {
  const png = `${ICODIR}/${it.replace(/[^a-z0-9]/gi, "_")}.png`;
  if (!fs.existsSync(png)) { try { execFileSync("node", [`${HERE}/icon.mjs`, it, png, "96"], { stdio: "ignore" }); } catch {} }
  if (fs.existsSync(png)) iconOf[it] = `file://${png}`;
}
for (const q of Q) q.icon = q.item ? iconOf[q.item] || null : null;

const html = `<!doctype html><meta charset=utf8><title>${name} — FTB Quests</title>
<style>body{margin:0;background:#202833}canvas{display:block}</style>
<canvas id=c width=${W} height=${H}></canvas><script>
const ASSETS=${JSON.stringify(ASSETS)}, Q=${JSON.stringify(Q)}, R=${R};
const SHAPES=[...new Set(Q.map(q=>q.shape))];
const need=["background_squares.png","dependency.png"];
SHAPES.forEach(s=>["background","shape","outline"].forEach(l=>need.push("shapes/"+s+"/"+l+".png")));
Q.forEach(q=>{if(q.icon)need.push(q.icon);});
const img={}; let left=need.length;
function tint(im,color,w){const o=document.createElement("canvas");o.width=o.height=w;const x=o.getContext("2d");
  x.drawImage(im,0,0,w,w);x.globalCompositeOperation="source-in";x.fillStyle=color;x.fillRect(0,0,w,w);return o;}
function draw(){const cv=document.getElementById("c"),g=cv.getContext("2d");
  // tiled grid backdrop
  const bg=img["background_squares.png"], pat=g.createPattern(bg,"repeat"); g.fillStyle=pat; g.fillRect(0,0,cv.width,cv.height);
  g.fillStyle="rgba(20,26,36,.45)";g.fillRect(0,0,cv.width,cv.height);
  // dependency chevrons
  const dep=img["dependency.png"];
  for(const q of Q)for(const dpid of q.deps){const p=Q.find(z=>z.id===dpid);if(!p)continue;
    const dx=q.px-p.px,dy=q.py-p.py,len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),step=14,n=Math.max(1,Math.floor((len-R*2)/step));
    const tn=tint(dep,"#9aa6b6",16);
    for(let k=1;k<n;k++){const t=(R+ (k*step))/len; if(t>1-R/len)break; const cx=p.px+dx*t,cy=p.py+dy*t;
      g.save();g.translate(cx,cy);g.rotate(ang);g.globalAlpha=.85;g.drawImage(tn,-7,-7,14,14);g.restore();}}
  // nodes
  for(const q of Q){const r=R*q.size, w=r*2, s=q.shape;
    const fill=q.optional?"#7c8a5a":"#9398a1", outline=q.optional?"#aeb98a":"#e6ebf2";
    g.save();g.translate(q.px-r,q.py-r);
    g.globalAlpha=.55; g.drawImage(tint(img["shapes/"+s+"/background.png"],fill,128),0,0,w,w); g.globalAlpha=1;
    g.drawImage(tint(img["shapes/"+s+"/shape.png"],fill,128),0,0,w,w);
    g.drawImage(tint(img["shapes/"+s+"/outline.png"],outline,128),0,0,w,w);
    g.restore();
    if(q.icon&&img[q.icon]){g.imageSmoothingEnabled=false;const iw=r*1.3;g.drawImage(img[q.icon],q.px-iw/2,q.py-iw/2,iw,iw);g.imageSmoothingEnabled=true;}
    if(q.title){g.font="12px sans-serif";g.textAlign="center";g.fillStyle="#0008";
      const t=q.title.slice(0,26); g.fillText(t,q.px+1,q.py+r+15); g.fillStyle="#eef2f7"; g.fillText(t,q.px,q.py+r+14);}}
}
need.forEach(p=>{const im=new Image();im.onload=()=>{img[p]=im;if(--left===0)draw();};im.onerror=()=>{if(--left===0)draw();};im.src=p.startsWith("file:")?p:ASSETS+"/"+p;});
</script>`;
fs.writeFileSync(out, html);
console.log(`wrote ${out}  (${Q.length} quests, ${W}x${H})`);
