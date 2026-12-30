import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const U = env.VITE_SUPABASE_URL || env.SUPABASE_URL, K = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const r = await fetch(`${U}/rest/v1/recipes?country=ilike.*egypt*&select=slug,name,status,noindex,image_url&order=slug&limit=1000`, { headers: { apikey: K, Authorization: `Bearer ${K}` } });
const rows = await r.json();
if (!Array.isArray(rows)) { console.log(r.status, rows); process.exit(1); }
console.log("total", rows.length);
for (const x of rows) console.log(x.status === "published" && !x.noindex ? "PUB" : x.status === "published" ? "HID" : "DRF", x.slug, "|", x.name, "|", (x.image_url || "NULL").replace(/^https?:\/\/[^/]+\/storage\/v1\/object\/public\//, "~"));
const T = JSON.parse(readFileSync("tmp/egypt-img/tree.json", "utf8"));
console.log("tree sample", JSON.stringify(T[0]));
const TC = JSON.parse(readFileSync("tmp/egypt-img/tree-cand.json", "utf8")); console.log("tree-cand sample", JSON.stringify(Array.isArray(TC) ? TC[0] : Object.entries(TC)[0]).slice(0, 700));
const arr = Array.isArray(TC) ? TC : Object.values(TC).flat(); for (const n of [52, 54, 55, 56, 57, 60, 80, 102, 108, 132, 141, 151, 171]) { const y = arr.find((z) => z.id === n || z.id === "t" + n); console.log("t" + n, y?.title, "|", y?.license); }
const C = JSON.parse(readFileSync("tmp/egypt-img/candidates.json", "utf8")); console.log("cand keys", Object.keys(C).length, JSON.stringify(Object.entries(C)[0]).slice(0, 900));

