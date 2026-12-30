// node tmp/pptr/measure.mjs <base> <runs> [slug,slug]
import puppeteer from "puppeteer-core";
const base = process.argv[2] || "https://www.ladhaquest.com";
const runs = Number(process.argv[3] || 5);
const slugs = (process.argv[4] || "mhadjeb,ugali,zrir").split(",");
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor(s.length / 2)] * 100) / 100 : null; };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const profiles = {
  desktop: { vp: { width: 1366, height: 768 } },
  phone: { vp: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, cpu: 4, net: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 } },
};
for (const [pn, p] of Object.entries(profiles)) for (const slug of slugs) {
  const R = [];
  for (let i = 0; i < runs; i++) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    await page.setViewport(p.vp);
    const c = await page.createCDPSession();
    await c.send("Network.enable");
    await c.send("Network.setBypassServiceWorker", { bypass: true });
    if (p.net) await c.send("Network.emulateNetworkConditions", p.net);
    if (p.cpu) await c.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
    await page.evaluateOnNewDocument(() => {
      const m = (window.__m = { states: [], cls: 0 });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { m.lcp = e.startTime; m.lcpEl = (e.element?.tagName || "") + " " + (e.element?.innerText || e.url || "").slice(0, 40); } }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
      const tick = () => {
        const s = document.querySelector("#seo-shell") ? "static" : /Start cooking/.test(document.querySelector("main")?.textContent || "") ? "recipe" : document.querySelector(".animate-pulse") ? "greyboxes" : document.querySelector(".animate-spin") ? "spinner" : "blank";
        const last = m.states[m.states.length - 1];
        if (!last || last.s !== s) m.states.push({ s, t: Math.round(performance.now()) });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    try {
      await page.goto(`${base}/recipe/${slug}`, { waitUntil: "load", timeout: 90000 });
      await page.waitForFunction(() => window.__m.states.some((x) => x.s === "recipe"), { timeout: 60000 });
      await new Promise((r) => setTimeout(r, p.cpu ? 5000 : 3000));
      const m = await page.evaluate(() => ({ ...window.__m, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
      const at = m.states.find((x) => x.s === "recipe").t;
      const firstNonStatic = m.states.find((x) => ["spinner", "greyboxes"].includes(x.s))?.t;
      R.push({ fcp: m.fcp, lcp: m.lcp, cls: m.cls, recipe: at, gap: firstNonStatic ? at - firstNonStatic : 0, lcpEl: m.lcpEl, states: m.states, errs });
    } catch (e) { console.log("run failed", slug, String(e).slice(0, 120)); }
    await ctx.close();
  }
  const last = R[R.length - 1];
  console.log(`${pn.padEnd(8)}${slug.padEnd(10)} FCP ${med(R.map((r) => r.fcp))} | recipe usable ${med(R.map((r) => r.recipe))} | spinner+grey ${med(R.map((r) => r.gap))} | LCP ${med(R.map((r) => r.lcp))} (${last?.lcpEl}) | CLS ${med(R.map((r) => r.cls))}`);
  console.log(`   ${last?.states.map((x) => `${x.s}@${x.t}`).join(" → ")}${last?.errs.length ? " | errors " + last.errs.join(" ; ") : ""}`);
}
await browser.close();
