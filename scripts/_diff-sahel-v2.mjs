/**
 * Diff import-ready Sahel JSON (v2) against live DB + prior gap pack.
 * Reads: data/sahel-central-gap-v2.json (or path arg)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const v2Path = resolve(process.argv[2] || "data/sahel-central-gap-v2.json");
if (!existsSync(v2Path)) {
  console.error("Missing", v2Path);
  process.exit(1);
}

function loadEnv() {
  const envPath = resolve(".env");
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

const v2 = JSON.parse(readFileSync(v2Path, "utf8"));
const prior = JSON.parse(readFileSync(resolve("data/sahel-central-gap-pack.json"), "utf8"));
const priorSlugs = new Set(prior.recipes.map((r) => r.slug));

const v2RecipeSlugs = v2.recipes.map((r) => r.slug);
const v2DishSlugs = (v2.dishes || []).map((d) => d.slug);
const excluded = v2.excluded_from_this_file || [];

const onlyInV2 = v2RecipeSlugs.filter((s) => !priorSlugs.has(s));
const onlyInPrior = [...priorSlugs].filter((s) => !v2RecipeSlugs.includes(s));
const shared = v2RecipeSlugs.filter((s) => priorSlugs.has(s));

// rename / near-dup heuristic
const near = [];
for (const s of onlyInV2) {
  const base = s.replace(/-sao-tome.*/, "").replace(/-burkina.*/, "");
  for (const p of priorSlugs) {
    if (p.includes(base.split("-")[0]) && p !== s) {
      // loose
    }
  }
  if (s.startsWith("grilled-banana") && priorSlugs.has("banana-sao-tome-and-principe")) {
    near.push({ v2: s, prior: "banana-sao-tome-and-principe", kind: "rename" });
  }
}

async function fetchBySlugs(slugs) {
  const found = [];
  for (let i = 0; i < slugs.length; i += 40) {
    const batch = slugs.slice(i, i + 40);
    const or = batch.map((s) => `slug.eq.${encodeURIComponent(s)}`).join(",");
    const res = await fetch(
      `${u}/rest/v1/recipes?select=id,slug,name,country,category,image_url,verification_status&or=(${or})`,
      { headers: h }
    );
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error(JSON.stringify(data));
    found.push(...data);
  }
  return found;
}

const liveShared = await fetchBySlugs(shared);
const liveNew = await fetchBySlugs(onlyInV2);
const livePriorOnly = await fetchBySlugs(onlyInPrior);

// also fuzzy name+country for new candidates
async function searchNameCountry(name, country) {
  const q = new URLSearchParams({
    select: "id,slug,name,country,category",
    name: `ilike.*${name.split(" ")[0]}*`,
    country: `eq.${country}`,
    limit: "10",
  });
  const res = await fetch(`${u}/rest/v1/recipes?${q}`, { headers: h });
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

const fuzzyHits = [];
for (const r of v2.recipes.filter((x) => onlyInV2.includes(x.slug))) {
  const hits = await searchNameCountry(r.name, r.country);
  const extras = hits.filter((h) => h.slug !== r.slug);
  if (extras.length) fuzzyHits.push({ candidate: r.slug, name: r.name, hits: extras });
}

const out = {
  v2_total: v2RecipeSlugs.length,
  prior_total: priorSlugs.size,
  shared_slugs: shared.length,
  shared_live: liveShared.length,
  only_in_v2: onlyInV2,
  only_in_v2_live_already: liveNew.map((r) => r.slug),
  only_in_prior_not_in_v2: onlyInPrior,
  only_in_prior_still_live: livePriorOnly.map((r) => ({ slug: r.slug, name: r.name, image: !!r.image_url })),
  near_renames: near,
  excluded_by_v2_author: excluded,
  fuzzy_name_hits_for_new: fuzzyHits,
  new_candidates_detail: v2.recipes
    .filter((r) => onlyInV2.includes(r.slug))
    .map((r) => ({
      slug: r.slug,
      name: r.name,
      country: r.country,
      category: r.category,
      verification_status: r.verification_status,
      summary: r.summary,
      steps_null: r.steps == null,
    })),
};

mkdirSync(resolve("tmp"), { recursive: true });
writeFileSync(resolve("tmp/sahel-v2-diff.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  v2_total: out.v2_total,
  prior_total: out.prior_total,
  shared: out.shared_slugs,
  shared_live: out.shared_live,
  only_in_v2: out.only_in_v2,
  only_in_v2_already_live: out.only_in_v2_live_already,
  prior_not_in_v2_count: out.only_in_prior_not_in_v2.length,
  fuzzy: fuzzyHits.length,
}, null, 2));
console.log("\nNEW candidates:");
for (const c of out.new_candidates_detail) {
  console.log(`- ${c.slug} | ${c.verification_status} | ${c.summary}`);
}
console.log("\nPrior items excluded from v2 (still on platform):");
for (const s of out.only_in_prior_not_in_v2) console.log("-", s);
