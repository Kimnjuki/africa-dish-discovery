import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(resolve("tmp/repair-candidates"), { recursive: true });

const queries = [
  ["bananes-au-four-gabon", "baked plantain"],
  ["bananes-au-four-gabon", "roasted plantains"],
  ["bananes-au-four-gabon", "plantain grill"],
  ["bananes-au-four-gabon", "alloco"],
  ["fumbwa-gabonese-gabon", "fumbwa"],
  ["fumbwa-gabonese-gabon", "okok soup"],
  ["fumbwa-gabonese-gabon", "eru soup"],
  ["fumbwa-gabonese-gabon", "gnetum africanum"],
  ["liboke-ya-malangwa-republic-of-the-congo", "liboke"],
  ["liboke-ya-malangwa-republic-of-the-congo", "liboke fish"],
  ["liboke-ya-malangwa-republic-of-the-congo", "fish wrapped banana leaf"],
  ["liboke-ya-malangwa-republic-of-the-congo", "maboke fish"],
  ["mkate-mayai", "mkate mayai"],
  ["mkate-mayai", "mkate wa mayai"],
  ["mkate-mayai", "bread omelette"],
  ["mkate-mayai", "french toast savory"],
  ["wali-wa-nazi-tanzania", "coconut rice"],
  ["wali-wa-nazi-tanzania", "wali wa nazi"],
  ["wali-wa-nazi-tanzania", "coconut rice tanzania"],
  ["wali-wa-nazi-tanzania", "nasi lemak"],
  ["zanzibar-pizza-tanzania", "zanzibar pizza"],
  ["zanzibar-pizza-tanzania", "forodhani"],
  ["zanzibar-pizza-tanzania", "street food zanzibar"],
  ["zanzibar-pizza-tanzania", "chapati pizza"],
  ["cassava-groundnut-uganda", "cassava peanut"],
  ["cassava-groundnut-uganda", "boiled cassava"],
  ["cassava-groundnut-uganda", "cassava groundnut sauce"],
  ["cassava-groundnut-uganda", "muhogo karanga"],
];

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", q);
  api.searchParams.set("gsrlimit", "10");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    if (res.status === 429) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (!res.ok) return [];
    const json = await res.json();
    return Object.values(json.query?.pages || {})
      .map((p) => ({
        title: p.title,
        url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
        full: p.imageinfo?.[0]?.url,
        mime: p.imageinfo?.[0]?.mime,
        size: p.imageinfo?.[0]?.size,
      }))
      .filter((r) => r.url && String(r.mime || "").startsWith("image/") && !String(r.mime).includes("svg"));
  }
  return [];
}

const out = [];
for (const [slug, q] of queries) {
  const results = await searchCommons(q);
  out.push({ slug, q, results });
  console.log(`\n== ${slug} | ${q}`);
  for (const r of results.slice(0, 8)) console.log(" ", r.title);
  await sleep(350);
}

writeFileSync("output/remaining-thin-hero-search.json", JSON.stringify(out, null, 2));
