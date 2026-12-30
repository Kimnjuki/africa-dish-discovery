import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  countryQueryNames,
  canonicalCountrySlug,
  countryDisplayName,
  INDEXABLE_AFRICAN_COUNTRY_SLUGS,
} from "../src/lib/countryCanonical.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

const env = { ...loadEnv(), ...process.env };
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key =
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_SECRET_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const recipes = await fetchAll(
  "recipes?select=country&status=eq.published&noindex=eq.false"
);

const byLabel = new Map();
for (const r of recipes) {
  const label = (r.country || "").trim();
  if (!label) continue;
  byLabel.set(label, (byLabel.get(label) || 0) + 1);
}

const empty = [];
const mismatches = [];
for (const slug of [...INDEXABLE_AFRICAN_COUNTRY_SLUGS].sort()) {
  const queryNames = countryQueryNames(slug);
  const queryLower = new Set(queryNames.map((n) => n.toLowerCase()));
  let matched = 0;
  const matchedLabels = [];
  for (const [label, count] of byLabel) {
    if (queryLower.has(label.toLowerCase())) {
      matched += count;
      matchedLabels.push({ label, count });
    }
  }
  const row = {
    slug,
    displayName: countryDisplayName(slug),
    canonical: canonicalCountrySlug(slug),
    queryNames,
    matched,
    matchedLabels,
  };
  if (matched === 0) empty.push(row);
  else if (matchedLabels.some((x) => x.label !== countryDisplayName(slug) && !queryNames.includes(x.label))) {
    mismatches.push(row);
  }
}

const report = {
  published: recipes.length,
  hubs: INDEXABLE_AFRICAN_COUNTRY_SLUGS.size,
  empty,
  mismatches,
};
writeFileSync(resolve(root, "output/country-page-query-audit.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
