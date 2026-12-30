import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
const ROOT = process.argv[2] || "public", SITE = "https://www.ladhaquest.com";
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(d, e.name)) : e.name === "index.html" ? [join(d, e.name)] : []);
const conf = readFileSync("nginx.conf", "utf8");
const redirects = new Set([...conf.matchAll(/^\s+(\/\S+?)\s+(?:\/|https:)\S*?;/gm)].map((m) => m[1]));
const pages = new Map(walk(ROOT).map((f) => {
  const p = "/" + relative(ROOT, f).split(sep).slice(0, -1).join("/");
  return [p, readFileSync(f, "utf8")];
}));
const locs = readdirSync(ROOT).filter((f) => /^sitemap-.*\.xml$/.test(f))
  .flatMap((f) => [...readFileSync(join(ROOT, f), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/"));
const sm = new Set(locs);
const noindex = (h) => /name="robots" content="noindex/.test(h);
const live = [...pages].filter(([p, h]) => !noindex(h) && !redirects.has(p));
const R = {}; const add = (k, v) => (R[k] ||= []).push(v);
locs.forEach((l, i) => locs.indexOf(l) !== i && add("sitemap_duplicate", l));
for (const p of sm) {
  if (redirects.has(p)) add("sitemap_redirect", p);
  else if (!pages.has(p)) add("sitemap_no_shell", p);
  else if (noindex(pages.get(p))) add("sitemap_noindex", p);
}
const inlinks = new Map(), steps = new Map();
for (const [p, h] of live) {
  if (p !== "/" && !sm.has(p)) add("indexable_not_in_sitemap", p);
  const title = (h.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'");
  if (title.length > 60) add("title_over_60", p);
  const d = h.match(/<meta name="description" content="(.*?)"/)?.[1] || "";
  if (d.length < 110 && sm.has(p)) add("description_short", p);
  for (const m of h.matchAll(/<a [^>]*href="([^"#?]+)/g)) {
    let a = m[1].replace(SITE, ""); if (!a.startsWith("/")) continue;
    a = a.replace(/(.)\/$/, "$1");
    if (redirects.has(a)) add("link_to_redirect", `${p} -> ${a}`);
    if (a !== p) (inlinks.get(a) || inlinks.set(a, new Set()).get(a)).add(p);
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let o; try { o = JSON.parse(m[1]); } catch { add("invalid_jsonld", p); continue; }
    if (o["@type"] !== "Recipe") continue;
    const s = (o.recipeInstructions || []).map((x) => x.text);
    if (s.length < 4) add("recipe_under_4_steps", p);
    if ((o.recipeIngredient || []).length < 4) add("recipe_under_4_ingredients", p);
    if (s.some((t) => /distil/i.test(t))) add("recipe_distilling_instructions", p);
    const k = s.join("|"); (steps.get(k) || steps.set(k, []).get(k)).push(p);
  }
  if (p.startsWith("/recipe/") && !h.includes("BreadcrumbList")) add("recipe_no_breadcrumb_jsonld", p);
  if (p.startsWith("/recipe/") && !/<img /.test(h.split("<body")[1] || "")) add("recipe_no_img_in_html", p);
}
for (const p of sm) { const n = inlinks.get(p)?.size || 0; if (p !== "/" && n < 2) add(n ? "one_inlink" : "orphan", p); }
for (const g of steps.values()) if (g.length > 1) add("identical_method_group", g.join(", "));
console.log(`shells=${pages.size} indexable=${live.length} sitemap=${sm.size}`);
for (const [k, v] of Object.entries(R).sort()) console.log(k.padEnd(34), v.length);
const HARD = ["sitemap_duplicate","sitemap_redirect","sitemap_no_shell","sitemap_noindex","link_to_redirect","orphan","invalid_jsonld","recipe_distilling_instructions"];
if (process.argv.includes("--json")) console.log(JSON.stringify(R, null, 2));
if (process.argv.includes("--strict") && HARD.some((k) => R[k])) process.exit(1);
