import { readFileSync, writeFileSync } from "node:fs";
const list = JSON.parse(readFileSync("tmp/placeholder-list.json", "utf8"));
// Hand-checked: the target is the same dish and has a real method.
const REDIRECT = {
  "eboo-boo-uganda": "boo-stew-uganda",
  "cowpea-leaves-in-groundnut-uganda": "boo-stew-uganda",
  "bamboo-sauce-uganda": "malewa-smoked-bamboo-uganda",
  "dressed-chicken-luwombo-uganda": "luwombo-uganda",
  "steamed-matooke-uganda": "matoke-uganda",
  "skoudehkaris-djibouti": "skoudehkaris-djiboutien-spiced",
  "cachupa-rica-cape-verde": "cachupa",
};
// Token matches that are really a different dish or country.
const FALSE_BING = new Set(["couscous-mauritania", "degue-burkina-faso", "kunu-niger"]);
const LABEL = { A: "set a clean pot ready", B: "traditional technique, building flavours slowly", C: "add main protein", D: "aromatic base with onion and spices", E: "until texture and seasoning are right" };
const rows = list.map((x) => {
  const bing = FALSE_BING.has(x.slug) ? [] : x.bing;
  const bingImp = bing.reduce((n, q) => n + Number(q.match(/\((\d+) imp/)[1]), 0);
  const action = REDIRECT[x.slug] ? "redirect" : x.gi >= 8 || bingImp >= 3 || x.flagged ? "rewrite" : "hide";
  return { ...x, bing, bingImp, action, target: REDIRECT[x.slug] || "" };
});
const order = { rewrite: 0, redirect: 1, hide: 2 };
rows.sort((a, b) => order[a.action] - order[b.action] || b.gi + b.bingImp - (a.gi + a.bingImp) || a.slug.localeCompare(b.slug));
const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const head = ["Suggested action", "Redirect to", "Recipe", "Country", "URL", "Placeholder wording", "Google impressions (partial)", "Google clicks (partial)", "Bing impressions (matched queries)", "Bing queries", "AI citations", "In Bing short-description list", "Marked chef verified", "Dish listed as its own ingredient"];
const lines = rows.map((x) => [x.action, x.target, x.name, x.country, `https://www.ladhaquest.com/recipe/${x.slug}`, LABEL[x.t], x.gi, x.gc, x.bingImp, x.bing.join("; "), x.ai, x.flagged ? "yes" : "", x.verified ? "yes" : "", x.selfIngredient ? "yes" : ""].map(q).join(","));
writeFileSync("output/placeholder-recipes-2026-12-29.csv", `\uFEFF${[head.map(q).join(","), ...lines].join("\r\n")}\r\n`);
const n = (f) => rows.filter(f).length;
console.log({ total: rows.length, rewrite: n((x) => x.action === "rewrite"), redirect: n((x) => x.action === "redirect"), hide: n((x) => x.action === "hide"), ai: n((x) => x.ai), verified: n((x) => x.verified), self: n((x) => x.selfIngredient), hideWithAnyEvidence: n((x) => x.action === "hide" && (x.gi || x.bingImp)), redirectWithEvidence: n((x) => x.action === "redirect" && (x.gi || x.bingImp)) });
for (const x of rows.filter((x) => x.action !== "hide")) console.log(x.action, x.slug, x.target, `google ${x.gi} bing ${x.bingImp}`);
console.log("verified by template", Object.entries(Object.groupBy(rows.filter((x) => x.verified), (x) => x.t)).map(([k, v]) => `${k}:${v.length}`).join(" "));
const c = Object.groupBy(rows.filter((x) => x.action === "hide"), (x) => x.country);
const all = Object.groupBy(JSON.parse(readFileSync("tmp/placeholder-scan.json", "utf8")).all, (x) => x.country);
console.log("hide by country (of published):", Object.entries(c).sort((a, b) => b[1].length - a[1].length).slice(0, 14).map(([k, v]) => `${k} ${v.length}/${all[k].length}`).join(", "));
