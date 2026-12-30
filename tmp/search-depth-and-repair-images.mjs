import { mkdirSync, writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const queries = [
  ["bush-meat-stew-gabon", "African meat stew cassava leaves"],
  ["bush-meat-stew-gabon", "viande de brousse Afrique plat"],
  ["flan-de-coco-gabon", "coconut flan dessert caramel"],
  ["flan-de-coco-gabon", "coco flan"],
  ["fumbwa-gabonese-gabon", "fumbwa stew"],
  ["fumbwa-gabonese-gabon", "eru soup Cameroon"],
  ["saka-saka-congo", "saka saka cassava leaves"],
  ["saka-saka-congo", "pondu cassava leaves stew"],
  ["poulet-moambe-congo", "poulet moambe"],
  ["poulet-moambe-congo", "chicken mwamba palm"],
  ["loso-na-madesu", "rice and beans stew Africa"],
  ["loso-na-madesu", "riz haricots plat"],
  ["kuku-paka-tanzania", "kuku paka"],
  ["uji-tanzania", "uji porridge"],
  ["uji-tanzania", "millet porridge bowl Africa"],
  ["mkate-mayai", "mkate wa mayai"],
  ["mkate-mayai", "Zanzibar egg bread"],
  ["zanzibar-pizza-tanzania", "Zanzibar pizza street food"],
  ["zanzibar-pizza-tanzania", "Zanzibar pizza"],
  ["coconut-bean-soup-tanzania", "beans coconut milk stew"],
  ["coconut-bean-soup-tanzania", "maharagwe ya nazi"],
  ["mchuzi-wa-samaki-tanzania", "fish coconut curry"],
  ["mchuzi-wa-samaki-tanzania", "samaki wa nazi"],
  ["rolex-uganda", "Rolex Uganda chapati eggs"],
  ["rolex-uganda", "rolex street food Kampala"],
  ["malewa-smoked-bamboo-uganda", "bamboo shoots stew"],
  ["malewa-smoked-bamboo-uganda", "malewa Uganda"],
  ["nsenene-uganda", "fried grasshoppers"],
  ["nsenene-uganda", "nsenene"],
  ["luwombo-nsenene-uganda", "luwombo banana leaves"],
  ["luwombo-nsenene-uganda", "grasshopper stew"],
  ["ugandan-milk-liver-uganda", "liver stew onions"],
  ["queen-cake-uganda", "queen cakes cupcakes"],
  ["barafu-uganda", "homemade ice lolly fruit"],
  ["capitaine-braise-gabon", "grilled fish with onions Africa"],
  ["capitaine-braise-gabon", "poisson braisé"],
  ["sauce-arachide-gabon", "peanut sauce stew Africa"],
  ["sauce-arachide-gabon", "maafe"],
  ["bouillon-de-poisson-gabon", "fish stew tomato Africa"],
  ["banane-pilee-gabon", "mashed plantain"],
  ["sauce-gombo-gabon", "okra stew Africa"],
  ["brochettes-gabon", "African beef brochettes"],
  ["makayabu", "salted fish stew"],
  ["ngai-ngai", "sorrel leaves stew"],
  ["mbika", "pumpkin seed stew"],
  ["fufu-manioc", "fufu cassava"],
  ["ugali-tanzania", "ugali"],
  ["mandazi-tanzania", "mandazi"],
  ["mtori-tanzania", "banana soup meat"],
  ["makande-tanzania", "makande"],
  ["makande-tanzania", "corn beans coconut"],
  ["dagaa-wa-nazi-tanzania", "dagaa sardines"],
  ["mchicha-tanzania", "mchicha spinach coconut"],
  ["ndizi-kaanga-tanzania", "fried plantain"],
  ["mukene-uganda", "silverfish dried"],
  ["mukene-uganda", "mukene"],
  ["kabalagala-uganda", "banana pancakes"],
  ["ggobe-uganda", "cowpeas stew"],
  ["nswa-uganda", "flying ants food"],
  ["chapati-uganda", "chapati stack"],
  ["gonja-uganda", "roasted plantain gonja"],
];

async function search(q) {
  const qs = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "8",
    gsrsearch: `${q} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata|size",
    iiurlwidth: "800",
    origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
    headers: { "User-Agent": UA, "Api-User-Agent": UA },
  });
  if (!res.ok) return { q, status: res.status, results: [] };
  const data = await res.json();
  const pages = data?.query?.pages || [];
  return {
    q,
    results: pages.map((p) => ({
      title: p.title,
      url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
      full: p.imageinfo?.[0]?.url,
      license: p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value,
      mime: p.imageinfo?.[0]?.mime,
    })),
  };
}

mkdirSync("tmp/commons-candidates", { recursive: true });
const out = [];
for (const [slug, q] of queries) {
  const row = { slug, ...(await search(q)) };
  out.push(row);
  console.log(`${slug} | ${q} | ${row.results.length}`);
  await sleep(350);
}
writeFileSync("output/commons-depth-repair-search.json", JSON.stringify(out, null, 2));
