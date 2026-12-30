import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const slugs = process.argv.slice(2);
const r = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,ingredients,steps,history&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
for (const row of await r.json()) {
  console.log("=====", row.slug, row.name);
  console.log(JSON.stringify(row.ingredients));
  console.log(JSON.stringify(row.steps));
  console.log("HISTORY:", row.history);
}
