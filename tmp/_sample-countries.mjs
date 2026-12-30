import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const u = env.SUPABASE_URL;
const k = env.SUPABASE_SECRET_KEY;

async function fetchAll(table, select) {
  const out = [];
  let from = 0;
  const page = 1000;
  for (;;) {
    const res = await fetch(
      `${u}/rest/v1/${table}?select=${select}&${table === "recipes" || table === "dishes" ? "country=not.is.null&" : ""}order=country.asc&limit=${page}&offset=${from}`,
      {
        headers: {
          apikey: k,
          Authorization: `Bearer ${k}`,
          Prefer: "count=exact",
          Range: `${from}-${from + page - 1}`,
        },
      }
    );
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    out.push(...rows);
    if (rows.length < page) break;
    from += page;
  }
  return out;
}

const recipes = await fetchAll("recipes", "country");
const dishes = await fetchAll("dishes", "country");
const m = new Map();
for (const r of [...recipes, ...dishes]) {
  const c = String(r.country || "").trim();
  if (!c) continue;
  m.set(c, (m.get(c) || 0) + 1);
}
console.log("recipes", recipes.length, "dishes", dishes.length, "distinct", m.size);
console.log(
  [...m.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, v]) => `${v}\t${k}`)
    .join("\n")
);
