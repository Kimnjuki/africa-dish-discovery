import puppeteer from "puppeteer-core";
export const base = process.env.BASE || "http://127.0.0.1:8099";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function open(width = 1280, height = 900) {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const p = await b.newPage();
  p.errs = []; p.bad = [];
  p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 200)));
  p.on("response", (r) => { if (r.status() >= 400 && /rest\/v1/.test(r.url())) p.bad.push(r.status() + " " + decodeURIComponent(r.url()).slice(0, 250)); });
  await p.setViewport({ width, height });
  await p.setBypassServiceWorker(true);
  await p.evaluateOnNewDocument(() => { localStorage.setItem("ladhaquest_cookie_preferences", JSON.stringify({ essential: true, necessary: true, analytics: false, marketing: false, functional: false })); });
  return { b, p };
}
export async function ready(p, extra = 1500) {
  await p.waitForFunction(() => !document.querySelector("#seo-shell") && document.querySelector("h1"), { timeout: 40000 }).catch(() => {});
  await sleep(extra);
}
export async function go(p, path, extra) { await p.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60000 }); await ready(p, extra); }
export const info = (p) => p.evaluate(() => ({
  path: location.pathname, title: document.title,
  robots: [...document.querySelectorAll("meta[name=robots]")].map((m) => m.content).join("|"),
  canon: document.querySelector("link[rel=canonical]")?.getAttribute("href"),
  h1: [...document.querySelectorAll("h1")].map((h) => h.textContent),
  ld: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { try { const o = JSON.parse(s.textContent); return (o["@graph"] || [o].flat()).map((x) => (s.id || "") + ":" + x["@type"]); } catch { return ["INVALID"]; } }),
}));
export const ld = (p) => p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const o = JSON.parse(s.textContent); return (o["@graph"] || [o].flat()).map((x) => ({ _id: s.id, ...x })); }));
export async function clickText(p, re, sel = "a,button") {
  const ok = await p.evaluate((src, sel) => { const e = [...document.querySelectorAll(sel)].find((e) => new RegExp(src, "i").test(e.textContent)); e?.click(); return !!e; }, re, sel);
  if (!ok) throw new Error("no element " + re);
}
export const hrefs = (p, sel = "a") => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((a) => a.getAttribute("href")), sel);
