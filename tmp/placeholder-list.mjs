// Read-only: join template recipes with the search evidence on disk.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import { RECIPE_SEO_ENRICHMENT } from "../src/lib/recipeSeoEnrichment.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const scan = JSON.parse(readFileSync("tmp/placeholder-scan.json", "utf8"));
const blob = (r) => r._steps.join(" ");
const TEMPLATES = [
  ["A", /ingredients and set a clean pot, bowl, or pan ready/i],
  ["B", /Apply traditional .+ preparation technique for .+ building flavours slowly/i],
  ["C", /Add main protein and brown lightly/i],
  ["D", /Build a seasoned aromatic base with onion and spices/i],
  ["E", /until the texture and seasoning are right/i],
];
const items = [];
const other = [];
for (const r of [...scan.known, ...scan.heavy]) {
  const t = TEMPLATES.find(([, re]) => re.test(blob(r)));
  if (t) items.push({ t: t[0], r });
  else other.push(r);
}
const D = "C:/Users/Administrator/Downloads/www.ladhaquest.com_";
const csv = (f) => readFileSync(`${D}${f}`, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).slice(1).filter(Boolean).map((l) => [...l.matchAll(/"([^"]*)"/g)].map((m) => m[1]));
const slugOf = (u) => canonicalRecipeSlug(decodeURIComponent((String(u).match(/\/(?:recipe|dish|story)\/([^/?#]+)/) || [])[1] || ""));
const ai = new Map(csv("AIPageStatsReport_12_27_2026.csv").map(([u, n]) => [slugOf(u), Number(n)]));
const flagged = new Set(csv("FailingUrls_12_29_2026.csv").map(([u]) => slugOf(u)));
const queries = csv("KeywordReport_12_27_2026.csv").map(([q, i, c, , p]) => ({ q, i: Number(i), c: Number(c), p: Number(p) }));

// Google: per source, max per exact URL (lists overlap), then sum URLs resolving to one recipe.
const google = {};
for (const [label, f] of [["dec3", "output/gsc-analysis-2026-12-03.json"], ["dec12", "tmp/gsc-dec12-analysis.json"]]) {
  const urls = new Map();
  const walk = (o) => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === "object") {
      if (o.url && o.impressions != null) {
        const p = urls.get(o.url);
        if (!p || o.impressions > p.impressions) urls.set(o.url, o);
      }
      Object.values(o).forEach(walk);
    }
  };
  walk(JSON.parse(readFileSync(f, "utf8")));
  google[label] = new Map();
  for (const [u, o] of urls) {
    const s = slugOf(u);
    if (!s) continue;
    const g = google[label].get(s) || { i: 0, c: 0 };
    g.i += o.impressions; g.c += o.clicks;
    google[label].set(s, g);
  }
  console.log(`google ${label}: ${urls.size} distinct URLs available`);
}
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set("with and the of in a de la au aux en du recipe egypt egyptian uganda ugandan or how to make sauce juice stew soup spice oil from their".split(" "));
const toks = (s) => fold(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w));
const bad = new Set(items.map((x) => x.r.slug));
const good = scan.all.filter((r) => !bad.has(r.slug)).map((r) => ({ ...r, tk: toks(r.name) }));
const ingr = (i) => (typeof i === "string" ? i : String(i?.display || i?.text || i?.name || i?.item || ""));
const out = items.map(({ t, r }) => {
  const tk = toks(r.name);
  const g3 = google.dec3.get(r.slug), g12 = google.dec12.get(r.slug);
  const q = queries.filter(({ q }) => { const qt = toks(q); return tk.length && tk.every((w) => qt.some((x) => x === w)); });
  const twins = tk.length ? good.filter((o) => o.tk.length && (tk.every((w) => o.tk.includes(w)) || (o.country === r.country && o.tk.every((w) => tk.includes(w))))).map((o) => `${o.slug}(${o.steps})`) : [];
  const ing = (Array.isArray(r.ingredients) ? r.ingredients : []).map(ingr);
  return {
    t, slug: r.slug, name: r.name, country: r.country, ai: ai.get(r.slug) || 0,
    google: [g3, g12].map((g) => (g ? `${g.i}/${g.c}` : "-")).join(" "), gi: (g3?.i || 0) + (g12?.i || 0), gc: (g3?.c || 0) + (g12?.c || 0),
    bing: q.map((x) => `${x.q} (${x.i} imp, pos ${x.p})`), flagged: flagged.has(r.slug), curated: Boolean(RECIPE_SEO_OVERRIDES[r.slug]), faq: Boolean(RECIPE_SEO_ENRICHMENT[r.slug]),
    selfIngredient: ing.some((i) => fold(i) === fold(r.name)), twins, rights: r.content_rights_status, verified: r.is_verified_authentic, badge: r.trust_badge, vstatus: r.verification_status, ingredients: ing,
  };
}).sort((a, b) => b.ai * 100 + b.gi + b.bing.length * 5 - (a.ai * 100 + a.gi + a.bing.length * 5));
const n = (f) => out.filter(f).length;
console.log("counts", Object.fromEntries(["A", "B", "C", "D", "E"].map((t) => [t, n((x) => x.t === t)])), "total", out.length, "| excluded (shared but real methods)", other.length);
console.log("excluded:", other.map((r) => r.slug).join(", "));
console.log({ withEvidence: n((x) => x.ai || x.gi || x.bing.length || x.flagged), curated: n((x) => x.curated), selfIngredient: n((x) => x.selfIngredient), verifiedAuthentic: n((x) => x.verified) });
console.log("rights", Object.entries(Object.groupBy(out, (x) => x.rights)).map(([k, v]) => `${k}:${v.length}`), "vstatus", Object.entries(Object.groupBy(out, (x) => x.vstatus)).map(([k, v]) => `${k}:${v.length}`), "badge", Object.entries(Object.groupBy(out, (x) => x.badge)).map(([k, v]) => `${k}:${v.length}`));
console.log("== with any evidence");
for (const x of out.filter((x) => x.ai || x.gi || x.bing.length || x.flagged)) console.log(`${x.t} ${x.slug} | ai ${x.ai} | google(imp/clk dec3 dec12) ${x.google} | bing ${x.bing.join("; ") || "-"}${x.flagged ? " | flagged" : ""}${x.curated ? " | curated" : ""}`);
console.log("== possible existing proper versions");
for (const x of out.filter((x) => x.twins.length)) console.log(`${x.t} ${x.slug} → ${x.twins.slice(0, 6).join(", ")}`);
writeFileSync("tmp/placeholder-list.json", JSON.stringify(out, null, 1));
