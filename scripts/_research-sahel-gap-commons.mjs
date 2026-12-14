/**
 * Research Wikimedia Commons candidates for Sahel/Central gap recipes.
 * Outputs ranked CC candidates for curated backfill — no auto-apply.
 *
 * Usage: node scripts/_research-sahel-gap-commons.mjs [--only=slug] [--limit=N]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const ONLY = args.only ? String(args.only) : null;
const LIMIT = Number(args.limit || 999);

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

const UA = "LadhaQuestSahelImageResearch/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function stripHtml(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

/** Region-aware curated search queries — avoid generic name collisions */
const QUERY_MAP = {
  "firire-senegal": ["firire Senegal", "poisson frit Senegal", "fried fish Senegal street"],
  "pastels-senegal": ["pastels Senegal", "pastel poisson Senegal", "Senegalese pastels"],
  "fataya-senegal": ["fataya Senegal", "fatayas Senegal meat", "Senegalese fataya"],
  "ngalakh-senegal": ["ngalakh Senegal", "ngalakh dessert", "mbakhal Senegal"],
  "couscous-mauritania": ["couscous Mauritania", "couscous Mauritanian", "couscous Maghreb meat"],
  "samak-mutabal-mauritania": ["samak mutabal", "spicy fish Mauritania", "poisson épicé Mauritanie"],
  "araz-bil-khodra-mauritania": ["riz légumes Mauritanie", "rice vegetables Mauritania", "araz bil khodra"],
  "camel-with-dates-mauritania": ["camel meat dates", "chameau dattes", "camel stew Sahara"],
  "grilled-fish-mauritania": ["grilled fish Mauritania", "poisson grillé Nouakchott", "grilled fish West Africa"],
  "to-mali": ["tô Mali", "to millet paste Mali", "tô sauce arachide"],
  "riz-au-gras-mali": ["riz au gras Mali", "riz gras Afrique", "fatty rice West Africa"],
  "laakh-mali": ["laakh Mali", "lakh millet yogurt", "lakh Senegal dessert"],
  "benkida-burkina-faso": ["benkida Burkina", "tô Burkina Faso", "millet paste Burkina"],
  "bengfalle-burkina-faso": ["bengfalle", "bengfallé Burkina", "sauce Burkina Faso"],
  "gonre-burkina-faso": ["gonré Burkina", "gonre sauce", "feuilles sauce Burkina"],
  "zabi-burkina-faso": ["zabi Burkina", "sauce arachide Burkina", "peanut sauce Burkina Faso"],
  "djerma-niger": ["djerma Niger", "sauce djerma", "chicken peanut Niger"],
  "tuwo-shinkafa-niger": ["tuwo shinkafa", "rice swallow Niger", "tuwo Nigeria rice"],
  "dodo-niger": ["dodo plantain Niger", "fried plantain West Africa", "dodo Nigeria plantain"],
  "tattabara-niger": ["tattabara Niger", "guinea fowl Niger", "pintade Niger cuisine"],
  "ishink-niger": ["ishink Niger", "millet porridge Niger", "bouillie mil Niger"],
  "arajira-niger": ["arajira Niger", "sauce arachide Niger", "peanut stew Sahel"],
  "marrara-chad": ["marrara Chad", "marrara Sudan", "offal stew Sudan"],
  "mullah-ahmar-sudan": ["mullah ahmar", "red stew Sudan", "mullah Sudan"],
  "ful-medames-sudan": ["ful medames Sudan", "foul medames", "fava beans Sudan"],
  "tamiya-sudan": ["tamiya Sudan", "falafel Sudan", "tamiya Egypt"],
  "kunafa-sudan": ["kunafa", "knafeh", "kunafa cheese pastry"],
  "shieria-sudan": ["shieria Sudan", "vermicelli dessert Sudan", "sheria pudding"],
  "brochettes-cameroon": ["brochettes Cameroun", "soya Cameroon", "brochette Cameroon"],
  "miondo-cameroon": ["miondo Cameroun", "miondo cassava", "bâton de manioc Cameroun"],
  "sanga-cameroon": ["sanga Cameroun", "mais arachide Cameroun", "corn peanut Cameroon"],
  "ngoundja-central-african-republic": ["ngoundja", "feuille ngoundja", "Gnetum africanum cuisine"],
  "koko-central-african-republic": ["koko Central African", "feuille koko RCA", "Gnetum leaves stew"],
  "kwanga-central-african-republic": ["kwanga", "chikwangue", "cassava bread Congo"],
  "makara-central-african-republic": ["makara RCA", "beignet manioc Centrafrique", "fried dough Central Africa"],
  "sauce-d-arachide-central-african-republic": ["sauce arachide Afrique", "peanut sauce Central Africa", "maafe"],
  "grilled-capitaine-central-african-republic": ["capitaine grillé", "Nile perch grilled", "poisson capitaine Afrique"],
  "mbinga-equatorial-guinea": ["mbinga Equatorial Guinea", "peanut sauce Guinea", "sauce arachide Guinée"],
  "peanut-stew-equatorial-guinea": ["peanut stew West Africa", "groundnut stew Africa", "sauce arachide poulet"],
  "fish-in-leaves-equatorial-guinea": ["fish banana leaves Africa", "poisson feuilles banane", "fish wrapped leaves grill"],
  "guinea-fowl-paella-equatorial-guinea": ["guinea fowl rice", "pintade riz", "guinea fowl paella"],
  "poisson-a-l-etouffee-gabon": ["poisson étouffée Gabon", "smothered fish Gabon", "fish stew Central Africa"],
  "odika-chicken-gabon": ["odika Gabon", "chocolat africain Gabon", "Irvingia gabonensis cuisine"],
  "manioc-gabon": ["manioc Gabon", "cassava root cooked", "foufou manioc"],
  "plantain-gabon": ["plantain frit Afrique", "fried plantain Central Africa", "banane plantain grillée"],
  "smoked-fish-republic-of-the-congo": ["poisson fumé Congo", "smoked fish Congo", "smoked fish Central Africa"],
  "bitoke-democratic-republic-of-the-congo": ["bitoke Congo", "beignet farine Congo", "fritters DRC"],
  "grilled-safou-sao-tome-and-principe": ["safou grillé", "African pear grilled", "Dacryodes edulis fruit"],
  "banana-sao-tome-and-principe": ["banana Sao Tome", "fried banana Africa", "banane frite Afrique"],
  "ditakh-senegal": ["ditakh Senegal", "detarium senegalense", "ditax juice Senegal"],
  "gingembre-senegal": ["jus gingembre Senegal", "ginger juice Senegal", "gingembre boisson"],
  "ataya-senegal": ["ataya Senegal", "thé ataya", "Senegalese tea ceremony"],
  "mint-tea-mauritania": ["thé menthe Mauritanie", "mint tea Maghreb", "thé à la menthe"],
  "baobab-juice-mauritania": ["baobab juice", "jus pain de singe", "bouye juice Senegal"],
  "bissap-mauritania": ["bissap", "jus bissap", "hibiscus drink Africa"],
  "bissap-mali": ["bissap Mali", "hibiscus tea Mali", "jus d'oseille"],
  "djablani-mali": ["djablani Mali", "tamarind ginger Mali", "djablé boisson"],
  "tamarind-juice-mali": ["tamarind juice Africa", "jus tamarin", "tamarindo drink"],
  "ataya-mali": ["ataya Mali", "green tea Mali", "thé vert Mali"],
  "dolo-burkina-faso": ["dolo Burkina", "bière de mil Burkina", "millet beer Burkina Faso"],
  "degue-burkina-faso": ["dégué Burkina", "degue yogurt millet", "thiakry"],
  "gapalo-burkina-faso": ["gapalo Burkina", "lait caillé mil", "fermented milk millet Burkina"],
  "kunu-niger": ["kunu drink", "kunun zaki", "millet drink Nigeria"],
  "laban-niger": ["laban drink", "leben buttermilk", "lait fermenté Sahel"],
  "tuareg-tea-niger": ["Tuareg tea", "thé touareg", "mint tea Sahara"],
  "bissap-niger": ["bissap Niger", "hibiscus juice Sahel"],
  "lemoun-hari-niger": ["lemoun hari", "citron Niger boisson", "lemon drink Sahel"],
  "gala-chad": ["Gala beer Chad", "bière Gala Tchad"],
  "tea-chad": ["thé Tchad", "tea Chad Africa", "mint tea Sahel"],
  "jabana-coffee-sudan": ["jabana coffee", "jebena coffee", "Ethiopian coffee ceremony"],
  "nasha-sudan": ["nasha Sudan", "sorghum porridge drink Sudan"],
  "tabaldi-sudan": ["tabaldi Sudan", "baobab juice Sudan", "gongolaise baobab"],
  "ginger-juice-cameroon": ["ginger juice Cameroon", "jus gingembre Cameroun"],
  "bili-bili-cameroon": ["bili bili Cameroun", "millet beer Cameroon", "bilibili"],
  "odontol-cameroon": ["odontol Cameroun", "palm wine distillate Cameroon"],
  "kossam-cameroon": ["kossam Cameroun", "lait caillé Cameroun", "fermented milk Cameroon"],
  "palm-wine-cameroon": ["palm wine Cameroon", "vin de palme Afrique", "palm wine tapping"],
  "karkanji-central-african-republic": ["karkanji", "carcadé Tchad", "hibiscus Chad drink"],
  "ginger-beer-central-african-republic": ["ginger beer Africa", "bière de gingembre Afrique"],
  "palm-wine-central-african-republic": ["palm wine Central Africa", "vin de palme Centrafrique"],
  "banana-wine-central-african-republic": ["banana wine Africa", "vin de banane Afrique"],
  "bili-bili-central-african-republic": ["bili-bili RCA", "sorghum beer Central Africa"],
  "ngbako-central-african-republic": ["ngbako", "cassava alcohol Central Africa", "eau de vie manioc"],
  "malamba-equatorial-guinea": ["malamba", "sugarcane wine Equatorial Guinea", "malamba Gabon"],
  "tope-equatorial-guinea": ["tope palm wine", "tope Equatorial Guinea", "palm wine Fang"],
  "osang-tea-equatorial-guinea": ["osang tea", "osang Equatorial Guinea"],
  "ginger-drink-equatorial-guinea": ["ginger drink Africa", "jus gingembre Afrique centrale"],
  "bissap-gabon": ["bissap Gabon", "hibiscus juice Gabon"],
  "palm-wine-gabon": ["palm wine Gabon", "vin de palme Gabon"],
  "karkanji-republic-of-the-congo": ["karkanji Congo", "hibiscus drink Congo"],
  "palm-wine-republic-of-the-congo": ["palm wine Congo", "vin de palme Congo"],
  "tea-republic-of-the-congo": ["thé Congo", "tea Central Africa"],
  "tangawisi-democratic-republic-of-the-congo": ["tangawisi", "tangawizi Congo", "ginger drink DRC"],
  "kanyanga-democratic-republic-of-the-congo": ["kanyanga", "waragi", "banana spirit East Africa"],
  "palm-wine-sao-tome-and-principe": ["palm wine Sao Tome", "vinho de palma Sao Tome"],
  "cacharamba-sao-tome-and-principe": ["cacharamba", "sugarcane spirit Sao Tome", "aguardente São Tomé"],
  "gravana-rum-sao-tome-and-principe": ["rum Sao Tome", "rhum São Tomé", "sugarcane rum Africa"],
  "ponche-sao-tome-and-principe": ["ponche Sao Tome", "punch São Tomé", "egg punch drink"],
};

