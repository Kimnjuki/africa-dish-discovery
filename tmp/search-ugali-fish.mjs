const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";

async function search(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "15");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

async function category(title) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "categorymembers");
  api.searchParams.set("cmtitle", title);
  api.searchParams.set("cmtype", "file");
  api.searchParams.set("cmlimit", "50");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.categorymembers || []).map((r) => r.title);
}

const out = {
  ugaliFish: await search("ugali fish"),
  ugaliTilapia: await search("ugali tilapia"),
  samaki: await search("ugali samaki"),
  friedFishUgali: await search("fried fish ugali"),
  categoryUgali: await category("Category:Ugali"),
  categoryTilapia: await category("Category:Tilapia dishes"),
};
console.log(JSON.stringify(out, null, 2));
