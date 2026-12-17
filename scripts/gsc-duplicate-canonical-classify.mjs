/**
 * Classify GSC "Duplicate, Google chose different canonical" URLs.
 * Emits African soft-404 redirects, recipe alias pairs, and hard-404 junk.
 *
 *   node scripts/gsc-duplicate-canonical-classify.mjs
 *   node scripts/gsc-duplicate-canonical-classify.mjs --probe
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  recipeAliasRedirectTarget,
  asciiFoldSlug,
} from "../src/lib/recipeSlugAliases.mjs";
import {
  SOFT404_PATH_REDIRECTS,
  SOFT404_HARD_NOT_FOUND,
} from "../src/lib/soft404PathRedirects.mjs";
import { INDEXABLE_AFRICAN_COUNTRY_SLUGS } from "../src/lib/countryCanonical.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const site = "https://www.ladhaquest.com";
const doProbe = process.argv.includes("--probe");
const listPath = resolve(root, "tmp/gsc-duplicate-canonical-urls.txt");
const outDir = resolve(root, "tmp");
mkdirSync(outDir, { recursive: true });

const AFRICAN_HINT =
  /algeria|angola|benin|botswana|burkina|burundi|cameroon|cape-verde|central-africa|chad|comoros|congo|djibouti|egypt|eritrea|eswatini|ethiopia|gabon|gambia|ghana|guinea|ivory|côte|cote-d|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|niger|nigeria|rwanda|sao-tome|senegal|seychelles|sierra-leone|somalia|south-africa|south-sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe|zanzibar|west-africa|great-lakes|durban|alexandrian|ethiopian|nigerian|kenyan|moroccan|tunisian|algerian|egyptian|ugandan|ghanaian|senegalese|mauritian|eritrean|swazi|sesotho|yoruba|hausa|fulani|injera|egusi|jollof|fufu|ugali|sukuma|thieb|attieke|yassa|doro-wat|shiro|kitfo|harira|koshari|ful-medames|basbousa|bunny-chow|bobotie|chakalaka|biltong|malva|akara|abe?nkwan|banku|kenkey|waakye|moi-moi|moin|ofada|banga|ogbono|ewedu|pepper-soup|luwombo|matooke|chipsi|urojo|pilau|chapati|injera|posho|oshingali|bohobe|bobolo|boko-boko|wonjo|fura|poulet-nyembwe|maboke|simsim|sondashi|ravitoto|kinche|chebakia|mabeba|doce-de-ginguba|kissar|fufu-gboma|fakoye|kontomire|kunu|okok|ifisashi|ofam|cassava-fufu|chin-chin|lakh|bastila|brik|attieke|mishkaki|mchuzi|kuku-paka|vitumbua|uji|malawah|chura-gerte|ugba|kaburu|maafe|mufete|isombe|baghrir|chakhchoukha|ndizi|pepesoup|chakery|molokhia|djenkoum|rishta|bushera|pepe-soup|kari-bernik|ossame|plasas|biryani-yapwani|mofo-anana|djerma|efo-riro|feseekh|perlemoen|mosutlhane|dambou|likhobe|mesh-al-areesh|zrig|guru-nemunyemba|paozinho|stampmielies|kafteji|rechta|couscous|sahlab|beghrir|mbaazi|nyete|kapenta|biltong|mahshi|gaat|nama-ya-podi|sitjwala|okra-soup|rfalfouza|yassa|malewa|egyptian|harira|smoked-beet|egyptian-basbousa|abe?nkwan|ebiripo|nkisi|osbane|shiro-et|fufu-gh|ugali-ke|malva-pudding-za|kenyan-chapati|groundnut|nkatenkwan|thi-bou|preserved-lemons|smoky-baba|pumpkin-seed-tahina|baladi|tzatziki|everyday-egyptian|om-ali|black-tahina|ful-medames|batbout|mhamer|bambalouni|berkoukes|bourek|boulou|bichak|beyaynetu|romazava|ogbono|renga|basbaas|base-nyebbe|bamiya|bolo-polana|pilaou|odika|piri-piri|muamba|nyembwe|pounded-yam|biltong|braai|rooibos|ostrich|bananes-au-four|red-red|ofe-onugbu|palm-wine|bourgeois|prego|peanut-butter-candy-nigeria|plantain-stew-burundi|pepper-soup|oha-soup|okra-soup|riz-au-gras|pepesup|bolinhos|bambucha|paida|bokke|beringela|brochettes|ouaddai|rice-bread-liberia|bicycle-chicken|poulet-aux|bouillie|peixe-grelhado|boulettes|plasas|bonongwe|biryani|molho-de-palmares|tente-zambia|zambezi|briani|sauce-claire|ugali-na-samaki|pepper-bird|maharagwe|african-pork|dorho|steamed-matooke|nyekoe|lesotho|sesotho|sugarcane|lakh-mauritania|gaat-eritrea|sitjwala|tunisian-bean|egyptian-okra|egyptian-meat|egyptian-goulash|egyptian-basbousa|karkadeh|karkade|chile-oil|crispy-onions|vanilla-roasted|middle-eastern-waldorf|limeade-egypt|smoked-dukkah|how-to-make-dill|grilled-swordfish|macaroni-bechamel|lamb-meatballs-with-ricotta|baklava-napoleon|pãozinho|paozinho/i;

const JUNK_RE =
  /italy|australia|bruschetta|cheesecake|peanut-butter-cookies|jalapeno|slushies|chia-pudding|avocado-toast|sweet-potato-mash|tanghulu|scotch-broth|broccoli-leek|cauliflower-cheese|mushroom-soup-soup|chinese-chicken|pasta-and-tofu|chipotle|beef-and-paprika|beef-and-vegetable|gone-all-day|basque|bacon-wrapped|tandoori|tempura|tacos|thai-mango|egypt-mina|soup-soup|sitemap|blueberry|no-flour|no-knead|xiaolongbao|tikka-masala|jerk-chicken|pavlova|ratatouille-france|pho-vietnam|edamame|cajun|cuban|mexican|brazilian|scandinavian|greek-yogurt|german-|spanish-|italian-|caribbean-|armenian|thanksgiving|lobster-broth|salmon-chowder|honey-glazed-turkey|cinnamon-apple|mediterranean-herb|mediterranean-farro|new-hampshire|masala-chai-in|easy-chickpea-curry-india|cr-me-br|creme-br|bbq-ribs-united|baklava-greece|paella-valenciana|poke-bowl|thai-|indian-spiced|tofu-skewers|beef-and-broccoli|white-bean-and-tomato-salad|spiced-beef-chili|basic-chicken-broth|oyster-halibut|potato-and-garbanzo|two-cheese|blue-cheese|black-bean-soup-with-curry|chilled-tomato|escarole|pumpkin-soup-soup|miso-soup|melon-soup|peas-in-the-pod|brunswick|northwest-cream|sunchoke|tuscan|quadretti|black-lentil|chicken-ragout|italian-minestrone|clam-chowder|shrimp-and-spinach|lamb-and-fennel|bag-o-spices|asian-pork|four-potato|pumpkin-and-apple|hearty-quick|coastal-oyster|spaghetti-soup|garlic-soup|potato-pumpkin|red-wine-broth|crab-cioppino|beef-broth-and-tomatoes|lamb-and-barley|potato-soup-with-watercress|chinese-pork|fresh-cantaloupe|curried-chicken|linguine-with-beef|oniony-beef|tomato-and-hearty|corn-and-chicken|artichoke-hearts|cabbage-and-tomato|chicken-stew-with-garlic|german-frankfurter|chilled-cucumber|shrimp-and-butternut|creamy-turkey|cherry-tomato|potato-bean|chicken-chili|italian-bean|spanish-mussel|spinach-and-dill|cauliflower-and-mushroom|fennel-tomato|cucumber-soup|chilled-shrimp|tomato-bread|lentil-and-beer|split-pea|borscht|lemon-garlic-baked-cod|white-bean-and-vegetable|curry-india|roasted-vegetable-gazpacho|carrot-and-apricot|roasted-corn/i;

const soft404Map = new Map(SOFT404_PATH_REDIRECTS);
const hard404Set = new Set(SOFT404_HARD_NOT_FOUND);

/** Explicit African near-dup recipe losers → winners (GSC duplicate canonical). */
const NEW_RECIPE_ALIASES = [
  ["bunny-chow-durban-original", "bunny-chow"],
  ["doro-wat-et", "doro-wat-ethiopia"],
  ["egusi-soup-ng", "egusi-soup-nigeria"],
  ["obe-ata-nigerian-red-stew-nigeria", "obe-ata-nigeria"],
  ["chipsi-mayai-tanzania", "chipsi-mayai-tanzanian-omelette"],
  ["urojo-zanzibar-mix-tanzania-zanzibar", "urojo-zanzibar-mix-tanzania"],
  ["mkate-mayai-tanzania", "mkate-wa-mayai-tanzania"],
  ["pweza-wa-nazi-octopus-in-coconut-zanzibar", "pweza-wa-nazi-tanzania"],
  ["injera-ethiopia", "injera"],
  ["shiro-et", "shiro-wat-ethiopia"],
  ["shiro-wat-ethiopia", "shiro"],
  ["fufu-gh", "fufu-ghana"],
  ["ugali-ke", "ugali"],
  ["sukuma-wiki-kenyan-greens", "sukuma-wiki-kenya"],
  ["sukuma-wiki-kenyan-kenya", "sukuma-wiki-kenya"],
  ["ugali-with-sukuma-wiki", "sukuma-wiki-kenya"],
  ["malva-pudding-za", "malva-pudding"],
  ["abacha-with-ugba-ng", "abacha-ugba-ng"],
  ["abacha-african-salad-ng", "abacha-african-salad-nigeria"],
  ["ofada-rice-with-ayamase-sauce-ng", "ofada-rice-ng"],
  ["banga-soup-niger-delta-ng", "banga-soup-ng"],
  ["chin-chin-ng", "chin-chin-nigeria"],
  ["fakoye-malien-mali", "fakoye-mali"],
  ["kitfo-gurage-ethiopian", "kitfo-ethiopia"],
  ["groundnut-stew-maafe-ml", "maafe-mali"],
  ["nkatenkwan-peanut-soup-gh", "nkatenkwan-ghana"],
  ["kenkey-fermented-corn-dumpling-gh", "kenkey-ghana"],
  ["ifisashi-zambian-zambia", "ifisashi-zambia"],
  ["isombe-rya-burundi-burundi", "isombe-burundi"],
  ["molokhia-egyptian-egypt", "molokhia"],
  ["chebakia-algerienne", "chebakia"],
  ["rechta-alg-rienne-algeria", "rechta-algeria"],
  ["algerian-couscous-royale-algeria", "couscous-algeria"],
  ["poulet-nyembwe-gabon", "nyembwe-chicken-gabon"],
  ["poulet-au-nyembwe-gabon-gabon", "nyembwe-chicken-gabon"],
  ["pepper-soup-catfish-nigerian", "pepper-soup-catfish-nigeria"],
  ["yam-pottage-nigeria", "yam-porridge-asaro-nigeria"],
  ["ofada-rice-stew-nigeria", "ofada-stew-ayamase-green"],
  ["okra-soup-ng", "okra-soup-nigeria"],
  ["ogbono-soup-ng", "ogbono-soup-nigeria"],
  ["beghrir", "baghrir"],
  ["yassa-béninois-benin", "yassa-beninois-benin"],
  ["egyptian-basbousa", "basbousa"],
  ["koshari-lentil-sauce-egypt", "koshari"],
  ["thieboudienne-mauritania", "thieboudienne"],
  ["lakh-senegal", "lakh"],
  ["kenyan-chapati", "chapati-kenya"],
  ["sweet-street-chapati-kenya", "chapati-kenya"],
  ["attieke-grilled-chicken", "attieke-ci"],
  ["moroccan-spiced-ground-beef-tagine", "beef-tagine-morocco"],
  ["akara-beans-fritters-west-africa", "akara"],
  ["bofrot-puff-puff-ghana", "puff-puff-african-doughnuts"],
  ["banku-okro-stew-ghana", "banku-and-okro-stew-ghana"],
  ["cassava-fufu-central-africa", "fufu"],
  ["brik-tunisien-fried-pastry", "brik-tunisia"],
  ["brik-tunisien-tunisia", "brik-tunisia"],
];

