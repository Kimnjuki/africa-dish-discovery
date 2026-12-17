/**
 * From a GSC "Crawled - currently not indexed" URL list, resolve live
 * destinations and emit healthy African /recipe + /country winners for
 * IndexNow / manual Request indexing.
 *
 *   node scripts/gsc-crawled-not-indexed-winners.mjs
 *   node scripts/gsc-crawled-not-indexed-winners.mjs --submit
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readdirSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const site = "https://www.ladhaquest.com";
const submit = process.argv.includes("--submit");
const listPath = resolve(root, "tmp/gsc-crawled-not-indexed-urls.txt");
const outDir = resolve(root, "tmp");
const outWinners = resolve(outDir, "gsc-african-winners-indexnow.txt");
const outJson = resolve(outDir, "gsc-african-winners-report.json");

const JUNK_RE =
  /italy|australia|bruschetta|cheesecake|peanut-butter|jalapeno|slushies|chia-pudding|avocado-toast|sweet-potato-mash-us|tanghulu|scotch-broth|broccoli-leek|cauliflower-cheese|mushroom-soup-soup|chinese-chicken|pasta-and-tofu|chipotle|beef-and-paprika|beef-and-vegetable|gone-all-day|basque-bean|bacon-wrapped|tandoori|tempura|tacos-al-pastor|thai-mango|\/recipe\/.*-india$|tempura-jp|tacos-al-pastor|egypt-mina|soup-soup|sitemap|search_term_string|blueberry|no-flour|no-knead|contact\?/i;

const UA =
  "Mozilla/5.0 (compatible; LadhaQuestSEO/1.0; +https://www.ladhaquest.com/)";

function normalizeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    u.protocol = "https:";
    if (u.hostname === "ladhaquest.com") u.hostname = "www.ladhaquest.com";
    return u.toString().replace(/\/$/, "") === site
      ? `${site}/`
      : u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

async function probe(url) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": UA, accept: "text/html,*/*" },
    });
    const text = await res.text();
    const robots =
      text.match(/name=["']robots["']\s+content=["']([^"']+)["']/i)?.[1] ||
      text.match(/content=["']([^"']+)["']\s+name=["']robots["']/i)?.[1] ||
      "";
    const canon =
      text.match(/rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1] ||
      text.match(/href=["']([^"']+)["']\s+rel=["']canonical["']/i)?.[1] ||
      res.url;
    return {
      source: url,
      status: res.status,
      final: res.url.replace(/\/$/, ""),
      robots,
      canonical: String(canon || "").replace(/\/$/, ""),
      noindex: /noindex/i.test(robots),
    };
  } catch (e) {
    return {
      source: url,
      status: 0,
      final: url,
      robots: "",
      canonical: "",
      noindex: true,
      error: String(e?.message || e),
    };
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

function findIndexNowKey() {
  const publicDir = resolve(root, "public");
  const match = readdirSync(publicDir).find((name) =>
    /^[a-f0-9]{32}\.txt$/i.test(name)
  );
  if (!match) return null;
  const key = match.slice(0, -4);
  const body = readFileSync(resolve(publicDir, match), "utf8").trim();
  if (body !== key) return null;
  return key;
}

async function submitIndexNow(urls, key) {
  const endpoint = "https://api.indexnow.org/indexnow";
  const payload = {
    host: "www.ladhaquest.com",
    key,
    keyLocation: `${site}/${key}.txt`,
    urlList: urls,
  };
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  return { status: res.status, body: text.slice(0, 500) };
}

if (!existsSync(listPath)) {
  console.error(`Missing ${listPath}`);
  process.exit(1);
}

const raw = readFileSync(listPath, "utf8")
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);
const sources = [...new Set(raw.map(normalizeUrl).filter(Boolean))];
const candidates = sources.filter((u) => !JUNK_RE.test(u));

console.log(
  `sources=${sources.length} afterJunkFilter=${candidates.length} probing…`
);

const probed = await mapPool(candidates, 8, (u) => probe(u));

const winners = new Set();
const observations = [];
for (const row of probed) {
  const dest = (row.canonical || row.final || "").replace(/\/$/, "");
  let path = "";
  try {
    path = new URL(dest).pathname;
  } catch {
    continue;
  }
  const ok =
    row.status === 200 &&
    !row.noindex &&
    /^\/(recipe|country)\//.test(path) &&
    !JUNK_RE.test(dest);
  if (ok) {
    winners.add(dest);
    observations.push({
      source: row.source,
      winner: dest,
      redirected: row.source.replace(/\/$/, "") !== dest,
    });
  }
}

const winnerList = [...winners].sort();
mkdirSync(outDir, { recursive: true });
writeFileSync(outWinners, winnerList.join("\n") + (winnerList.length ? "\n" : ""));
writeFileSync(
  outJson,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sourceCount: sources.length,
      candidateCount: candidates.length,
      winnerCount: winnerList.length,
      winners: winnerList,
      observations,
      skippedJunk: sources.filter((u) => JUNK_RE.test(u)),
    },
    null,
    2
  )
);

console.log(`winners=${winnerList.length}`);
for (const w of winnerList) console.log(w);
console.log(`wrote ${outWinners}`);
console.log(`wrote ${outJson}`);

if (submit) {
  if (!winnerList.length) {
    console.error("No winners to submit");
    process.exit(1);
  }
  const key = findIndexNowKey();
  if (!key) {
    console.error("No IndexNow key file in public/");
    process.exit(1);
  }
  const keyUrl = `${site}/${key}.txt`;
  const keyRes = await fetch(keyUrl);
  const keyBody = (await keyRes.text()).trim();
  if (!keyRes.ok || keyBody !== key) {
    console.error(`IndexNow key not live at ${keyUrl}`);
    process.exit(1);
  }
  // IndexNow accepts max 10k; batch by 100 for safety
  for (let i = 0; i < winnerList.length; i += 100) {
    const batch = winnerList.slice(i, i + 100);
    const result = await submitIndexNow(batch, key);
    console.log(`IndexNow batch ${i / 100 + 1}: HTTP ${result.status}`);
  }
}
