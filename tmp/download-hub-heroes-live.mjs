import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const UA = "LadhaQuestImageAudit/1.0 (www.ladhaquest.com)";

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const recipes = (
  await fetchAll(
    "recipes?select=slug,name,country,image_url,status,noindex&country=in.(Gabon,Republic%20of%20the%20Congo,Tanzania,Uganda)&status=eq.published"
  )
).filter((r) => r.noindex !== true);

const outDir = resolve(root, "tmp/hub-heroes-live");
mkdirSync(outDir, { recursive: true });

const report = [];
for (const r of recipes) {
  const safe = r.slug.replace(/[^a-zA-Z0-9._-]+/g, "-");
  let ext = ".jpg";
  try {
    const u = new URL(r.image_url);
    const e = extname(u.pathname).toLowerCase();
    if ([".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(e)) ext = e === ".jpeg" ? ".jpg" : e;
  } catch {}
  const dest = resolve(outDir, `${safe}${ext}`);
  const row = { slug: r.slug, name: r.name, country: r.country, image_url: r.image_url, file: dest, ok: false };
  try {
    const res = await fetch(r.image_url, { headers: { "User-Agent": UA }, redirect: "follow" });
    row.status = res.status;
    row.contentType = res.headers.get("content-type");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(dest, buf);
    row.bytes = buf.length;
    row.ok = buf.length > 1000;
  } catch (err) {
    row.error = String(err.message || err);
  }
  report.push(row);
}

writeFileSync(resolve(root, "output/hub-heroes-live-download.json"), JSON.stringify({ count: report.length, report }, null, 2));
console.log(
  JSON.stringify(
    {
      count: report.length,
      ok: report.filter((r) => r.ok).length,
      failed: report.filter((r) => !r.ok).map((r) => ({ slug: r.slug, error: r.error, status: r.status })),
      byCountry: report.reduce((a, r) => {
        a[r.country] = (a[r.country] || 0) + 1;
        return a;
      }, {}),
    },
    null,
    2
  )
);
