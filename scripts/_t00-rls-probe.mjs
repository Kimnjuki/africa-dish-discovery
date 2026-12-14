/**
 * T00 partial RLS probe via PostgREST (no DB password needed).
 * Compares anon vs service_role readability of sensitive tables.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const anon = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
const service = env.SUPABASE_SECRET_KEY;
if (!url || !anon || !service) {
  console.error("Missing SUPABASE_URL / keys");
  process.exit(1);
}

const SENSITIVE = [
  "pantry_items",
  "shopping_list_items",
  "shopping_lists",
  "favorites",
  "user_taste_profiles",
  "user_recipe_interactions",
  "meal_plans",
  "planned_meals",
  "profiles",
  "contact_submissions",
  "newsletter_subscribers",
  "ai_audit_log",
  "uploads",
  "user_roles",
  "saved_items",
  "recipe_reviews",
  "user_badges",
  "user_passport_stamps",
  "user_challenges",
  "creator_profiles",
];

const PUBLICISH = [
  "recipes",
  "dishes",
  "ingredients",
  "blog_posts",
  "regions",
  "media_assets",
  "ingredient_aliases",
  "recipe_ingredients",
];

async function probe(table, key, role) {
  const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: "count=exact",
    },
  });
  const range = res.headers.get("content-range");
  const body = await res.text();
  let rows = null;
  try {
    rows = JSON.parse(body);
  } catch {
    rows = body.slice(0, 200);
  }
  return {
    table,
    role,
    status: res.status,
    contentRange: range,
    rowSample: Array.isArray(rows) ? rows.length : 0,
    error: res.ok ? null : (typeof rows === "object" ? rows : String(rows)).message || String(rows).slice(0, 180),
  };
}

const openapi = await fetch(`${url}/rest/v1/`, {
  headers: { apikey: service, Authorization: `Bearer ${service}`, Accept: "application/openapi+json" },
});
const spec = await openapi.json();
const tables = Object.keys(spec.definitions || spec.components?.schemas || {}).sort();

const results = [];
for (const t of [...new Set([...SENSITIVE, ...PUBLICISH, ...tables.filter((x) => !x.includes(" "))])]) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(t)) continue;
  results.push(await probe(t, anon, "anon"));
  results.push(await probe(t, service, "service_role"));
}

mkdirSync(resolve("backups"), { recursive: true });
mkdirSync(resolve("docs"), { recursive: true });
const out = {
  generated_at: new Date().toISOString(),
  project: url,
  openapi_table_count: tables.length,
  tables_from_openapi: tables,
  probes: results,
  anon_can_read_sensitive: results.filter(
    (r) => r.role === "anon" && r.status === 200 && SENSITIVE.includes(r.table)
  ),
};
writeFileSync(resolve("backups/t00-rls-rest-probe.json"), JSON.stringify(out, null, 2));
console.log("tables", tables.length);
console.log(
  "anon readable sensitive:",
  out.anon_can_read_sensitive.map((r) => `${r.table} (status ${r.status}, range ${r.contentRange})`).join("\n") || "(none with 200)"
);
const anonBlocked = results.filter((r) => r.role === "anon" && r.status >= 400 && SENSITIVE.includes(r.table));
console.log(
  "anon blocked sensitive:",
  anonBlocked.map((r) => `${r.table} ${r.status} ${r.error}`).join("\n") || "(none)"
);
