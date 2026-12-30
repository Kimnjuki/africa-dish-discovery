import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const files = [
  ["Banana_fritters.jpg", "Banana fritters.jpg"],
  ["Banana_Fritters_plate.jpg", "Banana Fritters.jpg"],
  ["Sauce_pistache.jpg", "Sauce pistache au poulet.jpg"],
  ["Foutou_pistache.jpg", "Plat de foutou avec sauce pistache.jpg"],
  ["Spinach_coconut_soup.jpg", "Spinach and coconut soup at Morgan Arms, Bow, London.jpg"],
];

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  return "unknown";
}

async function downloadNamed(localName, commonsTitle) {
  const dest = resolve(dir, localName);
  if (existsSync(dest) && statSync(dest).size >= 20 * 1024) {
    return { localName, ok: true, cached: true, bytes: statSync(dest).size };
  }
  const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(commonsTitle)}?width=1400`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
    if (res.status === 429 || res.status === 503) {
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

const downloads = [];
for (const [local, title] of files) {
  downloads.push(await downloadNamed(local, title));
  console.log(JSON.stringify(downloads.at(-1)));
  await sleep(400);
}
writeFileSync("output/final-hero-extras-download.json", JSON.stringify(downloads, null, 2));
