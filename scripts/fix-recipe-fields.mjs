/**
 * Fills recipe fields the 29 Dec 2026 structured-data audit found missing or wrong. Everything comes
 * from the recipe itself (its method, name or measured ingredients); nothing is written where that
 * is not enough. Run after restore-dropped-ingredients.mjs.
 *
 *   node scripts/fix-recipe-fields.mjs           # report only
 *   node scripts/fix-recipe-fields.mjs --apply   # back up originals, then write
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { nutritionFromIngredients } from "./lib/nutrition-from-ingredients.mjs";

/** Used in the method, absent from the list. No amounts: the recipe does not give any. */
const ADD_INGREDIENTS = {
  "middle-eastern-waldorf": ["lettuce leaves"],
  "githeri-kenya": ["potatoes, quartered"],
  "umngqusho-samp-beans-south-africa": ["beef stock"],
  "egusi-soup-ghana-ghana": ["smoked fish"],
  "puré-de-plátano-verde-equatorial-guinea": ["chicken broth"],
  "fritter-de-néré-benin": ["rice flour"],
  "lamb-shank-fatteh": ["bread, toasted"],
  "bariis-iskukaris-somalia": ["meat, cut into pieces"],
  "miyan-geda-groundnut-soup-nigeria-north": ["crayfish powder", "dawadawa", "palm oil"],
  "turkey-hawawshi": ["egg", "breadcrumbs"],
  "thieré-mauritanien-mauritania": ["dried meat"],
  "brochettes-cameroon": ["beef or goat, cubed", "chili", "raw onion, for serving"],
  "spaghetti-au-soumbala-burkina-faso": ["chicken", "spaghetti", "soumbala, crumbled", "oil"],
  "egga-egyptian-frittata": ["flour"],
  "stuffed-pigeon-hamam-mahshi": ["liver"],
  "rfissa-trid-chicken-morocco": ["bread"],
  "mahshi-kousa-w-bazenjan": ["vegetable stock"],
  "fufu-and-egusi-soup": ["vegetable broth"],
  "egyptian-spinach-stew": ["vegetable broth", "onions", "ghee"],
};

/** These six kept a vegetarian or vegan label but did not say what the stock was made from. */
const WORDING = {
  "jollof-rice-nigeria": [[/^pieces seasoning cubes$/, "vegetable seasoning cubes"]],
  "madesu-drc": [[/Maggi cube \(or similar bouillon\)/, "Vegetable stock cube"], [/crumbled Maggi cube/, "crumbled vegetable stock cube"]],
  "mahshi-kousa-w-bazenjan": [[/halfway with stock/, "halfway with vegetable stock"]],
  "shorbat-adas-sudani-sudan": [[/^1L stock$/, "1L vegetable stock"], [/lentils, stock/, "lentils, vegetable stock"]],
  "fufu-and-egusi-soup": [[/palm oil and broth/, "palm oil and vegetable broth"]],
  "egyptian-spinach-stew": [[/onions and broth/, "onions and vegetable broth"], [/with chickpeas or beef in/, "with chickpeas in"]],
};

/** Minutes of hands-on work the steps describe, where the record said 0. */
const TIMES = {
  "mahindi-choma-kenya": { prep_time_minutes: 5 },
  "harira-soup": { prep_time_minutes: 15 },
  "moroccan-spiced-lamb-koftas": { prep_time_minutes: 15 },
  "white-bean-and-tomato-salad": { prep_time_minutes: 10 },
  "suwa-eritrea": { prep_time_minutes: 30, cook_time_minutes: 30 }, // roasting the barley; total unchanged
};

/** Fish steamed in its own juices, but the stored method is for millet paste. Hidden until rewritten. */
const HIDE = ["poisson-a-l-etouffee-gabon"];

