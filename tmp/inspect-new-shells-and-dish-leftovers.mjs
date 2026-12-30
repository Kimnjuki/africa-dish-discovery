import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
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

const slugs = [
  "dumboy-liberia",
  "okpeye-nigeria",
  "moul-south-sudan",
  "kontonmire-cocoyam-fufu-ghana",
  "chapati-with-kidney-bean-stew",
  "swazi-emasi-etinkhobe",
  "fruta-pão-assada-sao-tome-and-principe",
  "laoka-madagascar",
  "couscous-royale",
];
const rows = await fetch(
  `${api}/rest/v1/recipes?select=slug,steps,ingredients&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
).then((r) => r.json());
for (const r of rows) {
  console.log("DB", r.slug, JSON.stringify(r.steps)?.slice(0, 180));
}

for (const slug of [
  "dumboy-liberia",
  "okpeye-nigeria",
  "moul-south-sudan",
  "fruta-pao-assada-sao-tome-and-principe",
  "kontonmire-cocoyam-fufu-ghana",
]) {
  const html = readFileSync(resolve(root, "public/recipe", slug, "index.html"), "utf8");
  const m = html.match(/id="recipe-schema-[^"]+">(\{[\s\S]*?\})<\/script>/);
  const schema = JSON.parse(m[1]);
  console.log(
    "SHELL",
    slug,
    schema.name,
    schema.recipeInstructions?.slice(0, 2).map((s) => s.text)
  );
}

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
const dishBlock = nginx.split("map $lq_dish_path $lq_dish_recipe_redirect {")[1].split(/\r?\nmap /)[0];
const dishCountry = [];
for (const line of dishBlock.split(/\r?\n/)) {
  const m = line.match(/^\s+(\/(?:dish|story)\/\S+)\s+(\/(?:country\/\S+|countries));/);
  if (m) dishCountry.push(m[1].replace(/^\/(?:dish|story)\//, ""));
}
const dishSlugs = [...new Set(dishCountry)].sort();
const softCountry = new Set(
  SOFT404_PATH_REDIRECTS.filter(([, to]) => to.startsWith("/country/") || to === "/countries").map(
    ([from]) => from.replace(/^\/(?:dish|story|recipe)\//, "")
  )
);
const extraDish = dishSlugs.filter((s) => !softCountry.has(s));
console.log("dishCountrySlugs", dishSlugs.length, "softCountry", softCountry.size, "dishOnly", extraDish.length);
console.log(extraDish.join("\n"));

const amazi = SOFT404_PATH_REDIRECTS.filter(([from]) => from.includes("amazi-south-africa"));
console.log("amazi soft", amazi);

const hummus = await fetch(
  `${api}/rest/v1/recipes?select=slug,country,is_african,noindex,status&slug=eq.hummus`,
  { headers }
).then((r) => r.json());
console.log("hummus", hummus);
