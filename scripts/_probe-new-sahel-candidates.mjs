import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  const envPath = resolve(".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}
const env = { ...loadEnv(), ...process.env };
const u = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const k = (env.SUPABASE_SECRET_KEY || "").replace(/^["']|["']$/g, "");
const h = { apikey: k, Authorization: `Bearer ${k}` };

const candidates = [
  "ben-saalga-burkina-faso",
  "banfora-burkina-faso",
  "wesla-burkina-faso",
  "gourmantche-couscous-burkina-faso",
  "spaghetti-au-soumbala-burkina-faso",
  "tedo-burkina-faso",
  "yamaccu-burkina-faso",
  "jus-de-weda-burkina-faso",
  "grilled-banana-sao-tome-and-principe",
  "banana-sao-tome-and-principe",
];

const or = candidates.map((s) => `slug.eq.${encodeURIComponent(s)}`).join(",");
const exact = await (
  await fetch(`${u}/rest/v1/recipes?select=id,slug,name,country,image_url&or=(${or})`, {
    headers: h,
  })
).json();
console.log("EXACT", exact);

async function byName(term, country) {
  let url = `${u}/rest/v1/recipes?select=slug,name,country&name=ilike.*${encodeURIComponent(term)}*&limit=12`;
  if (country) url += `&country=eq.${encodeURIComponent(country)}`;
  const d = await (await fetch(url, { headers: h })).json();
  return Array.isArray(d) ? d : [];
}

for (const [term, country] of [
  ["ben-saalga", "Burkina Faso"],
  ["benkida", "Burkina Faso"],
  ["banfora", null],
  ["wesla", "Burkina Faso"],
  ["gourmant", null],
  ["soumbala", "Burkina Faso"],
  ["tedo", null],
  ["toedo", null],
  ["yamacc", null],
  ["weda", null],
  ["pain de singe", null],
  ["baobab", "Burkina Faso"],
  ["ginger", "Burkina Faso"],
  ["gingembre", "Burkina Faso"],
  ["zoom", "Burkina Faso"],
  ["zomekome", null],
  ["millet beer", "Burkina Faso"],
  ["dolo", "Burkina Faso"],
  ["ngunza", null],
  ["bangui", null],
  ["arachide", "Central African Republic"],
  ["djerma", "Niger"],
  ["manioc", "Gabon"],
  ["plantain", "Gabon"],
  ["banana", "Sao Tome and Principe"],
]) {
  const hits = await byName(term, country);
  if (hits.length) console.log(`~${term}${country ? "@" + country : ""}`, hits.map((x) => x.slug).join(", "));
}
