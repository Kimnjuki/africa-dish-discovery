import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync("output/unique-zero-live-screen.json", "utf8"));
const rows = data.rows.map((r) => ({
  slug: r.slug,
  name: r.name,
  country: r.country,
  status: r.status,
  noindex: r.noindex,
  summary: r.summary,
  exact: (r.exactName || []).map((x) => x.slug),
  contains: (r.contains || []).map((x) => `${x.slug}|${x.name}`),
}));
writeFileSync("output/unique-zero-live-compact.json", JSON.stringify(rows, null, 2));
console.log(JSON.stringify(rows, null, 2));
