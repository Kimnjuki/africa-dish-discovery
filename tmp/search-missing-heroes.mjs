import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", `${q} filetype:bitmap`);
  api.searchParams.set("gsrlimit", "10");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    if (res.status === 429) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const json = await res.json();
    const pages = Object.values(json.query?.pages || {});
    return pages
      .map((p) => ({
        title: p.title,
        url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
        full: p.imageinfo?.[0]?.url,
        mime: p.imageinfo?.[0]?.mime,
        size: p.imageinfo?.[0]?.size,
      }))
      .filter((r) => r.url && String(r.mime || "").startsWith("image/") && !String(r.mime).includes("svg"));
  }
  return [];
}

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.length >= 12 && buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "webp";
  return "unknown";
}

async function download(localName, src) {
  const dest = resolve(dir, localName);
  if (existsSync(dest) && statSync(dest).size >= 20000) {
    return { localName, ok: true, cached: true, bytes: statSync(dest).size, src };
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(src, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
    if (res.status === 429 || res.status === 503) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (!res.ok) return { localName, ok: false, status: res.status, src };
    const buf = Buffer.from(await res.arrayBuffer());
    const kind = sniff(buf);
    if (buf.length < 20000 || kind === "unknown") return { localName, ok: false, bytes: buf.length, kind, src };
    writeFileSync(dest, buf);
    return { localName, ok: true, bytes: buf.length, kind, src };
  }
  return { localName, ok: false, src };
}

const queries = [
  "poulet moambe",
  "chicken moambe",
  "moambe chicken",
  "mwamba chicken",
  "poulet a la moambe",
  "flan coco",
  "flan de coco",
  "coconut flan",
  "pudding coco",
  "bushmeat stew",
  "bush meat stew",
  "viande de brousse sauce",
  "okro soup bushmeat",
  "mashed plantain",
  "banane pilee",
  "fufu plantain",
  "pounded plantain",
  "grilled chicken Africa",
  "poulet braise",
  "poulet braisé",
  "fried plantain slices",
  "fried ripe plantain",
  "ndizi kaanga",
  "beef soup potato carrot",
  "supu ya nyama",
  "banana pancakes Uganda",
  "kabalagala",
  "roasted plantain",
  "gonja plantain",
  "bole roasted plantain",
  "mukene cooked",
  "silver fish fried",
  "mchicha coconut",
  "spinach coconut milk",
  "ngai ngai",
  "oseille sauce",
  "hibiscus leaves stew",
  "salted fish stew",
  "makayabu",
  "mbika",
  "pumpkin seed stew",
  "cowpea stew",
  "mandazi Kenya",
  "beef broth soup",
];

const searches = {};
for (const q of queries) {
  searches[q] = await searchCommons(q);
  console.log(q, "=>", (searches[q] || []).map((r) => r.title).join(" | "));
  await sleep(650);
}

writeFileSync("output/missing-heroes-search.json", JSON.stringify(searches, null, 2));
