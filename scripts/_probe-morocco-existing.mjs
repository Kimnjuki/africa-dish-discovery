import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key =
  env.SUPABASE_SECRET_KEY ||
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const dishes = await fetch(
  `${url}/rest/v1/dishes?select=slug,id,name&or=(country.eq.Morocco,slug.ilike.*morocco*)&order=slug`,
  { headers }
).then((r) => r.json());
const recipes = await fetch(
  `${url}/rest/v1/recipes?select=slug,id,name,dish_id&or=(country.eq.Morocco,slug.ilike.*morocco*)&order=slug`,
  { headers }
).then((r) => r.json());
const regions = await fetch(
  `${url}/rest/v1/regions?select=id,name&name=eq.North%20Africa`,
  { headers }
).then((r) => r.json());

console.log("regions", regions);
console.log("existing dishes", Array.isArray(dishes) ? dishes.length : dishes);
if (Array.isArray(dishes)) console.log(dishes.map((d) => d.slug).join("\n"));
console.log("---");
console.log("existing recipes", Array.isArray(recipes) ? recipes.length : recipes);
if (Array.isArray(recipes)) console.log(recipes.map((r) => r.slug).join("\n"));
