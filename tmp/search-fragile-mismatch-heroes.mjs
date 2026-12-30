const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", q);
  api.searchParams.set("gsrlimit", "8");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => ({
    title: p.title,
    url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
    mime: p.imageinfo?.[0]?.mime,
  }));
}

const queries = [
  ["mokopu-salad-lesotho", "mashed pumpkin salad"],
  ["mokopu-salad-lesotho", "pumpkin puree onion"],
  ["mokopu-salad-lesotho", "pumpkin salad africa"],
  ["sopa-de-pescado-bata-equatorial-guinea", "african fish soup"],
  ["sopa-de-pescado-bata-equatorial-guinea", "fish pepper soup"],
  ["egyptian-lentil-soup", "egyptian lentil soup"],
  ["egyptian-lentil-soup", "shorbat ads"],
  ["egyptian-lentil-soup", "red lentil soup"],
  ["egyptian-spinach-stew", "spinach stew egypt"],
  ["egyptian-spinach-stew", "sabaneh spinach"],
  ["egyptian-spinach-stew", "spinach chickpea stew"],
  ["egyptian-goulash-sweet", "egyptian goulash pastry"],
  ["egyptian-goulash-sweet", "phyllo nut pastry syrup"],
  ["egyptian-goulash-sweet", "konafa pastry"],
  ["boulou", "semolina porridge milk"],
  ["boulou", "algerian porridge"],
  ["boulou", "asida porridge"],
  ["djenkoum-benin", "djenkoume"],
  ["djenkoum-benin", "corn porridge tomato africa"],
  ["mofo-gasy-madagascar", "mofo gasy"],
  ["mofo-gasy-madagascar", "rice cake madagascar"],
  ["mofo-gasy-madagascar", "mofo baolina"],
  ["nsafufuo-ghana", "yam porridge ghana"],
  ["nsafufuo-ghana", "mpotompoto"],
  ["nsafufuo-ghana", "yam pottage"],
  ["superkanja", "superkanja"],
  ["superkanja", "okra soup gambia"],
  ["superkanja", "okra stew fish africa"],
];

const out = [];
for (const [slug, q] of queries) {
  const results = await searchCommons(q);
  out.push({ slug, q, results });
  console.log(`\n== ${slug} | ${q}`);
  for (const r of results.slice(0, 6)) console.log(" ", r.title);
  await sleep(300);
}
await import("node:fs").then(({ writeFileSync }) =>
  writeFileSync("output/fragile-mismatch-hero-search.json", JSON.stringify(out, null, 2))
);
