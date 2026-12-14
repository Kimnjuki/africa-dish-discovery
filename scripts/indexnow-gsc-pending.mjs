/**
 * Map GSC "Page with redirect" / pending alias URLs → canonical 200 winners,
 * verify live status, then submit winners to IndexNow.
 *
 *   node scripts/indexnow-gsc-pending.mjs
 *   node scripts/indexnow-gsc-pending.mjs --dry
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

/** Sources from GSC Dec 14 pending/failed redirect examples → intended winners. */
const PENDING_SOURCES = [
  "https://www.ladhaquest.com/country/nigeria/",
  "https://www.ladhaquest.com/dish/tchep-bou-dien-senegal",
  "https://www.ladhaquest.com/recipe/tchep-bou-dien/",
  "http://www.ladhaquest.com/recipe/paida-zimbabwe/",
  "https://www.ladhaquest.com/recipe/paida-zimbabwe/",
  "http://www.ladhaquest.com/recipe/inyama-yenkhukhu-eswatini/",
  "https://www.ladhaquest.com/recipe/inyama-yenkhukhu-eswatini/",
  "https://www.ladhaquest.com/recipe/pepe-soup-nigeria/",
  "http://www.ladhaquest.com/recipe/pepe-soup-nigeria/",
  "https://www.ladhaquest.com/dish/kat-kat-banane-seychelles",
  "http://www.ladhaquest.com/recipe/mataba-comoros/",
  "https://www.ladhaquest.com/recipe/mataba-comoros/",
  "https://www.ladhaquest.com/dish/futali-malawi",
  "https://www.ladhaquest.com/dish/vindaye-poisson-mauritius",
  "http://www.ladhaquest.com/recipe/ugali-kenya/",
];

/** Known dish-slug → recipe-slug one-hop winners (nginx dish map). */
const DISH_TO_RECIPE = new Map([
  ["/dish/tchep-bou-dien-senegal", "/recipe/tchep-bou-dien"],
  ["/dish/kat-kat-banane-seychelles", "/recipe/kat-kat-banane-seychelles"],
  ["/dish/futali-malawi", "/recipe/futali-malawi"],
  ["/dish/vindaye-poisson-mauritius", "/recipe/vindaye-poisson-mauritius"],
]);

function toCanonicalPath(raw) {
  const httpsUrl = raw
    .replace(/^http:\/\//i, "https://")
    .replace("://ladhaquest.com", "://www.ladhaquest.com");
  const u = new URL(httpsUrl);
  let path = u.pathname.replace(/\/+$/, "") || "/";
  if (DISH_TO_RECIPE.has(path)) path = DISH_TO_RECIPE.get(path);
  return path;
}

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

async function headOk(url) {
  const res = await fetch(url, { method: "HEAD", redirect: "manual" });
  if (res.status === 200) return true;
  // Some origins reject HEAD
  const g = await fetch(url, { method: "GET", redirect: "manual" });
  return g.status === 200;
}

const winners = [...new Set(PENDING_SOURCES.map(toCanonicalPath))];
const urlList = [];
for (const path of winners) {
  const url = `${site}${path}`;
  const ok = await headOk(url);
  console.log(`${ok ? "OK " : "BAD"} ${url}`);
  if (ok) urlList.push(url);
}

if (!urlList.length) {
  throw new Error("No live canonical winners to submit");
}

console.log(`IndexNow GSC pending winners: ${urlList.length}${dry ? " (dry)" : ""}`);
if (dry) {
  for (const u of urlList) console.log(" ", u);
  process.exit(0);
}

const key = findKey();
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
