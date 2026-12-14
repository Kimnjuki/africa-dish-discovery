/**
 * Submit GSC "Missing field name" recipe URLs (canonical winners) to IndexNow
 * so engines re-crawl after HowToStep/Recipe name hardening.
 *
 *   node scripts/indexnow-gsc-missing-name.mjs
 *   node scripts/indexnow-gsc-missing-name.mjs --dry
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

/** Sample of GSC Missing field "name" URLs → normalize to /recipe/* winners. */
const SOURCES = [
  "/recipe/lben-morocco",
  "/recipe/egusi-soup-ghana-ghana",
  "/recipe/zaalouk-morocco",
  "/recipe/mahamri-kenya",
  "/recipe/thobwa-malawi",
  "/recipe/kelewele-spicy-plantains",
  "/recipe/bakoula-morocco",
  "/recipe/tchep-bou-dien",
  "/recipe/ayib-ethiopia",
  "/recipe/chapati-with-kidney-bean-stew",
  "/recipe/paida-zimbabwe",
  "/recipe/inyama-yenkhukhu-eswatini",
  "/recipe/emahewu-emaswati-eswatini",
  "/recipe/kat-kat-banane-seychelles",
  "/recipe/gbegiri-soup-benin",
  "/recipe/mataba-comoros",
  "/recipe/futali-malawi",
  "/recipe/bourgeois-grille-seychelles",
  "/recipe/feseekh-egypt",
  "/recipe/vindaye-poisson-mauritius",
  "/recipe/grilled-tilapia-ghana-ghana",
  "/recipe/ugali-kenya",
  "/recipe/likhobe-lesotho",
  "/recipe/likahare-lesotho",
  "/recipe/chiponde-malawi",
  "/recipe/mosutlhane-botswana",
  "/recipe/simsim-balls-uganda",
  "/recipe/fruta-pao-assada-sao-tome-and-principe",
  "/recipe/lahoh-djiboutien-djibouti",
  "/recipe/nhopi-zimbabwe",
  "/recipe/bonbon-coco-madagascar",
  "/recipe/luwombo-steamed-uganda",
  "/recipe/seswaa-botswana",
  "/recipe/feuilles-de-manioc-gabon-gabon",
  "/recipe/kapenta-ne-sadza-zimbabwe",
  "/recipe/pilau-tanzania",
  "/recipe/peanut-butter-candy-nigeria",
  "/recipe/rougaille-mauritius",
  "/recipe/mkhuto-malawi",
  "/recipe/dundu-da-yaji-niger",
  "/recipe/aprapransa-ghana",
  "/recipe/bofrot-ghana",
  "/recipe/zumita-libya",
  "/recipe/odika-sauce-gabon",
  "/recipe/hamli-eritrea",
  "/recipe/zaatar-cured-salmon",
  "/recipe/kachumbari-yaku-malawi-malawi",
  "/recipe/abala-nigeria",
  "/recipe/ful-bil-tamatem",
  "/recipe/cabidela-de-galinha-angola",
  "/recipe/koshari",
  "/recipe/injera",
  "/recipe/classic-beef-hawawshi",
  "/recipe/katapa-zambia",
  "/recipe/ngoana-lesotho",
  "/dish/bofrot-ghana",
  "/dish/matoke-uganda",
  "/dish/dholl-puri-mauritius",
  "/dish/katogo-uganda",
  "/dish/groundnut-soup-sierra-leone-sierra-leone",
];

function findKey() {
  const match = readdirSync(publicDir).find((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
  if (!match) throw new Error("No IndexNow key file in public/");
  const key = match.slice(0, -4);
  const body = readFileSync(resolve(publicDir, match), "utf8").trim();
  if (body !== key) throw new Error(`Key file mismatch for ${match}`);
  return key;
}

function toWinner(path) {
  let p = path.replace(/\/+$/, "") || "/";
  if (p.startsWith("/dish/")) p = `/recipe/${p.slice("/dish/".length)}`;
  return `${site}${p}`;
}

const urls = [...new Set(SOURCES.map(toWinner))];
console.log(`IndexNow missing-name: ${urls.length} URLs`);
if (dry) {
  for (const u of urls.slice(0, 10)) console.log(" ", u);
  process.exit(0);
}

const key = findKey();
const keyLocation = `${site}/${key}.txt`;
const live = await fetch(keyLocation);
if (!live.ok || (await live.text()).trim() !== key) {
  throw new Error(`IndexNow key not live at ${keyLocation}`);
}

const res = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation, urlList: urls }),
});
const text = await res.text();
if (res.status !== 200 && res.status !== 202) {
  throw new Error(`IndexNow rejected (${res.status}): ${text || res.statusText}`);
}
console.log(`Submitted ${urls.length} URLs → HTTP ${res.status}`);
