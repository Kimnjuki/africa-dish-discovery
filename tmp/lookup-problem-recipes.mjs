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

const slugs = [
  "lotoko-drc",
  "date-chutney-egypt-mina",
  "harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "date-chutney",
  "harissa-ratatouille",
  "bolinhos-de-feijao",
  "bouillie-de-mais",
  "prego-no-pao",
  "kofta-kebab",
  "classic-beef-hawawshi",
  "om-ali",
  "salata-baladi",
  "kontomire-stew-ghana",
];

for (const slug of slugs) {
  const rows = await get(
    `recipes?slug=eq.${encodeURIComponent(slug)}&select=slug,name,status,noindex,content_rights_status,country,is_african`
  );
  const ready = await get(
    `recipe_publish_readiness?slug=eq.${encodeURIComponent(slug)}&select=slug,blockers,content_rights_status`
  );
  console.log(slug, JSON.stringify({ recipe: rows[0] || null, ready: ready[0] || null }));
}

const like = await get(
  `recipes?or=(slug.ilike.*lotoko*,slug.ilike.*date-chutney*,slug.ilike.*harissa-ratatouille*,slug.ilike.*bolinhos*,slug.ilike.*bouillie-de-mais*,slug.ilike.*prego-no*,name.ilike.*lotoko*,name.ilike.*date%20chutney*,name.ilike.*harissa%20ratatouille*)&select=slug,name,status,noindex,content_rights_status,country&limit=50`
);
console.log("LIKE", JSON.stringify(like, null, 2));
