/**
 * Inventory Morocco recipe image coverage.
 * node scripts/_inventory-morocco-images.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll() {
  const pageSize = 200;
  let from = 0;
  const rows = [];
  while (true) {
    const res = await fetch(
      `${url}/rest/v1/recipes?select=id,slug,name,country,image_url,category,item_type&country=eq.Morocco&order=slug.asc&offset=${from}&limit=${pageSize}`,
      { headers }
    );
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

const rows = await fetchAll();
const withImage = rows.filter((r) => r.image_url && String(r.image_url).trim());
const nulls = rows.filter((r) => !r.image_url || !String(r.image_url).trim());

const report = {
  total: rows.length,
  withImage: withImage.length,
  nullImage: nulls.length,
  withImageSlugs: withImage.map((r) => ({
    slug: r.slug,
    name: r.name,
    host: (() => {
      try {
        return new URL(r.image_url).hostname;
      } catch {
        return "invalid";
      }
    })(),
  })),
  nullSlugs: nulls.map((r) => ({
    slug: r.slug,
    name: r.name,
    category: r.category,
    item_type: r.item_type,
  })),
};

mkdirSync("output", { recursive: true });
const out = resolve("output", "morocco-image-inventory.json");
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      total: report.total,
      withImage: report.withImage,
      nullImage: report.nullImage,
      nullSlugs: report.nullSlugs.map((x) => x.slug),
      withHosts: Object.fromEntries(
        Object.entries(
          report.withImageSlugs.reduce((acc, r) => {
            acc[r.host] = (acc[r.host] || 0) + 1;
            return acc;
          }, {})
        )
      ),
      out,
    },
    null,
    2
  )
);
