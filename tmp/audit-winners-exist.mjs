import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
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
const key = env.SUPABASE_SECRET_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 20000; from += 1000) {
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

const recipes = await fetchAll("recipes?select=slug,name,country,status,noindex,is_african,continent,published_at");
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const isPublic = (r) => r && r.status === "published" && r.noindex !== true;

const missingWinners = [];
const unpublishedWinners = [];
const publicLosers = [];
for (const [loser, winner] of RECIPE_ALIAS_PAIRS) {
  const L = bySlug.get(loser);
  const W = bySlug.get(winner);
  if (isPublic(L)) publicLosers.push({ loser, winner, winnerPublic: isPublic(W), winnerStatus: W ? `${W.status}/${W.noindex}` : "MISSING" });
  if (!W) missingWinners.push({ loser, winner });
  else if (!isPublic(W) && isPublic(L)) unpublishedWinners.push({ loser, winner, winnerStatus: `${W.status}/noindex=${W.noindex}/af=${W.is_african}` });
}

const interesting = ["koshari", "bobotie", "suya", "thieboudienne", "injera", "jollof-rice-nigeria", "jollof-rice", "fufu-ghana", "attieke-ci", "ndole-cameroon"];
console.log(JSON.stringify({
  publicLosers: publicLosers.length,
  unpublishedWinnersWithPublicLoser: unpublishedWinners,
  missingWinners: missingWinners.slice(0, 40),
  missingWinnerCount: missingWinners.length,
  interesting: interesting.map((slug) => {
    const r = bySlug.get(slug);
    return r ? { slug, status: r.status, noindex: r.noindex, is_african: r.is_african, country: r.country, published_at: r.published_at } : { slug, missing: true };
  }),
}, null, 2));
