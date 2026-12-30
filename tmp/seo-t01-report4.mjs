import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("tmp/seo-recipes.json", "utf8"));
for (const r of rows) {
  const t = `${r.category} ${JSON.stringify(r.tags)} ${r.summary} ${r.brief_description}`;
  if (/drink|beverage|boisson|bebida|alcohol|brew|wine|beer|ferment/i.test(`${r.category} ${JSON.stringify(r.tags)} ${r.name}`) || /ferment|brew|potent|intoxicat|liquor|hooch|hard drink|strong drink|homemade (gin|alcohol)|local (gin|brew)|% abv|abv|proof/i.test(`${r.summary} ${r.brief_description}`))
    console.log(`${r.slug} [${r.status[0]}${r.noindex ? "n" : ""}] ${String(r.summary).slice(0, 90)}`);
}
for (const s of ["waragi-uganda", "lotoko-drc"]) console.log(JSON.stringify(rows.find((r) => r.slug === s)));
