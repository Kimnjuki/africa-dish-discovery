import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(
  readFileSync(
    "c:/Users/Administrator/Desktop/SiteOne-Crawler/output.www.ladhaquest.com.20261212-210837.json",
    "utf8"
  )
);
const rows = data.tables?.seo?.rows || [];

const titleGroups = new Map();
const descGroups = new Map();
for (const r of rows) {
  const t = r.title || "";
  const d = r.description || "";
  const p = r.urlPathAndQuery;
  if (t) {
    const list = titleGroups.get(t) || [];
    list.push(p);
    titleGroups.set(t, list);
  }
  if (d) {
    const list = descGroups.get(d) || [];
    list.push(p);
    descGroups.set(d, list);
  }
}

const dups = [...titleGroups.entries()]
  .filter(([, urls]) => urls.length > 1)
  .map(([title, urls]) => ({ title, urls }));
const thinCountry = [...descGroups.entries()]
  .filter(([d, urls]) => urls.length > 1 && d.length < 40)
  .map(([desc, urls]) => ({ desc, urls }));

const out = { dups, thinCountry };
writeFileSync("tmp/siteone-dup-paths.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