const UA =
  "Mozilla/5.0 (compatible; LadhaQuestSEO/1.0; +https://www.ladhaquest.com/)";

function pathOf(url) {
  try {
    return new URL(url.trim()).pathname.replace(/\/$/, "") || "/";
  } catch {
    return null;
  }
}

function kindOf(pathname) {
  if (pathname.startsWith("/recipe/")) return "recipe";
  if (pathname.startsWith("/dish/")) return "dish";
  if (pathname.startsWith("/story/")) return "story";
  if (pathname.startsWith("/country/")) return "country";
  return "other";
}

function slugOf(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  return parts[1] || "";
}

async function headProbe(url) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: controller.signal,
      headers: { "user-agent": UA, accept: "text/html,*/*" },
    });
    const loc = res.headers.get("location") || "";
    return {
      status: res.status,
      location: loc.replace(site, "").replace(/\/$/, "") || loc,
    };
  } catch (e) {
    return { status: 0, location: "", error: String(e?.message || e) };
  } finally {
    clearTimeout(t);
  }
}

async function mapPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    })
  );
  return out;
}

const raw = readFileSync(listPath, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean);
const paths = [...new Set(raw.map(pathOf).filter(Boolean))];

const categories = {
  alreadySoft404: [],
  alreadyHard404: [],
  alreadyRecipeAlias: [],
  africanRecipeDupes: [],
  africanShells: [],
  africanStories: [],
  egyptMina: [],
  soupSoup: [],
  nonAfricanCountry: [],
  junk: [],
  other: [],
};

