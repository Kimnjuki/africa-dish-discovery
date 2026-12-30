import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []);
for (const f of walk("src")) {
  if (/Admin|Uploader|Verification|Scraper|Editorial/i.test(f)) continue;
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/from\(["'](recipes|discover_africa)["']\)/g)) {
    const ctx = s.slice(Math.max(0, m.index - 150), m.index + 600);
    if (/noindex|applyPublicRecipeGate|PUBLIC_RECIPE/.test(ctx)) continue;
    if (/\.(update|insert|delete|upsert)\(|maybeSingle|\.single\(\)|\.eq\(["'](id|slug)["']/.test(ctx.slice(150, 500))) continue;
    console.log(f, s.slice(0, m.index).split("\n").length, ctx.slice(150, 420).replace(/\s+/g, " "));
  }
}
