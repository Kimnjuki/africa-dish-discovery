import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const queries = [
  "kuku paka",
  "uji porridge Tanzania",
  "Zanzibar pizza",
  "mkate mayai",
  "fried grasshoppers Uganda",
  "nsenene grasshopper",
  "pondu cassava leaves",
  "saka saka",
  "moambe chicken",
  "mwamba chicken",
  "coconut beans Tanzania",
  "maharage ya nazi",
  "fish in coconut milk",
  "coconut rice Tanzania",
  "wali wa nazi",
  "matoke Uganda food",
  "matooke",
  "cassava leaf stew",
  "pondu pork",
  "liboke fish",
  "maboke",
  "odika sauce",
  "wild mango seed sauce",
  "boo stew Uganda",
  "malakwang",
  "cassava leaves cooked",
  "palm butter chicken",
  "goat liver stew",
  "queen cakes",
  "barafu",
  "mukene fish",
  "silver fish Uganda",
  "cow peas Uganda",
  "gonja plantain",
  "grilled fish Africa",
  "okra soup",
  "fish stew",
  "makayabu",
  "salt fish Congo",
  "pumpkin seed sauce",
  "egusi pumpkin",
  "sorrel stew",
  "spinach coconut",
  "corn and beans",
  "makande Tanzania",
];

async function search(q) {
  for (let attempt = 0; attempt < 4; attempt++) {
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
    const data = await res.json();
    if (data?.error?.code === "cirrussearch-too-busy-error") {
      await sleep(2500 * (attempt + 1));
      continue;
    }
    const pages = data?.query?.pages || [];
    return {
      q,
      status: res.status,
      results: pages.map((p) => ({
        title: p.title,
        url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
        full: p.imageinfo?.[0]?.url,
        license: p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value,
      })),
    };
  }
  return { q, status: 429, results: [] };
}

const out = [];
for (const q of queries) {
  const row = await search(q);
  out.push(row);
  console.log(`${q} -> ${row.results.length}`);
  await sleep(700);
}
writeFileSync("output/commons-retry-missing.json", JSON.stringify(out, null, 2));
