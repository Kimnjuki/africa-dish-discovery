import { readFileSync, writeFileSync } from "node:fs";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const all = []; for (let f = 0; ; f += 1000) { const r = await fetch(`${url}/rest/v1/recipes?select=id,slug,name,country,category,summary,history,ingredients,steps,servings,prep_time_minutes,cook_time_minutes,allergen_tags,dietary_tags,image_url,noindex,status,tags&order=slug&offset=${f}&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }); const j = await r.json(); all.push(...j); if (j.length < 1000) break; }
const hidden = new Set(JSON.parse(readFileSync("output/placeholder-recipe-fixes-2026-12-29.json", "utf8")).changes.filter((c) => c.after.noindex && !c.after.status).map((c) => c.slug));
const mine = all.filter((r) => hidden.has(r.slug) && r.noindex && ["Algeria", "Tunisia"].includes(r.country));
writeFileSync("tmp/dz-tn.json", JSON.stringify(mine, null, 1));
console.log(mine.length);
const ing = (r) => (r.ingredients || []).map((i) => (typeof i === "string" ? i : i.name || i.text)).join(", ");
for (const c of ["Algeria", "Tunisia"]) { console.log(`\n######## ${c}`); for (const r of mine.filter((x) => x.country === c)) console.log(`\n${r.slug} | ${r.name} | ${r.category}${RECIPE_SEO_OVERRIDES[r.slug] ? " | OVERRIDE: " + RECIPE_SEO_OVERRIDES[r.slug].title + " — " + RECIPE_SEO_OVERRIDES[r.slug].description : ""}\n  ing: ${ing(r)}\n  tags: ${r.allergen_tags} / ${r.dietary_tags} | img ${new URL(r.image_url).host} ${decodeURIComponent(r.image_url.split("?")[0].split("/").pop())}\n  ${String(r.history || r.summary).slice(0, 330)}`); }
const live = all.filter((r) => r.status === "published" && !r.noindex);
console.log("\n######## live Maghreb recipes"); for (const c of ["Algeria", "Tunisia", "Morocco", "Libya"]) console.log(`${c}: ${live.filter((r) => r.country === c).map((r) => `${r.slug}${/building|clean pot/.test(JSON.stringify(r.steps)) ? "(!)" : ""}`).join(", ")}`);
console.log("hidden Morocco/Libya:", all.filter((r) => hidden.has(r.slug) && ["Morocco", "Libya"].includes(r.country)).map((r) => r.slug).join(", "));
