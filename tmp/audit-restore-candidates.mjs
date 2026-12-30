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
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const slugs = [
  "injera","bobotie","bobotie-south-africa","suya","suya-nigeria","thieboudienne","koshari",
  "kwanga-drc","chikanda-zambia","nyembwe-chicken-gabon","piri-piri-chicken-mozambique","shiro-wat-ethiopia",
  "jollof-rice","jollof-rice-ng","jollof-rice-nigeria",
];
const res = await fetch(
  `${url}/rest/v1/recipe_publish_readiness?select=slug,name,status,noindex,is_african,country,blockers&slug=in.(${slugs.join(",")})`,
  { headers }
);
if (!res.ok) throw new Error(await res.text());
console.log(JSON.stringify(await res.json(), null, 2));