const list = (s) => s.trim().split(/\s+/);
const CATEGORY = {
  Drink: list("karkade-sudani-sudan zoom-koom-burkina-faso boisson-gingembre-gabon wonjo-gambia bissap-burkinabé-burkina-faso"),
  Porridge: list("lakh-mauritania gaat-eritrea konkoye-guinea bouillie-de-mais-guinée-guinea chura-gerte-gambia motoho-lesotho fura-niger fura-da-nono-nigeria-niger fonio-porridge swazi-emasi-etinkhobe zumita-libya purr-south-sudan sidvudvu-eswatini"),
  Dessert: list("rfalfouza-almond-orange-cake-morocco umm-ali-sudani-sudan xalwo-djibouti-djibouti malva-pudding-za chebakia-mauritanien-mauritania ladu-comorien-comoros doce-de-coco-bissau-guinea-bissau bocado-de-coco-equatorial-guinea doce-de-andu-sao-tome-and-principe zerdya-mauritania kanya-chad mbatata-sweet-potato-cookies-malawi"),
  Bread: list("chapati lahoh-djiboutien-djibouti sabaayad-djibouti gurasa-sudan aish-tanoor-libya dombolo-steamed-south-africa malawah-djibouti chadian-kissar"),
  Snack: list("puff-puff-cm puff-puff plantain-chips-gh sambusa beignets-de-banane-central-african-republic bolinhos-de-feijão-guinea-bissau binch-akara-sierra-leone-sierra-leone falafel-bites-eg falafel-balls-eg koulikouli-tchadien-chad cassava-fries-cd mkate-mayai kilishi-spiced-jerky koose-gh kooso-bf bofrot mandazi-ke mikate-ya-congo-republic-of-the-congo kuli-kuli-béninois-benin kelewele-spicy-plantains suya-niger-niger suya-skewers-ng koki-black-eyed-pea-pudding-cameroon fritter-de-néré-benin jollof-arancini-fusion dundu-da-yaji-niger omena-fry-silver-cyprinid-kenya-luo walkie-talkies-chicken-feet-south-africa muqmad-djibouti"),
  Appetizer: ["akotonshi"],
  Condiment: list("dukkah-nuts-eg basbaas-cagaar-djibouti achara-ng"),
  Sauce: list("molho-de-palmares-guinea-bissau molho-de-piri-piri-santomense-sao-tome-and-principe salsa-piri-piri-guineana-equatorial-guinea ubunyobwa-burundi odika-sauce-gabon"),
  Salad: list("salatat-aswad-sudan abacha-african-salad-nigeria abacha-ugba-ng lasary-voatabia-madagascar moroccan-carrot-ma kachumbari"),
  Side: list("kokonté-togo fufu-de-manioc-car-central-african-republic aseeda-sudan aseeda-dukhun-south-sudan cus-cus-de-milho-bissau-guinea-bissau puré-de-plátano-verde-equatorial-guinea kini-mali chikwangue-republic-of-the-congo foutou-de-banane-togo-togo aloko-béninois-benin alloco attieke-ci umutsima-wa-amasaka-burundi angú-de-banana-sao-tome-and-principe malanga-frita-equatorial-guinea fruta-pão-assada-sao-tome-and-principe renga-renga-burundi mukimo-kenya-kikuyu djenkoumé-togo-togo djerma-millet-couscous-niger chakalaka-south-africa morogo-amaranth-greens-botswana-sa cocoyam-pottage-sl envuelto-de-yuca-equatorial-guinea ofam-plantain-loaf-ghana moi-moi-ng muriwo-une-dovi-zimbabwe chatini-reken-seychelles aiche-mauritania"),
  Soup: list("miyan-kuka-baobab-soup-nigeria ofe-oha-leaf-soup-nigeria sopa-de-pescado-bata-equatorial-guinea superkanja maraq-fahfah-somalia-coast miyan-geda-groundnut-soup-nigeria-north bambara-groundnut-soup banga-soup-ng ebbeh-gambia egusi-soup-nigeria ofe-nsala-white-soup-nigeria palm-butter-soup-liberia-liberia sopa-de-peixe-da-ilha-sao-tome-and-principe kokonte-groundnut-soup-ghana-togo achu-yellow-soup-cameroon djerma-peanut-soup-niger nkatenkwan-gh lablabi-tunisia bouillon-tec-tec-seychelles konkonte-groundnut-soup shorbat-adas-sudani-sudan caldo-branco-guinea-bissau okra-soup-sierra-leone-sierra-leone fufu-and-soup-liberian-liberia soupou-kandja fufu-and-egusi-soup caldo-de-mancarra-guinea-bissau kop-south-sudan"),
  Stew: list("domoda-peanut-stew-gambia red-red-bean-stew feuilles-de-manioc-gabon-gabon mataba-comoros sauce-darachide-fon-benin bamiya-bil-lahma-sudani-sudan fumbwa-drc ndole-cameroon poulet-à-larachide-tchadien-chad kisra-mullah-okra-sudan matoke-banana-stew-uganda mahfe-mauritanien-mauritania mullah-roab-sudan daraba-chad plasas-gambian-gambia tsebhi-derho-eritrea doro-wat-ethiopia shiro-wat-ethiopia sauce-gumbo-okra-stew-benin-togo sauce-kouka-burkina-faso kajaik-sudani-sudan ravitoto-sy-henakisoa-madagascar calulu-de-peixe-santomense-sao-tome-and-principe calulu-de-peixe-angola-sao-tome estofado-de-antelope-equatorial-guinea ibiharage-vya-kirundi-burundi amashaza-namateke-burundi katogo-uganda ayamase-ofada-green-stew-nigeria maafe-ml torbojee-liberia pondu-saka-saka-drc-congo pondu-na-ngulu-republic-of-the-congo ngunza-car-central-african-republic saka-madesu-republic-of-the-congo isombe-rya-burundi-burundi cassava-leaves-uganda sauce-feuille-guinée-guinea sauce-gombo-centrafrique-central-african-republic plasas-leafy-greens-stew-sierra-leone ragout-digname-tchad-chad sauce-egusi-togo-togo romazava-madagascar feijoada-tropical-sao-tome-and-principe feijoada-de-bijagós-guinea-bissau cachupa chabéu-guinea-bissau poulet-moambe-muamba-angola-drc combo-south-sudan agatogo-rwanda yam-pottage kittelly-liberia mbongo-tchobi-cameroon ossame-sao-tome-and-principe malewa-smoked-bamboo-uganda"),
};
const categoryOf = new Map(Object.entries(CATEGORY).flatMap(([c, slugs]) => slugs.map((s) => [s, c])));

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const logFile = resolve(root, "output", "recipe-fields-2026-12-29.json");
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
const patch = (path, body) => rest(path, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(body) });

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lineText = (i) =>
  typeof i === "string" ? i : i.display || i.display_text || i.raw_text || [i.quantity ?? i.amount ?? "", i.unit, i.name || i.ingredient || i.item].filter(Boolean).join(" ") + (i.notes ? ` (${i.notes})` : "");
