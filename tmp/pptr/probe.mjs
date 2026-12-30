import puppeteer from "puppeteer-core";
const base = process.argv[2]; const slugs = process.argv[3].split(",");
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
for (const s of slugs) {
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage(); await p.setViewport({ width: 1366, height: 768 });
  const errs = [], bad = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  p.on("console", (m) => m.type() === "error" && errs.push("console " + m.text().slice(0, 200)));
  p.on("response", (r) => r.status() >= 400 && bad.push(r.status() + " " + r.url().slice(0, 140)));
  const r = await p.goto(`${base}/recipe/${s}`, { waitUntil: "load", timeout: 90000 }).catch((e) => console.log(s, String(e)));
  await new Promise((r) => setTimeout(r, 7000));
  const i = await p.evaluate(() => ({ url: location.pathname, title: document.title, h1: document.querySelector("h1")?.innerText, robots: document.querySelector("meta[name=robots]")?.content, shell: !!document.querySelector("#seo-shell"), start: /Start cooking/.test(document.body.innerText), main: (document.querySelector("main")?.innerText || "").slice(0, 160).replace(/\n/g, " / ") }));
  console.log(s, r?.status(), JSON.stringify(i), "\n  errors", errs, "\n  bad", bad);
  await ctx.close();
}
await b.close();
