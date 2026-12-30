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
  "fish-curry-east-africa",
  "pepesup-equatorial-guinea",
  "red-red-ghana",
  "rooibos-tea-za",
  "pilaou-comorien-comoros",
  "chadian-kissar-chad",
  "algerian-couscous-royale-algeria",
  "maharage-ya-nazi-tanzania",
  "groundnut-stew-maafe-ml",
];
const rows = await fetch(
  `${api}/rest/v1/recipes?select=slug,status,noindex,content_rights_status,country&slug=in.(${slugs.join(",")})`,
  { headers }
).then((r) => r.json());
const by = Object.fromEntries(rows.map((r) => [r.slug, r]));
for (const slug of slugs) {
  console.log(
    slug,
    by[slug] ? `${by[slug].status}/${by[slug].content_rights_status}/${by[slug].country}` : "MISSING",
    "shell",
    existsSync(resolve(root, "public/recipe", slug, "index.html"))
  );
}
