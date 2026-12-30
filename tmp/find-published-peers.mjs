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

async function fetchAll(path) {
  const rows = [];
  let from = 0;
  while (true) {
    const res = await fetch(`${api}/rest/v1/${path}&offset=${from}&limit=1000`, { headers });
    if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < 1000) break;
    from += 1000;
  }
  return rows;
}

const recipes = await fetchAll(
  "recipes?select=slug,name,status,noindex,country,content_rights_status&status=eq.published&noindex=eq.false"
);

const queries = [
  "hummus",
  "tahina",
  "tahini",
  "labne",
  "labneh",
  "maamoul",
  "fufu",
  "ugali",
  "palm wine",
  "cassava",
  "simsim",
  "groundnut",
  "lotoko",
  "plantain",
  "manioc",
  "bitoke",
  "miondo",
  "morsik",
  "kossam",
  "osang",
  "tope",
  "malamba",
  "safou",
  "banana",
  "grape leaves",
  "mahshi",
  "dukkah",
  "kofta",
  "taameya",
  "basbousa",
  "hawawshi",
  "baklava",
  "harissa",
  "date chutney",
  "ratatouille",
];

for (const q of queries) {
  const hits = recipes.filter(
    (r) =>
      String(r.name || "").toLowerCase().includes(q) ||
      String(r.slug || "").toLowerCase().includes(q.replace(/\s+/g, "-"))
  );
  console.log(
    `\n== ${q} (${hits.length}) ==\n` +
      hits
        .slice(0, 12)
        .map((r) => `${r.slug} | ${r.name} | ${r.country} | ${r.content_rights_status}`)
        .join("\n")
  );
}
