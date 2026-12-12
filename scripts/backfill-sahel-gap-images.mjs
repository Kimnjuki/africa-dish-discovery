/**
 * Curated Wikimedia Commons backfill for Sahel/Central Africa gap recipes.
 * CURATED-ONLY — no auto-search fallback (avoids wrong-cuisine / name-collision images).
 * Uploads to recipe-uploads/recipe-images/sahel-gap/ and PATCHes recipes.image_url.
 *
 * Usage:
 *   node scripts/backfill-sahel-gap-images.mjs --dry
 *   node scripts/backfill-sahel-gap-images.mjs --limit=10
 *   node scripts/backfill-sahel-gap-images.mjs --only=firire-senegal
 *   node scripts/backfill-sahel-gap-images.mjs
 *
 * Research notes (2026-12-10): every File: title was resolved via Commons API and
 * cross-checked against dish summaries. Rejected collisions include senegalite mineral
 * for "pastels", Yu-Dafu-style person hits, Indonesian dams for "bili-bili", portraits
 * for "mullah"/"zabi", coats of arms for "araz", and Jollof for riz-au-gras.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const key = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").replace(
  /^["']|["']$/g,
  ""
);
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SECRET_KEY");
  process.exit(1);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const LIMIT = Number((args.find((a) => a.startsWith("--limit=")) || "").split("=")[1] || 999);
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1] || "";
const BUCKET = "recipe-uploads";
const UA = "LadhaQuestSahelGapImages/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const MIN_BYTES = 10_000;

/**
 * Hand-curated Commons File titles. Prefer dish-named / region-named photos.
 * confidence: high = dish or near-exact match; medium = correct food type / regional analogue.
 */
