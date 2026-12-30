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
const key = env.SUPABASE_SECRET_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const rows = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,is_african,continent,content_rights_status,tags,history,category&slug=eq.${encodeURIComponent("fruta-pão-assada-sao-tome-and-principe")}`,
  { headers }
).then((r) => r.json());
console.log(JSON.stringify(rows, null, 2));
