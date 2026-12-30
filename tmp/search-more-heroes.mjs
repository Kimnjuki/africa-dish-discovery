import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", `${q} filetype:bitmap`);
  api.searchParams.set("gsrlimit", "10");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    if (res.status === 429) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const json = await res.json();
    return Object.values(json.query?.pages || {}).map((p) => p.title);
  }
  return [];
}

const queries = [
  "banana fritters",
  "banana pancake Africa",
  "ripe banana fritters",
  "kelewele",
  "mandazi",
  "maandazi",
  "beef soup",
  "nyama soup",
  "African beef stew soup",
  "mchicha",
  "sukuma wiki coconut",
  "amaranth greens cooked",
  "dagaa",
  "omena",
  "mukene",
  "silver cyprinid",
  "oseille",
  "feuille oseille",
  "bissap leaves cooked",
  "sorrel soup",
  "bushmeat",
  "gibier sauce",
  "viande de brousse",
  "coconut pudding",
  "coco flan",
  "beef broth vegetables",
  "clear beef soup",
];

const searches = {};
for (const q of queries) {
  searches[q] = await searchCommons(q);
  console.log(q, "=>", searches[q].join(" | "));
  await sleep(650);
}
writeFileSync("output/more-heroes-search.json", JSON.stringify(searches, null, 2));