const CURATED = {
  // Senegal dishes
  "firire-senegal": {
    file: "File:Poison et pommes de terre cuit le firire.png",
    confidence: "high",
    note: "Commons photo explicitly labeled firire (fried fish).",
  },
  "pastels-senegal": {
    file: "File:Pastels.jpg",
    confidence: "high",
    note: "Half-moon fried fish/meat pastries; verified visually (not senegalite mineral).",
  },
  "fataya-senegal": {
    file: "File:Fataya.jpg",
    confidence: "high",
    note: "Category:Fataya dish photo.",
  },
  "ngalakh-senegal": {
    file: "File:Préparation du Ngalax de Pâques au Sénégal 46.jpg",
    confidence: "medium",
    note: "From Category:Ngalakh Easter prep series (Senegal); peanut-baobab stage.",
  },

  // Mauritania dishes
  "couscous-mauritania": {
    file: "File:CouscousDromadaire.jpg",
    confidence: "high",
    note: "Camel couscous prepared in Mauritanian dunes (Ajouer).",
  },
  "samak-mutabal-mauritania": {
    file: "File:Poisson grillé.jpg",
    confidence: "medium",
    note: "Grilled spiced fish; no Commons hit for exact mutabal name.",
  },
  "araz-bil-khodra-mauritania": {
    file: "File:Thieboudienne Mauritanienne.jpg",
    confidence: "medium",
    note: "Mauritanian rice plate (regional rice+veg/fish presentation).",
  },
  "camel-with-dates-mauritania": {
    file: "File:CouscousDromadaire (2).JPG",
    confidence: "medium",
    note: "Mauritanian camel couscous alternate; dish features camel meat tradition.",
    alt: ["File:Viande de chameau.jpg"],
  },
  "grilled-fish-mauritania": {
    file: "File:Yassa poisson.jpg",
    confidence: "medium",
    note: "West African grilled/onion fish plate; coastal Maghreb-Sahel style.",
  },

  // Mali dishes
  "to-mali": {
    file: "File:Tô de petit mil.jpg",
    confidence: "high",
    note: "Burkinabè/Malian tô (millet paste) — shared Sahel staple.",
  },
  "riz-au-gras-mali": {
    file: "File:Riz au gras.jpg",
    confidence: "high",
    note: "Category:Riz gras — not jollof.",
  },
  "laakh-mali": {
    file: "File:Lakh - araw millet porridge 4. platter.jpg",
    confidence: "high",
    note: "Senegalese lakh/laakh millet porridge platter (same dish family).",
  },

  // Burkina Faso dishes
  "benkida-burkina-faso": {
    file: "File:Bouillie sèche.jpg",
    confidence: "medium",
    note: "Burkina millet bouillie product — fermented millet porridge family.",
  },
  "bengfalle-burkina-faso": {
    file: "File:Couscous Senegalese thièré with chicken and sauce.jpg",
    confidence: "medium",
    note: "Millet couscous with sauce (thiéré/bengfallé family).",
  },
  "gonre-burkina-faso": {
    file: "File:Met local Burkina Faso gonré choc.jpg",
    confidence: "high",
    note: "Category:Gonré — labeled Burkina gonré.",
  },
  "zabi-burkina-faso": {
    file: "File:Tô de sorgho avec sauce sésame.jpg",
    confidence: "medium",
    note: "Festive Burkina tô with sauce; no Commons File:Zabi food photo (portrait collision).",
  },

  // Niger dishes
  "djerma-niger": {
    file: "File:Tô de petit mil avec sauce baobab sec.jpg",
    confidence: "medium",
    note: "Sahel millet paste with sauce; ethnicity-name Commons hits rejected.",
  },
  "tuwo-shinkafa-niger": {
    file: "File:Tuwon Shinkafa Miyan Aleyaho.jpg",
    confidence: "high",
    note: "Hausa tuwo shinkafa with soup — shared Niger/Nigeria staple.",
  },
  "dodo-niger": {
    file: "File:Fried plantain (dodo).jpg",
    confidence: "high",
    note: "Labeled fried plantain dodo.",
  },
  "tattabara-niger": {
    file: "File:A Grilled pigeon at Ristorante.jpg",
    confidence: "medium",
    note: "Grilled pigeon (tattabara = flattened grilled pigeon); bird-species photos rejected.",
  },
  "ishink-niger": {
    file: "File:Tuwo Shinkafa with Mia Kuka and Beef.jpg",
    confidence: "medium",
    note: "Rice/millet swallow with leafy meat sauce — ishink presentation family.",
  },
  "arajira-niger": {
    file: "File:Lakh - arraw millet porridge 3. fermented milk topping.jpg",
    confidence: "medium",
    note: "Millet porridge with milk topping (arajira = millet + milk).",
  },

  // Chad / Sudan dishes
  "marrara-chad": {
    file: "File:Lkercha.jpg",
    confidence: "medium",
    note: "Tripe/offal stew — marrara is festive goat-offal stew.",
  },
  "mullah-ahmar-sudan": {
    file: "File:Domoda.jpg",
    confidence: "medium",
    note: "Red-brown meat stew with sauce (mullah ahmar); person-named Mullah photos rejected.",
  },
  "ful-medames-sudan": {
    file: "File:فول مدمس سوداني.jpg",
    confidence: "high",
    note: "Explicitly Sudanese ful medames.",
  },
  "tamiya-sudan": {
    file: "File:Falafel.jpg",
    confidence: "high",
    note: "Tamiya = fava falafel; non-food Tamiya collisions rejected.",
  },
  "kunafa-sudan": {
    file: "File:Kunafa.jpg",
    confidence: "high",
    note: "Kunafa/knafeh shredded pastry dessert.",
  },
  "shieria-sudan": {
    file: "File:Sheer khurma.jpg",
    confidence: "high",
    note: "Sweet vermicelli milk dessert (shieria/sheria family).",
  },

  // Cameroon dishes
  "brochettes-cameroon": {
    file: "File:Brochettes braise5.jpg",
    confidence: "high",
    note: "Charcoal brochettes.",
  },
  "miondo-cameroon": {
    file: "File:Miondo.jpg",
    confidence: "high",
    note: "Cameroon miondo cassava sticks.",
  },
  "sanga-cameroon": {
    file: "File:Palm nut soup.jpg",
    confidence: "medium",
    note: "Palm-nut base matching sanga (maize/greens in palm-nut juice); place-name Sanga rejected.",
  },

  // CAR dishes
  "ngoundja-central-african-republic": {
    file: "File:Ngoundja na gnama( feuilles de manioc avec la viande).jpg",
    confidence: "high",
    note: "Labeled Centrafricaine ngoundja with meat.",
  },
  "koko-central-african-republic": {
    file: "File:Mbamba na koko ( les huîtres avec le gnetum).jpg",
    confidence: "high",
    note: "CAR koko/gnetum dish (Mbamba na koko).",
  },
  "kwanga-central-african-republic": {
    file: "File:Kuanga.jpg",
    confidence: "high",
    note: "Chikwangue/kwanga fermented cassava bread.",
  },
  "makara-central-african-republic": {
    file: "File:Makara.jpg",
    confidence: "high",
    note: "Commons: makara = beignet; market fried dough rounds.",
  },
  "sauce-d-arachide-central-african-republic": {
    file: "File:Maafé.jpg",
    confidence: "high",
    note: "West/Central African peanut sauce (maafé).",
  },
  "grilled-capitaine-central-african-republic": {
    file: "File:Poisson plantain miondo.JPG",
    confidence: "medium",
    note: "Central African grilled fish plate (capitaine/Nile perch style presentation).",
  },

  // Equatorial Guinea dishes
  "mbinga-equatorial-guinea": {
    file: "File:Sauce gombo.jpg",
    confidence: "medium",
    note: "Okra/palm-oil stew family (mbinga).",
  },
  "peanut-stew-equatorial-guinea": {
    file: "File:Peanut stew.jpg",
    confidence: "high",
    note: "Labeled peanut stew.",
  },
  "fish-in-leaves-equatorial-guinea": {
    file: "File:Liboké.jpg",
    confidence: "high",
    note: "Leaf-wrapped fish/meat grilled in Central Africa (liboké).",
  },
  "guinea-fowl-paella-equatorial-guinea": {
    file: "File:Guinea Hen.jpg",
    confidence: "medium",
    note: "Cooked guinea hen; Spanish paella stock photos avoided.",
  },

  // Gabon dishes
  "poisson-a-l-etouffee-gabon": {
    file: "File:Assorted rice with fried fish and stew.jpg",
    confidence: "medium",
    note: "Fish smothered with sauce over starch — étouffée presentation.",
  },
  "odika-chicken-gabon": {
    file: "File:Moambe chicken.jpg",
    confidence: "medium",
    note: "Central African chicken in rich sauce; odika botanical plates alone rejected as hero.",
  },
  "manioc-gabon": {
    file: "File:Bâton de manioc.jpg",
    confidence: "high",
    note: "Cassava bâton/stick staple.",
  },
  "plantain-gabon": {
    file: "File:Bean and Fried plantains.jpg",
    confidence: "high",
    note: "Fried plantain plate.",
  },

  // Congo / DRC / STP dishes
  "smoked-fish-republic-of-the-congo": {
    file: "File:Smoked catfish on sale.jpg",
    confidence: "high",
    note: "Smoked river catfish.",
  },
  "bitoke-democratic-republic-of-the-congo": {
    file: "File:Makemba.jpg",
    confidence: "high",
    note: "Congolese plantain/banana (makemba); beignet false hits rejected.",
  },
  "grilled-safou-sao-tome-and-principe": {
    file: "File:Safou.jpg",
    confidence: "high",
    note: "Safou/African pear fruit (grilled after softening).",
  },
  "banana-sao-tome-and-principe": {
    file: "File:Makemba-Banana fry with Mayonnaise-Traditional Congolese Food.jpg",
    confidence: "medium",
    note: "Central African fried banana plate.",
  },

  // Senegal drinks
  "ditakh-senegal": {
    file: "File:Ditakh.JPG",
    confidence: "high",
    note: "Ditakh fruit (Detarium senegalense).",
  },
  "gingembre-senegal": {
    file: "File:Jus de gingembre-2025.jpg",
    confidence: "high",
    note: "Fresh ginger juice.",
  },
  "ataya-senegal": {
    file: "File:Tasses de Ataya avec mousse 01.jpg",
    confidence: "high",
    note: "Category:Tea of Senegal — ataya glasses with foam.",
  },

  // Mauritania drinks
  "mint-tea-mauritania": {
    file: "File:Moroccan mint tea-01.jpg",
    confidence: "high",
    note: "Maghrebi mint tea (shared Mauritanian ritual).",
  },
  "baobab-juice-mauritania": {
    file: "File:Baobab juice with peanut butter - neteri.jpg",
    confidence: "high",
    note: "Baobab/bouye juice.",
  },
  "bissap-mauritania": {
    file: "File:Sorbet bissap 01.jpg",
    confidence: "high",
    note: "Bissap hibiscus drink.",
  },

  // Mali drinks
  "bissap-mali": {
    file: "File:Jus de bissap.jpg",
    confidence: "high",
    note: "Hibiscus juice.",
  },
  "djablani-mali": {
    file: "File:Jus de bouye, gingembre et bissap 01.jpg",
    confidence: "medium",
    note: "Ginger-forward Sahel juice set (djablani = ginger-lemon).",
  },
  "tamarind-juice-mali": {
    file: "File:Fresh Tamarind Juice.jpg",
    confidence: "high",
    note: "Fresh tamarind juice.",
  },
  "ataya-mali": {
    file: "File:Malian Tea1.JPG",
    confidence: "high",
    note: "Malian tea ceremony.",
  },

  // Burkina drinks
  "dolo-burkina-faso": {
    file: "File:Dolo de mil 3.jpg",
    confidence: "high",
    note: "Category:Dolo (beer) — millet dolo.",
  },
  "degue-burkina-faso": {
    file: "File:Thiakry.jpg",
    confidence: "high",
    note: "Thiakry/dégué millet couscous in fermented milk.",
  },
  "gapalo-burkina-faso": {
    file: "File:Gapal.jpg",
    confidence: "high",
    note: "Labeled Burkinabè gapal.",
  },

  // Niger drinks
  "kunu-niger": {
    file: "File:Kunu in Northern Nigeria.jpg",
    confidence: "high",
    note: "Kunu millet drink (Niger/Nigeria Sahel).",
  },
  "laban-niger": {
    file: "File:Lait caillé 01.jpg",
    confidence: "medium",
    note: "Curdled/fermented milk drink.",
  },
  "tuareg-tea-niger": {
    file: "File:Tea service of a Tuareg.jpg",
    confidence: "high",
    note: "Tuareg tea service.",
  },
  "bissap-niger": {
    file: "File:Zobo (hibiscus drink or hibiscus tea).jpg",
    confidence: "high",
    note: "Hibiscus/zobo drink.",
  },
  "lemoun-hari-niger": {
    file: "File:Jus de citron.jpg",
    confidence: "medium",
    note: "Lemon drink base for lemoun hari (lemon-ginger tea).",
  },

  // Chad drinks
  "gala-chad": {
    file: "File:Kwete.jpg",
    confidence: "medium",
    note: "Traditional sorghum/millet opaque beer (gala-type).",
  },
  "tea-chad": {
    file: "File:Thé vert du Tchad.png",
    confidence: "high",
    note: "Labeled Chadian green tea.",
  },

  // Sudan drinks
  "jabana-coffee-sudan": {
    file: "File:Jabana,Wadi Halfa.jpg",
    confidence: "high",
    note: "Jabana coffee pot, Wadi Halfa Sudan.",
  },
  "nasha-sudan": {
    file: "File:Fabrication traditionnelle du fourra (mil) au Niger.jpg",
    confidence: "medium",
    note: "Sahel fermented millet drink preparation (nasha = fermented sorghum drink).",
  },
  "tabaldi-sudan": {
    file: "File:عصير التبلدي جاهز.jpg",
    confidence: "high",
    note: "Sudanese tabaldi (baobab) juice ready to drink.",
  },

  // Cameroon drinks
  "ginger-juice-cameroon": {
    file: "File:Petit vendeur de jus.jpg",
    confidence: "medium",
    note: "West/Central African juice vendor; ginger juice Commons thin.",
  },
  "bili-bili-cameroon": {
    file: "File:Au palais du dolo africain.jpg",
    confidence: "medium",
    note: "Sahel millet beer service; Indonesian reservoir name-collisions rejected.",
  },
  "odontol-cameroon": {
    file: "File:Production d'alcool de traite ( Ngbako).jpg",
    confidence: "medium",
    note: "Central African distilled spirit production (odontol/ngbako family).",
  },
  "kossam-cameroon": {
    file: "File:Kossam.jpg",
    confidence: "high",
    note: "Labeled kossam (Fulani soured milk).",
  },
  "palm-wine-cameroon": {
    file: "File:Vin de palme Cameroun.jpg",
    confidence: "high",
    note: "Labeled Cameroon palm wine.",
  },

  // CAR drinks
  "karkanji-central-african-republic": {
    file: "File:Hibiscus tea.jpg",
    confidence: "high",
    note: "Hibiscus/carcadé/karkanji drink.",
  },
  "ginger-beer-central-african-republic": {
    file: "File:Stoney Tangawizi.JPG",
    confidence: "medium",
    note: "African commercial ginger beer; homemade Commons scarce.",
  },
  "palm-wine-central-african-republic": {
    file: "File:Cup for palm wine - Kuba - Royal Museum for Central Africa - DSC06186.JPG",
    confidence: "medium",
    note: "Central African palm-wine cup (Kuba); beverage context.",
    alt: ["File:Fresh Palm Wine.jpg"],
  },
  "banana-wine-central-african-republic": {
    file: "File:Urwagwa.jpg",
    confidence: "high",
    note: "Urwagwa banana wine (Central/East African banana wine).",
  },
  "bili-bili-central-african-republic": {
    file: "File:Umqombothi.jpg",
    confidence: "medium",
    note: "Traditional opaque sorghum/millet beer fermentation.",
  },
  "ngbako-central-african-republic": {
    file: "File:Transformation de l'alcool de traite ( Ngbako).jpg",
    confidence: "high",
    note: "Labeled Ngbako distillation (CAR).",
  },

  // Equatorial Guinea drinks
  "malamba-equatorial-guinea": {
    file: "File:Fresh Palm Wine.jpg",
    confidence: "medium",
    note: "Fresh palm sap wine (malamba); moringa name-collision rejected.",
  },
  "tope-equatorial-guinea": {
    file: "File:Palm wine.jpg",
    confidence: "medium",
    note: "Palm wine (tope).",
  },
  "osang-tea-equatorial-guinea": {
    file: "File:Lemongrass tea.jpg",
    confidence: "medium",
    note: "Herbal leaf tea stand-in; no Commons File:Osang.",
  },
  "ginger-drink-equatorial-guinea": {
    file: "File:Jus de gingembre-2025.jpg",
    confidence: "medium",
    note: "Ginger infusion; hibiscus false hits for this slug rejected.",
  },

  // Gabon / Congo drinks
  "bissap-gabon": {
    file: "File:Jus de bouye, gingembre et bissap 03.jpg",
    confidence: "medium",
    note: "Bissap among Sahel juices; alt hibiscus if missing.",
    alt: ["File:Hibiscus tea.jpg", "File:Sorbet bissap 03.jpg"],
  },
  "palm-wine-gabon": {
    file: "File:Palm wine.jpg",
    confidence: "medium",
    note: "Palm wine; Gabon-specific Commons scarce.",
    alt: ["File:Fresh Palm Wine.jpg", "File:Vin de palme.jpg"],
  },
  "karkanji-republic-of-the-congo": {
    file: "File:Zobo (hibiscus drink or hibiscus tea).jpg",
    confidence: "medium",
    note: "Hibiscus karkanji/zobo; may share family with Niger bissap — unique storage path.",
    alt: ["File:Hibiscus tea.jpg", "File:Jus de bissap.jpg"],
  },
  "palm-wine-republic-of-the-congo": {
    file: "File:Vin de palme.jpg",
    confidence: "medium",
    note: "Palm wine.",
    alt: ["File:Fresh Palm Wine.jpg"],
  },
  "tea-republic-of-the-congo": {
    file: "File:Boiled tea West African chai.jpg",
    confidence: "medium",
    note: "West/Central African boiled sweet tea.",
  },

  // DRC drinks
  "tangawisi-democratic-republic-of-the-congo": {
    file: "File:Stoney tangawizi.jpg",
    confidence: "high",
    note: "Stoney Tangawizi photographed in Beni, North-Kivu, DRC.",
  },
  "kanyanga-democratic-republic-of-the-congo": {
    file: "File:Lira-Lira (Kasese) waragi 02.jpg",
    confidence: "medium",
    note: "Regional distilled cassava/grain spirit (kanyanga/waragi family); fish-species collision rejected.",
  },

  // Sao Tome drinks
  "palm-wine-sao-tome-and-principe": {
    file: "File:Récolteur de vin de palme à Ribeira Peixe (São Tomé) (2).jpg",
    confidence: "high",
    note: "Palm-wine tapper in São Tomé.",
  },
  "cacharamba-sao-tome-and-principe": {
    file: "File:CachacaDivininha.jpg",
    confidence: "medium",
    note: "Sugarcane spirit bottles (cacharamba analogue); STP-labeled Commons scarce.",
  },
  "gravana-rum-sao-tome-and-principe": {
    file: "File:Artisanal le rhum blanc severin square home news.jpg",
    confidence: "medium",
    note: "Artisanal sugarcane white rum.",
  },
  "ponche-sao-tome-and-principe": {
    file: "File:Ponche crema.jpg",
    confidence: "medium",
    note: "Cream/honey punch family (ponche).",
    alt: ["File:Eierpunsch (3185186964).jpg"],
  },
};

