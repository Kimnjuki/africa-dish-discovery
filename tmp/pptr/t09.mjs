import { readFileSync, readdirSync } from "node:fs";
import { open, go, ld, sleep, ready } from "./h.mjs";
import { validate } from "../validate.mjs";
const isA = (n) => /Article|BlogPosting/.test(n["@type"]);
const paths = [...["guides", "academy", "blog"].flatMap((d) => readdirSync(`public/${d}`).filter((s) => !s.includes(".")).map((s) => `/${d}/${s}`)), "/african-staple-foods", "/african-breakfast-recipes"];
const { b, p } = await open();
let bad = 0;
const norm = (o) => JSON.stringify(Object.keys(o).filter((k) => k !== "_id").sort().map((k) => [k, o[k]]));
for (const path of paths) {
  const shell = [...readFileSync(`public${path}/index.html`, "utf8").matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).filter(isA);
  await go(p, path, 300);
  const app = (await ld(p)).filter(isA);
  if (shell.length !== 1 || app.length !== 1 || norm(shell[0]) !== norm(app[0])) { bad++; console.log("BAD", path, JSON.stringify(shell), JSON.stringify(app)); }
}
await go(p, "/guides/ugali-vs-fufu", 300);
const nav = async (path) => { await p.evaluate((path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); }, path); await sleep(500); await ready(p, 800); return (await ld(p)).filter(isA).map((n) => n.url + " " + n.dateModified); };
console.log(await nav("/academy/safe-fermentation-basics"), await nav("/about"));
console.log(paths.length, "checked", bad, "bad", p.errs);
await b.close();
for (const path of paths.filter((x) => !x.startsWith("/blog/") || x.includes("suya"))) {
  const r = await validate(readFileSync(`public${path}/index.html`, "utf8"));
  console.log(path, JSON.stringify(r));
  await sleep(1200);
}
