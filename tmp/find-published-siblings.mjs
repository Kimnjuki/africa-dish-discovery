import { readFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  let from = 0;
  while (true) {
    const res = await fetch(`${url}/rest/v1/${path}&offset=${from}&limit=1000`, { headers });
    const page = await res.json();
    if (!Array.isArray(page)) throw new Error(JSON.stringify(page));
    rows.push(...page);
    if (page.length < 1000) break;
    from += 1000;
  }
  return rows;
}

const published = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,is_african&status=eq.published&noindex=eq.false"
);
const bySlug = new Map(published.map((r) => [r.slug, r]));

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const redirects = SOFT404_PATH_REDIRECTS.filter(
  ([from, to]) => from.startsWith("/recipe/") && String(to).startsWith("/country/")
);

const matches = [];
for (const [from, to] of redirects) {
  const src = from.slice("/recipe/".length);
  const srcRow = bySlug.get(src);
  if (srcRow) {
    matches.push({ from, to, reason: "source is published", sibling: src });
    continue;
  }
  const country = to.replace("/country/", "").replace(/-/g, " ");
  const srcName = src.replace(/-/g, " ");
  const hits = published.filter((r) => {
    const slug = r.slug || "";
    const name = norm(r.name);
    const sameCountry = norm(r.country) === country || slug.endsWith(`-${to.slice("/country/".length)}`);
    if (!sameCountry && !slug.includes(src.split("-")[0])) return false;
    if (slug === src) return false;
    if (slug.startsWith(`${src}-`) || src.startsWith(`${slug}-`)) return true;
    if (name && (name === norm(srcName) || srcName.startsWith(name) || name.startsWith(srcName))) return true;
    const srcTokens = src.split("-").filter((t) => t.length > 3);
    const slugTokens = slug.split("-").filter((t) => t.length > 3);
    const overlap = srcTokens.filter((t) => slugTokens.includes(t));
    return sameCountry && overlap.length >= 2 && overlap.length >= Math.ceil(srcTokens.length * 0.6);
  });
  if (hits.length) {
    matches.push({
      from,
      to,
      reason: "published sibling candidate",
      hits: hits.slice(0, 6).map((h) => `${h.slug} (${h.name}, ${h.country})`),
    });
  }
}

console.log(`published=${published.length} countryRedirects=${redirects.length} matches=${matches.length}`);
for (const row of matches) console.log(JSON.stringify(row));
