import { readFileSync, writeFileSync } from "node:fs";
const f = "scripts/prerender-seo.mjs"; let s = readFileSync(f, "utf8");
const re = /<ul>\$\{extraCollectionLinks\(\)\r?\n\s+\.map\(\r?\n\s+\(\[slug, title\]\) =>\r?\n\s+`[^`]*`\r?\n\s+\)/;
if (!re.test(s)) throw new Error("no match");
s = s.replace(re, () => "<ul>${COLLECTION_LINKS.map((c) => `<li><a href=\"${escapeHtml(c.href)}\">${escapeHtml(c.label)}</a></li>`)"); writeFileSync(f, s);
const c = "tmp/rebuild-chain.mjs"; let t = readFileSync(c, "utf8"); if (!t.includes("fetch failed")) t = t.replace("ok = r.status === 0;", 'ok = r.status === 0 && !/fetch failed|skipping recipe/.test(`${r.stdout}${r.stderr}`);'); writeFileSync(c, t);
