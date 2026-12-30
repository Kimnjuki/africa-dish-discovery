import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const queries = [
  "banana fritters",
  "kelewele plantain",
  "pancakes africa banana",
  "coconut spinach stew",
  "sukuma wiki",
  "collard greens coconut",
  "mashed plantain",
  "fufu plantain",
  "pumpkin seed sauce",
  "pistache sauce africa",
  "capitaine fish grilled",
  "nile perch grilled",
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
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => p.title);
}

const out = {};
for (const q of queries) {
  out[q] = await searchCommons(q);
  console.log(q, out[q].join(" | "));
  await sleep(350);
}
writeFileSync("output/more-pack-heroes-search.json", JSON.stringify(out, null, 2));
