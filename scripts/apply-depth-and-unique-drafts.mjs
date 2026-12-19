/**
 * Publish unique zero-blocker drafts for thin hubs, then remaining unique African drafts.
 *
 *   node scripts/apply-depth-and-unique-drafts.mjs --dry-run
 *   node scripts/apply-depth-and-unique-drafts.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { NON_ASCII_ALIAS_PAIRS, RECIPE_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");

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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL / secret key");
  process.exit(1);
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
};

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

async function patchBySlug(slug, body) {
  if (dryRun) return { dryRun: true, slug, body };
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}`,
    {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify(body),
    }
  );
  const text = await res.text();
  if (!res.ok) throw new Error(`PATCH ${slug} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : [];
}

const THIN = new Set(["Gabon", "Republic of the Congo", "Tanzania", "Uganda"]);

/** Same-country near-duplicates, draft pairs, or generic restatements of a public dish. */
const SKIP = new Map([
  ["cassava-leaf-stew-central-africa", "same_as_saka_saka_congo"],
  ["saka-saka-ya-congo", "same_as_saka_saka_congo"],
  ["smoked-fish-saka-saka-congo", "saka_saka_already_uses_smoked_fish"],
  ["fish-curry-east-africa", "same_as_mchuzi_wa_samaki_tanzania"],
  ["maharage-ya-nazi-tanzania", "same_as_coconut_bean_soup_tanzania"],
  ["pweza-wa-nazi-tanzania", "same_as_published_pweza_octopus_zanzibar"],
  ["urojo-zanzibar-mix-tanzania", "same_as_published_urojo"],
  ["wali-na-maharage-ya-nazi", "combo_of_wali_and_maharage"],
  ["obushera-uganda", "same_as_bushera_uganda"],
  ["luwombo-steamed-uganda", "same_as_luwombo_uganda"],
  ["malewa-uganda", "keep_alias_winner_malewa_smoked_bamboo_uganda"],
  ["matooke-groundnut-sauce-uganda", "same_as_matoke_uganda"],
  ["achu-soup-cameroon", "same_as_achu_yellow_soup_cameroon"],
  ["koki-cameroon", "same_as_koki_black_eyed_pea_pudding_cameroon"],
  ["bitterleaf-soup-cameroon", "same_as_ndole_cameroon"],
  ["tibs-ethiopia", "same_as_tibs_sizzling_ethiopian"],
  ["firfir-chechebsa-ethiopia-eritrea", "same_as_firfir_ethiopia"],
  ["millet-porridge-horn-africa", "generic_porridge_already_covered_by_gaat_genfo"],
  ["kaimati-mahamri-breakfast-kenya-tanzania", "same_as_mahamri_kenya"],
  ["laoka-madagascar", "generic_accompaniment_category"],
  ["matapa-mozambique", "same_as_matata_mozambique"],
  ["xima-mozambique-staple", "keep_xima_mozambique"],
  ["chimodho-zimbabwe", "same_as_chimodzi_zimbabwe"],
  ["muriwo-unedovi-zimbabwe", "keep_muriwo_une_dovi_zimbabwe"],
  ["mopane-worms-zimbabwe", "same_as_madora_zimbabwe"],
  ["dovi-zimbabwe", "same_as_dovi_zimbabwe_peanut_stew"],
  ["ifisashi-peanut-greens-zambia", "same_as_ifisashi_zambia"],
  ["chambo-ya-kuuka-malawi", "same_as_chambo_malawi"],
  ["ndiwo-ya-khwanya-malawi", "same_as_ntedza_ndi_khwanya_malawi"],
  ["t-burkina-faso", "keep_to_burkina_faso"],
  ["banku-gh", "same_as_banku_ghana"],
  ["isombe-rwanda-drc", "same_as_isombe_rwanda"],
  ["masa-waina-nigeria-north", "same_as_masa_nigeria"],
  ["miyan-kuka-nigeria", "same_as_miyan_kuka_baobab_soup_nigeria"],
  ["ofe-oha-nigeria", "same_as_ofe_oha_leaf_soup_nigeria"],
  ["eru-afang-soup-nigeria-cameroon", "same_as_afang_soup_nigeria"],
  ["moimoi-pap-ng", "same_as_moi_moi_nigeria"],
  ["mahshi-cromb-egypt", "same_as_mahshi_cromb_cairo_egypt"],
  ["rfalfouza-morocco", "same_as_rfalfouza_almond_orange_cake_morocco"],
  ["thiakry-degue-senegal", "same_as_thiakry_senegal"],
  ["vetkoek-mince-south-africa", "same_as_vetkoek_south_africa"],
  ["pepesup-equatorial-guinea", "same_as_pepesoup_carne_eq_guinea"],
  ["zrig-bidhan-mauritania", "same_as_zrig_mauritania"],
  ["dholl-puri-cari-gros-pois-mauritius", "same_as_dholl_puri_mauritius"],
  ["ladob-sweet-seychelles", "same_as_ladob_seychelles"],
  ["chere-gambia", "same_as_chereh_gambia"],
  ["spinach-stew-car", "generic_spinach_stew"],
]);

