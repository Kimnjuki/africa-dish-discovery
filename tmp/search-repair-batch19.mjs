import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function commonsSearch(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "10");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((s) => s.title);
}

const queries = [
  "intitle:calulu",
  "intitle:mogodu",
  "intitle:legwinya",
  "intitle:vetkoek",
  "intitle:munkoyo",
  "intitle:chakalaka",
  "intitle:braai",
  "millet couscous",
  "intitle:achard",
  "seswaa",
  "intitle:ting",
  "fermented sorghum porridge",
  "cabbage carrot salad",
  "sheep head cooked",
  "intitle:smiley food",
  "intitle:slaai",
  "chitumbuwa",
  "pumpkin maize meal porridge",
  "pumpkin pap",
  "lamb curry rice",
  "sea snails cooked",
  "intitle:escargot",
  "waterblommetjie cooked",
  "cassava leaf Sierra Leone food",
  "plasas",
  "oha soup",
  "ofe akwu",
  "aki soup",
  "ginger beer homemade glass",
  "intitle:ginger beer",
  "wheat beans stew",
  "samp beans",
  "korong le dinawa",
  "likhobe",
];

const search = {};
for (const q of queries) {
  search[q] = await commonsSearch(q);
  await sleep(150);
}
writeFileSync("output/unsplash-repair-batch19-search.json", JSON.stringify(search, null, 2));
console.log(JSON.stringify(search, null, 2));