async function commonsSearch(query, limit = 6) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrlimit: String(limit),
      gsrnamespace: "6",
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "800",
    });
  try {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const text = await res.text();
    if (!res.ok || text.startsWith("You are")) return [];
    const data = JSON.parse(text);
    return Object.values(data?.query?.pages || {})
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info) return null;
        const meta = info.extmetadata || {};
        const license = stripHtml(meta.LicenseShortName?.value || meta.License?.value || "");
        if (/fair use|nonfree/i.test(license)) return null;
        return {
          title: p.title,
          thumb: info.thumburl || info.url,
          full: info.url,
          w: info.thumbwidth || info.width,
          h: info.thumbheight || info.height,
          size: info.size,
          license,
          artist: stripHtml(meta.Artist?.value || info.user || "").slice(0, 80),
          description: stripHtml(meta.ImageDescription?.value || "").slice(0, 200),
          query,
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function score(c, recipe) {
  let s = 0;
  const blob = `${c.title} ${c.description}`.toLowerCase();
  const nameBits = recipe.name.toLowerCase().split(/[\s()\-_/]+/).filter((w) => w.length > 2);
  for (const bit of nameBits) if (blob.includes(bit)) s += 4;
  for (const kw of [
    recipe.country?.toLowerCase(),
    "senegal",
    "mali",
    "niger",
    "sudan",
    "cameroon",
    "congo",
    "gabon",
    "africa",
    "sahel",
    "maghreb",
    "west africa",
    "central africa",
  ].filter(Boolean)) {
    if (blob.includes(kw)) s += 2;
  }
  for (const bad of [
    "portrait",
    "map of",
    "flag of",
    "logo",
    "coat of arms",
    "person standing",
    "mosque exterior",
    "satellite",
  ]) {
    if (blob.includes(bad)) s -= 6;
  }
  if ((c.w || 0) >= 600) s += 1;
  if ((c.size || 0) >= 80_000) s += 1;
  return s;
}

const pack = JSON.parse(readFileSync(resolve(root, "data/sahel-central-gap-pack.json"), "utf8"));
let recipes = pack.recipes;
if (ONLY) recipes = recipes.filter((r) => r.slug === ONLY);
recipes = recipes.slice(0, LIMIT);

const results = [];
for (const recipe of recipes) {
  const queries = QUERY_MAP[recipe.slug] || [
    recipe.name,
    `${recipe.name} ${recipe.country}`,
    `${recipe.name} Africa`,
  ];
  const seen = new Set();
  const all = [];
  for (const q of queries) {
    const hits = await commonsSearch(q, 6);
    await sleep(750);
    for (const h of hits) {
      const key = (h.full || h.thumb || "").split("?")[0];
      if (!key || seen.has(key)) continue;
      seen.add(key);
      all.push(h);
    }
  }
  all.sort((a, b) => score(b, recipe) - score(a, recipe));
  const top = all.slice(0, 5).map((c) => ({
    title: c.title,
    score: score(c, recipe),
    license: c.license,
    description: c.description,
    query: c.query,
    thumb: c.thumb,
  }));
  results.push({
    source_id: recipe._source_id,
    slug: recipe.slug,
    name: recipe.name,
    country: recipe.country,
    kind: recipe._record_kind,
    queries,
    candidates: top,
  });
  console.log(
    `${recipe.slug}: ${top.length ? top[0].title : "NONE"} (n=${all.length})`
  );
}

mkdirSync(resolve(root, "tmp"), { recursive: true });
const outPath = resolve(root, "tmp/sahel-gap-commons-research.json");
writeFileSync(outPath, JSON.stringify({ researched_at: new Date().toISOString(), results }, null, 2));
console.log(`\nWrote ${results.length} → ${outPath}`);
console.log(`with candidates: ${results.filter((r) => r.candidates.length).length}`);
console.log(`empty: ${results.filter((r) => !r.candidates.length).length}`);