const suggestedSoft404 = new Map();
const suggestedHard404 = new Set();
const suggestedAliases = new Map(NEW_RECIPE_ALIASES);

for (const [loser, winner] of NEW_RECIPE_ALIASES) {
  suggestedAliases.set(loser, winner);
}

for (const p of paths) {
  const kind = kindOf(p);
  const slug = slugOf(p);
  const folded = asciiFoldSlug(slug);
  const existingAlias = recipeAliasRedirectTarget(slug) || recipeAliasRedirectTarget(folded);
  const soft = soft404Map.get(p);
  const hard = hard404Set.has(p);

  if (hard) {
    categories.alreadyHard404.push(p);
    continue;
  }
  if (soft) {
    categories.alreadySoft404.push(p);
    continue;
  }
  if (kind === "recipe" && existingAlias) {
    categories.alreadyRecipeAlias.push(p);
    // still ensure dish/story shells hop to winner
    suggestedSoft404.set(`/dish/${slug}`, `/recipe/${existingAlias}`);
    suggestedSoft404.set(`/story/${slug}`, `/recipe/${existingAlias}`);
    continue;
  }

  if (kind === "country") {
    if (!INDEXABLE_AFRICAN_COUNTRY_SLUGS.has(slug)) {
      categories.nonAfricanCountry.push(p);
      // live already 301s to /countries — no hard404 needed if redirect works
    } else {
      categories.other.push(p);
    }
    continue;
  }

  if (/egypt-mina/i.test(slug)) {
    categories.egyptMina.push(p);
    const base = slug.replace(/-egypt-mina$/i, "");
    const aliasWin =
      recipeAliasRedirectTarget(slug) ||
      suggestedAliases.get(slug) ||
      (base ? recipeAliasRedirectTarget(base) : null);
    if (aliasWin) {
      suggestedSoft404.set(p, `/recipe/${aliasWin}`);
      if (kind === "recipe") suggestedAliases.set(slug, aliasWin);
    } else if (kind === "recipe") {
      // orphan egypt-mina recipe → Egypt hub
      suggestedSoft404.set(p, "/country/egypt");
    } else {
      suggestedSoft404.set(p, "/country/egypt");
    }
    continue;
  }

  if (/soup-soup$/i.test(slug) || JUNK_RE.test(slug) || JUNK_RE.test(p)) {
    if (AFRICAN_HINT.test(slug) && !/soup-soup$/i.test(slug) && !/egypt-mina/i.test(slug)) {
      // african-looking but junk regex false positive — fall through
    } else {
      categories.junk.push(p);
      if (/soup-soup$/i.test(slug) || !AFRICAN_HINT.test(slug)) {
        suggestedHard404.add(p);
      }
      continue;
    }
  }

  if (AFRICAN_HINT.test(slug) || AFRICAN_HINT.test(p)) {
    const alias =
      suggestedAliases.get(slug) ||
      suggestedAliases.get(folded) ||
      existingAlias;
    if (kind === "recipe") {
      categories.africanRecipeDupes.push(p);
      if (alias && alias !== slug && alias !== folded) {
        suggestedAliases.set(slug, alias);
        suggestedSoft404.set(`/dish/${slug}`, `/recipe/${alias}`);
        suggestedSoft404.set(`/story/${slug}`, `/recipe/${alias}`);
      }
    } else if (kind === "dish") {
      categories.africanShells.push(p);
      const win = alias || slug;
      // Prefer recipe winner path; live dish→recipe map may already handle exact slug
      suggestedSoft404.set(p, `/recipe/${win}`);
    } else if (kind === "story") {
      categories.africanStories.push(p);
      const win = alias || slug;
      suggestedSoft404.set(p, `/recipe/${win}`);
    } else {
      categories.other.push(p);
    }
    continue;
  }

  // Remaining non-African content
  categories.junk.push(p);
  suggestedHard404.add(p);
}

