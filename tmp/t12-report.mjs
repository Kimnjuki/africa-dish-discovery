import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parseCsv, toCsv } from "../scripts/lib-seo-worklist.mjs";
const len = (rev, p) => {
  try {
    const h = execFileSync("git", ["show", `${rev}:public${p}/index.html`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const d = h.match(/<meta name="description" content="(.*?)"/)?.[1] || "";
    return d.replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').length;
  } catch { return ""; }
};
const rows = [];
for (const r of parseCsv(readFileSync("tmp/t12.csv", "utf8"))) {
  const html = await (await fetch(`https://www.ladhaquest.com${r.url}`)).text();
  const issues = [];
  let rec;
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { const o = JSON.parse(m[1]); if (o["@type"] === "Recipe") rec = o; } catch { issues.push("invalid JSON-LD"); }
  }
  if (!rec) issues.push("no Recipe");
  else {
    for (const k of ["name", "image", "recipeIngredient", "recipeInstructions"]) if (!rec[k]?.length) issues.push(`missing ${k}`);
    if (rec.recipeInstructions?.some((s) => !s.text)) issues.push("empty step");
  }
  const { schema_errors, schema_warnings, schema_issues, ...rest } = r;
  rows.push({ url: r.url, description_length_before_fix: len("e3ff98fe3~1", r.url), ...rest, schema_check: issues.join("; ") || "local check passed (validator.schema.org rate-limited)" });
}
writeFileSync("tmp/t12-out.csv", toCsv(rows));
console.log(rows.map((r) => `${r.url} ${r.description_length_before_fix} ${r.schema_check}`).join("\n"));
