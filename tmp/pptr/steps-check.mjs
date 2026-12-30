import puppeteer from "puppeteer-core";
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
const log = JSON.parse(readFileSync("output/recipe-step-copies-2026-12-29.json", "utf8")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const un = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const ascii = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
let codes = 0; for (const s of readdirSync("public/recipe")) { const f = `public/recipe/${s}/index.html`; if (existsSync(f) && /\\u(?!003c)[0-9a-f]{4}/i.test(readFileSync(f, "utf8"))) codes++; }
let ok = 0; const bad = [], urls = [];
for (const p of log.plans) {
  const slug = existsSync(`public/recipe/${p.slug}/index.html`) ? p.slug : ascii(p.slug), f = `public/recipe/${slug}/index.html`;
  if (!existsSync(f)) { bad.push(p.slug + " no page"); continue; }
  urls.push(`https://www.ladhaquest.com/recipe/${slug}`);
  const h = readFileSync(f, "utf8"), want = p.steps.map((s) => s.instruction).join("|");
  const html = [...h.matchAll(/<li id="step\d+">([\s\S]*?)<\/li>/g)].map((m) => un(m[1])).join("|");
  const data = JSON.parse(h.match(/id="lq-recipe-data">([\s\S]*?)<\/script>/)[1]).recipe.steps.map((s) => s.instruction).join("|");
  const ld = [...h.matchAll(/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "Recipe").recipeInstructions.map((s) => s.text).join("|");
  html === want && data === want && ld === want ? ok++ : bad.push(`${slug} html ${html === want} data ${data === want} ld ${ld === want}`);
}
console.log(`pages with codes: ${codes} | correct in HTML, page data and search data: ${ok}/${log.plans.length}`, bad);
writeFileSync("output/indexnow-recipe-steps-2026-12-29.txt", urls.join("\n") + "\n");
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
for (const s of ["sambusa", "sayadeya-rice", "derere-zimbabwe"]) {
  const p = await b.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(`http://localhost:4307/recipe/${s}`, { waitUntil: "load" }); await sleep(4000);
  console.log(s, "on screen:", await p.evaluate(() => { const l = [...document.querySelectorAll('main li[id^="step"]')]; return l.length + " steps: " + (l[0]?.innerText || "").replace(/\n/g, " ").slice(0, 110); }), errs); await p.close();
}
const meat = new Set(JSON.parse(readFileSync("tmp/diet-tags.json", "utf8")).vegetarian.map(([s]) => s));
const lp = await b.newPage(); await lp.goto("https://www.ladhaquest.com/vegetarian-african-recipes", { waitUntil: "load" }); await sleep(6000);
const links = await lp.evaluate(() => [...new Set([...document.querySelectorAll('main a[href*="/recipe/"]')].map((a) => a.getAttribute("href").split("/recipe/")[1]))]);
console.log("live vegetarian page lists", links.length, "| with meat or fish:", links.filter((s) => meat.has(s) || meat.has(decodeURIComponent(s))));
let kw = 0; for (const s of meat) { const f = `public/recipe/${existsSync(`public/recipe/${s}`) ? s : ascii(s)}/index.html`; if (existsSync(f) && /"keywords":"[^"]*\bveg(an|etarian)\b/i.test(readFileSync(f, "utf8"))) kw++; }
console.log("meat/fish recipes whose search data says vegan or vegetarian:", kw, "of", meat.size);
await b.close();
const live = await (await fetch("https://www.ladhaquest.com/recipe/sambusa")).text(); console.log("88029c61 live:", live.includes("lq-recipe-data"));
