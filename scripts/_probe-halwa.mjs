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
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const r = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,summary,ingredients,steps,tags,image_url&slug=eq.halwa-b-law`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const [row] = await r.json();
console.log(
  JSON.stringify(
    {
      name: row.name,
      summary: row.summary,
      tags: row.tags,
      ingredients: row.ingredients,
      steps: (row.steps || []).slice(0, 4),
      image: row.image_url,
    },
    null,
    2
  )
);

const api =
  "https://commons.wikimedia.org/w/api.php?" +
  new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: 'filetype:bitmap sellou OR "slilou" OR "sfouf" Morocco OR "nougat" almond OR touron OR "turrón de alicante" OR "pâtisserie marocaine"',
    srnamespace: "6",
    srlimit: "20",
    format: "json",
  });
const s = await fetch(api, { headers: { "User-Agent": "AfricaDishDiscovery/1.0" } });
console.log(JSON.stringify((await s.json()).query?.search?.map((x) => x.title), null, 2));
