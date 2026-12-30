import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };
const S = ["tzatziki", "tzatziki-pita-gr", "kafteji-alexandrian-style", "conkies-ghana", "matapa-guinea-bissau", "matapa-mozambique", "kanya-chad", "kittelly-liberia", "torbojee-liberia", "benachin-fish-senegal"];
const rows = await (await fetch(`${url}/rest/v1/recipes?slug=in.(${S.join(",")})&select=*`, { headers: H })).json();
const dishes = await (await fetch(`${url}/rest/v1/dishes?id=in.(${rows.map((r) => r.dish_id).filter(Boolean).join(",")})&select=*`, { headers: H })).json();
writeFileSync("output/wrong-country-recipes-before-2026-12-29.json", JSON.stringify({ rows, dishes }, null, 1));
for (const r of rows) { console.log("\n######", r.slug); console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null && v !== "" && !/embedding|search_vector|tsv/.test(k))), null, 1)); }
console.log("\n====== DISHES"); for (const d of dishes) console.log(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k, v]) => v !== null && v !== "" && !/embedding|search_vector|tsv/.test(k)))));
const kenkey = await (await fetch(`${url}/rest/v1/recipes?or=(name.ilike.*kenkey*,name.ilike.*torborgee*,name.ilike.*kanya*,slug.ilike.*torb*)&select=slug,name,status,noindex`, { headers: H })).json(); console.log("\nRELATED", JSON.stringify(kenkey));
