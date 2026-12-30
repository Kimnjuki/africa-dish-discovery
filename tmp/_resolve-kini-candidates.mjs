const UA = "LadhaQuestKiniImage/1.0 (www.ladhaquest.com; image research)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const titles = [
  "File:White rice at a restaurant.jpg",
  "File:White rice and stew with fish.jpg",
  "File:Plain white rice-min-min.jpg",
  "File:White rice in my home.jpg",
  "File:Nigerian goat meat stew with jasmine rice.jpg",
  "File:Thai Jasmine Rice Serving.jpg",
  "File:Mafe.malien.jpg",
  "File:Peanut stew.jpg",
  "File:African Chicken Peanut Stew (37673757141).jpg",
  "File:Riz au gras.jpg",
];

async function info(title) {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|mime|size&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are")) return { title, error: "rate-limit" };
  const data = JSON.parse(text);
  const page = Object.values(data.query?.pages || {})[0];
  if (!page?.imageinfo?.[0]) return { title, missing: true };
  const ii = page.imageinfo[0];
  return {
    title: page.title,
    url: ii.url?.split("?")[0],
    w: ii.width,
    h: ii.height,
    mime: ii.mime,
    license: ii.extmetadata?.LicenseShortName?.value,
    desc: String(ii.extmetadata?.ImageDescription?.value || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200),
  };
}

// Also search category members for Rice in Mali
const cat =
  "https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Rice_in_Mali&cmtype=file&cmlimit=20&format=json";
const catRes = await fetch(cat, { headers: { "User-Agent": UA } });
const catData = JSON.parse(await catRes.text());
console.log(
  "Rice in Mali:",
  (catData.query?.categorymembers || []).map((m) => m.title)
);
await sleep(1000);

for (const t of titles) {
  console.log(JSON.stringify(await info(t)));
  await sleep(1100);
}
