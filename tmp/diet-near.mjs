import { readFileSync } from "node:fs";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";
const R = JSON.parse(readFileSync("tmp/diet-recipes.json", "utf8"));
const L = ["vegetarian","vegan","gluten-free","dairy-free","nut-free","halal","kosher","pescatarian","alcohol-free"];
const lab = (r) => new Set([...(r.dietary_tags||[]),...(r.tags||[])].map((t)=>String(t).toLowerCase()));
console.log("gluten wrong:", R.filter(r=>lab(r).has("gluten-free")&&dietLabelConflict("gluten-free",r)).map(r=>`${r.slug}: ${dietLabelConflict("gluten-free",r).slice(0,70)}`).join(" ; "));
const odd={}; for(const r of R) for(const f of ["dietary_tags","tags"]) for(const t of r[f]||[]) if(/vega|veget|plant|gluten|dairy|nut-|nut |halal|kosher|meat|lactose|pesc|alcohol/i.test(t)&&!L.includes(String(t).toLowerCase())) (odd[`${f}:${t}`]??=[]).push(r.slug);
console.log("\nodd labels:", Object.entries(odd).map(([k,v])=>`${k} (${v.length}) ${v.slice(0,4)}`).join(" ; "));
const names = {}; for (const r of R) { const l=lab(r); for (const x of ["vegetarian","vegan"]) if(l.has(x)&&!dietLabelConflict(x,r)) for(const i of r.ingredients||[]) { const n=typeof i==="string"?i:(i.name||i.item||i.display||""); const k=n.toLowerCase().replace(/[\d./½¼¾⅓]+\s*(kg|g|ml|l|tbsp|tsp|cups?|large|medium|small|bunch|cloves?|litres?)?\b/g,"").split(/[,(]/)[0].trim(); (names[k]??=new Set()).add(r.slug);} }
console.log("\ningredients of kept veg/vegan:", Object.entries(names).map(([k,v])=>v.size===1?`${k}<${[...v][0].slice(0,18)}>`:k).sort().join(" | "));
console.log("\nmethod-only conflicts");
for (const r of R) { const l=lab(r); for (const x of L) { if(!l.has(x)||dietLabelConflict(x,r)) continue; const s=(Array.isArray(r.steps)?r.steps:[]).map(s=>typeof s==="string"?s:s?.instruction||s?.text||"").flatMap(s=>s.split(/(?<=[.;])\s+/)); const hit=s.find(t=>!/\bserv|accompan|alongside|enjoy with/i.test(t)&&dietLabelConflict(x,{name:t})); if(hit) console.log(`${x} | ${r.slug}${r.noindex?" (hidden)":""} | ${hit.slice(0,130)}`); } }
for (const s of ["egyptian-spinach-stew","sayadeya-rice","achu-yellow-soup-cameroon","kisra-mullah-okra-sudan","umkhomo-south-africa","bichak","liboke-ya-malangwa-republic-of-the-congo","falafel-bites-eg"]) { const r=R.find(r=>r.slug===s); console.log("\n",s,JSON.stringify(r?.ingredients).slice(0,600)); }
