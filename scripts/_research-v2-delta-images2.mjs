const UA = "LadhaQuestImageResearch/1.0";
const qs = [
  "bouillie mil",
  "millet porridge",
  "couscous de mil",
  "Welsh cakes",
  "ananas confit",
  "Jus de gingembre",
  "Baobab juice",
  "intitle:Soumbala",
  "intitle:Saba senegalensis pulp",
  "Koko porridge",
  "Pain de singe",
];
for (const q of qs) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=6&format=json&srsearch=" +
    encodeURIComponent(q);
  const data = await (await fetch(url, { headers: { "User-Agent": UA } })).json();
  console.log("\n==", q);
  for (const h of data.query?.search || []) console.log(" -", h.title);
}
