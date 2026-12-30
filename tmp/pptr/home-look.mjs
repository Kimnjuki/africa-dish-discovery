import puppeteer from "puppeteer-core"; import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync("tmp/egypt-img", { recursive: true });
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 });
await p.evaluateOnNewDocument(() => { try { localStorage.setItem("onboarding_completed", "true"); } catch {} });
await p.goto("https://www.ladhaquest.com/", { waitUntil: "load", timeout: 60000 });
const grab = () => p.evaluate(() => [...document.querySelectorAll('main a[href^="/recipe/"], main a[href*="egypt"]')].map((a) => ({ href: a.getAttribute("href"), text: a.innerText.replace(/\s+/g, " ").slice(0, 90), section: a.closest("section")?.querySelector("h2")?.innerText, img: a.querySelector("img")?.currentSrc || a.closest(".card,[class*=rounded]")?.querySelector("img")?.currentSrc || null, ok: a.querySelector("img")?.naturalWidth })));
for (let y = 0; y < 14000; y += 700) { await p.evaluate((v) => window.scrollTo(0, v), y); await new Promise((r) => setTimeout(r, 450)); }
await new Promise((r) => setTimeout(r, 3000)); const out = { trending: await grab() };
for (const t of ["Under 30 Min", "Seasonal Picks", "Just Added"]) { await p.evaluate((t) => [...document.querySelectorAll("button")].find((b) => b.innerText.includes(t))?.click(), t); await new Promise((r) => setTimeout(r, 3500)); out[t] = (await grab()).filter((x) => /Cooking/i.test(x.section || "")); }
await p.screenshot({ path: "tmp/egypt-img/home.png", fullPage: true });
writeFileSync("tmp/egypt-img/home.json", JSON.stringify(out, null, 1)); for (const [k, v] of Object.entries(out)) { console.log("##", k); for (const x of v) console.log(" ", x.section, "|", x.href, "|", x.text, "|", x.img, x.ok); }
console.log("h2:", await p.evaluate(() => [...document.querySelectorAll("h2")].map((h) => h.innerText).join(" / "))); await b.close();
