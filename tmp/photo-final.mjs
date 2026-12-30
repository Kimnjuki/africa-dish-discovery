import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const cand = JSON.parse(readFileSync("tmp/cand.json", "utf8")), all = JSON.parse(readFileSync("tmp/commons.json", "utf8"));
const byTitle = (t) => Object.values(all).flat().find((x) => x.title === t);
const PICK = { baklawa: 1, "berkoukes-m-hammer": 5, bourek: 11, bsissa: 22, "casse-croute-tunisien": 26, "chebakia-algerienne": 29, doubara: 31, ghribia: 33, harissa: 41, harqma: 44, kamounia: 47, karantika: 51, mafrum: 54, "makroud-el-assel": 57, "makroud-el-louse": 59, makroudh: 61, "mechoui-mraoued": 90, mhadjeb: 98, mloukhia: 101, msemmen: 107, osbane: 112, "tajine-mtewem": 141, "tajine-zitoun": "Tajine-zitoune-dzairi.jpg", frick: "Chorba Frik.jpg" };
mkdirSync("tmp/final", { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {}, layers = []; let i = 0;
for (const [slug, id] of Object.entries(PICK)) {
  const x = typeof id === "number" ? cand.find((c) => c.id === id) : byTitle(id);
  if (!x) { console.log("missing", slug, id); continue; }
  let buf;
  for (let t = 0; t < 5 && !buf; t++) { const r = await fetch(x.thumb, { headers: { "User-Agent": "LadhaQuestImageCheck/1.0 (https://www.ladhaquest.com)" } }); if (r.ok) buf = Buffer.from(await r.arrayBuffer()); else await sleep(5000 * (t + 1)); }
  if (!buf) { console.log("download failed", slug); continue; }
  const img = await sharp(buf).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  writeFileSync(`tmp/final/${slug}.jpg`, img.data);
  out[slug] = { author: x.artist.replace(/^Credits to /, "").replace(/ \/ Wikimedia Comm.*$/, ""), license: x.license, licenseUrl: x.licenseUrl, source: x.page, title: x.title };
  console.log(slug, `${img.info.width}x${img.info.height} ${Math.round(img.data.length / 1024)}KB |`, x.artist.slice(0, 60), "|", x.license, x.licenseUrl, "|", x.desc.slice(0, 80));
  const left = (i % 6) * 250, top = Math.floor(i / 6) * 205; i++;
  layers.push({ input: await sharp(img.data).resize(246, 185, { fit: "cover" }).toBuffer(), left, top }, { input: Buffer.from(`<svg width="246" height="18"><text x="2" y="13" font-family="Arial" font-size="12">${slug}</text></svg>`), left, top: top + 185 });
  await sleep(400);
}
writeFileSync("tmp/final.json", JSON.stringify(out, null, 1));
await sharp({ create: { width: 1500, height: Math.ceil(i / 6) * 205, channels: 3, background: "#fff" } }).composite(layers).jpeg({ quality: 88 }).toFile("tmp/final-sheet.jpg");
