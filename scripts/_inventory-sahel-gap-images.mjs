import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}
const env = { ...loadEnv(), ...process.env };
const u = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const k = (env.SUPABASE_SECRET_KEY || "").replace(/^["']|["']$/g, "");
const h = { apikey: k, Authorization: `Bearer ${k}` };

const pack = JSON.parse(readFileSync(resolve(root, "data/sahel-central-gap-pack.json"), "utf8"));
const slugs = pack.recipes.map((r) => r.slug);

const rows = [];
for (let i = 0; i < slugs.length; i += 40) {
  const batch = slugs.slice(i, i + 40);
  const or = batch.map((s) => `slug.eq.${encodeURIComponent(s)}`).join(",");
  const res = await fetch(
    `${u}/rest/v1/recipes?select=id,slug,name,country,category,item_type,image_url,summary,verification_status&or=(${or})`,
    { headers: h }
  );
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error(JSON.stringify(data));
  rows.push(...data);
}

const bySlug = new Map(rows.map((r) => [r.slug, r]));
const missing = [];
const hasImage = [];
for (const pr of pack.recipes) {
  const live = bySlug.get(pr.slug);
  if (!live) continue;
  const entry = {
    source_id: pr._source_id,
    slug: pr.slug,
    name: live.name,
    country: live.country,
    category: live.category,
    item_type: live.item_type || pr.item_type,
    kind: pr._record_kind,
    verification_status: live.verification_status,
    summary: live.summary,
    image_url: live.image_url,
  };
  if (live.image_url) hasImage.push(entry);
  else missing.push(entry);
}

mkdirSync(resolve(root, "tmp"), { recursive: true });
const out = {
  total: slugs.length,
  found_live: rows.length,
  with_image_count: hasImage.length,
  missing_image: missing.length,
  missing,
  has_image: hasImage,
};
writeFileSync(resolve(root, "tmp/sahel-gap-image-inventory.json"), JSON.stringify(out, null, 2));
console.log(`live=${rows.length} with_image=${hasImage.length} missing=${missing.length}`);
console.log(
  "by country missing:",
  missing.reduce((a, m) => ((a[m.country] = (a[m.country] || 0) + 1), a), {})
);
console.log(
  "drinks missing:",
  missing.filter((m) => m.kind === "drink" || m.category === "Drink").length,
  "dishes missing:",
  missing.filter((m) => m.kind !== "drink" && m.category !== "Drink").length
);
