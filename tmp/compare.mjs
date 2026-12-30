import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
const H = JSON.parse(readFileSync("tmp/shell-history.json","utf8")), old = H["2026-12-13"], next = H["2026-12-14"]; const R = JSON.parse(readFileSync("tmp/recipes-full.json","utf8")); const asc=(s)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const t=(i)=>{ if(typeof i==="string") return i.trim(); const d=String(i.display||i.display_text||i.raw_text||"").trim(); if(d) return d; const q=i.quantity??i.amount??"",n=i.name||i.ingredient||i.item||""; return i.text||([q,i.unit,n].filter(Boolean).join(" ").trim()+(i.notes?` (${i.notes})`:"")); };
const wd=(s)=>asc(s.toLowerCase()).replace(/[^a-z\s]/g," ").split(/\s+/).map(w=>w.replace(/(es|s)$/,"")).filter(w=>w.length>2&&!/^(cup|tbsp|tsp|tablespoon|teaspoon|pound|large|medium|small|piece|fresh|dried|ground|chopped|optional|the|and|for|with|taste|gram|liter|litre)$/.test(w));
const q=(s)=>/\d|[½¼¾⅓⅔⅛]/.test(s);
const edited=new Set(); for(const f of ["output/maghreb-recipe-rewrites-2026-12-29.json","output/bing-dec27-content-fixes.json"]) if(existsSync(f)) for(const m of readFileSync(f,"utf8").matchAll(/"slug":\s*"([^"]+)"/g)) edited.add(m[1]); for(const f of readdirSync("output").filter(f=>/placeholder|recipe-rewrite/.test(f))) { console.log("log",f); }
const cat={same:[],restore:[],review:[],noOld:[],edited:[]};
for(const r of R){ const o=old[r.slug]||old[asc(r.slug)]; const now=(r.ingredients||[]).map(t).filter(Boolean); if(!o||!o.ing.length){cat.noOld.push(r.slug);continue;} if(edited.has(r.slug)){cat.edited.push(r.slug);continue;}
 const ol=o.ing.map(s=>s.trim()).filter(Boolean); if(JSON.stringify(ol)===JSON.stringify(now)){cat.same.push(r.slug);continue;}
 const lost=ol.filter(l=>{const w=wd(l); return w.length&&!now.some(n=>wd(n).some(x=>w.includes(x)));}); const added=now.filter(n=>{const w=wd(n); return w.length&&!ol.some(l=>wd(l).some(x=>w.includes(x)));});
 const e={slug:r.slug,id:r.id,hidden:r.noindex,old:ol,now,lost,added,oq:ol.filter(q).length,nq:now.filter(q).length}; if(added.length||ol.length<now.length-3&&e.oq<=e.nq) cat.review.push(e); else if(!lost.length&&e.oq<=e.nq) (cat.minor??=[]).push(e); else cat.restore.push(e); }
for(const [k,v] of Object.entries(cat)) console.log(k,v.length,"searchable",v.filter(x=>typeof x==="string"?!R.find(r=>r.slug===x).noindex:!x.hidden).length);
const V=cat.restore.filter(x=>!x.hidden); console.log("restore: lines lost",V.reduce((a,x)=>a+x.lost.length,0),"in",V.filter(x=>x.lost.length).length,"recipes; quantities lost in",V.filter(x=>x.oq>x.nq).length);
for(const x of V.slice(0,12)) console.log("\n",x.slug,"\n  OLD",x.old.join("; ").slice(0,350),"\n  NOW",x.now.join("; ").slice(0,250));
console.log("\n== REVIEW"); for(const x of cat.review.slice(0,60)) console.log(`${x.slug} added [${x.added.join("; ").slice(0,140)}] lost [${x.lost.join("; ").slice(0,140)}] ${x.old.length}->${x.now.length} q ${x.oq}->${x.nq}`);
console.log("\n== MINOR sample"); for(const x of (cat.minor||[]).slice(0,5)) console.log(x.slug,"\n  OLD",x.old.join("; ").slice(0,250),"\n  NOW",x.now.join("; ").slice(0,250));
console.log("\nnoOld searchable", cat.noOld.filter(s=>!R.find(r=>r.slug===s).noindex).join(" "));
// steps comparison
let shorter=[]; for(const r of R){ if(r.noindex||edited.has(r.slug)) continue; const o=old[r.slug]||old[asc(r.slug)]; if(!o) continue; const a=o.steps.join(" ").split(/\s+/).length,b=(r.steps||[]).map(s=>typeof s==="string"?s:s.instruction||s.text||s.description||"").join(" ").split(/\s+/).length; if(b<a*0.8) shorter.push(`${r.slug} ${a}->${b}`);} console.log("\nmethod got shorter since",shorter.length,shorter.slice(0,40).join(", "));
writeFileSync("tmp/restore.json",JSON.stringify(cat));
