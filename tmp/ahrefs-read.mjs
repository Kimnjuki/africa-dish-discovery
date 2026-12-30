import { readFileSync, readdirSync } from "node:fs";
const dir = "C:/Users/Administrator/Downloads/";
const files = readdirSync(dir).filter((f) => /^ladhaquest_28-dec-2026_.*2026-12-29_14-.*\.csv$/.test(f) || f === "www.ladhaquest.com_FailingUrls_12_29_2026.csv");
export function parse(path) {
  const b = readFileSync(path); let s = b[0] === 0xff && b[1] === 0xfe ? b.toString("utf16le") : b.toString("utf8"); s = s.replace(/^\uFEFF/, "");
  const first = s.split(/\r?\n/)[0]; const d = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const rows = []; let row = [], c = "", q = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === d) { row.push(c); c = ""; } else if (ch === "\n") { row.push(c.replace(/\r$/, "")); rows.push(row); row = []; c = ""; } else c += ch; }
  if (c || row.length) { row.push(c); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ""])));
}
if (process.argv[1].endsWith("ahrefs-read.mjs")) for (const f of files) {
  const rows = parse(dir + f); console.log(`\n######## ${f}\nrows ${rows.length}\ncolumns: ${Object.keys(rows[0] || {}).join(" | ")}`);
  for (const r of rows.slice(0, 6)) console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => v !== "").map(([k, v]) => [k, v.slice(0, 220)]))));
  const u = rows.map((r) => r.URL || r["Page URL"] || r.Url || Object.values(r).find((v) => /^https?:/.test(v)) || ""); const g = {}; for (const x of u) { const k = "/" + (x.replace(/^https?:\/\/[^/]+\/?/, "").split("/")[0] || "(home)"); g[k] = (g[k] || 0) + 1; } console.log("by section", JSON.stringify(g));
}
