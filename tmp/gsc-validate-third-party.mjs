import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync("tmp/gsc-validate-audit.json", "utf8"));
const ok = data.rows.filter((r) => !r.issues?.length);
const byHost = {};
for (const row of ok) {
  const host = new URL(row.image).host;
  if (!byHost[host]) byHost[host] = new Map();
  if (!byHost[host].has(row.image)) byHost[host].set(row.image, []);
  byHost[host].get(row.image).push(row.url);
}
for (const [host, images] of Object.entries(byHost)) {
  if (["www.ladhaquest.com", "images.unsplash.com", "live.staticflickr.com"].includes(host)) continue;
  console.log("HOST", host, "unique", images.size);
  for (const [image, urls] of images) {
    console.log(JSON.stringify({ image, urls }));
  }
}
