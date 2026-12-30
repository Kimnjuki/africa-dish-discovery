import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const queries = [
  "kabalagala banana pancake Uganda",
  "banana fritters Africa",
  "mchicha spinach coconut",
  "sukuma wiki coconut",
  "spinach coconut stew",
  "beef soup Tanzania",
  "nyama soup ugali",
  "east African beef broth",
  "cowpea stew",
  "kunde stew",
  "banane pilee",
  "mashed plantain fufu",
  "fufu de banane",
  "sauce oseille",
  "sorrel stew Africa",
  "ngai ngai Congo",
  "dagaa fried Tanzania",
  "omena silver fish",
  "ugali plate Tanzania",
  "Rolex chapati egg Uganda",
  "rolex street food Kampala",
  "pumpkin seed soup Africa",
  "grilled chicken Africa relish",
];

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", `${q} filetype:bitmap`);
  api.searchParams.set("gsrlimit", "8");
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
    const json = await res.json();
    const pages = Object.values(json.query?.pages || {});
    return pages
      .map((p) => ({
        title: p.title,
        url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
        mime: p.imageinfo?.[0]?.mime,
        size: p.imageinfo?.[0]?.size,
      }))
      .filter((r) => r.url && String(r.mime || "").startsWith("image/") && !String(r.mime).includes("svg"));
  }
  return [];
}

const out = [];
for (const q of queries) {
  const results = await searchCommons(q);
  out.push({ q, results });
  await sleep(350);
}

writeFileSync("output/weak-hero-search.json", JSON.stringify(out, null, 2));
for (const row of out) {
  console.log("\n==", row.q);
  for (const r of row.results.slice(0, 6)) console.log(" ", r.title);
}
