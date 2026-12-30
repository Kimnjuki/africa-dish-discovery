const UA = "LadhaQuestDjoukaImage/1.0 (www.ladhaquest.com; image research)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const queries = [
  "djouka",
  "djougua",
  "fonio Mali",
  "fonio arachide",
  "fonio peanut",
  "Digitaria exilis food",
  "acha fonio dish",
  "fonio couscous",
  "Acha (Fonio)",
  "fonio grain cooked",
  "plat fonio",
];

async function search(q) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=12&format=json&srsearch=" +
    encodeURIComponent(q);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const data = await res.json();
  return (data.query?.search || []).map((s) => ({ title: s.title, snippet: s.snippet }));
}

async function info(title) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|mime|size&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const data = await res.json();
  const page = Object.values(data.query?.pages || {})[0];
  if (!page?.imageinfo?.[0]) return null;
  const ii = page.imageinfo[0];
  return {
    title: page.title,
    url: ii.url,
    w: ii.width,
    h: ii.height,
    mime: ii.mime,
    license: ii.extmetadata?.LicenseShortName?.value,
    desc: String(ii.extmetadata?.ImageDescription?.value || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180),
  };
}

for (const q of queries) {
  console.log("\n===", q, "===");
  const hits = await search(q);
  await sleep(900);
  for (const h of hits.slice(0, 8)) {
    console.log("-", h.title);
  }
}

const shortlist = [
  "File:Acha (Fonio).jpg",
  "File:Fonio.jpg",
  "File:Fonio grain.jpg",
  "File:Digitaria exilis.jpg",
  "File:Plat de fonio.jpg",
  "File:Fonio cooked.jpg",
];
console.log("\n=== shortlist resolve ===");
for (const t of shortlist) {
  const i = await info(t);
  await sleep(800);
  console.log(i || { title: t, missing: true });
}
