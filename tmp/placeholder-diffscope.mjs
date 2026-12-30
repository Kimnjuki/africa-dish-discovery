import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const parts = execSync("git diff -U0 -- public/recipe", { maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "ignore"] }).toString().split("diff --git ").slice(1);
const log = JSON.parse(readFileSync("output/placeholder-recipe-fixes-2026-12-29.json", "utf8"));
const touched = new Set(log.changes.map((c) => c.slug));
const pick = (x, sign, re) => x.split("\n").filter((l) => l[0] === sign).map((l) => (l.match(re) || [])[1]).filter(Boolean).join("|");
const n = { files: parts.length, deleted: 0, time: 0, desc: 0, title: 0 }; const ex = [], urls = new Set();
for (const x of parts) {
  const slug = (x.match(/public\/recipe\/([^/]+)\//) || [])[1];
  if (/^deleted file/m.test(x)) { n.deleted++; continue; }
  const ch = (re) => pick(x, "-", re) !== pick(x, "+", re);
  const t = ch(/"totalTime":"(PT\d+M)"/), d = ch(/<meta name="description" content="([^"]*)"/);
  if (ch(/<title>([^<]*)</)) n.title++;
  if (t) { n.time++; if (!touched.has(slug) && ex.length < 6) ex.push(`${slug} ${pick(x, "-", /"totalTime":"(PT\d+M)"/)}→${pick(x, "+", /"totalTime":"(PT\d+M)"/)}`); }
  if (d) n.desc++;
  if ((t || d) && !touched.has(slug)) urls.add(slug);
}
console.log(n, "other pages with new time/description:", urls.size, ex);
const list = [...touched, ...urls].map((s) => `https://www.ladhaquest.com/recipe/${s}`);
writeFileSync("output/indexnow-placeholder-2026-12-29.txt", list.join("\n") + "\n");
console.log("IndexNow list:", list.length);
const secret = readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /SECRET|SERVICE|KEY/.test(l.split("=")[0]) && !/PUBLISHABLE|ANON|INDEXNOW/.test(l.split("=")[0])).map((l) => l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")).filter((v) => v.length > 12);
for (const f of ["scripts/apply-placeholder-recipe-fixes.mjs", "output/placeholder-recipe-fixes-2026-12-29.json", "output/placeholder-recipes-2026-12-29.csv", "output/indexnow-placeholder-2026-12-29.txt"]) console.log(f, "secrets:", secret.some((s) => readFileSync(f, "utf8").includes(s)));
