const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";

async function openverse(q) {
  const api = new URL("https://api.openverse.org/v1/images/");
  api.searchParams.set("q", q);
  api.searchParams.set("page_size", "6");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.results || []).map((r) => ({
    title: r.title,
    url: r.url,
    license: r.license,
    source: r.source,
  }));
}

const queries = [
  "mashed pumpkin salad",
  "pumpkin puree",
  "spinach stew",
  "sabanekh",
  "phyllo pastry nuts",
  "egyptian goulash",
  "semolina porridge",
  "asida",
  "mofo gasy",
  "rice cake madagascar",
  "djenkoume",
  "corn porridge tomato",
];
const out = {};
for (const q of queries) {
  out[q] = await openverse(q);
  console.log(`\n== ${q}`);
  for (const r of out[q]) console.log(" ", r.title, r.source, r.license);
}
await import("node:fs").then(({ writeFileSync }) =>
  writeFileSync("output/openverse-fragile-repairs.json", JSON.stringify(out, null, 2))
);
