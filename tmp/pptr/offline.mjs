import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
const base = "http://localhost:4304", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 1. every asset a shell references exists
const miss = new Set(); let n = 0, withData = 0, preload = 0;
for (const s of readdirSync("public/recipe")) {
  const f = `public/recipe/${s}/index.html`; if (!existsSync(f)) continue; n++;
  const h = readFileSync(f, "utf8"); if (h.includes('id="lq-recipe-data"')) withData++; if (/data-lq-route[^>]*RecipeDetail-/.test(h)) preload++;
  for (const m of h.matchAll(/\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)/g)) if (!existsSync("dist" + m[0])) miss.add(`${s} ${m[0]}`);
  const j = h.match(/id="lq-recipe-data">([\s\S]*?)<\/script>/)?.[1]; if (j) { const o = JSON.parse(j).recipe; for (const k of ["created_by", "rights_notes", "diet_claims_verified_by"]) if (k in o) miss.add(`${s} leaks ${k}`); }
}
console.log("shells", n, "with data", withData, "with preload", preload, "problems", [...miss].slice(0, 5), miss.size);
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
// 2. structured data difference
const srv = spawn("node", ["tmp/pptr/serve.mjs", "4304", "."]); await sleep(1500);
{
  const p = await b.newPage(); await p.setBypassServiceWorker(true); const out = [];
  for (const wait of [0, 4000]) {
    await p.setRequestInterception(true); p.removeAllListeners("request"); p.on("request", (r) => (!wait && /rest\/v1/.test(r.url()) ? r.abort() : r.continue()));
    await p.goto(`${base}/recipe/agira-aka-firinda-uganda`, { waitUntil: "load" }); await sleep(wait || 800);
    out.push(await p.evaluate(() => JSON.parse(document.querySelector('script[id^="recipe-schema"]').textContent)));
  }
  for (const k of new Set([...Object.keys(out[0]), ...Object.keys(out[1])])) if (JSON.stringify(out[0][k]) !== JSON.stringify(out[1][k])) console.log("ld differs:", k, "\n  embedded ", JSON.stringify(out[0][k])?.slice(0, 420), "\n  refreshed", JSON.stringify(out[1][k])?.slice(0, 420));
  await p.close();
}
// 3. offline for real: server process killed
const p = await b.newPage();
await p.goto(`${base}/recipe/mhadjeb`, { waitUntil: "load" });
await p.evaluate(async () => { await navigator.serviceWorker.ready; }); await sleep(3000);
await p.goto(`${base}/recipe/injera`, { waitUntil: "load" }); await sleep(3000);
srv.kill(); await sleep(800);
for (const s of ["injera", "baklawa"]) {
  await p.goto(`${base}/recipe/${s}`, { waitUntil: "domcontentloaded" }).catch((e) => console.log("nav failed", String(e).slice(0, 90)));
  await sleep(5000);
  console.log("server off:", s, "→", await p.evaluate(() => [document.querySelector("h1")?.innerText, "embedded " + !!document.getElementById("lq-recipe-data"), "start button " + /Start cooking/.test(document.body.innerText)].join(" | ")));
}
await b.close();
