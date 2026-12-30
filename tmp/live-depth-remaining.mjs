import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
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

const THIN = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,summary,image_url,content_rights_status,ingredients,steps,prep_time_minutes,cook_time_minutes,servings,category"
);
const readiness = await fetchAll(
  "recipe_publish_readiness?select=slug,blockers,content_rights_status,status,noindex,country"
);
const ready = new Map(readiness.map((r) => [r.slug, r]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const drafts = recipes.filter((r) => !(r.status === "published" && r.noindex !== true));

const thinDrafts = THIN.map((country) => {
  const pub = published.filter((r) => r.country === country).map((r) => ({ slug: r.slug, name: r.name }));
  const d = drafts
    .filter((r) => r.country === country)
    .map((r) => {
      const readyRow = ready.get(r.slug) || {};
      const ings = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
      const steps = Array.isArray(r.steps) ? r.steps.length : 0;
      return {
        slug: r.slug,
        name: r.name,
        status: r.status,
        noindex: r.noindex,
        is_african: r.is_african,
        rights: r.content_rights_status,
        blockers: readyRow.blockers || [],
        ingredientCount: ings,
        stepCount: steps,
        hasImage: Boolean(r.image_url),
        summary: String(r.summary || "").slice(0, 160),
      };
    });
  return { country, published: pub.length, publishedDishes: pub, drafts: d };
});

const uniqueZero = drafts.filter((r) => {
  if ((ready.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (!r.country || r.country === "Global" || String(r.country).includes("/")) return false;
  return true;
}).map((r) => ({
  slug: r.slug,
  name: r.name,
  country: r.country,
  rights: r.content_rights_status,
  summary: String(r.summary || "").slice(0, 160),
  image_url: r.image_url,
  publishedSameCountry: published.filter((p) => p.country === r.country).map((p) => `${p.slug}|${p.name}`),
}));

const imageRows = published
  .filter((r) => THIN.includes(r.country))
  .map((r) => ({ slug: r.slug, name: r.name, country: r.country, image_url: r.image_url }));

const out = {
  generatedAt: new Date().toISOString(),
  published: published.length,
  uniqueZero: uniqueZero.length,
  uniqueZeroRows: uniqueZero,
  thinDrafts,
  imageRows,
};
writeFileSync("output/live-depth-remaining.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      published: published.length,
      uniqueZero: uniqueZero.length,
      uniqueZero: uniqueZero.map((r) => `${r.country}:${r.slug}:${r.name}`),
      thin: thinDrafts.map((t) => ({
        country: t.country,
        published: t.published,
        drafts: t.drafts.length,
        zero: t.drafts.filter((d) => !d.blockers.length).map((d) => d.slug),
        blocked: t.drafts.map((d) => `${d.slug} [${d.blockers.join(",") || "none"}] rights=${d.rights}`),
      })),
    },
    null,
    2
  )
);