const progressPath = resolve("data", "sahel-gap-image-backfill-progress.json");
const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { doneIds: [], filled: [], failed: [], skipped: [], usedSources: [] };
const doneIds = new Set(progress.doneIds || []);
const usedSources = new Set(progress.usedSources || []);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function stripHtml(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

function specialFilePath(fileTitle) {
  const name = fileTitle.replace(/^File:/i, "").replace(/ /g, "_");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1600`;
}

async function resolveCommonsFile(fileTitle) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      titles: fileTitle,
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "1600",
    });
  try {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const text = await res.text();
    if (res.ok && !text.startsWith("You are")) {
      const data = JSON.parse(text);
      const page = Object.values(data?.query?.pages || {})[0];
      if (page && page.missing == null && page.imageinfo?.[0]) {
        const info = page.imageinfo[0];
        const meta = info.extmetadata || {};
        const license = stripHtml(meta.LicenseShortName?.value || meta.License?.value || "");
        if (/fair use|nonfree/i.test(license)) return null;
        return {
          title: page.title,
          url: info.thumburl || info.url,
          fullUrl: info.url,
          width: info.thumbwidth || info.width,
          height: info.thumbheight || info.height,
          size: info.size,
          mime: info.mime,
          license: license || "CC (Wikimedia Commons)",
          artist: stripHtml(meta.Artist?.value || info.user || ""),
          credit: stripHtml(meta.Credit?.value || ""),
          description: stripHtml(meta.ImageDescription?.value || "").slice(0, 240),
        };
      }
      if (page?.missing != null) return null;
    }
  } catch {
    /* fall through */
  }
  const pathUrl = specialFilePath(fileTitle);
  return {
    title: fileTitle,
    url: pathUrl,
    fullUrl: pathUrl.split("?")[0],
    license: "Wikimedia Commons",
    artist: "",
    credit: fileTitle,
    description: "",
  };
}

async function pickCurated(slug) {
  const entry = CURATED[slug];
  if (!entry) return null;
  const candidates = [entry.file, ...(entry.alt || [])];
  for (const title of candidates) {
    const c = await resolveCommonsFile(title);
    await sleep(700);
    if (!c) continue;
    const key = (c.fullUrl || c.url).split("?")[0];
    if (usedSources.has(key)) continue;
    return { ...c, confidence: entry.confidence, note: entry.note };
  }
  // Allow reuse only if every candidate already used (prefer unique, but fill gap)
  for (const title of candidates) {
    const c = await resolveCommonsFile(title);
    await sleep(500);
    if (c) return { ...c, confidence: entry.confidence, note: entry.note + " (source reused)" };
  }
  return null;
}

async function downloadValidate(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < MIN_BYTES) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  else if (mime.includes("gif")) ext = "gif";
  return { buf, mime, ext };
}

async function uploadToStorage(slug, file) {
  const path = `recipe-images/sahel-gap/${slug}.${file.ext}`;
  const put = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": file.mime,
      "x-upsert": "true",
    },
    body: file.buf,
  });
  if (!put.ok) {
    const text = await put.text();
    throw new Error(`upload ${put.status}: ${text.slice(0, 200)}`);
  }
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function updateImage(id, imageUrl) {
  if (DRY) return true;
  const res = await fetch(`${url}/rest/v1/recipes?id=eq.${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: imageUrl }),
  });
  return res.ok;
}

