const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function catMembers(cat, limit = 20) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "categorymembers");
  api.searchParams.set("cmtitle", cat);
  api.searchParams.set("cmtype", "file");
  api.searchParams.set("cmlimit", String(limit));
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.categorymembers || []).map((r) => r.title);
}

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

const cats = [
  "Category:Spinach-based food",
  "Category:Spinach dishes",
  "Category:Asida",
  "Category:Porridges",
  "Category:Semolina",
  "Category:Baklava",
  "Category:Pumpkin dishes",
  "Category:Mashed pumpkin",
  "Category:Malagasy cuisine",
];
for (const cat of cats) {
  console.log(`\n== ${cat}`);
  for (const t of await catMembers(cat)) console.log(" ", t);
  await sleep(350);
}

for (const q of [
  "Sütlü irmik",
  "irmik tatlisi",
  "semolina pudding milk",
  "saray sarmasi",
  "baklava fingers",
  "rolled phyllo",
  "creamed spinach",
  "spinach curry",
  "palak",
  "assida tunisie",
  "عصيدة",
  "Mokary",
  "mofo mokary",
  "Tunisian assida",
]) {
  console.log(`\n== search ${q}`);
  for (const t of await searchCommons(q)) console.log(" ", t);
  await sleep(350);
}
