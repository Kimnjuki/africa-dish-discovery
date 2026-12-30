import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try { for (const path of ["/recipe/red-red-ghanaian-bean-stew", "/recipe/tuwo-shinkafa-niger", "/recipe/crab-sayadeya", "/recipe/chapman-nigeria"]) {
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 }); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
  await p.goto("https://www.ladhaquest.com" + path, { waitUntil: "load", timeout: 60000 }); await new Promise((r) => setTimeout(r, 6000));
  console.log(path, "errors", errs.length, errs[0] || "", JSON.stringify(await p.evaluate(() => { const s = [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => { try { return JSON.parse(x.textContent); } catch { return null; } }).filter((x) => x?.["@type"] === "Recipe"); const t = document.body.innerText; return { h1: document.querySelector("h1")?.innerText, recipes: s.length, steps: s[0]?.recipeInstructions?.length, allStepsShown: s[0]?.recipeInstructions?.every((i) => t.includes(i.text)), cook: s[0]?.cookTime }; })));
  if (path.includes("red-red")) await p.screenshot({ path: "tmp/live-redred.png" }); await p.close();
} } finally { await b.close(); }
