const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "6");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

const queries = [
  "nkwobi",
  "fufu cassava",
  "ugali fish",
  "samosa plate",
  "garri cassava",
  "millet porridge",
  "chicken curry pot",
  "okra soup",
  "cow heel stew",
  "grilled fish plate",
  "kachumbari",
  "leaf stew greens",
  "matapa cassava",
  "tiramisu",
  "chicken pie",
  "cassava leaves stew",
  "peanut rice",
  "cassava curry",
  "leafy greens soup",
  "banana bread loaf",
  "moin moin",
  "attieke",
  "maize bread",
  "sorghum porridge",
  "bean stew plate",
  "pumpkin maize porridge",
  "chicken blood stew",
  "pumpkin leaves",
];
for (const q of queries) {
  const titles = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of titles) console.log(" ", t);
  await sleep(280);
}