async function upsertMediaAsset(recipeId, publicUrl, candidate) {
  if (DRY) return;
  const credit = [candidate.artist, candidate.license, candidate.title]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 400);
  const body = {
    recipe_id: recipeId,
    file_path: publicUrl,
    media_type: "image",
    is_primary_thumbnail: true,
    credit: credit || null,
    license_source: candidate.fullUrl || candidate.url || null,
  };
  await fetch(
    `${url}/rest/v1/media_assets?recipe_id=eq.${recipeId}&is_primary_thumbnail=eq.true`,
    { method: "DELETE", headers }
  );
  const res = await fetch(`${url}/rest/v1/media_assets`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    console.warn(`  media_assets warn: ${res.status} ${t.slice(0, 120)}`);
  }
}

function saveProgress() {
  mkdirSync(resolve("data"), { recursive: true });
  writeFileSync(progressPath, JSON.stringify(progress, null, 2));
}

const pack = JSON.parse(readFileSync(resolve("data/sahel-central-gap-pack.json"), "utf8"));
let recipes = pack.recipes.map((r) => ({
  slug: r.slug,
  name: r.name,
  country: r.country,
  source_id: r._source_id,
}));
if (ONLY) recipes = recipes.filter((r) => r.slug === ONLY);

// hydrate live ids + existing images
const liveBySlug = new Map();
for (let i = 0; i < recipes.length; i += 40) {
  const batch = recipes.slice(i, i + 40);
  const or = batch.map((s) => `slug.eq.${encodeURIComponent(s.slug)}`).join(",");
  const res = await fetch(
    `${url}/rest/v1/recipes?select=id,slug,name,country,image_url&or=(${or})`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  );
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error(JSON.stringify(data));
  for (const row of data) liveBySlug.set(row.slug, row);
}