const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,continent,image_url,content_rights_status"
);
const readiness = await fetchAll(
  "recipe_publish_readiness?select=slug,status,noindex,is_african,country,blockers"
);
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const isPublic = (r) => r && r.status === "published" && r.noindex !== true;
const nameKey = (r) =>
  `${String(r.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}|${String(r.country || "").trim()}`;

const publicNameKeys = new Set([...bySlug.values()].filter(isPublic).map(nameKey));

const report = {
  dryRun,
  startedAt: new Date().toISOString(),
  publishedThin: [],
  publishedUnique: [],
  skipped: [],
  errors: [],
};

function skipReason(row, ready) {
  if (!row) return "missing_row";
  if (isPublic(row)) return "already_public";
  if (!ready) return "missing_readiness";
  if ((ready.blockers || []).length) return `blockers:${ready.blockers.join(",")}`;
  if (row.is_african === false) return "non_african";
  if (!row.country || row.country === "Global" || String(row.country).includes("/")) return "non_country_label";
  if (aliasLosers.has(row.slug)) return "alias_loser";
  if (asciiStorage.has(row.slug)) return "non_ascii_storage_slug";
  if (SKIP.has(row.slug)) return SKIP.get(row.slug);
  if (publicNameKeys.has(nameKey(row))) return "name_already_public";
  return null;
}

async function publish(row, bucket, reason) {
  try {
    await patchBySlug(row.slug, {
      status: "published",
      published_at: new Date().toISOString(),
      noindex: false,
      is_african: true,
      continent: row.continent || "Africa",
    });
    report[bucket].push({
      slug: row.slug,
      name: row.name,
      country: row.country,
      reason,
      imageHost: (() => {
        try {
          return row.image_url ? new URL(row.image_url).hostname : "(none)";
        } catch {
          return "(invalid)";
        }
      })(),
    });
    row.status = "published";
    row.noindex = false;
    publicNameKeys.add(nameKey(row));
  } catch (err) {
    report.errors.push({ slug: row.slug, error: String(err.message || err) });
  }
}

const candidates = recipes.filter((r) => !isPublic(r));

for (const row of candidates.filter((r) => THIN.has(r.country))) {
  const reason = skipReason(row, readyBySlug.get(row.slug));
  if (reason) {
    if (reason !== "already_public") report.skipped.push({ slug: row.slug, country: row.country, reason, phase: "thin" });
    continue;
  }
  await publish(row, "publishedThin", "thin_country_unique_zero_blocker");
}

for (const row of candidates.filter((r) => !THIN.has(r.country))) {
  const reason = skipReason(row, readyBySlug.get(row.slug));
  if (reason) {
    if (
      reason !== "already_public" &&
      !String(reason).startsWith("blockers:") &&
      reason !== "non_african" &&
      reason !== "alias_loser" &&
      reason !== "non_ascii_storage_slug"
    ) {
      report.skipped.push({ slug: row.slug, country: row.country, reason, phase: "unique" });
    } else if (SKIP.has(row.slug) || reason === "name_already_public" || reason === "non_country_label") {
      report.skipped.push({ slug: row.slug, country: row.country, reason, phase: "unique" });
    }
    continue;
  }
  await publish(row, "publishedUnique", "unique_zero_blocker_african_draft");
}

report.finishedAt = new Date().toISOString();
report.counts = {
  publishedThin: report.publishedThin.length,
  publishedUnique: report.publishedUnique.length,
  skipped: report.skipped.length,
  errors: report.errors.length,
};
report.thinByCountry = report.publishedThin.reduce((acc, r) => {
  acc[r.country] = (acc[r.country] || 0) + 1;
  return acc;
}, {});
report.uniqueByCountry = report.publishedUnique.reduce((acc, r) => {
  acc[r.country] = (acc[r.country] || 0) + 1;
  return acc;
}, {});

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, dryRun ? "depth-unique-drafts-dry-run.json" : "depth-unique-drafts-live.json");
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      wrote: outPath,
      ...report.counts,
      thinByCountry: report.thinByCountry,
      uniqueByCountry: report.uniqueByCountry,
      publishedThin: report.publishedThin.map((r) => r.slug),
      publishedUnique: report.publishedUnique.map((r) => `${r.country}:${r.slug}`),
      skippedInteresting: report.skipped.filter((s) => SKIP.has(s.slug) || s.reason === "name_already_public"),
      errors: report.errors,
    },
    null,
    2
  )
);
