const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
async function commonsSearch(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "15");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((s) => s.title);
}
const queries = ["calulu peixe", "calulu Sao Tome", "calulu Angola food", "funge calulu", "\"calulu\" fish stew"];
const out = {};
for (const q of queries) out[q] = await commonsSearch(q);
console.log(JSON.stringify(out, null, 2));
