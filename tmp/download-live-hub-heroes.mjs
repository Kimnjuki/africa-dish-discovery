import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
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
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const dir = resolve(root, "tmp/hub-heroes");
mkdirSync(dir, { recursive: true });

const countries = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const or = countries.map((c) => `country.eq.${encodeURIComponent(c)}`).join(",");
const res = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,country,image_url&status=eq.published&noindex=eq.false&or=(${or})`,
  { headers }
);
const rows = await res.json();
const report = [];
for (const row of rows) {
  const dest = resolve(dir, `${row.slug}.jpg`);
  try {
    const img = await fetch(row.image_url, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
    const buf = Buffer.from(await img.arrayBuffer());
    writeFileSync(dest, buf);
    report.push({ slug: row.slug, name: row.name, country: row.country, ok: img.ok && buf.length > 2000, bytes: buf.length, host: (() => { try { return new URL(row.image_url).hostname; } catch { return ""; } })() });
  } catch (err) {
    report.push({ slug: row.slug, ok: false, error: String(err) });
  }
}
writeFileSync(resolve(root, "output/hub-heroes-download.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ n: report.length, ok: report.filter((r) => r.ok).length, fail: report.filter((r) => !r.ok).map((r) => r.slug) }, null, 2));
