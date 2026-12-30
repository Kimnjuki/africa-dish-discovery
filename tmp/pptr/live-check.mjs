import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plans = JSON.parse(readFileSync("output/recipe-step-copies-2026-12-29.json", "utf8")).plans;
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
for (const base of ["http://localhost:4308", "https://www.ladhaquest.com"]) for (const s of ["sambusa", "sayadeya-rice", "derere-zimbabwe"]) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.goto(`${base}/recipe/${s}`, { waitUntil: "load" }); await sleep(5000);
  const want = plans.find((x) => x.slug === s).steps.map((x) => x.instruction);
  console.log(base.includes("local") ? "new build" : "live now ", s, await p.evaluate((w) => { const t = document.querySelector("main").textContent.replace(/\s+/g, " "); return `${w.filter((x) => t.includes(x.replace(/\s+/g, " "))).length}/${w.length} full steps on screen, codes ${/\\u[0-9a-f]{4}/i.test(t)}, static page left ${!!document.querySelector("#seo-shell")}`; }, want));
  await ctx.close();
}
const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
await p.goto("https://www.ladhaquest.com/recipe/mhadjeb", { waitUntil: "load" });
const st = await p.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 60000))]); await new Promise((r) => setTimeout(r, 4000)); const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).length; return { active: !!r?.active, out }; });
console.log("live offline worker", JSON.stringify(st));
await p.goto("https://www.ladhaquest.com/recipe/injera", { waitUntil: "load" }); await sleep(3000);
console.log("second visit", await p.evaluate(() => [document.querySelector("h1")?.innerText, "embedded " + !!document.getElementById("lq-recipe-data"), document.querySelector("meta[name=robots]")?.content].join(" | ")), "errors", errs);
await b.close();
