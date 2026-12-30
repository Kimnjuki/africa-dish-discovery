const UA = "LadhaQuestKiniImage/1.0 (www.ladhaquest.com; image research)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const queries = [
  "riz blanc Mali",
  "steamed white rice West Africa",
  "cooked white rice bowl Africa",
  "Riz blanc cuit",
  "white rice Mali maafe",
  "Rice in Mali",
  "bol de riz Afrique",
  "jollof" /* skip later */,
];

async function search(q) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=10&format=json&srsearch=" +
    encodeURIComponent(q);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are")) return [{ title: "RATE_LIMIT", snippet: text.slice(0, 40) }];
  const data = JSON.parse(text);
  return data.query?.search || [];
}

for (const q of queries.filter((x) => x !== "jollof")) {
  console.log("\n===", q, "===");
  const hits = await search(q);
  await sleep(1200);
  for (const h of hits.slice(0, 8)) console.log("-", h.title);
}
