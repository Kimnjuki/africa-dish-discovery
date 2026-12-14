/** Resolve Commons search hits for v2 delta dishes. */
const queries = [
  ["ben-saalga", "ben saalga millet porridge"],
  ["ben-saalga2", "koko millet porridge Ghana"],
  ["banfora", "pineapple welsh cake OR banfora pastry"],
  ["wesla", "couscous mil Burkina OR sorghum couscous"],
  ["soumbala", "soumbala OR nététou OR dawadawa"],
  ["spaghetti", "spaghetti sauce Afrique OR pasta chicken African"],
  ["tedo", "baobab juice OR jus de pain de singe OR bouye"],
  ["yamaccu", "ginger juice Africa OR jus de gingembre"],
  ["weda", "Saba senegalensis OR mad OR weda fruit"],
];

const UA = "LadhaQuestImageResearch/1.0 (www.ladhaquest.com)";

for (const [label, q] of queries) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=8&format=json&srsearch=" +
    encodeURIComponent(q);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const data = await res.json();
  console.log("\n==", label, q);
  for (const hit of data.query?.search || []) {
    console.log(" -", hit.title);
  }
}
