import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const rows = [];
let from = 0;
while (true) {
  const res = await fetch(
    `${api}/rest/v1/recipe_publish_readiness?select=slug,status,blockers,content_rights_status,is_african,country&status=eq.draft&offset=${from}&limit=1000`,
    { headers }
  );
  const batch = await res.json();
  rows.push(...batch);
  if (batch.length < 1000) break;
  from += 1000;
}
const counts = {};
for (const row of rows) {
  const keyName = (row.blockers || []).slice().sort().join("|") || "(none)";
  counts[keyName] = (counts[keyName] || 0) + 1;
}
console.log(JSON.stringify({ drafts: rows.length, counts }, null, 2));

const published = await fetch(
  `${api}/rest/v1/recipes?select=slug,name,country,status&status=eq.published&noindex=eq.false&or=(name.ilike.*chutney*,name.ilike.*ratatouille*,name.ilike.*tenderloin*,name.ilike.*kebab*,name.ilike.*lotoko*,slug.ilike.*lotoko*,name.ilike.*kissar*,name.ilike.*bazeen*,name.ilike.*couscous*)&limit=50`,
  { headers }
);
console.log("peers", await published.text());
