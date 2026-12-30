import { readFileSync, existsSync } from "node:fs";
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
const slugs = [
  "date-chutney",
  "harissa-ratatouille",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce",
  "kontonmire-cocoyam-fufu-ghana",
  "lotoko-drc",
  "moul-south-sudan",
  "hummus-egypt",
  "labne",
  "maamoul",
  "carob-ice-cream",
  "samak-singari",
  "mashed-dukkah-cauliflower",
  "lemon-saffron-couscous",
  "spiced-tomato-braised-lamb-shanks",
  "braised-oxtails-with-potatoes-and-shaved-carrots",
  "bourgeois-grill",
  "bourgeois-grillé-seychelles",
  "fish-curry-east-africa",
  "mchuzi-wa-samaki-tanzania",
  "pepesup-equatorial-guinea",
  "pepesoup-carne-eq-guinea",
  "pepesoup-de-carne-equatorial-guinea",
  "red-red-ghana",
  "red-red-ghanaian-bean-stew",
  "rooibos-tea-za",
  "rooibos-tea-south-africa",
  "pilaou-comorien-comoros",
  "pilaou-comorien",
  "chadian-kissar-chad",
  "chadian-kissar",
  "algerian-couscous-royale-algeria",
  "algerian-couscous-royale",
  "maharage-ya-nazi-tanzania",
  "coconut-bean-soup-tanzania",
  "groundnut-stew-maafe-ml",
  "maafe-ml",
];
const rows = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,content_rights_status,published_at,created_at&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
).then((r) => r.json());
const by = Object.fromEntries(rows.map((r) => [r.slug, r]));
for (const slug of slugs) {
  const r = by[slug];
  console.log(
    slug.padEnd(55),
    r ? `${r.status} rights=${r.content_rights_status} pub=${r.published_at || "-"}` : "MISSING",
    "shell=" + existsSync(resolve(root, "public/recipe", slug, "index.html"))
  );
}
