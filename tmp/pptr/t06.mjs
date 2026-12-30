import { readFileSync } from "node:fs";
import { open, go, info, sleep, ready } from "./h.mjs";
import { allRelatedLinks, lessonNeighbours } from "../../src/lib/relatedLinks.mjs";
import { moreCollections } from "../../src/lib/collectionLinks.mjs";
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const shellLinks = (path, heading) => {
  const h = readFileSync(`public${path}/index.html`, "utf8");
  const m = h.match(new RegExp(`<h2>${heading}</h2>\\s*<ul>([\\s\\S]*?)</ul>`));
  return m ? [...m[1].matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)].map((x) => `${x[1]}|${dec(x[2])}`) : [];
};
const all = allRelatedLinks();
const froms = [...new Set(all.map((l) => l.from))];
let bad = 0;
for (const f of froms) {
  const want = all.filter((l) => l.from === f).map((l) => `${l.href}|${l.label}`);
  if (JSON.stringify(want) !== JSON.stringify(shellLinks(f, "Related reading"))) { bad++; console.log("SHELL", f); }
}
const kind = (f) => (f.split("/").length > 2 ? f.split("/")[1] : f);
const picked = new Map();
for (const f of froms) { const k = kind(f); const a = picked.get(k) || []; if (a.length < 2) a.push(f); picked.set(k, a); }
const { b, p } = await open();
for (const f of [...picked.values()].flat()) {
  await go(p, f, 300);
  await p.waitForSelector('nav[aria-label="Related reading"]', { timeout: 15000 }).catch(() => {});
  const got = await p.evaluate(() => [...document.querySelectorAll('nav[aria-label="Related reading"] a')].map((a) => `${a.getAttribute("href")}|${a.textContent}`));
  if (JSON.stringify(got) !== JSON.stringify(shellLinks(f, "Related reading"))) { bad++; console.log("APP", f, got); }
  for (const h of ["More lessons", "More collections", "More from the blog"]) {
    const want = shellLinks(f, h);
    if (!want.length) continue;
    const have = await p.evaluate(() => [...document.querySelectorAll("a")].map((a) => `${a.getAttribute("href")}|${a.textContent.trim()}`));
    const miss = want.filter((w) => !(have.includes(w) || (h === "More from the blog" && have.some((x) => x.startsWith(w.split("|")[0] + "|")))));
    if (miss.length) { bad++; console.log("MISS", f, h, miss, have.filter((x) => x.startsWith(miss[0].split("|")[0]))); }
  }
}
const f = froms.find((x) => x.startsWith("/blog/"));
await go(p, f, 500);
const target = await p.evaluate(() => { const a = document.querySelector('nav[aria-label="Related reading"] a'); a.click(); return a.getAttribute("href"); });
await sleep(1000); await ready(p, 1500);
const i = await info(p);
console.log("click", target, i.path, i.h1);
console.log(froms.length, "pages", all.length, "links", [...picked.values()].flat().length, "in browser", bad, "bad", p.errs);
await b.close();

