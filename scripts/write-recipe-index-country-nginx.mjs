/**
 * Inject nginx map: /recipe-index?country=Name → /country/{slug} (or /countries).
 * Covers African display names + ISO/aliases so GSC country facets hard-301.
 *
 * node scripts/write-recipe-index-country-nginx.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  countryPath,
  toCountrySlug,
  COUNTRIES,
  INDEXABLE_AFRICAN_COUNTRY_SLUGS,
} from "../src/lib/countryCanonical.mjs";

const AFRICAN_NAMES = [
  "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cabo Verde",
  "Cameroon", "Cape Verde", "Central African Republic", "Chad", "Comoros", "Congo",
  "Côte d'Ivoire", "Cote d'Ivoire", "Ivory Coast", "Djibouti", "DR Congo",
  "Democratic Republic of the Congo", "Egypt", "Equatorial Guinea", "Eritrea",
  "Eswatini", "Swaziland", "Ethiopia", "Gabon", "Gambia", "The Gambia", "Ghana",
  "Guinea", "Guinea-Bissau", "Guinea Bissau", "Kenya", "Lesotho", "Liberia", "Libya",
  "Madagascar", "Malawi", "Mali", "Mauritania", "Mauritius", "Morocco", "Mozambique",
  "Namibia", "Niger", "Nigeria", "Republic of the Congo", "Rwanda",
  "Sao Tome and Principe", "São Tomé and Príncipe", "Senegal", "Seychelles",
  "Sierra Leone", "Somalia", "South Africa", "South Sudan", "Sudan", "Tanzania",
  "Togo", "Tunisia", "Uganda", "Western Sahara", "Zambia", "Zimbabwe",
];

/** ISO / short codes → full label (resolved via countryPath). */
const ISO_TO_NAME = {
  DZ: "Algeria", AO: "Angola", BJ: "Benin", BW: "Botswana", BF: "Burkina Faso",
  BI: "Burundi", CV: "Cape Verde", CM: "Cameroon", CF: "Central African Republic",
  TD: "Chad", KM: "Comoros", CG: "Republic of the Congo", CI: "Ivory Coast",
  DJ: "Djibouti", CD: "Democratic Republic of the Congo", EG: "Egypt",
  GQ: "Equatorial Guinea", ER: "Eritrea", SZ: "Eswatini", ET: "Ethiopia",
  GA: "Gabon", GM: "Gambia", GH: "Ghana", GN: "Guinea", GW: "Guinea-Bissau",
  KE: "Kenya", LS: "Lesotho", LR: "Liberia", LY: "Libya", MG: "Madagascar",
  MW: "Malawi", ML: "Mali", MR: "Mauritania", MU: "Mauritius", MA: "Morocco",
  MZ: "Mozambique", NA: "Namibia", NE: "Niger", NG: "Nigeria", RW: "Rwanda",
  ST: "Sao Tome and Principe", SN: "Senegal", SC: "Seychelles", SL: "Sierra Leone",
  SO: "Somalia", ZA: "South Africa", SS: "South Sudan", SD: "Sudan", TZ: "Tanzania",
  TG: "Togo", TN: "Tunisia", UG: "Uganda", ZM: "Zambia", ZW: "Zimbabwe",
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginxPath = resolve(root, "nginx.conf");
if (!existsSync(nginxPath)) {
  console.error("nginx.conf missing");
  process.exit(1);
}

/** @type {Map<string, string>} */
const destByLabel = new Map();

/**
 * nginx map exact keys are case-insensitive (hashed lowercased). Emitting both
 * "Algeria" and "algeria" → emerg: conflicting parameter "algeria".
 * One lowercase key is enough; lookup matches any casing of $arg_country.
 */
function addKey(key, dest) {
  const k = String(key || "").trim();
  if (!k) return;
  destByLabel.set(k.toLowerCase(), dest);
}

function addLabel(label) {
  const raw = String(label || "").trim();
  if (!raw) return;
  const dest = countryPath(raw); // /country/x or /countries
  addKey(raw, dest);
  addKey(raw.replace(/ /g, "+"), dest);
  addKey(raw.replace(/ /g, "%20"), dest);
  // Compact forms from GSC / SearchAction (SouthAfrica, BurkinaFaso, …)
  const compact = raw.replace(/[\s_\-]+/g, "");
  if (compact && compact.toLowerCase() !== raw.toLowerCase()) addKey(compact, dest);
  const slugish = toCountrySlug(raw);
  if (slugish) addKey(slugish, dest);
}

for (const name of AFRICAN_NAMES) addLabel(name);
for (const [iso, name] of Object.entries(ISO_TO_NAME)) {
  const dest = countryPath(name);
  addKey(iso, dest);
  addLabel(name);
}
for (const c of COUNTRIES) {
  addLabel(c.name);
  for (const a of c.aliases) addLabel(a);
}
// Ensure indexable African island hubs
for (const slug of INDEXABLE_AFRICAN_COUNTRY_SLUGS) {
  addLabel(slug);
  addLabel(toCountrySlug(slug));
}

const lines = [...destByLabel.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([from, to]) => `    "${from}"    "${to}";`)
  .join("\n");

const start = "# BEGIN_AUTO_RECIPE_INDEX_COUNTRY_REDIRECTS";
const end = "# END_AUTO_RECIPE_INDEX_COUNTRY_REDIRECTS";
const block = `${start}
# /recipe-index?country=Name (sole query) → /country/{slug} or /countries.
# Lets Google crawl (robots Allow) and follow a hard 301 instead of robots Disallow.
map $arg_country $lq_ri_country_dest {
    default "";
${lines}
}
map $args $lq_ri_country_only {
    default 0;
    "~*^country=[^&]+$" 1;
}
${end}`;

let conf = readFileSync(nginxPath, "utf8");
const i = conf.indexOf(start);
const j = conf.indexOf(end);
if (i >= 0 && j > i) {
  conf = conf.slice(0, i) + block + conf.slice(j + end.length);
} else {
  const anchor = "# END_AUTO_RECIPE_ALIAS_REDIRECTS";
  const k = conf.indexOf(anchor);
  if (k < 0) {
    console.error("Could not find recipe alias end marker");
    process.exit(1);
  }
  const insertAt = k + anchor.length;
  conf = conf.slice(0, insertAt) + "\n\n" + block + "\n" + conf.slice(insertAt);
}

writeFileSync(nginxPath, conf);
console.log(`Wrote ${destByLabel.size} recipe-index country redirect labels`);
console.log("sample burundi →", destByLabel.get("burundi"));
console.log("sample italy →", destByLabel.get("italy"));
