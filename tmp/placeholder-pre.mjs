import { readFileSync, writeFileSync } from "node:fs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
function edit(file, a, b) { const raw = readFileSync(file, "utf8"); const crlf = raw.includes("\r\n"); let t = raw.replace(/\r\n/g, "\n"); if (t.split(a).length !== 2) throw new Error(`${file}: ${a}`); t = t.replace(a, () => b); writeFileSync(file, crlf ? t.replace(/\n/g, "\r\n") : t); }
const s = "scripts/apply-placeholder-recipe-fixes.mjs";
edit(s, `    noteAllergen: "egg only in the optional savoury version",\n`, "");
edit(s, "ingredients, steps, noteAllergen, ...fields", "ingredients, steps, ...fields");
edit(s, "toasted black sesame ground to a paste, then whisked with lemon, garlic, cumin and ice water until silky.", "toasted black sesame ground to a paste, then whisked with lemon, garlic, cumin and ice water.");
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/recipes?select=slug,noindex,status&status=eq.published&order=slug&offset=${f}&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json(); rows.push(...j); if (j.length < 1000) break; }
console.log("published", rows.length, "already noindex:", rows.filter((r) => r.noindex).map((r) => r.slug));
const hide = new Set(readFileSync("output/placeholder-recipes-2026-12-29.csv", "utf8").split(/\r?\n/).filter((l) => l.startsWith('"hide"')).map((l) => l.match(/\/recipe\/([^"]+)/)[1]));
console.log("hidden rows whose slug is itself an alias:", [...hide].filter((x) => canonicalRecipeSlug(x) !== x));
console.log("published rows collapsing onto a hidden slug:", rows.filter((r) => canonicalRecipeSlug(r.slug) !== r.slug && hide.has(canonicalRecipeSlug(r.slug))).map((r) => r.slug));
for (const u of ["Mbesses", "Mofletta", "Sombe", "Isombe", "Sfenj", "Zalabiyeh"]) { const r = await fetch(`https://en.wikipedia.org/wiki/${u}`, { headers: { "User-Agent": "LadhaQuest source check" } }); const h = await r.text(); console.log(u, r.status, r.url, (h.match(/<title>([^<]*)/) || [])[1], "|", (h.replace(/<style[\s\S]*?<\/style>/g, "").match(/<p>([\s\S]*?)<\/p>/g) || []).map((p) => p.replace(/<[^>]+>/g, "").trim()).find((p) => p.length > 60)?.slice(0, 260)); }
