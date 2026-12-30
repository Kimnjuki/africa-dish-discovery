import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import ts from "typescript";
import { api } from "./pg/db.mjs";
import { writeLedger } from "../scripts/lib-content-dates.mjs";
import { canonicalCountrySlug, countryDisplayName } from "../src/lib/countryCanonical.mjs";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1e9, stdio: ["ignore", "pipe", "ignore"] });
const pick = (o, ks) => JSON.stringify(ks.map((k) => o?.[k] ?? null));
const map = {};
const note = (path, date, sig) => {
  const e = (map[path] ||= { first: date, last: date, sig });
  if (e.sig !== sig) { e.last = date; e.sig = sig; }
};
let n = 0;
async function history(files, fn) {
  const commits = git("log", "--reverse", "--format=%H %as", "--", ...files).trim().split("\n").map((l) => l.split(" "));
  for (const [sha, date] of commits) {
    const dir = resolve("tmp/seed", String(n++));
    mkdirSync(dir, { recursive: true });
    for (const f of files) {
      let src;
      try { src = git("show", `${sha}:${f}`); } catch { continue; }
      if (f.endsWith(".ts")) src = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
      writeFileSync(resolve(dir, f.split("/").pop().replace(/\.ts$/, ".mjs")), src);
    }
    const load = (f) => import(pathToFileURL(resolve(dir, f.split("/").pop().replace(/\.ts$/, ".mjs"))).href);
    try { fn(await load(files[0]), date); } catch (e) { console.log("skip", files[0], sha, e.message); }
  }
}
const G = ["h1", "intro", "directAnswer", "sections", "faqs", "table"];
await history(["src/lib/seoPillars.mjs", "src/lib/seoKeywordPillars.mjs"], (m, d) => m.SEO_PILLARS.forEach((p) => note(p.path, d, pick(p, G))));
await history(["src/lib/comparisonGuides.mjs"], (m, d) => m.COMPARISON_GUIDES.forEach((p) => note(p.path, d, pick(p, G))));
await history(["src/data/academyLessons.ts"], (m, d) => m.ACADEMY_LESSONS.forEach((p) => note(`/academy/${p.slug}`, d, pick(p, ["title", "summary", "body"]))));
await history(["src/data/seasonalCollections.ts"], (m, d) => m.SEASONAL_COLLECTIONS.forEach((p) => note(`/collections/${p.slug}`, d, pick(p, ["title", "description", "heroNote"]))));
await history(["src/data/blogPosts.ts"], (m, d) => m.blogPosts.forEach((p) => { note(`/blog/${p.slug}`, d, pick(p, ["title", "excerpt", "content"])); map[`/blog/${p.slug}`].pub = p.publishedAt; }));
await history(["src/lib/hubSeoContent.mjs"], (m, d) => Object.entries(m.HUB_SEO_CONTENT).forEach(([k, p]) => note(k, d, JSON.stringify([p.h1, p.intro, (p.sections || []).map((s) => [s.heading, s.paragraphs])]))));
const hubContent = new Set(Object.keys(map));
await history(["src/lib/hubMeta.mjs"], (m, d) => Object.entries(m.HUB_META).forEach(([k, p]) => { if (!hubContent.has(k)) note(k, d, pick(p, ["h1", "description"])); }));
delete map["/atlas"]; delete map["/best"]; delete map["/cite"];
await history(["src/lib/atlasSeo.mjs"], (m, d) => note("/atlas", d, JSON.stringify([m.ATLAS_SEO?.h1, m.ATLAS_FAQS])));
await history(["src/lib/bestRankings.mjs"], (m, d) => { note("/best", d, "x"); m.BEST_LISTS.forEach((p) => note(p.path, d, "x")); });
await history(["src/lib/citeKit.mjs"], (m, d) => note("/cite", d, "x"));
const countries = readdirSync("public/country").filter((c) => !c.includes("."));
await history(["src/data/countryGuides.mjs"], (m, d) => countries.forEach((c) => note(`/country/${c}`, d, JSON.stringify(m.getCountryGuide(countryDisplayName(c))))));
for (const c of await api("rest/v1/collections?select=slug,created_at,updated_at")) map[`/collections/${c.slug}`] = { first: c.created_at.slice(0, 10), last: c.updated_at.slice(0, 10) };

// When the page itself first shipped.
const added = {};
let cur = "";
for (const l of git("log", "--reverse", "--diff-filter=A", "--name-only", "--format=@%as", "--", "public/*index.html", ":!public/recipe", ":!public/dish").split("\n")) {
  if (l.startsWith("@")) cur = l.slice(1);
  else if (l.endsWith("index.html")) { const p = "/" + l.slice(7).replace(/\/?index\.html$/, ""); added[p] ||= cur; }
}
const sm = ["pages", "countries", "blog"].flatMap((f) => [...readFileSync(`public/sitemap-${f}.xml`, "utf8").matchAll(/<loc>https:\/\/www\.ladhaquest\.com([^<]*)<\/loc>/g)].map((m) => m[1] || "/"));
const ledger = {};
for (const p of new Set([...sm, "/install"])) {
  const e = map[p];
  const a = added[p];
  if (!e && !a) { console.log("NO DATE", p); continue; }
  const first = [e?.first, a].filter(Boolean).sort()[0];
  let pub = e?.pub || first;
  let mod = e?.last || a;
  if (e?.pub) mod = e.pub;
  if (mod < pub) mod = pub;
  ledger[p] = { hash: "", datePublished: pub, dateModified: mod };
  if (!p.startsWith("/country/") || p.endsWith("kenya") || p.endsWith("chad")) console.log(p, pub, mod, e ? "" : "(shell only)");
}
writeLedger(ledger);

