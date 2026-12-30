import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function get(path) {
  const res = await fetch(`${api}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res.json();
}

const dishes = await get(
  "dishes?or=(slug.ilike.*lotoko*,name.ilike.*lotoko*,slug.ilike.*lotoko*)&select=slug,name,country&limit=20"
);
const recipes = await get(
  "recipes?or=(slug.ilike.*lotoko*,name.ilike.*lotoko*,slug.ilike.*lutuku*,name.ilike.*lutuku*)&select=slug,name,status,noindex,country,content_rights_status&limit=20"
);
console.log(JSON.stringify({ dishes, recipes }, null, 2));
