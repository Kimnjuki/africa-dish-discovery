import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";
const R = JSON.parse(readFileSync("tmp/diet-recipes.json", "utf8")); const log = JSON.parse(readFileSync("output/diet-tags-2026-12-29.json","utf8")); const rm = new Map(log.map(c=>[c.slug,c.removed]));
let bad=0, kw=0, shells=0;
for (const r of R) { for (const s of new Set([r.slug, r.slug.normalize("NFD").replace(/[\u0300-\u036f]/g,"")])) { const f=`public/recipe/${s}/index.html`; if(!existsSync(f)) continue; shells++; const h=readFileSync(f,"utf8"); const body=h.replace(/<script type="application\/json" id="lq-recipe-data">[\s\S]*?<\/script>/,""); const k=(h.match(/"keywords":\s*"([^"]*)"/)||[])[1]||"";
 for (const l of ["vegetarian","vegan","gluten-free","dairy-free","nut-free"]) { if(!(dietLabelConflict(l,r)||rm.get(r.slug)?.[l])) continue; if(k.split(", ").includes(l)) kw++; const t=body.replace(/"keywords":\s*"[^"]*"/g,"").replace(/href="[^"]*"/g,""); const m=t.match(new RegExp(`.{0,70}\\b${l}\\b.{0,60}`,"i")); if(m&&!/Vegetarian (&amp; Vegan )?African|African recipes/i.test(m[0])) { bad++; console.log(`${l} | ${s} | ${m[0]}`); } } } }
console.log({ shells, "shells with wrong diet keyword": kw, "other wrong mentions": bad });
