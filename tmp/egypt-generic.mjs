import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p, init = {}) => { const r = await fetch(`${url}/rest/v1/${p}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const rows = await api("recipes?select=slug,country,image_url,status,noindex&image_url=like.*og-image*&status=eq.published&order=slug");
console.log("published recipes on the generic picture:", rows.map((r) => `${r.slug} (${r.country}, ${r.noindex ? "hidden" : "PUBLIC"})`).join("; ") || "none");
const mine = rows.filter((r) => ["lemon-saffron-couscous", "carob-ice-cream", "date-chutney"].includes(r.slug));
const log = "output/egypt-recipe-photos-2026-12-29.json", j = JSON.parse(readFileSync(log, "utf8"));
for (const r of mine) if (!j.before.some((b) => b.slug === r.slug)) { j.before.push({ slug: r.slug, image_url: r.image_url, status: r.status, noindex: r.noindex }); j.removed.push(r.slug); }
writeFileSync(log, JSON.stringify(j, null, 2));
for (const r of mine) await api(`recipes?slug=eq.${r.slug}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ image_url: null, updated_at: new Date().toISOString() }) });
console.log("cleared", mine.map((r) => r.slug).join(", "));
