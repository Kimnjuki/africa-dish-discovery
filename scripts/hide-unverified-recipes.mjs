/**
 * Hide recipes whose dish could not be verified. They stay published, so existing links keep
 * working, but leave search, sitemaps and listings until someone rewrites them from good sources.
 *
 *   node scripts/hide-unverified-recipes.mjs           # report
 *   node scripts/hide-unverified-recipes.mjs --apply   # back up, then hide
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HIDE = {
  // Oha is a leaf. No source found for an oha seed sauce, or that the seeds are safe to eat.
  "oha-seed-sauce-nigeria": "needs a Nigerian cook to rebuild it around a seed that is eaten",
  // Probably a real baobab-seed couscous, but only one source found and the method was thin.
  "neri-senegal": "can return once rewritten from Senegalese sources",
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase URL + secret key required");
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const query = `${url}/rest/v1/recipes?slug=in.(${Object.keys(HIDE).join(",")})`;

const rows = await (await fetch(`${query}&select=*`, { headers })).json();
if (rows.length !== Object.keys(HIDE).length) throw new Error(`found ${rows.length} recipes`);
for (const r of rows) console.log(r.slug, "| noindex", r.noindex, "|", HIDE[r.slug]);

if (apply) {
  const backup = resolve(root, "output", "hidden-unverified-recipes-2026-12-29.json");
  if (!existsSync(backup)) writeFileSync(backup, `${JSON.stringify(rows, null, 2)}\n`);
  const res = await fetch(query, { method: "PATCH", headers: { ...headers, Prefer: "return=representation" }, body: JSON.stringify({ noindex: true }) });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  for (const r of await res.json()) console.log("now", r.slug, "noindex", r.noindex);
}
