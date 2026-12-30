import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/recipes?select=slug,noindex,country,is_african,continent&status=eq.published&order=slug&offset=${f}&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json(); rows.push(...j); if (j.length < 1000) break; }
const log = JSON.parse(JSON.stringify((({ plans }) => ({ changes: plans.map((p) => ({ slug: p.slug, before: p.before.recipe, after: p.after })), structured: plans }))(JSON.parse(readFileSync("output/maghreb-recipe-rewrites-2026-12-29.json", "utf8")))));
const hidden = new Set(rows.filter((r) => r.noindex).map((r) => r.slug));
const losers = log.changes.filter((c) => c.after.status === "draft").map((c) => c.slug);
const rewrites = log.changes.filter((c) => c.after.steps).map((c) => c.slug);
const html = (p) => readFileSync(join("public", p, "index.html"), "utf8");
const robots = (h) => (h.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || "";
console.log("published without own shell:", rows.filter((r) => !existsSync(join("public/recipe", r.slug, "index.html"))).map((r) => `${r.slug}→${canonicalRecipeSlug(r.slug)}`));
let hiddenOk = 0, indexOk = 0; const wrong = [];
for (const r of rows) { if (!existsSync(join("public/recipe", r.slug, "index.html"))) continue; const rb = robots(html(`recipe/${r.slug}`)); if (r.noindex ? rb === "noindex, follow" : rb.startsWith("index, follow")) r.noindex ? hiddenOk++ : indexOk++; else wrong.push([r.slug, rb]); }
console.log("hidden pages with noindex:", hiddenOk, "| indexable pages with index:", indexOk, "| wrong:", wrong);
console.log("loser shells left:", losers.filter((s) => existsSync(join("public/recipe", s, "index.html"))));
const maps = readdirSync("public").filter((f) => /sitemap.*\.xml$/.test(f)); const sm = maps.map((f) => readFileSync(join("public", f), "utf8")).join("\n");
const inMap = new Set([...sm.matchAll(/\/recipe\/([^<"]+)</g)].map((m) => decodeURIComponent(m[1])));
console.log("sitemaps", maps.length, "recipe urls", inMap.size, "| hidden in sitemap:", [...hidden].filter((s) => inMap.has(s)), "| losers in sitemap:", losers.filter((s) => inMap.has(s)), "| indexable missing from sitemap:", rows.filter((r) => !r.noindex && !inMap.has(r.slug)).map((r) => r.slug));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name === "index.html" ? [join(d, e.name)] : []));
const hubs = {}, loserLinks = {};
for (const f of walk("public")) { const p = f.replace(/\\/g, "/").replace(/^public\//, "").replace(/\/?index\.html$/, "") || "/"; if (/^(dish|story)\//.test(p)) continue; const isRecipe = p.startsWith("recipe/"); const h = readFileSync(f, "utf8"); for (const m of h.matchAll(/\/recipe\/([^"'#?<\s\\]+)/g)) { let s; try { s = decodeURIComponent(m[1]); } catch { continue; } if (losers.includes(s)) (loserLinks[p] ||= new Set()).add(s); if (hidden.has(s) && p !== `recipe/${s}`) (hubs[isRecipe ? "recipe/*" : p] ||= new Set()).add(s); } }
console.log("pages linking to hidden:", Object.entries(hubs).map(([p, s]) => `${p}: ${[...s].slice(0, 8).join(", ")} (${s.size})`));
console.log("pages linking to losers:", Object.entries(loserLinks).map(([p, s]) => `${p}: ${[...s].join(", ")}`));
const confs = readdirSync(".", { recursive: false }).concat(existsSync("nginx") ? readdirSync("nginx").map((f) => `nginx/${f}`) : [], existsSync("deploy") ? readdirSync("deploy").map((f) => `deploy/${f}`) : []).filter((f) => /\.(conf|map|inc|template)$/.test(f));
const conf = confs.map((f) => readFileSync(f, "utf8")).join("\n");
console.log("nginx files:", confs.join(", "));
const pairs = [...conf.matchAll(/^\s*"?~?\^?(\/(?:recipe|dish|story)\/[^\s"$]+)\$?"?\s+"?([^\s;"]+)"?;/gm)].map((m) => [m[1], m[2].replace("https://www.ladhaquest.com", "")]); const from = new Map(pairs);
for (const l of losers) console.log(" ", l, ["recipe", "dish", "story"].map((k) => `${k}→${from.get(`/${k}/${l}`)}`).join(" "));
console.log("redirect chains touching losers:", pairs.filter(([, b]) => losers.includes(b.split("/")[2])).slice(0, 10));
for (const s of rewrites) { const h = html(`recipe/${s}`); const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])); const r = ld.find((x) => x["@type"] === "Recipe"); const d = (h.match(/name="description" content="([^"]*)"/) || [])[1]; const t = (h.match(/<title>([^<]*)/) || [])[1]; console.log(`${s} | title ${t.length} "${t}" | desc ${d.length} "${d}" | ld steps ${r.recipeInstructions.length} ings ${r.recipeIngredient.length} ${r.prepTime}/${r.cookTime}/${r.totalTime} yield ${JSON.stringify(r.recipeYield)} cuisine ${r.recipeCuisine} kcal ${r.nutrition?.calories} diet ${JSON.stringify(r.suitableForDiet)} | placeholder ${/building flavours slowly|clean pot, bowl/.test(h)} | faq ${ld.filter((x) => x["@type"] === "FAQPage").length}`); }
writeFileSync("tmp/maghreb-indexnow.txt", log.changes.map((c) => `https://www.ladhaquest.com/recipe/${encodeURIComponent(c.slug)}`).join("\n") + "\n");
