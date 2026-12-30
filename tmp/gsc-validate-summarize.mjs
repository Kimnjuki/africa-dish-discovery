import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync("tmp/gsc-validate-audit.json", "utf8"));
const rows = data.rows;
const ok = rows.filter((r) => !r.issues?.length);
const hosts = {};
const redirects = [];
const dishOk = [];
for (const row of ok) {
  const host = row.image ? new URL(row.image).host : "(none)";
  hosts[host] = (hosts[host] || 0) + 1;
  if (row.firstStatus >= 300 && row.firstStatus < 400) {
    redirects.push({
      url: row.url,
      loc: row.loc,
      finalUrl: row.finalUrl,
      name: row.name,
    });
  }
  if (row.url.includes("/dish/")) dishOk.push(row.url);
}
const riskyRedirects = redirects.filter((r) => {
  const dest = r.finalUrl || r.loc || "";
  return dest.includes("/country/") || dest.includes("/recipe-index") || dest.endsWith("/");
});
console.log(JSON.stringify({
  ok: ok.length,
  dishOk: dishOk.length,
  redirects: redirects.length,
  hosts,
  uniqueImages: new Set(ok.map((r) => r.image)).size,
  riskyRedirects,
  sampleRedirects: redirects.slice(0, 25),
  imageRobots: [...new Set(ok.map((r) => r.imageRobots || ""))],
  imageTypes: [...new Set(ok.map((r) => r.imageType || ""))],
}, null, 2));
