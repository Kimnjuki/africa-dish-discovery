const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

async function commonsInfo(title) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size|extmetadata");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const info = Object.values(json.query?.pages || {})[0]?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  return {
    title,
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    artist: meta.Artist?.value?.replace(/<[^>]+>/g, "").slice(0, 80),
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 160),
  };
}

for (const q of [
  "spinach stew Egypt",
  "sabanekh spinach",
  "spinach chickpea stew",
  "سبانخ",
  "mashed pumpkin puree",
  "pumpkin mash bowl",
  "semolina milk porridge",
  "boulou semolina",
  "aseeda porridge",
  "Egyptian phyllo rolls",
  "goulash Egyptian pastry",
  "rolled baklava phyllo",
  "mofo gasy rice cake",
  "djenkoume",
]) {
  const titles = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of titles) console.log(" ", t);
  await sleep(250);
}

console.log("\n== LICENSE CHECK");
for (const t of [
  "File:Mofo gasy de Madagascar.jpg",
  "File:Plat de Djenkoumé.jpg",
  "File:Cooked Pumpkins.jpg",
  "File:Tunisian Assida.jpg",
  "File:Sabanekh.jpg",
]) {
  console.log(JSON.stringify(await commonsInfo(t)));
  await sleep(200);
}
