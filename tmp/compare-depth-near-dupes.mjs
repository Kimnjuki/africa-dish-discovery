import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_ALIAS_PAIRS, NON_ASCII_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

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
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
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

const COUNTRY_WORDS = new Set(
  "gabon congo republic of the tanzania uganda zambia cameroon nigeria kenya namibia madagascar ethiopia zimbabwe equatorial guinea mozambique senegal south africa lesotho ivory coast ghana malawi mali sudan niger gambia guinea bissau burkina faso mauritania eswatini central african botswana sao tome and principe mauritius egypt togo angola seychelles morocco rwanda eritrea somalia djibouti south sudan burundi chad democratic liberia sierra leone libya algeria tunisia benin comoros cape verde".split(
    " "
  )
);

function tokens(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w && w.length > 2 && !COUNTRY_WORDS.has(w) && !["with", "and", "the", "ya", "wa", "style", "recipe"].includes(w));
}

function normName(value) {
  return tokens(value).join(" ");
}

function jaccard(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter += 1;
  return inter / (A.size + B.size - inter);
}

function similar(a, b) {
  const na = normName(a);
  const nb = normName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return Math.min(na.length, nb.length) >= 6;
  return jaccard(a, b) >= 0.66;
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,summary,image_url,content_rights_status"
);
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers,country,status,noindex,is_african");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const aliasWinnerOf = new Map(RECIPE_ALIAS_PAIRS);
const aliasWinners = new Set(RECIPE_ALIAS_PAIRS.map(([, winner]) => winner));

const isPublic = (r) => r.status === "published" && r.noindex !== true;
const published = recipes.filter(isPublic);

const uniqueZero = recipes.filter((r) => {
  if (isPublic(r)) return false;
  const ready = readyBySlug.get(r.slug);
  if (!ready || (ready.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (aliasLosers.has(r.slug) || asciiStorage.has(r.slug)) return false;
  return true;
});

const candidates = uniqueZero.map((draft) => {
  const sameCountryPublic = published.filter((p) => String(p.country).trim() === String(draft.country).trim());
  const nearPublic = sameCountryPublic
    .filter((p) => similar(draft.name, p.name) || similar(draft.slug.replace(/-/g, " "), p.slug.replace(/-/g, " ")))
    .map((p) => ({ slug: p.slug, name: p.name, score: Number(jaccard(draft.name, p.name).toFixed(2)) }));
  const nearDrafts = uniqueZero
    .filter((d) => d.slug !== draft.slug && String(d.country).trim() === String(draft.country).trim())
    .filter((d) => similar(draft.name, d.name))
    .map((d) => ({ slug: d.slug, name: d.name }));
  return {
    slug: draft.slug,
    name: draft.name,
    country: draft.country,
    aliasWinner: aliasWinners.has(draft.slug),
    rights: draft.content_rights_status,
    summary: String(draft.summary || "").slice(0, 140),
    nearPublic,
    nearDrafts,
  };
});

const thin = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const thinRows = thin.map((country) => ({
  country,
  published: published.filter((r) => r.country === country).map((r) => ({ slug: r.slug, name: r.name })),
  drafts: candidates.filter((c) => c.country === country),
}));

const flagged = candidates.filter((c) => c.nearPublic.length || c.nearDrafts.length);
const clean = candidates.filter((c) => !c.nearPublic.length && !c.nearDrafts.length);

const report = {
  uniqueZero: uniqueZero.length,
  clean: clean.length,
  flagged: flagged.length,
  thinRows,
  flagged,
  cleanByCountry: clean.reduce((acc, c) => {
    acc[c.country] = (acc[c.country] || 0) + 1;
    return acc;
  }, {}),
  unpublishedAliasWinners: [...aliasWinners]
    .filter((slug) => {
      const row = recipes.find((r) => r.slug === slug);
      return row && !isPublic(row);
    })
    .map((slug) => {
      const row = recipes.find((r) => r.slug === slug);
      const losers = RECIPE_ALIAS_PAIRS.filter(([, w]) => w === slug).map(([l]) => l);
      return {
        slug,
        status: row?.status,
        noindex: row?.noindex,
        blockers: readyBySlug.get(slug)?.blockers || ["missing_readiness"],
        losers,
        publishedLosers: losers.filter((l) => {
          const L = recipes.find((r) => r.slug === l);
          return L && isPublic(L);
        }),
      };
    }),
};

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "depth-near-dupe-compare.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      uniqueZero: report.uniqueZero,
      clean: report.clean,
      flagged: report.flagged,
      thin: thinRows.map((t) => ({
        country: t.country,
        published: t.published.length,
        drafts: t.drafts.map((d) => ({
          slug: d.slug,
          name: d.name,
          nearPublic: d.nearPublic.map((n) => n.slug),
          nearDrafts: d.nearDrafts.map((n) => n.slug),
        })),
      })),
      flaggedSample: flagged.slice(0, 40).map((f) => ({
        slug: f.slug,
        name: f.name,
        country: f.country,
        nearPublic: f.nearPublic.map((n) => n.slug),
        nearDrafts: f.nearDrafts.map((n) => n.slug),
      })),
      unpublishedAliasWinners: report.unpublishedAliasWinners,
    },
    null,
    2
  )
);
