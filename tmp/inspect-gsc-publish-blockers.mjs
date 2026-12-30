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
  "dumboy-liberia","okpeye-nigeria","moul-south-sudan",
  "fruta-pão-assada-sao-tome-and-principe","swazi-emasi-etinkhobe",
  "date-chutney-egypt-mina","harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "kontonmire-cocoyam-fufu-ghana","chapati-with-kidney-bean-stew",
  "agira-aka-firinda-uganda",
];
const res = await fetch(
  `${api}/rest/v1/recipe_publish_readiness?select=slug,status,blockers,content_rights_status&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
console.log(res.status, await res.text());
