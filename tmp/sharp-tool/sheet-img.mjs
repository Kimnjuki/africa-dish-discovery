import sharp from "sharp";
import { readFileSync } from "node:fs";
const ids = JSON.parse(readFileSync("tmp/cand.json", "utf8")).filter((x) => !(x.id >= 66 && x.id <= 77) && x.id !== 116);
const W = 190, H = 150, COLS = 8;
for (let p = 0; p * 40 < ids.length; p++) {
  const part = ids.slice(p * 40, p * 40 + 40);
  const layers = [];
  for (const [i, x] of part.entries()) {
    const left = (i % COLS) * W, top = Math.floor(i / COLS) * (H + 18);
    layers.push({ input: await sharp(`tmp/cand/${x.id}.jpg`).rotate().resize(W - 4, H, { fit: "cover" }).toBuffer(), left, top });
    layers.push({ input: Buffer.from(`<svg width="${W}" height="18"><text x="2" y="13" font-family="Arial" font-size="12">${x.id} ${x.slug.slice(0, 20)}</text></svg>`), left, top: top + H });
  }
  await sharp({ create: { width: W * COLS, height: Math.ceil(part.length / COLS) * (H + 18), channels: 3, background: "#fff" } }).composite(layers).jpeg({ quality: 85 }).toFile(`tmp/sheet-${p}.jpg`);
  console.log(`tmp/sheet-${p}.jpg`, part[0].id, "-", part.at(-1).id);
}
