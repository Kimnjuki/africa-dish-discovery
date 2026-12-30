import { api } from "./pg/db.mjs";
import { writeFileSync } from "node:fs";
const rows = [];
for (let o = 0; ; o += 500) {
  const r = await api(`rest/v1/recipes?select=*&order=id.asc&limit=500&offset=${o}`);
  rows.push(...r);
  if (r.length < 500) break;
}
writeFileSync("tmp/seo-recipes.json", JSON.stringify(rows));
console.log(rows.length);
console.log(JSON.stringify(rows.find((r) => r.slug === "grogue-cape-verde") || rows[0], null, 1));
