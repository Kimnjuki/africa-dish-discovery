import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function loadEnv() {
  const envPath = resolve(root, ".env");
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

const pack = JSON.parse(readFileSync(resolve(root, "data/sahel-central-gap-pack.json"), "utf8"));
const slugs = pack.recipes.map((r) => r.slug);

let found = 0;
const missing = [];
for (let i = 0; i < slugs.length; i += 50) {
  const batch = slugs.slice(i, i + 50);
  const or = batch.map((s) => `slug.eq.${encodeURIComponent(s)}`).join(",");
  const res = await fetch(`${u}/rest/v1/recipes?select=slug,name,country,category,item_type,verification_status&or=(${or})`, {
    headers: h,
  });
  const rows = await res.json();
  const have = new Set((rows || []).map((r) => r.slug));
  found += have.size;
  for (const s of batch) if (!have.has(s)) missing.push(s);
}

console.log(`Verified ${found}/${slugs.length} pack slugs live`);
if (missing.length) console.log("Missing:", missing);

const sampleSlugs = [
  "firire-senegal",
  "ataya-mali",
  "karkanji-central-african-republic",
  "malamba-equatorial-guinea",
  "cacharamba-sao-tome-and-principe",
  "tangawisi-democratic-republic-of-the-congo",
  "ful-medames-sudan",
  "dolo-burkina-faso",
];
const or2 = sampleSlugs.map((s) => `slug.eq.${s}`).join(",");
const samples = await fetch(
  `${u}/rest/v1/recipes?select=slug,name,country,category,summary,history,ingredients,steps,verification_status,safety_notes,dish_id&or=(${or2})`,
  { headers: h }
).then((r) => r.json());
for (const s of samples) {
  console.log({
    slug: s.slug,
    category: s.category,
    dish_id: !!s.dish_id,
    ings: s.ingredients?.length,
    steps: s.steps?.length,
    history_len: (s.history || "").length,
    v: s.verification_status,
    safety: s.safety_notes ? "yes" : "no",
  });
}

const countries = [
  "Central African Republic",
  "Equatorial Guinea",
  "Republic of the Congo",
  "Sao Tome and Principe",
  "Mali",
  "Cameroon",
];
for (const c of countries) {
  const rows = await fetch(
    `${u}/rest/v1/recipes?select=slug,name,category,item_type&country=eq.${encodeURIComponent(c)}&limit=200`,
    { headers: h }
  ).then((r) => r.json());
  const drinks = rows.filter(
    (r) =>
      r.item_type === "drink" ||
      /drink/i.test(r.category || "") ||
      /wine|beer|tea|juice|bissap|karkan|palm|rum|spirit|punch|coffee|laban|kunu|dolo|malamba|tope|tangawisi|kanyanga|odontol|kossam|nasha|jabana|gingembre|djablani|gapalo|degue|ataya|ponche|cacharamba|gravana|ngbako|bili/i.test(
        r.name
      )
  );
  console.log(`${c}: total=${rows.length} drinks~=${drinks.length}`);
}
