import { readFileSync } from "node:fs";
const M = JSON.parse(readFileSync("tmp/recipes-full.json", "utf8"));
const cb = M.filter((r) => /cookbooks?\//i.test(r.image_url || "")); const by = {};
for (const r of cb) { const k = r.image_url.split("/cookbooks/")[1]?.split("/")[0]; (by[k] ??= []).push(r); }
for (const [k, v] of Object.entries(by)) { console.log(k, v.length, "searchable", v.filter((r) => !r.noindex).length); }
const E = M.filter((r) => r.country === "Egypt"); console.log("\nEgypt cookbook images:"); for (const r of E.filter((r) => /cookbooks/.test(r.image_url))) console.log(" ", r.noindex ? "hidden" : "PUBLIC", r.slug, r.image_url.split("/cookbooks/")[1]);
console.log("Egypt supabase paths", JSON.stringify(E.filter((r) => /supabase/.test(r.image_url)).reduce((a, r) => { const p = r.image_url.split("/public/")[1].split("/").slice(0, 3).join("/"); a[p] = (a[p] || 0) + 1; return a; }, {})));
const og = M.filter((r) => /og-image/.test(r.image_url || "")); console.log("og-image overall", og.length, og.map((r) => `${r.slug}(${r.country}${r.noindex ? ",hidden" : ""})`).join(", "));