// Drop soft404 that would no-op or conflict with hard404
for (const p of suggestedHard404) suggestedSoft404.delete(p);
for (const [from, to] of [...suggestedSoft404.entries()]) {
  if (from === to || soft404Map.has(from) || hard404Set.has(from)) {
    suggestedSoft404.delete(from);
  }
}
for (const [loser, winner] of [...suggestedAliases.entries()]) {
  if (loser === winner || recipeAliasRedirectTarget(loser)) {
    suggestedAliases.delete(loser);
  }
}

let probes = [];
if (doProbe) {
  const probePaths = [
    ...categories.africanRecipeDupes,
    ...categories.africanShells.slice(0, 80),
    ...[...suggestedAliases.keys()].map((s) => `/recipe/${s}`),
    ...[...suggestedAliases.values()].map((s) => `/recipe/${s}`),
  ];
  const uniq = [...new Set(probePaths)];
  console.log(`Probing ${uniq.length} paths...`);
  probes = await mapPool(uniq, 8, async (p) => {
    const r = await headProbe(`${site}${p}`);
    return { path: p, ...r };
  });
}

const report = {
  totals: {
    input: paths.length,
    alreadySoft404: categories.alreadySoft404.length,
    alreadyHard404: categories.alreadyHard404.length,
    alreadyRecipeAlias: categories.alreadyRecipeAlias.length,
    africanRecipeDupes: categories.africanRecipeDupes.length,
    africanShells: categories.africanShells.length,
    africanStories: categories.africanStories.length,
    egyptMina: categories.egyptMina.length,
    nonAfricanCountry: categories.nonAfricanCountry.length,
    junk: categories.junk.length,
    suggestedSoft404: suggestedSoft404.size,
    suggestedAliases: suggestedAliases.size,
    suggestedHard404: suggestedHard404.size,
  },
  categories,
  suggestedSoft404: [...suggestedSoft404.entries()],
  suggestedAliases: [...suggestedAliases.entries()],
  suggestedHard404: [...suggestedHard404].sort(),
  probes,
};

