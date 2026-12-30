import { open, go, info, ready, sleep, clickText } from "./h.mjs";
const { b, p } = await open(390, 800);
await go(p, "/this-does-not-exist");
console.log(await info(p));
await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Reject All"))?.click());
await p.screenshot({ path: "tmp/t04.png" });
await clickText(p, "Recipes by country", "main a");
await sleep(2500);
console.log(await info(p));
for (const u of ["/auth", "/challenges", "/country/kenya", "/recipe/nope-nope"]) { await go(p, u); console.log(await info(p)); }
console.log(p.errs);
await b.close();
