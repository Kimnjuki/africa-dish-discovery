import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

const queries = [
  "bamboo shoots cooked",
  "smoked bamboo shoots",
  "malewa bamboo",
  "coconut flan",
  "flan de coco",
  "coconut pudding caramel",
  "beef liver cooked",
  "liver and onions",
  "luwombo uganda",
  "banana leaf chicken uganda",
  "kabalagala",
  "banana pancake uganda",
  "hibiscus leaves stew",
  "bissap leaves cooked",
  "okra soup africa",
  "gombo sauce",
  "beef soup africa",
  "nyama soup",
  "spinach coconut",
  "mchicha",
  "pumpkin seed stew",
  "egusi pumpkin",
  "silver fish fried",
  "dagaa fried",
  "omena fried",
  "mashed plantain",
  "matoke mashed",
  "grilled fish africa plate",
];

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", q);
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("gsrlimit", "8");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => ({
    title: p.title,
    url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
    full: p.imageinfo?.[0]?.url,
    mime: p.imageinfo?.[0]?.mime,
    size: p.imageinfo?.[0]?.size,
  }));
}

const out = {};
for (const q of queries) {
  out[q] = await searchCommons(q);
  console.log(q, out[q].map((r) => r.title).join(" | "));
  await sleep(350);
}
writeFileSync("output/remaining-depth-heroes-search.json", JSON.stringify(out, null, 2));
