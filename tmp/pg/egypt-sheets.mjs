// Contact sheets of candidate photos, one block per dish, numbered <slug> #n (n = position in candidates.json).
import sharp from "sharp"; import { readFileSync, existsSync } from "node:fs";
const cand = JSON.parse(readFileSync("tmp/egypt-img/candidates.json", "utf8"));
const only = process.argv.slice(2);
const items = [];
for (const [slug, list] of Object.entries(cand)) { if (only.length && !only.includes(slug)) continue; for (const [i, x] of list.entries()) if (x.file && existsSync(x.file)) items.push({ slug, n: i + 1, ...x }); }
const W = 192, H = 140, COLS = 8, PER = 48, esc = (s) => s.replace(/[&<>"]/g, " ");
let p = 0;
for (let s = 0; s < items.length; s += PER) {
  const part = items.slice(s, s + PER), layers = []; p++;
  for (const [i, x] of part.entries()) {
    const left = (i % COLS) * W, top = Math.floor(i / COLS) * (H + 30);
    try { layers.push({ input: await sharp(x.file).rotate().resize(W - 4, H, { fit: "cover" }).toBuffer(), left, top }); } catch { continue; }
    layers.push({ input: Buffer.from(`<svg width="${W}" height="30"><text x="2" y="12" font-family="Arial" font-size="12" font-weight="bold">#${x.n} ${esc(x.slug.slice(0, 24))}</text><text x="2" y="25" font-family="Arial" font-size="10">${esc(x.title.slice(0, 34))}</text></svg>`), left, top: top + H });
  }
  await sharp({ create: { width: W * COLS, height: Math.ceil(part.length / COLS) * (H + 30), channels: 3, background: "#fff" } }).composite(layers).jpeg({ quality: 82 }).toFile(`tmp/egypt-img/cs-${p}.jpg`);
  console.log(`cs-${p}.jpg`, part[0].slug, "→", part.at(-1).slug);
}
