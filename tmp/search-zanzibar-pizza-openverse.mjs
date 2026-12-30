const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";

async function openverse(q) {
  const api = new URL("https://api.openverse.org/v1/images/");
  api.searchParams.set("q", q);
  api.searchParams.set("page_size", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.results || []).map((r) => ({
    title: r.title,
    url: r.url,
    license: r.license,
    source: r.source,
    foreign: r.foreign_landing_url,
  }));
}

const queries = [
  "Zanzibar pizza street",
  "Forodhani pizza Zanzibar",
  "Zanzibar pizza dough",
  "pizza Zanzibar night market",
];
const out = {};
for (const q of queries) out[q] = await openverse(q);
console.log(JSON.stringify(out, null, 2));
