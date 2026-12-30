import { readFileSync } from "node:fs";
const R = JSON.parse(readFileSync("tmp/recipes-full.json","utf8")).filter(r=>!r.noindex); const stp=(s)=>typeof s==="string"?s:s?.instruction||s?.text||s?.description||"";
const g={}; for(const r of R){ const k=r.steps.map(stp).join(" ").toLowerCase().replace(/\W+/g," ").trim(); (g[k]??=[]).push(r.slug);} console.log("== IDENTICAL METHODS"); for(const [k,v] of Object.entries(g)) if(v.length>1) console.log(v.join(", "),"|",k.slice(0,130));
const blank=R.filter(r=>r.steps.some(s=>!stp(s).trim())); console.log("== blank steps",blank.map(r=>`${r.slug} ${JSON.stringify(r.steps).slice(0,400)}`).join("\n"));
const m=R.find(r=>r.slug==="mahindi-choma-kenya"); console.log(JSON.stringify(m.steps)); const md=R.find(r=>r.slug==="madesu-drc"); console.log(JSON.stringify(md.ingredients)); 
const eg=R.filter(r=>r.ingredients.some(i=>typeof i==="object"&&!i.name&&!i.display&&!i.text)); console.log("odd ingredient shape",eg.length,eg.slice(0,5).map(r=>r.slug));
console.log("== NOCAT"); console.log(R.filter(r=>!r.category).map(r=>r.slug).join(" "));
