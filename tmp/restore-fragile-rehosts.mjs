import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const audit = JSON.parse(readFileSync("output/image-relevance-audit.json", "utf8"));
const slugs = new Set([
  "catatos-angola",
  "gafanhotos-de-palmeira-angola",
  "pir-o-cape-verde",
  "bouillie-chad",
  "mataba-comoros",
  "shiro-eritrean-chickpea",
  "fakoye-mali",
  "mbesses",
  "xima-mozambique",
  "dambou-niger",
  "tuwo-masara-nigeria",
  "kari-zourit-seychelles",
  "pickled-fish-south-africa",
  "umm-ali-sudani-sudan",
]);
const originals = (audit.hotlinks || []).filter((r) => slugs.has(r.slug));
if (originals.length !== slugs.size) {
  throw new Error(`expected ${slugs.size} original URLs, found ${originals.length}`);
}
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const report = [];
for (const row of originals) {
  await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [
    row.image_url,
    row.slug,
  ]);
  report.push({ slug: row.slug, restored: row.image_url });
}
await c.end();
writeFileSync("output/fragile-rehost-restore.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ restored: report.length }, null, 2));
