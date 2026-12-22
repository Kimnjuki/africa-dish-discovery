/**
 * Submit Bing Webmaster priority URLs to IndexNow (delta, not full sitemap).
 *
 * Use after SEO title/redirect/shell fixes so Bing re-crawls winners quickly:
 *   node scripts/indexnow-priority.mjs
 *   node scripts/indexnow-priority.mjs --dry
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, "..", "public");
const site = "https://www.ladhaquest.com";
const host = "www.ladhaquest.com";
const endpoint = "https://api.indexnow.org/indexnow";
const dry = process.argv.includes("--dry");

/**
 * Canonical winners for fast re-crawl after CTR/redirect fixes.
 * Includes Dec 14 GSC "Page with redirect" pending destinations (slash/http/dish
 * aliases themselves stay non-indexed; we only submit the 200 winners).
 */
const PRIORITY_PATHS = [
  // Bing AI cited + GSC Generative AI winners (Dec 2026)
  "/recipe/chakery-senegal",
  "/recipe/katapa-zambia",
  "/recipe/fufu-drc",
  "/recipe/mielie-bread-south-africa",
  "/recipe/braai-south-africa",
  "/recipe/bananes-au-four-gabon",
  "/recipe/hoenderpastei-south-africa",
  "/recipe/prego-no-pao-mozambique",
  "/recipe/boulou",
  "/recipe/ziri-zouna",
  "/recipe/to-burkina-faso",
  "/recipe/dombolo-steamed-south-africa",
  "/recipe/mahamri-kenya",
  "/recipe/ugali-kenya",
  "/recipe/kenyan-chai",
  "/recipe/baasto-somalia",
  "/recipe/sukuma-wiki-kenyan-collards",
  "/recipe/ademe-soup-togo",
  "/recipe/poulet-bicyclette-burkina-faso",
  "/recipe/ranonpango-madagascar",
  "/recipe/chakchouka-algeria",
  "/recipe/eba-nigeria",
  "/recipe/sfinz",
  "/recipe/fah-fah-djibouti",
  "/recipe/kalembula-zambia",
  "/recipe/gateau-piment-mauritius",
  "/recipe/fouti-guinea",
  "/recipe/sopa-de-pescado-bata-equatorial-guinea",
  "/recipe/mullah-roab-sudan",
  "/recipe/areesh-cheese-with-nigella",
  "/senegalese-recipes",
  "/south-african-recipes",
  "/nigerian-recipes",
  "/kenyan-recipes",
  "/zambian-recipes",
  "/ethiopian-recipes",
  "/ghanaian-recipes",
  "/african-ingredients",
  "/east-african-recipes",
  "/central-african-recipes",
  "/sahel-recipes",
  "/north-african-recipes",
  "/cameroonian-recipes",
  "/congolese-recipes",
  "/african-breakfast-recipes",
  "/african-street-food",
  "/african-drinks",
  "/african-diaspora-recipes",
  "/african-recipes-uk",
  "/african-recipes-canada",
  "/african-recipes-australia",
  "/guides/ugali-vs-fufu",
  "/guides/jollof-by-country",
  "/guides/injera-vs-canjeero-vs-lahoh",
  "/country/nigeria",
  "/recipe/tchep-bou-dien",
  "/recipe/paida-zimbabwe",
  "/recipe/inyama-yenkhukhu-eswatini",
  "/recipe/pepe-soup-nigeria",
  "/recipe/kat-kat-banane-seychelles",
  "/recipe/mataba-comoros",
  "/recipe/futali-malawi",
  "/recipe/vindaye-poisson-mauritius",
  "/recipe/ugali-kenya",
  "/recipe/egyptian-tarb",
  "/recipe/kwanga-drc",
  "/recipe/injera",
  "/recipe/tente-zambia",
  "/recipe/aseeda-sudan",
  "/recipe/banku-okro-stew-ghana",
  "/recipe/muboora-zimbabwe",
  "/recipe/thiebou-yapp-senegal",
  "/recipe/lumanda-zambia",
  "/recipe/mosutlhane-botswana",
  "/recipe/mahamri-kenya",
  "/recipe/jollof-rice-liberian",
  "/recipe/ablo-togo",
  "/recipe/briani-mauricien-mauritius",
  "/recipe/pepesup-equatorial-guinea",
  "/recipe/moul-south-sudan",
  "/recipe/fufu-ghana",
  "/recipe/zambezi-bream-namibia",
  "/recipe/fakoye-mali",
  "/recipe/impwa-zambia",
  "/recipe/mbesses",
  "/recipe/burukutu-nigeria",
  "/recipe/dukkah-flatbread",
  "/recipe/koshari",
  "/recipe/baladi-bread",
  "/recipe/black-tahina",
  "/robots.txt",
  "/llms.txt",
  "/sitemap.xml",
  "/sitemap-recipes.xml",
  "/sitemap-countries.xml",
];

function findKey() {
  const match = readdirSync(publicDir).find((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
  if (!match) throw new Error("No IndexNow key file in public/");
  const key = match.slice(0, -4);
  const body = readFileSync(resolve(publicDir, match), "utf8").trim();
  if (body !== key) throw new Error(`Key file body mismatch for ${match}`);
  return key;
}

async function assertKeyIsLive(key) {
  const keyUrl = `${site}/${key}.txt`;
  const res = await fetch(keyUrl, { redirect: "follow" });
  const body = (await res.text()).trim();
  if (!res.ok || body !== key) {
    throw new Error(`IndexNow key not live at ${keyUrl} (HTTP ${res.status})`);
  }
  return keyUrl;
}

const key = findKey();
const urlList = PRIORITY_PATHS.map((p) => `${site}${p}`);
console.log(`Priority IndexNow: ${urlList.length} URLs${dry ? " (dry)" : ""}`);

if (dry) {
  for (const u of urlList) console.log(" ", u);
  process.exit(0);
}

const keyLocation = await assertKeyIsLive(key);
const res = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
});
const text = await res.text();
if (res.status !== 200 && res.status !== 202) {
  throw new Error(`IndexNow rejected (${res.status}): ${text || res.statusText}`);
}
console.log(`Accepted ${urlList.length} URLs (HTTP ${res.status})`);
