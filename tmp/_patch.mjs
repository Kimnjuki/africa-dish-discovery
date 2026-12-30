import { readFileSync, writeFileSync } from "node:fs";
let s = readFileSync("tmp/egypt-search.mjs", "utf8");
s = s.replace('if (!r) return []; const d = await r.json().catch(() => null);\n  return Object.values', 'if (!r) return []; const d = await r.json().catch(() => null); if (d?.error) { busy++; if (n < 2) { await wait(4000); return commons(q, n + 1); } return []; }\n  return Object.values');
s = s.replace("async function commons(q) {", "let busy = 0;\nasync function commons(q, n = 0) {");
s = s.replace("for (const c of await openverse(qs[qs.length - 1])) if (!seen.has(c.full)) { seen.add(c.full); list.push(c); }\n  await wait(3200);", "for (const q of [...new Set([qs[0], qs[qs.length - 1]])]) { for (const c of await openverse(q)) if (!seen.has(c.full)) { seen.add(c.full); list.push(c); } await wait(3200); }");
s = s.replace("console.log(slug, pick.length)", "console.log(slug, pick.length, 'busy', busy)");
writeFileSync("tmp/egypt-search.mjs", s); console.log(/n < 2/.test(s), /n = 0/.test(s), /\[qs\[0\]/.test(s));
