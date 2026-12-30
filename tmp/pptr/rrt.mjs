import { readFileSync } from "node:fs";
import { open, sleep } from "./h.mjs";
const { b, p } = await open();
await p.goto("https://search.google.com/test/rich-results", { waitUntil: "networkidle2" });
const tabs = await p.$$("[role=tab]");
await tabs[1].click();
await sleep(1500);
console.log(await p.evaluate(readFileSync("tmp/t10-snip.js", "utf8")));
await sleep(1000);
const btn = await p.evaluateHandle(() => [...document.querySelectorAll("[role=button],button")].find((e) => /test code/i.test(e.textContent) && e.offsetParent));
await btn.click();
for (let i = 0; i < 40; i++) { await sleep(2000); const t = await p.evaluate(() => document.body.innerText); if (/valid item|invalid item|went wrong|No items/i.test(t)) break; }
console.log(p.url());
console.log((await p.evaluate(() => document.body.innerText)).slice(0, 1500));
await b.close();