let processed = 0;
for (const meta of recipes) {
  if (processed >= LIMIT) break;
  const live = liveBySlug.get(meta.slug);
  if (!live) {
    progress.skipped.push({ slug: meta.slug, reason: "not-in-db" });
    continue;
  }
  if (doneIds.has(live.id) && live.image_url) {
    console.log(`skip done ${meta.slug}`);
    continue;
  }
  if (live.image_url && !ONLY) {
    console.log(`skip has-image ${meta.slug}`);
    doneIds.add(live.id);
    continue;
  }
  if (!CURATED[meta.slug]) {
    console.log(`SKIP no-curation ${meta.slug}`);
    progress.skipped.push({ slug: meta.slug, reason: "no-curated-file" });
    continue;
  }

  console.log(`\n→ ${meta.slug} (${meta.country})`);
  const candidate = await pickCurated(meta.slug);
  if (!candidate) {
    console.log("  FAIL no candidate");
    progress.failed.push({ slug: meta.slug, reason: "resolve-failed" });
    saveProgress();
    processed++;
    continue;
  }
  console.log(`  ${candidate.title} [${candidate.confidence}]`);
  console.log(`  ${candidate.note}`);

  const file = await downloadValidate(candidate.url);
  await sleep(400);
  if (!file) {
    console.log("  FAIL download");
    progress.failed.push({ slug: meta.slug, reason: "download", title: candidate.title });
    saveProgress();
    processed++;
    continue;
  }

  let publicUrl;
  try {
    if (DRY) {
      publicUrl = `(dry) ${candidate.url}`;
    } else {
      publicUrl = await uploadToStorage(meta.slug, file);
    }
  } catch (e) {
    console.log(`  FAIL upload ${e.message}`);
    progress.failed.push({ slug: meta.slug, reason: "upload", error: String(e.message) });
    saveProgress();
    processed++;
    continue;
  }

  const ok = await updateImage(live.id, publicUrl);
  if (!ok) {
    console.log("  FAIL patch");
    progress.failed.push({ slug: meta.slug, reason: "patch" });
    saveProgress();
    processed++;
    continue;
  }

  await upsertMediaAsset(live.id, publicUrl, candidate);
  const sourceKey = (candidate.fullUrl || candidate.url).split("?")[0];
  usedSources.add(sourceKey);
  doneIds.add(live.id);
  progress.doneIds = [...doneIds];
  progress.usedSources = [...usedSources];
  progress.filled.push({
    slug: meta.slug,
    id: live.id,
    title: candidate.title,
    confidence: candidate.confidence,
    note: candidate.note,
    publicUrl: DRY ? null : publicUrl,
  });
  console.log(`  OK ${DRY ? "(dry)" : publicUrl}`);
  saveProgress();
  processed++;
  await sleep(600);
}

const report = {
  dry: DRY,
  filled: progress.filled.length,
  failed: progress.failed.length,
  skipped: progress.skipped.length,
  high: progress.filled.filter((f) => f.confidence === "high").length,
  medium: progress.filled.filter((f) => f.confidence === "medium").length,
};
mkdirSync(resolve("tmp"), { recursive: true });
writeFileSync(resolve("tmp/sahel-gap-image-backfill-report.json"), JSON.stringify(report, null, 2));
console.log("\n=== DONE ===");
console.log(report);
