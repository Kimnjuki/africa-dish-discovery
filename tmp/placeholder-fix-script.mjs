import { readFileSync, writeFileSync } from "node:fs";
const f = "scripts/apply-placeholder-recipe-fixes.mjs";
const raw = readFileSync(f, "utf8"), crlf = raw.includes("\r\n");
let t = raw.replace(/\r\n/g, "\n");
const sub = (a, b) => { if (t.split(a).length !== 2) throw new Error(`anchor: ${a.slice(0, 60)}`); t = t.replace(a, () => b); };
t = t.replaceAll("history_sources: null,", "history_sources: [],");
sub(`import { mkdirSync, readFileSync, writeFileSync } from "node:fs";`, `import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";`);
sub(`  writeFileSync(out, \`\${JSON.stringify({ startedAt: new Date().toISOString(), changes, structured }, null, 2)}\\n\`, { flag: "wx" });`,
`  if (existsSync(out)) {
    // Re-run after a partial write: keep the originals captured the first time.
    const first = JSON.parse(readFileSync(out, "utf8"));
    for (const [now, then] of [[changes, first.changes], [structured, first.structured]]) {
      for (const row of now) row.before = then.find((r) => r.slug === row.slug)?.before ?? row.before;
    }
  }
  writeFileSync(out, \`\${JSON.stringify({ writtenAt: new Date().toISOString(), changes, structured }, null, 2)}\\n\`);`);
writeFileSync(f, crlf ? t.replace(/\n/g, "\r\n") : t);