/** Applies the wording edits to every string inside a value, leaving its shape alone. */
const reword = (value, edits) => {
  if (typeof value === "string") return edits.reduce((s, [from, to]) => s.replace(from, to), value);
  if (Array.isArray(value)) return value.map((v) => reword(v, edits));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, reword(v, edits)]));
  return value;
};
/** Leftovers from splitting "Pinch of sea salt" or "Large, clean leaves" into a name. */
const cleanName = (i) =>
  i && typeof i === "object" && typeof i.name === "string" ? { ...i, name: i.name.replace(/^[,\s]+|^of\s+/gi, "").trim() || i.name } : i;

const recipes = [];
for (let offset = 0; ; offset += 500) {
  const page = await rest(`recipes?select=id,slug,noindex,category,ingredients,steps,summary,servings,prep_time_minutes,cook_time_minutes,calories,protein,carbs,fats&status=eq.published&order=id&offset=${offset}&limit=500`);
  recipes.push(...page);
  if (page.length < 500) break;
}
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
for (const s of [...Object.keys(ADD_INGREDIENTS), ...Object.keys(WORDING), ...Object.keys(TIMES), ...HIDE, ...categoryOf.keys()]) {
  if (!bySlug.has(s)) console.log(`not a published recipe: ${s}`);
}

const plans = [];
const uncounted = [];
for (const r of recipes) {
  if (r.noindex) continue;
  const next = {};
  const edits = WORDING[r.slug] || [];
  let ingredients = reword((r.ingredients || []).map(cleanName), edits);
  const have = ingredients.map(lineText).join(" | ").toLowerCase();
  for (const line of ADD_INGREDIENTS[r.slug] || []) {
    const name = line.split(",")[0];
    if (new RegExp(`(^|[^a-z])${name}`).test(have)) { console.log(`${r.slug}: already lists ${name}`); continue; }
    ingredients = [...ingredients, { name, display: line, quantity: null, unit: null, group: null, optional: false, preparation_note: null }];
  }
  if (!same(ingredients, r.ingredients)) next.ingredients = ingredients;
  const steps = reword(r.steps, edits);
  if (!same(steps, r.steps)) next.steps = steps;
  const summary = reword(r.summary, edits);
  if (summary !== r.summary) next.summary = summary;
  if (edits.length && !next.ingredients && !next.steps) console.log(`${r.slug}: wording edit matched nothing`);
  for (const [k, v] of Object.entries(TIMES[r.slug] || {})) if (r[k] !== v) next[k] = v;
  if (HIDE.includes(r.slug)) next.noindex = true;
  if (!r.category) next.category = categoryOf.get(r.slug) || "Main";
  if (r.calories == null && r.servings) {
    const n = nutritionFromIngredients(ingredients.map(lineText), r.servings);
    if (n.missing) uncounted.push(`${r.slug} (${n.missing})`);
    else if (n.calories >= 5) Object.assign(next, n);
  }
  if (Object.keys(next).length) plans.push({ id: r.id, slug: r.slug, before: Object.fromEntries(Object.keys(next).map((k) => [k, r[k]])), after: next });
}

const count = {};
for (const p of plans) for (const k of Object.keys(p.after)) count[k] = (count[k] || 0) + 1;
console.log(`${plans.length} recipes to change`, count);
if (process.argv.includes("--show")) {
  for (const p of plans.filter((x) => x.after.calories)) console.log(`  ${p.slug}: ${p.after.calories} kcal P${p.after.protein} C${p.after.carbs} F${p.after.fats}`);
  console.log(`No nutrition written, amounts missing: ${uncounted.length}\n  ${uncounted.join("; ")}`);
}
if (!apply) console.log("Report only. Add --apply to write.");
else if (plans.length) {
  const earlier = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : [];
  writeFileSync(logFile, `${JSON.stringify([...earlier, ...plans], null, 1)}\n`);
  for (const p of plans) {
    if (p.after.steps) {
      // recipe_steps first: its trigger rebuilds recipes.steps, so the recipe row is written last.
      const rows = await rest(`recipe_steps?select=*&recipe_id=eq.${p.id}`);
      for (const row of rows) {
        const instruction = reword(row.instruction, WORDING[p.slug]);
        if (instruction !== row.instruction) await patch(`recipe_steps?id=eq.${row.id}`, { instruction });
      }
    }
    await patch(`recipes?id=eq.${p.id}`, p.after);
  }
  console.log(`Updated ${plans.length}. Originals: ${logFile}`);
}
