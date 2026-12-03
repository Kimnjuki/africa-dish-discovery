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
const u = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const k =
  env.SUPABASE_SECRET_KEY ||
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY;

async function cols(t) {
  const r = await fetch(`${u}/rest/v1/${t}?select=*&limit=1`, {
    headers: { apikey: k, Authorization: `Bearer ${k}` },
  });
  const j = await r.json();
  console.log(`\n${t}:`);
  console.log(j[0] ? Object.keys(j[0]).sort().join(", ") : `status ${r.status} ${JSON.stringify(j)}`);
}

for (const t of [
  "dishes",
  "recipes",
  "ingredients",
  "ingredient_aliases",
  "recipe_ingredients",
  "ingredient_substitutions",
  "regions",
]) {
  await cols(t);
}
