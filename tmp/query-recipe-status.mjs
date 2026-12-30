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
  "white-bean-and-tomato-salad",
  "trida-handmade-pasta-chicken-algeria",
  "trida-handmade-pasta-with-chicken-algeria",
  "palava-sauce-liberia",
  "palava-sauce-liberia-ghana",
  "ugali",
  "ugali-kenya",
  "fufu-nigeria",
  "fufu",
  "kataifi-wrapped-shrimp",
  "steak-fries-with-trio-of-dips",
];
for (const slug of slugs) {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=slug,name,country,status,noindex,is_african,continent,content_rights_status&slug=eq.${encodeURIComponent(slug)}`,
    { headers }
  );
  const rows = await res.json();
  console.log(JSON.stringify({ slug, status: res.status, rows }));
}
