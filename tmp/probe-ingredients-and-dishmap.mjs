import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

const ing = await fetch(`${api}/rest/v1/ingredients?select=*&limit=1`, { headers }).then((r) => r.json());
console.log("ingredient keys", Object.keys(ing[0] || {}));

const hummus = await fetch(
  `${api}/rest/v1/recipe_publish_readiness?select=slug,status,blockers,content_rights_status&slug=eq.hummus`,
  { headers }
).then((r) => r.json());
const hummusRow = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,ingredients,steps,image_url,summary,is_african&slug=eq.hummus`,
  { headers }
).then((r) => r.json());
console.log("hummus ready", hummus);
console.log("hummus row", {
  ...hummusRow[0],
  ingredients: hummusRow[0]?.ingredients?.length,
  steps: hummusRow[0]?.steps?.length,
});

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
const dishBlock = nginx.split("map $lq_dish_path $lq_dish_recipe_redirect {")[1].split("\nmap ")[0];
const country = [];
for (const line of dishBlock.split(/\r?\n/)) {
  const m = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/(?:country\/\S+|countries));/);
  if (m) country.push(m[1]);
}
console.log("dishMapCountry", country.length);
console.log(country.slice(0, 30).join("\n"));