writeFileSync(
  resolve(outDir, "gsc-duplicate-canonical-report.json"),
  JSON.stringify(report, null, 2)
);
writeFileSync(
  resolve(outDir, "gsc-dup-suggested-soft404.json"),
  JSON.stringify([...suggestedSoft404.entries()], null, 2)
);
writeFileSync(
  resolve(outDir, "gsc-dup-suggested-aliases.json"),
  JSON.stringify([...suggestedAliases.entries()], null, 2)
);
writeFileSync(
  resolve(outDir, "gsc-dup-suggested-hard404.json"),
  JSON.stringify([...suggestedHard404].sort(), null, 2)
);

console.log(JSON.stringify(report.totals, null, 2));
if (doProbe) {
  const byStatus = {};
  for (const p of probes) {
    byStatus[p.status] = (byStatus[p.status] || 0) + 1;
  }
  console.log("probe statuses", byStatus);
  const winnersNeeded = [];
  for (const [loser, winner] of suggestedAliases) {
    const w = probes.find((x) => x.path === `/recipe/${winner}`);
    winnersNeeded.push({
      loser,
      winner,
      winnerStatus: w?.status,
      winnerLoc: w?.location,
    });
  }
  writeFileSync(
    resolve(outDir, "gsc-dup-alias-winner-probe.json"),
    JSON.stringify(winnersNeeded, null, 2)
  );
}
