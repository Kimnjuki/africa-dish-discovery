import puppeteer from "puppeteer-core"; import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const L = JSON.parse(readFileSync("tmp/egypt-img/all.json", "utf8")); const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--allow-file-access-from-files"] });
const type = (f) => { const x = readFileSync(f).subarray(0, 12); return x[0] === 0x89 ? "png" : x[0] === 0xff ? "jpeg" : x.toString("latin1", 8, 12) === "WEBP" ? "webp" : "jpeg"; };
for (let i = 0; i < L.length; i += 30) { const p = await b.newPage(); await p.setViewport({ width: 1500, height: 1250 });
  await p.setContent(`<body style="margin:6px;font:12px Arial;display:grid;grid-template-columns:repeat(6,1fr);gap:6px">${L.slice(i, i + 30).map((r, j) => { const f = `tmp/egypt-img/all/${r.slug}.img`; return `<div><img style="width:100%;height:200px;object-fit:cover" src="data:image/${type(f)};base64,${readFileSync(f).toString("base64")}"><div style="height:36px;overflow:hidden"><b>${i + j + 1}${r.noindex ? "h" : ""}</b> ${r.name}</div></div>`; }).join("")}</body>`, { waitUntil: "load", timeout: 120000 });
  await p.screenshot({ path: `tmp/egypt-img/sheet-${i / 30 + 1}.png`, fullPage: true }); await p.close(); }
await b.close(); console.log("sheets", Math.ceil(L.length / 30));
