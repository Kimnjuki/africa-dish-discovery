import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const res = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,country,image_url&or=(slug.eq.djaj-mqualli,slug.ilike.*mqualli*,name.ilike.*Mqualli*,slug.eq.chicken-preserved-lemon-olives-tagine-morocco)&limit=20`,
  { headers }
);
const rows = await res.json();
console.log(JSON.stringify(rows, null, 2));

for (const r of rows) {
  if (!r.image_url) continue;
  try {
    const h = await fetch(r.image_url, { method: "HEAD", redirect: "follow" });
    console.log({
      slug: r.slug,
      status: h.status,
      type: h.headers.get("content-type"),
      host: new URL(r.image_url).hostname,
      path: r.image_url.slice(0, 140),
    });
  } catch (e) {
    console.log({ slug: r.slug, err: String(e.message || e) });
  }
}
