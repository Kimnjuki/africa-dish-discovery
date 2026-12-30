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
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const slugs = [
  "molokhia-egyptian-egypt",
  "molokhia-egyptian-green-soup",
  "nkatenkwan-peanut-soup-gh",
  "nkatenkwan-gh",
  "fufu-nigeria",
  "fufu",
  "fufu-ghana",
  "ugali-kenya",
  "ugali",
  "ugali-tanzania",
  "tahina",
  "tahina-egypt-mina",
  "plantain-gabon",
  "plantain-fritters-gabon",
  "manioc-gabon",
  "kokonte-togo",
  "kokonte-groundnut-soup-ghana-togo",
  "cassava-leaves-uganda",
  "fufu-and-egusi-soup-nigeria",
  "egusi-soup-nigeria",
];
for (const slug of slugs) {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=slug,name,country,status,noindex,is_african&slug=eq.${encodeURIComponent(slug)}`,
    { headers }
  );
  const rows = await res.json();
  console.log(JSON.stringify({ slug, rows }));
}
