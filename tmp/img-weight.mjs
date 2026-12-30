import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = await (await fetch(`${url}/rest/v1/recipes?select=slug,image_url&status=eq.published&noindex=eq.false&country=ilike.egypt&order=slug`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
const out = await Promise.all(rows.filter((r) => r.image_url).map(async (r) => { const t = Date.now(); try { const x = await fetch(r.image_url); const b = await x.arrayBuffer(); return [Math.round(b.byteLength / 1024), x.status, Date.now() - t, x.headers.get("content-type"), r.slug]; } catch (e) { return [0, e.message, 0, "", r.slug]; } }));
out.sort((a, b) => b[0] - a[0]); console.log("photos", out.length, "| not ok", out.filter((o) => o[1] !== 200 || !/^image\//.test(o[3])).length, "| total KB", out.reduce((a, b) => a + b[0], 0), "| slowest ms", Math.max(...out.map((o) => o[2]))); console.log(out.slice(0, 12).map((o) => o.join(" ")).join("\n"));
console.log("no photo", rows.filter((r) => !r.image_url).map((r) => r.slug).join(", "));
const src = readFileSync("src/lib/imageUrl.mjs", "utf8"); console.log(src.slice(0, 2500));
