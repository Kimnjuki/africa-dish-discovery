/**
 * Apply live-catalog fixes from the 2026-12-18 culinary gap analysis.
 *
 *   node scripts/apply-culinary-gap-fixes.mjs --dry-run
 *   node scripts/apply-culinary-gap-fixes.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  NON_ASCII_ALIAS_PAIRS,
  RECIPE_ALIAS_PAIRS,
} from "../src/lib/recipeSlugAliases.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");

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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL / secret key");
  process.exit(1);
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
};

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

async function patchBySlug(slug, body) {
  if (dryRun) return { dryRun: true, slug, body };
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}`,
    {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify(body),
    }
  );
  const text = await res.text();
  if (!res.ok) throw new Error(`PATCH ${slug} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : [];
}

const isPublic = (r) => r && r.status === "published" && r.noindex !== true;
const nameKey = (r) =>
  `${String(r.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}|${String(r.country || "").trim()}`;

const FLAGSHIP_RESTORE = ["injera", "bobotie", "suya", "thieboudienne", "koshari"];
const WINNER_PUBLISH = [
  "kwanga-drc",
  "chikanda-zambia",
  "nyembwe-chicken-gabon",
  "piri-piri-chicken-mozambique",
  "shiro-wat-ethiopia",
];
const THIN_COUNTRIES = new Set([
  "Rwanda",
  "Eritrea",
  "Somalia",
  "Djibouti",
  "South Sudan",
  "Burundi",
  "Chad",
  "Democratic Republic of the Congo",
]);

const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const aliasWinner = new Map(RECIPE_ALIAS_PAIRS);

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,continent"
);
const readiness = await fetchAll(
  "recipe_publish_readiness?select=slug,status,noindex,is_african,country,blockers"
);
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const bySlug = new Map(recipes.map((r) => [r.slug, r]));

const report = {
  dryRun,
  startedAt: new Date().toISOString(),
  restored: [],
  publishedWinners: [],
  publishedThin: [],
  unpublishedLosers: [],
  unpublishedNameDupes: [],
  countryFixes: [],
  skipped: [],
  errors: [],
};

async function restoreAndPublish(slug, reason) {
  const row = bySlug.get(slug);
  if (!row) {
    report.skipped.push({ slug, reason: "missing_row" });
    return;
  }
  try {
    await patchBySlug(slug, {
      is_african: true,
      continent: "Africa",
      noindex: false,
    });
    const blockers = (readyBySlug.get(slug)?.blockers || []).filter(
      (b) => b !== "non_african_pending_d1"
    );
    if (blockers.length) {
      report.skipped.push({ slug, reason: "blockers_after_restore", blockers });
      return;
    }
    await patchBySlug(slug, {
      status: "published",
      published_at: row.published_at || new Date().toISOString(),
      noindex: false,
      is_african: true,
      continent: "Africa",
    });
    report.restored.push({ slug, reason });
    row.status = "published";
    row.noindex = false;
    row.is_african = true;
  } catch (err) {
    report.errors.push({ slug, error: String(err.message || err) });
  }
}

async function publishReady(slug, bucket, reason) {
  const row = bySlug.get(slug);
  const ready = readyBySlug.get(slug);
  if (!row || !ready) {
    report.skipped.push({ slug, reason: "missing_row" });
    return;
  }
  if (isPublic(row)) return;
  if ((ready.blockers || []).length) {
    report.skipped.push({ slug, reason: "blockers", blockers: ready.blockers });
    return;
  }
  try {
    await patchBySlug(slug, {
      status: "published",
      published_at: new Date().toISOString(),
      noindex: false,
      is_african: true,
      continent: row.continent || "Africa",
    });
    report[bucket].push({ slug, name: row.name, country: row.country, reason });
    row.status = "published";
    row.noindex = false;
  } catch (err) {
    report.errors.push({ slug, error: String(err.message || err) });
  }
}

for (const slug of FLAGSHIP_RESTORE) {
  await restoreAndPublish(slug, "flagship_canonical_wrongly_marked_non_african");
}
for (const slug of WINNER_PUBLISH) {
  await publishReady(slug, "publishedWinners", "alias_winner_was_unpublished");
}

const publicNameKeys = new Set(
  [...bySlug.values()].filter(isPublic).map(nameKey)
);

for (const ready of readiness) {
  if (!THIN_COUNTRIES.has(ready.country)) continue;
  if ((ready.blockers || []).length) continue;
  if (aliasLosers.has(ready.slug) || asciiStorage.has(ready.slug)) continue;
  const row = bySlug.get(ready.slug);
  if (!row || isPublic(row)) continue;
  if (publicNameKeys.has(nameKey(row))) {
    report.skipped.push({ slug: ready.slug, reason: "thin_name_already_public" });
    continue;
  }
  await publishReady(ready.slug, "publishedThin", "thin_country_zero_blocker_draft");
  publicNameKeys.add(nameKey(row));
}

for (const [loser, winner] of RECIPE_ALIAS_PAIRS) {
  if (asciiStorage.has(loser)) continue;
  const L = bySlug.get(loser);
  const W = bySlug.get(winner);
  if (!isPublic(L)) continue;
  if (!isPublic(W)) {
    report.skipped.push({ slug: loser, reason: "winner_not_public", winner });
    continue;
  }
  if (String(L.country || "").trim() !== String(W.country || "").trim()) {
    report.skipped.push({
      slug: loser,
      reason: "cross_country_alias_kept_public",
      winner,
      loserCountry: L.country,
      winnerCountry: W.country,
    });
    continue;
  }
  try {
    await patchBySlug(loser, { status: "draft", noindex: true });
    report.unpublishedLosers.push({ loser, winner });
    L.status = "draft";
    L.noindex = true;
  } catch (err) {
    report.errors.push({ slug: loser, error: String(err.message || err) });
  }
}

const publicGroups = new Map();
for (const row of bySlug.values()) {
  if (!isPublic(row)) continue;
  const key = nameKey(row);
  if (!publicGroups.has(key)) publicGroups.set(key, []);
  publicGroups.get(key).push(row);
}

function isAsciiSlug(slug) {
  return /^[a-z0-9-]+$/.test(slug);
}

function pickWinner(group) {
  const aliasWin = group.find((r) => [...aliasWinner.values()].includes(r.slug));
  if (aliasWin) return aliasWin;
  return [...group].sort((a, b) => {
    const ascii = Number(isAsciiSlug(b.slug)) - Number(isAsciiSlug(a.slug));
    if (ascii) return ascii;
    // Prefer the short canonical dish slug when both are public (nyama-choma over nyama-choma-kenya).
    if (a.slug.length !== b.slug.length) return a.slug.length - b.slug.length;
    return a.slug.localeCompare(b.slug);
  })[0];
}

for (const group of publicGroups.values()) {
  if (group.length < 2) continue;
  const winner = pickWinner(group);
  for (const row of group) {
    if (row.slug === winner.slug) continue;
    if (asciiStorage.has(row.slug)) continue;
    try {
      await patchBySlug(row.slug, { status: "draft", noindex: true });
      report.unpublishedNameDupes.push({ loser: row.slug, winner: winner.slug, name: row.name });
      row.status = "draft";
      row.noindex = true;
    } catch (err) {
      report.errors.push({ slug: row.slug, error: String(err.message || err) });
    }
  }
}

const grape = bySlug.get("stuffed-grape-leaves-sy");
if (grape) {
  try {
    await patchBySlug("stuffed-grape-leaves-sy", {
      country: "Syria",
      is_african: false,
      continent: "Asia",
      status: "draft",
      noindex: true,
    });
    report.countryFixes.push({
      slug: "stuffed-grape-leaves-sy",
      from: grape.country,
      to: "Syria",
      action: "demote_non_african",
    });
  } catch (err) {
    report.errors.push({ slug: "stuffed-grape-leaves-sy", error: String(err.message || err) });
  }
}

for (const slug of ["egusi-ramen-fusion", "suya-spiced-noodles"]) {
  const row = bySlug.get(slug);
  if (!row) continue;
  try {
    await patchBySlug(slug, { country: "Nigeria" });
    report.countryFixes.push({ slug, from: row.country, to: "Nigeria", action: "normalize_fusion_country" });
  } catch (err) {
    report.errors.push({ slug, error: String(err.message || err) });
  }
}

report.finishedAt = new Date().toISOString();
report.counts = {
  restored: report.restored.length,
  publishedWinners: report.publishedWinners.length,
  publishedThin: report.publishedThin.length,
  unpublishedLosers: report.unpublishedLosers.length,
  unpublishedNameDupes: report.unpublishedNameDupes.length,
  countryFixes: report.countryFixes.length,
  skipped: report.skipped.length,
  errors: report.errors.length,
};

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
const outPath = resolve(
  outDir,
  dryRun ? "culinary-gap-fixes-dry-run.json" : "culinary-gap-fixes-live.json"
);
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ wrote: outPath, ...report.counts, restored: report.restored, errors: report.errors, skippedSample: report.skipped.slice(0, 20) }, null, 2));
