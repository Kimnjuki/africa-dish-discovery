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
  "agira-aka-firinda-uganda","dumboy-liberia","okpeye-nigeria","moul-south-sudan",
  "fruta-pão-assada-sao-tome-and-principe","swazi-emasi-etinkhobe",
  "date-chutney-egypt-mina","harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "kontonmire-cocoyam-fufu-ghana","chapati-with-kidney-bean-stew",
];
const res = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,content_rights_status,verification_status,is_african&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
console.log(await res.text());

const all = await fetch(
  `${api}/rest/v1/recipes?select=content_rights_status,status&status=eq.draft&limit=5`,
  { headers }
);
console.log("sample drafts", await all.text());
