import sharp from "sharp"; import { readFileSync, writeFileSync } from "node:fs";
const items = JSON.parse(readFileSync("tmp/egypt-cands.json", "utf8"));
const ids = process.argv[2].split(",").map(Number); const out = process.argv[3];
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 600, H = 450, L = 24, cols = 2, comps = [];
for (let n = 0; n < ids.length; n++) {
  const x = items[ids[n]]; let buf = null;
  for (let t = 0; t < 4 && !buf; t++) { try { const r = await fetch(x.img.replace(/\/\d+px-/, "/960px-"), { headers: UA, signal: AbortSignal.timeout(20000) }); if (r.ok) buf = Buffer.from(await r.arrayBuffer()); else await wait(1500 * (t + 1)); } catch { await wait(1500); } }
  const left = (n % cols) * W, top = Math.floor(n / cols) * (H + L);
  if (buf) comps.push({ input: await sharp(buf).resize(W - 4, H, { fit: "contain", background: "#fff" }).jpeg().toBuffer(), left, top });
  comps.push({ input: Buffer.from(`<svg width="${W}" height="${L}"><text x="3" y="17" font-size="14" font-family="Arial">${ids[n]} ${x.slug}${buf ? "" : " (no download)"}</text></svg>`), left, top: top + H });
  console.log(ids[n], x.slug, "|", x.title, "|", x.lic, "|", x.by.slice(0, 50), "|", (x.desc||"").replace(/\s+/g, " "));
  await wait(250);
}
await sharp({ create: { width: W * cols, height: Math.ceil(ids.length / cols) * (H + L), channels: 3, background: "#fff" } }).composite(comps).jpeg({ quality: 85 }).toFile(out);

