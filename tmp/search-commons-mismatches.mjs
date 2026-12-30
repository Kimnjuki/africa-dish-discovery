const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";

const queries = [
  { dish: "Nsenene", q: "nsenene grasshopper Uganda food" },
  { dish: "Nsenene", q: "fried grasshoppers Uganda" },
  { dish: "Uji", q: "uji porridge Tanzania" },
  { dish: "Uji", q: "uji millet porridge East Africa" },
  { dish: "Kuku Paka", q: "kuku paka" },
  { dish: "Bush Meat Stew", q: "bushmeat stew Gabon" },
  { dish: "Bush Meat Stew", q: "viande de brousse Afrique" },
  { dish: "Groundnut Soup", q: "groundnut soup Uganda" },
  { dish: "Plantain Fritters", q: "plantain fritters Africa" },
];

async function search(q) {
  const qs = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "12",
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
      license: p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value,
    })),
  };
}

const out = [];
for (const row of queries) {
  out.push({ dish: row.dish, ...(await search(row.q)) });
  await new Promise((r) => setTimeout(r, 400));
}
console.log(JSON.stringify(out, null, 2));
