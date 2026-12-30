import { open, go, info } from "./h.mjs";
const { b, p } = await open();
for (const path of ["/pantry", "/install", "/recipe/taameya", "/recipe/ful-medames", "/country/egypt"]) {
  await go(p, path);
  const i = await info(p);
  const t = await p.evaluate(() => !!document.querySelector('a[href="/recipe/taameya"]'));
  console.log(path, "|", i.robots, "|", i.h1, "| links taameya:", t);
}
console.log(p.errs);
await b.close();
