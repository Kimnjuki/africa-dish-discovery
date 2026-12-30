import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const queries = [
  "Kuku wa kupaka",
  "chicken coconut curry Zanzibar",
  "Zanzibar pizza street food",
  "forodhani pizza",
  "chapati egg wrap Tanzania",
  "moambe chicken palm",
  "poulet mwamba",
  "poulet nyembwe",
  "bushmeat stew Africa",
  "viande de brousse",
  "makayabu salted cod",
  "salted fish stew tomato",
  "oseille stew Africa",
  "ngai ngai",
  "hibiscus leaves stew",
  "pumpkin seed stew Congo",
  "fufu cassava",
  "pondu Congo",
  "okro soup",
  "okra soup African",
  "mchicha spinach coconut",
  "sukuma wiki coconut",
  "ndizi kaanga",
  "fried plantain Tanzania",
  "beef soup Africa",
  "nyama soup",
  "kabalagala",
  "banana pancake Uganda",
  "ggobe cowpea",
  "cowpea stew Uganda",
  "nswa Uganda",
  "flying termites fried",
  "white ants Uganda food",
  "mandazi Kenya",
  "ice lolly fruit homemade",
  "fruit ice popsicles",
  "chicken in palm oil stew",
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
    iiprop: "url|mime|size",
    iiurlwidth: "960",
    origin: "*",
  });
  for (let i = 0; i < 5; i++) {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
      headers: { "User-Agent": UA, "Api-User-Agent": UA },
    });
    if (res.status === 429) {
      await sleep(2500 * (i + 1));
      continue;
    }
    const data = await res.json();
    if (data?.error?.code === "cirrussearch-too-busy-error") {
      await sleep(2500 * (i + 1));
      continue;
    }
    const pages = data?.query?.pages || [];
    return pages.map((p) => ({
      title: p.title,
      url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
      full: p.imageinfo?.[0]?.url,
      mime: p.imageinfo?.[0]?.mime,
    }));
  }
  return [];
}

const out = [];
for (const q of queries) {
  const results = await search(q);
  out.push({ q, n: results.length, results });
  console.log(q, results.length, results.slice(0, 3).map((r) => r.title).join(" | "));
  await sleep(1200);
}
writeFileSync("output/commons-remaining-search.json", JSON.stringify(out, null, 2));
