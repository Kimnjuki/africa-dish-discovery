import { readFileSync } from "node:fs";
import { open, go, ld, sleep, ready } from "./h.mjs";
const L = JSON.parse(readFileSync("data/content-dates.json", "utf8"));
const { b, p } = await open();
let bad = 0;
const check = async (path, type) => {
  await p.waitForFunction(() => [...document.querySelectorAll("time")].length > 0, { timeout: 10000 }).catch(() => {});
  await sleep(800);
  const s = await p.evaluate(() => ({
    path: location.pathname,
    vis: [...document.querySelectorAll("p")].filter((e) => /^Updated /.test(e.textContent) && e.querySelector("time")).map((e) => e.textContent),
    pub: document.querySelector('meta[property="article:published_time"]')?.content,
    mod: document.querySelector('meta[property="article:modified_time"]')?.content,
  }));
  const html = readFileSync(`public${path}/index.html`, "utf8");
  const shellVis = html.match(/<p data-lq-updated>([\s\S]*?)<\/p>/)?.[1].replace(/<[^>]+>/g, "");
  const nodes = type ? (await ld(p)).filter((n) => n["@type"] === type) : [];
  const ok = s.path === path && s.vis.length === 1 && s.vis[0] === shellVis && s.pub === L[path].datePublished && s.mod === L[path].dateModified && (!type || (nodes.length && nodes.every((n) => n.dateModified === L[path].dateModified)));
  if (!ok) bad++;
  console.log(ok ? "ok " : "BAD", path, JSON.stringify(s), nodes.map((n) => n._id + ":" + n.dateModified).join(","));
};
const nav = async (path) => {
  await p.evaluate((path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); }, path);
  await sleep(500); await ready(p, 800);
};
await go(p, "/recipe/chapati"); await check("/recipe/chapati", "Recipe");
await nav("/recipe/githeri-kenya"); await check("/recipe/githeri-kenya", "Recipe");
await nav("/blog/nigerian-suya-recipe"); await check("/blog/nigerian-suya-recipe", "BlogPosting");
await nav("/about");
const left = await p.evaluate(() => document.querySelectorAll('meta[property$="_time"]').length);
if (left) bad++;
console.log("left on /about", left);
for (const [path, t] of [["/blog/ethiopian-doro-wat-recipe", "BlogPosting"], ["/academy/safe-fermentation-basics"], ["/guides/ugali-vs-fufu"], ["/african-staple-foods"]]) { await go(p, path, 500); await check(path, t); }
await go(p, "/kenyan-recipes", 500);
console.log("pillar dates", await p.evaluate(() => document.querySelectorAll('meta[property$="_time"]').length));
console.log("bad", bad, p.errs);
await b.close();
