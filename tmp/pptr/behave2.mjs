import puppeteer from "puppeteer-core";
import { readdirSync, readFileSync } from "node:fs";
const base = process.argv[2];
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = async (block) => {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.errs = [];
  p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 200)));
  await p.setViewport({ width: 1366, height: 900 });
  if (block !== undefined) {
    await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
    p.on("request", (r) => (p.block && /\/rest\/v1\//.test(r.url()) ? r.abort() : r.continue())); p.block = block;
  }
  return { ctx, p };
};
const snap = (p) => p.evaluate(() => {
  const m = document.querySelector("main").cloneNode(true);
  const heads = [...m.querySelectorAll("*")].filter((e) => /^(More from|Community|Reviews|Ratings)/.test(e.textContent || "") && e.children.length < 6);
  heads.forEach((h) => (h.closest(".rounded-lg.border") || h).remove()); m.querySelector("#reviews")?.remove();
  return { text: m.innerText || m.textContent, robots: document.querySelector("meta[name=robots]")?.content, title: document.title, desc: document.querySelector("meta[name=description]")?.content, canon: document.querySelector("link[rel=canonical]")?.href, img: document.querySelector("main img")?.src, ld: (document.querySelector('script[id^="recipe-schema"]')?.textContent || "").length };
});
const ready = (p, t = 20000) => p.waitForFunction(() => /Start cooking/.test(document.querySelector("main")?.textContent || "") && !document.querySelector("#seo-shell"), { timeout: t });

// A: page from embedded data (database blocked) equals the page after the database refresh.
const all = readdirSync("public/recipe").filter((s) => { try { return readFileSync(`public/recipe/${s}/index.html`, "utf8").includes("lq-recipe-data"); } catch { return false; } });
const noindex = all.filter((s) => readFileSync(`public/recipe/${s}/index.html`, "utf8").includes('content="noindex'));
const step = Math.floor(all.length / 36);
const sample = ["mhadjeb","injera"]; const unused = [...all.filter((_, i) => i % step === 0), ...noindex.slice(0, 4), "jollof-rice-nigeria", "injera", "mhadjeb", "zrir", "taameya"];
let same = 0; const diffs = [];
for (const s of new Set(sample)) {
  const out = [];
  for (const block of [true, false]) {
    const { ctx, p } = await open(block);
    try { await p.goto(`${base}/recipe/${s}`, { waitUntil: "load", timeout: 60000 }); await ready(p); await sleep(block ? 600 : 3500); out.push({ ...(await snap(p)), errs: p.errs }); } catch (e) { out.push({ fail: String(e).slice(0, 120), errs: p.errs }); }
    await ctx.close();
  }
  const bad = Object.keys(out[0]).filter((k) => JSON.stringify(out[0][k]) !== JSON.stringify(out[1][k]));
  if (bad.length || out[0].fail) {
    const [x, y] = out.map((o) => String(o.text || "")); let i = 0; while (i < x.length && x[i] === y[i]) i++;
    diffs.push(`${s}: ${bad.join(",")} ${out[0].fail || ""} | "${x.slice(i - 20, i + 60)}" vs "${y.slice(i - 20, i + 60)}" ${bad.includes("ld") ? out[0].ld + "/" + out[1].ld : ""} ${JSON.stringify(out.map((o) => o.errs))}`.replace(/\n/g, " / "));
  } else same++;
}
console.log(`A embedded = refreshed: ${same}/${new Set(sample).size} (of ${all.length} pages with data)`); diffs.forEach((d) => console.log("   ", d));

// B: scaling survives the refresh; C: moving between recipes and back.
{
  const { ctx, p } = await open(false);
  let hold = []; let holding = true; p.removeAllListeners("request");
  p.on("request", (r) => (holding && /\/rest\/v1\/recipes/.test(r.url()) ? hold.push(r) : r.continue()));
  await p.goto(`${base}/recipe/mhadjeb`, { waitUntil: "domcontentloaded" }); await ready(p);
  await p.evaluate(() => document.querySelector('button[aria-label="More servings"]').click());
  const val = () => p.evaluate(() => document.querySelector('button[aria-label="More servings"]').previousElementSibling.textContent);
  const before = await val(); holding = false; hold.forEach((r) => r.continue()); await sleep(3000);
  console.log("B servings after click", before, "→ after refresh", await val());
  await p.waitForFunction(() => /More from/.test(document.body.innerText), { timeout: 15000 });
  const next = await p.evaluate(() => { const a = [...document.querySelectorAll("a")].find((a) => /\/recipe\//.test(a.getAttribute("href") || "") && !/mhadjeb/.test(a.href) && a.querySelector("p")); a.click(); return a.getAttribute("href"); });
  await sleep(3500);
  const h = () => p.evaluate(() => [location.pathname, document.querySelector("h1")?.innerText, document.title].join(" | "));
  console.log("C clicked", next, "→", await h()); await p.goBack(); await sleep(3500); console.log("C back →", await h(), "errors", p.errs);
  await ctx.close();
}
// D: offline worker. First visit installs it; second visit must be the real recipe page; then offline.
{
  const { ctx, p } = await open();
  const cdp = await p.createCDPSession(); await cdp.send("Network.enable");
  await p.goto(`${base}/recipe/mhadjeb`, { waitUntil: "load" });
  const active = await p.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 60000))]); await new Promise((r) => setTimeout(r, 3000)); return !!r?.active; });
  await p.goto(`${base}/recipe/injera`, { waitUntil: "load" }); await ready(p);
  console.log("D worker active", active, "| controls page", await p.evaluate(() => !!navigator.serviceWorker.controller), "| second visit has embedded recipe", await p.evaluate(() => JSON.parse(document.getElementById("lq-recipe-data")?.textContent || "{}").recipe?.slug));
  await sleep(2500); await p.setOfflineMode(true);
  await p.goto(`${base}/recipe/injera`, { waitUntil: "domcontentloaded" }).catch((e) => console.log("offline nav", String(e).slice(0, 100)));
  await ready(p, 15000).catch(() => {}); console.log("D offline, visited recipe:", await p.evaluate(() => document.querySelector("h1")?.innerText));
  await p.goto(`${base}/recipe/mandazi`, { waitUntil: "domcontentloaded" }).catch((e) => console.log("offline nav", String(e).slice(0, 100)));
  await sleep(4000); console.log("D offline, unvisited recipe:", await p.evaluate(() => (document.querySelector("h1")?.innerText || document.body.innerText.slice(0, 80))));
  await ctx.close();
}
// E: other pages
for (const u of ["/", "/north-african-recipes", "/african-street-food", "/country/algeria", "/recipe-index", "/pantry", "/recipe/this-does-not-exist"]) {
  const { ctx, p } = await open(false); const r = await p.goto(base + u, { waitUntil: "load" }); await sleep(3500);
  console.log("E", u, r.status(), "|", await p.evaluate(() => [document.querySelector("h1")?.innerText?.slice(0, 60), "shell left " + !!document.querySelector("#seo-shell")].join(" | ")), "errors", p.errs); await ctx.close();
}
await b.close();

