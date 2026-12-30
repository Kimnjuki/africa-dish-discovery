import { readdirSync, readFileSync, statSync } from "node:fs";
import { open, go, info } from "./h.mjs";
const { b, p } = await open();
let bad = 0, n = 0;
for (const d of ["blog", "academy", "collections"]) for (const s of readdirSync(`public/${d}`)) {
  if (!statSync(`public/${d}/${s}`).isDirectory()) continue;
  const shell = readFileSync(`public/${d}/${s}/index.html`, "utf8").match(/<title>(.*?)<\/title>/)[1].replace(/&amp;/g, "&");
  await go(p, `/${d}/${s}`, 400);
  const { title } = await info(p); n++;
  if (title !== shell || shell.length > 60 || /[-\s]$/.test(shell) || (shell.match(/\|/g) || []).length > 1) { bad++; console.log("MISMATCH", s, "|", shell, "|", title); }
  else if (n % 6 === 0) console.log(shell);
}
console.log(n, "checked", bad, "bad", p.errs);
await b.close();
