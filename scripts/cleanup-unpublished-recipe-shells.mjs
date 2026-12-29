/**
 * Drop prerendered /recipe shells whose recipe is not published.
 * Published noindex recipes keep their shell: the page must load, just not rank.
 * nginx serves /recipe/* only from seo-root files, so leftover draft HTML
 * would otherwise stay HTTP 200 after a recipe is unpublished.
 *
 *   node scripts/cleanup-unpublished-recipe-shells.mjs
 */
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const recipeRoot = resolve(root, "public/recipe");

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
const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = String(
  env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ""
).trim();

if (!url.startsWith("http") || !key) {
  console.warn("cleanup-unpublished-recipe-shells: missing Supabase credentials — skipping");
  process.exit(0);
}

const published = new Set();
let from = 0;
const pageSize = 1000;
while (true) {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=slug,status,noindex&slug=not.is.null&status=eq.published&order=slug.asc&offset=${from}&limit=${pageSize}`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: `${from}-${from + pageSize - 1}`,
      },
    }
  );
  if (!res.ok) {
    console.warn(`cleanup-unpublished-recipe-shells: fetch ${res.status} — skipping`);
    process.exit(0);
  }
  const batch = await res.json();
  if (!Array.isArray(batch) || !batch.length) break;
  for (const row of batch) {
    if (!row?.slug) continue;
    published.add(row.slug);
    published.add(canonicalRecipeSlug(row.slug));
  }
  if (batch.length < pageSize) break;
  from += pageSize;
}

if (!existsSync(recipeRoot)) {
  console.warn("cleanup-unpublished-recipe-shells: public/recipe missing");
  process.exit(0);
}

let removed = 0;
let kept = 0;
for (const name of readdirSync(recipeRoot, { withFileTypes: true })) {
  if (!name.isDirectory()) continue;
  if (published.has(name.name)) {
    kept += 1;
    continue;
  }
  rmSync(resolve(recipeRoot, name.name), { recursive: true, force: true });
  removed += 1;
}
console.log(`cleanup-unpublished-recipe-shells: kept=${kept} removed=${removed}`);
