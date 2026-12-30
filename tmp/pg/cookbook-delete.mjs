// Clears cookbooks/egypt photos from draft recipes, then permanently deletes that folder. Other cookbook folders are not touched.
import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const J = { "Content-Type": "application/json" }; const PRE = "cookbooks/egypt";
const refs = () => api(`rest/v1/recipes?select=id,slug,country,status,noindex,image_url&image_url=like.*/cookbooks/egypt/*&limit=1000`);
const list = () => api("storage/v1/object/list/recipe-uploads", { method: "POST", headers: J, body: JSON.stringify({ prefix: PRE, limit: 1000, offset: 0 }) });
const rows = await refs(), files = (await list()).filter((x) => x.id).map((x) => `${PRE}/${x.name}`);
console.log("rows", rows.length, "published among them", rows.filter((r) => r.status === "published").length, "files", files.length);
if (rows.some((r) => r.status === "published")) throw new Error("a published recipe still uses one");
if (!process.argv.includes("--apply")) process.exit(0);
writeFileSync("output/egypt-cookbook-photos-deleted-2026-12-30.json", JSON.stringify({ rows, files }, null, 2));
for (const r of rows) await api(`rest/v1/recipes?id=eq.${r.id}`, { method: "PATCH", headers: { ...J, Prefer: "return=minimal" }, body: JSON.stringify({ image_url: null }) });
const left = await refs(); console.log("rows still pointing", left.length); if (left.length) throw new Error("not all cleared, nothing deleted");
for (let i = 0; i < files.length; i += 50) await api("storage/v1/object/recipe-uploads", { method: "DELETE", headers: J, body: JSON.stringify({ prefixes: files.slice(i, i + 50) }) });
console.log("files left", (await list()).filter((x) => x.id).length, "| sample now", (await fetch(`${url}/storage/v1/object/public/recipe-uploads/${files[0]}?x=${Date.now()}`)).status);
