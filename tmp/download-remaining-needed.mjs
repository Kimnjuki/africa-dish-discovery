import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const files = [
  ["Moambe_chicken.jpg", "Moambe - noix de palme sauce with chicken.jpg"],
  ["Poulet_moambe.jpg", "Poulet à la moambe.JPG"],
  ["Moamba_Luanda.jpg", "Moamba traditional dish in Luanda.JPG"],
  ["Okro_bushmeat.jpg", "Okro Soup with bushmeat.jpg"],
  ["Viande_brousse.jpg", "Viande de brousse.jpg"],
  ["Bush_meat_01.jpg", "Bush meat 01.jpg"],
  ["Mandazi.jpg", "Mandazi.jpg"],
  ["Mandazis.jpg", "Mandazis.jpg"],
  ["Pancakes_Uganda_03.jpg", "Pancakes of Uganda 03.jpg"],
  ["PONDU_1.jpg", "PONDU 1.jpg"],
  ["Fufu_1.jpg", "Fufu 1.jpg"],
  ["Ngumbi_Malawi.jpg", "Ngumbi, fried ants from Malawi 02.jpg"],
  ["White_Ants_swarm.jpg", "White Ants (Winged Termites) Collected After Swarming.jpg"],
  ["Grilled_fish_Nigeria.jpg", "Grilled fish in Northern Nigeria.jpg"],
  ["Muamba.jpg", "Muamba.jpg"],
];

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.length >= 12 && buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "webp";
  return "unknown";
}

async function downloadNamed(localName, commonsTitle) {
  const dest = resolve(dir, localName);
  if (existsSync(dest) && statSync(dest).size >= 20 * 1024) {
    return { localName, ok: true, cached: true, bytes: statSync(dest).size };
  }
  const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(commonsTitle)}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
    if (res.status === 429) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (!res.ok) return { localName, ok: false, status: res.status, title: commonsTitle };
    const buf = Buffer.from(await res.arrayBuffer());
    const kind = sniff(buf);
    if (buf.length < 20 * 1024 || kind === "unknown") {
      return { localName, ok: false, bytes: buf.length, kind, title: commonsTitle };
    }
    writeFileSync(dest, buf);
    return { localName, ok: true, bytes: buf.length, kind, title: commonsTitle };
  }
  return { localName, ok: false, status: 429, title: commonsTitle };
}

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", q);
  api.searchParams.set("gsrlimit", "8");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    if (res.status === 429) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const json = await res.json();
    if (json.error) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const pages = Object.values(json.query?.pages || {});
    return pages.map((p) => ({
      title: p.title,
      url: p.imageinfo?.[0]?.url,
      mime: p.imageinfo?.[0]?.mime,
      size: p.imageinfo?.[0]?.size,
    }));
  }
  return [];
}

const downloads = [];
for (const [local, title] of files) {
  downloads.push(await downloadNamed(local, title));
  await sleep(400);
}

const queries = [
  "Zanzibar pizza",
  "mkate mayai",
  "kuku paka",
  "chicken coconut curry",
  "ngai ngai stew",
  "oseille sauce",
  "hibiscus leaves cooked",
  "pumpkin seed stew",
  "mchicha",
  "sukuma wiki",
  "ndizi kaanga",
  "fried ripe plantain",
  "kabalagala pancake",
  "banana pancake Uganda",
  "cowpea stew",
  "ggobe",
  "barafu",
  "frozen juice bag",
  "mashed plantain",
  "banane pilee",
  "grilled chicken Africa",
  "poulet braise",
  "beef soup Tanzania",
  "supu ya nyama",
  "makayabu",
  "salted fish stew",
  "mukene cooked",
  "silver fish stew",
  "okra soup Gabon",
  "gombo sauce",
];

const searches = {};
for (const q of queries) {
  searches[q] = await searchCommons(q);
  console.log(q, (searches[q] || []).map((r) => r.title).join(" | "));
  await sleep(700);
}

writeFileSync(
  "output/remaining-needed-download.json",
  JSON.stringify({ downloads, searches }, null, 2)
);
console.log(JSON.stringify({ downloads }, null, 2));
