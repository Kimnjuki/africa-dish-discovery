import { readFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

const csv = readFileSync(
  "C:/Users/Administrator/Downloads/ladhaquest_19-dec-2026_3xx-redirect_2026-12-19_02-47-26.csv",
  "utf8"
);
const urls = [...csv.matchAll(/https:\/\/www\.ladhaquest\.com\/recipe\/([^"\t]+)/g)].map((m) =>
  decodeURIComponent(m[1])
);
const unique = [...new Set(urls)];

const nginx = readFileSync("nginx.conf", "utf8");
const countryRedirects = [];
for (const slug of unique) {
  const re = new RegExp(`/recipe/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+/country/`);
  if (re.test(nginx) || nginx.includes(`/recipe/${slug}    /country/`)) {
    countryRedirects.push(slug);
  }
}

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(
  `select slug, status, noindex, country from recipes where slug = any($1::text[])`,
  [unique]
);
await client.end();
const bySlug = new Map(rows.map((r) => [r.slug, r]));

const publishedButRedirected = [];
const draftLinked = [];
for (const slug of unique) {
  const row = bySlug.get(slug);
  if (row?.status === "published" && !row.noindex) publishedButRedirected.push({ slug, country: row.country });
  else draftLinked.push({ slug, status: row?.status || "missing" });
}

console.log("unique recipe 301 sources", unique.length);
console.log("published recipes that Ahrefs saw as 301", publishedButRedirected.length);
console.log(publishedButRedirected);
console.log("draft/missing 301 sources", draftLinked.length);
console.log("nginx country redirects among them", countryRedirects);
