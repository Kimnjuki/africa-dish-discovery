const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

for (const q of [
  "pumpkin puree bowl",
  "mashed pumpkin",
  "spinach stew",
  "spinach with chickpeas",
  "phyllo pastry",
  "baklava",
  "semolina porridge",
  "asida",
  "rice cakes",
  "puto rice",
  "cornmeal porridge",
  "sadza tomato",
]) {
  const titles = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of titles) console.log(" ", t);
  await sleep(300);
}
