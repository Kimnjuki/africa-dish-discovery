/**
 * Removes diet labels (recipes.dietary_tags and recipes.tags) that the recipe itself contradicts,
 * e.g. "vegetarian" on a beef stew. Only ever removes: a label left in place is still unverified.
 *
 *   node scripts/fix-diet-tags.mjs           # report only
 *   node scripts/fix-diet-tags.mjs --apply   # back up originals, then write
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";

const MEAT_FREE = ["vegetarian", "vegan"];
const DAIRY = ["vegan", "dairy-free"];
/** Read by hand on Dec 29 2026: the ingredient list leaves the food out, but the method uses it. */
const METHOD_CONTRADICTS = {
  "frango-à-cabidela-santomense-sao-tome-and-principe": ["halal"], // blood
  "liboke-ya-malangwa-republic-of-the-congo": MEAT_FREE, // fish
  "pir-o-cape-verde": MEAT_FREE, // fish broth
  "umngqusho-samp-beans-south-africa": MEAT_FREE, // beef stock
  "puré-de-plátano-verde-equatorial-guinea": MEAT_FREE, // chicken broth
  "kisra-mullah-okra-sudan": MEAT_FREE, // meat
  "thieré-mauritanien-mauritania": MEAT_FREE, // dried meat
  "likahare-lesotho": MEAT_FREE, // offal
  "chatini-reken-seychelles": MEAT_FREE, // shark
  "kari-bernik-seychelles": MEAT_FREE, // limpets
  "sigá-guinea-bissau": MEAT_FREE, // oysters
  "dalo-togo": MEAT_FREE, // guinea fowl
  "umkhomo-south-africa": MEAT_FREE, // whale
  "achu-yellow-soup-cameroon": MEAT_FREE, // stock, served with meats
  "catchupa-refogada-cape-verde": [...MEAT_FREE, "halal"], // chouriço
  "romazava-madagascar": ["halal"], // pork
  sambousak: [...MEAT_FREE, "gluten-free", "dairy-free"], // pastry, cheese or meat
  bichak: [...MEAT_FREE, "gluten-free", "dairy-free"], // phyllo, meat or spinach, cheese
  "egyptian-spinach-stew": DAIRY, // ghee
  "egyptian-lentil-soup": DAIRY, // butter
  "beyaynetu-ethiopia": DAIRY, // niter kibbeh
  "egyptian-okra-soup-weka": DAIRY, // ghee
  "bariis-iskukaris-somalia": DAIRY, // ghee or oil
  "kofta-dawood-pasha": DAIRY, // ghee
  "molokhia-bouillabaisse": DAIRY, // ghee
  "egyptian-fattah": [...DAIRY, "gluten-free"], // bread, ghee
  "skilpadjies-south-africa": ["gluten-free"], // breadcrumbs
  "lamb-shank-fatteh": ["gluten-free"], // bread
  koshari: ["gluten-free"], // pasta
  "bunny-chow": ["gluten-free"], // bread loaf
  "rfissa-trid-chicken-morocco": ["gluten-free"], // bread
  "fattah-egypt": ["gluten-free"], // bread
  "fatta-sudaniyya-sudan": ["gluten-free"], // bread
  "sambos-madagascar": ["gluten-free"], // pastry
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const logFile = resolve(root, "output", "diet-tags-2026-12-29.json");

for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) {
    process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase URL + secret key required");

async function rest(path, init = {}) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers || {}) };
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`${init.method || "GET"} ${path.slice(0, 120)} → ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const recipes = [];
for (let offset = 0; ; offset += 1000) {
  const page = await rest(
    `recipes?select=id,slug,name,noindex,ingredients,tags,dietary_tags,summary,brief_description&status=eq.published&order=id&offset=${offset}&limit=1000`
  );
  recipes.push(...page);
  if (page.length < 1000) break;
}

const changes = [];
for (const r of recipes) {
  const byHand = METHOD_CONTRADICTS[r.slug] || [];
  const removed = {};
  const keep = (tags) =>
    Array.isArray(tags)
      ? tags.filter((tag) => {
          const label = String(tag).trim().toLowerCase();
          const reason = dietLabelConflict(tag, r) ?? (byHand.includes(label) ? "method" : null);
          if (reason) removed[label] = reason;
          return !reason;
        })
      : tags;
  const after = { tags: keep(r.tags), dietary_tags: keep(r.dietary_tags) };
  if (Object.keys(removed).length) {
    changes.push({ id: r.id, slug: r.slug, noindex: r.noindex, removed, before: { tags: r.tags, dietary_tags: r.dietary_tags }, after });
  }
  const prose = `${r.summary || ""} ${r.brief_description || ""}`;
  for (const label of ["vegetarian", "vegan", "gluten-free", "dairy-free", "nut-free"]) {
    if (new RegExp(`\\b${label}\\b`, "i").test(prose) && (dietLabelConflict(label, r) || byHand.includes(label))) {
      console.log(`description also says ${label}: ${r.slug}: ${prose.match(new RegExp(`.{0,50}\\b${label}\\b.{0,40}`, "i"))[0]}`);
    }
  }
}

const count = {};
for (const c of changes) for (const label of Object.keys(c.removed)) count[label] = (count[label] || 0) + 1;
console.log(`${recipes.length} published recipes, ${changes.length} with wrong labels (${changes.filter((c) => !c.noindex).length} searchable)`, count);
const unknown = Object.keys(METHOD_CONTRADICTS).filter((slug) => !recipes.some((r) => r.slug === slug));
if (unknown.length) console.log("not found:", unknown.join(", "));

if (process.argv.includes("--show")) for (const c of changes) console.log(`  ${c.slug}:`, c.removed);
if (!apply) {
  console.log("Report only. Add --apply to write.");
} else if (changes.length) {
  const earlier = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : [];
  writeFileSync(logFile, `${JSON.stringify([...earlier, ...changes], null, 1)}\n`);
  for (const c of changes) {
    await rest(`recipes?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(c.after) });
  }
  console.log(`Updated ${changes.length}. Originals: ${logFile}`);
}
