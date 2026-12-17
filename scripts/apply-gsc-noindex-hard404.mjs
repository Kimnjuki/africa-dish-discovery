/**
 * Hard-404 non-African / junk URLs from GSC Excluded-by-noindex list.
 * African shells are handled via soft404 + aliases.
 *   node scripts/apply-gsc-noindex-hard404.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_HARD_NOT_FOUND } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const list = readFileSync(resolve(root, "tmp/gsc-noindex-urls.txt"), "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean);

const AFRICAN =
  /algeria|angola|benin|botswana|burkina|burundi|cameroon|cape-verde|central-africa|chad|comoros|congo|drc|djibouti|egypt|eritrea|eswatini|ethiopia|gabon|gambia|ghana|guinea|ivory|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|niger|nigeria|rwanda|sao-tome|senegal|seychelles|sierra-leone|somalia|south-africa|south-sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe|zanzibar|injera|fufu|matoke|tagine|rfissa|amlou|chorba|kefta|chermoula|bocadillo|nyembwe|okpa|dolo|lotoko|muamba|yassa|garri|kapenta|motoho|lekhotloane|safou|malewa|ofe-oha|bissap|attieke|egusi|jollof|sadza|millet-beer|palm-wine|tzatziki-egypt|egypt-mina|rolex|injera-with-doro|chicken-preserved-lemon|vegetable-tagine|stuffed-sardines|nous-nous|fish-chermoula|ginger-beer-liberia|to-burkina|bol-renvers|arroz-com-feij|yassa-b/i;

const KEEP_NOINDEX =
  /\/contact|\/passport|\/download-my-data|recipe-index\?|\/recipes\?/i;

const existing = new Set(SOFT404_HARD_NOT_FOUND);
const hard = new Set();

for (const raw of list) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    continue;
  }
  if (u.protocol === "http:") u.protocol = "https:";
  const path = decodeURIComponent(u.pathname.replace(/\/$/, "") || "/");
  const full = path + (u.search || "");
  if (KEEP_NOINDEX.test(full) || KEEP_NOINDEX.test(path)) continue;
  if (AFRICAN.test(path) || AFRICAN.test(full)) continue;
  // Non-African dish/recipe/story → hard 404
  if (/^\/(dish|recipe|story)\//.test(path)) {
    hard.add(path);
  }
}

const softPath = resolve(root, "src/lib/soft404PathRedirects.mjs");
let src = readFileSync(softPath, "utf8");
const marker = "GSC Excluded-by-noindex Dec 17 — non-African junk";
if (src.includes(marker)) {
  console.log("hard404 already applied");
  process.exit(0);
}

const fresh = [...hard].filter((p) => !existing.has(p)).sort();
const hardArrStart = src.indexOf("export const SOFT404_HARD_NOT_FOUND");
const bracket = src.indexOf("[", hardArrStart);
const hardArrClose = src.indexOf("];", bracket);
const lines = fresh.map((p) => `  "${p}",`).join("\n");
src =
  src.slice(0, hardArrClose) +
  `  // ${marker}\n` +
  lines +
  "\n" +
  src.slice(hardArrClose);
writeFileSync(softPath, src);
console.log(`hard404 +${fresh.length}`);

const winners = [
  "https://www.ladhaquest.com/country/south-africa",
  "https://www.ladhaquest.com/recipe/kapenta-ne-sadza-zimbabwe",
  "https://www.ladhaquest.com/recipe/grilled-safou-sao-tome-and-principe",
  "https://www.ladhaquest.com/recipe/fufu-ghana",
  "https://www.ladhaquest.com/recipe/motoho-lesotho",
  "https://www.ladhaquest.com/recipe/lekhotloane-lesotho-dumplings",
  "https://www.ladhaquest.com/recipe/fufu-nigeria",
  "https://www.ladhaquest.com/recipe/injera-doro-wat",
  "https://www.ladhaquest.com/recipe/matoke-with-beef-stew",
  "https://www.ladhaquest.com/recipe/moroccan-bocadillo-sandwiches-morocco",
  "https://www.ladhaquest.com/recipe/okpa-nigeria",
  "https://www.ladhaquest.com/recipe/tagine",
  "https://www.ladhaquest.com/recipe/nyembwe-chicken-gabon",
  "https://www.ladhaquest.com/recipe/rfissa-marocaine-lentil",
  "https://www.ladhaquest.com/recipe/amlou-morocco",
  "https://www.ladhaquest.com/recipe/crispy-chickpeas",
  "https://www.ladhaquest.com/recipe/millet-beer-burkina-faso",
  "https://www.ladhaquest.com/recipe/liberian-ginger-beer",
  "https://www.ladhaquest.com/recipe/palm-wine-central-africa",
  "https://www.ladhaquest.com/recipe/muamba-galinha-angola",
  "https://www.ladhaquest.com/recipe/to-burkina-faso",
  "https://www.ladhaquest.com/recipe/tzatziki",
  "https://www.ladhaquest.com/recipe/garri-nigeria",
  "https://www.ladhaquest.com/recipe/ofe-oha-leaf-soup-nigeria",
  "https://www.ladhaquest.com/recipe/malewa-smoked-bamboo-uganda",
  "https://www.ladhaquest.com/recipe/bol-renverse-mauritius",
  "https://www.ladhaquest.com/recipe/yassa-poulet-senegal",
  "https://www.ladhaquest.com/recipe/arroz-com-feijao-de-oleo-de-palma-angola",
  "https://www.ladhaquest.com/recipe/injera",
  "https://www.ladhaquest.com/recipe/basbousa",
].join("\n") + "\n";
writeFileSync(resolve(root, "tmp/gsc-noindex-winners-indexnow.txt"), winners);
console.log("wrote winners indexnow list");
