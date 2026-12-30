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
const slugs = [
  "dumboy-liberia","okpeye-nigeria","moul-south-sudan","fruta-pão-assada-sao-tome-and-principe",
  "swazi-emasi-etinkhobe","chapati-with-kidney-bean-stew","kontonmire-cocoyam-fufu-ghana",
];
const res = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,is_african&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
console.log(await res.text());
const recent = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,published_at&status=eq.published&published_at=gte.2026-12-24T00:00:00Z&order=published_at.desc&limit=30`,
  { headers }
);
console.log("recent", await recent.text());
