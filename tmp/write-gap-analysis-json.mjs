import { readFileSync, writeFileSync } from "node:fs";

const after = JSON.parse(readFileSync("output/ladhaquest-catalog-after-gap-fixes.json", "utf8"));
const live = JSON.parse(readFileSync("output/culinary-gap-fixes-live.json", "utf8"));
const before = JSON.parse(readFileSync("output/ladhaquest-culinary-gap-live-audit.json", "utf8"));
const gates = JSON.parse(readFileSync("output/ladhaquest-catalog-gate-audit.json", "utf8"));

const analysis = {
  meta: {
    title: "LadhaQuest culinary gap analysis",
    generated: "2026-12-18",
    source_export: "C:/Users/Administrator/Downloads/ladhaquest-export-2026-12-18.json",
    note: "The supplied export is a personal device snapshot (offline cache + recently viewed), not a catalog dump. Catalog conclusions below use the live published recipe table.",
  },
  export_sample: {
    exportedAt: before.export.exportedAt,
    offline_recipes: before.export.offlineCount,
    recently_viewed: before.export.recentlyViewedCount,
    recipe_box_entries: before.export.recipeBoxEntries,
    african_countries_in_offline_set: before.export.offlineAfricanCountryCount,
    morocco_offline_share: "9/40 (22.5%)",
    duplicate_concepts_in_offline_set: ["Fufu", "Injera", "Abacha"],
    non_african_offline_recipes: before.export.globalOffline,
    interpretation:
      "The 18-country offline sample and Morocco skew describe one user's recently opened dishes. They do not mean 36 African countries are missing from LadhaQuest.",
  },
  live_catalog_before: {
    inventory_recipes: gates.totals.recipesAll,
    published_indexable: gates.totals.publicRecipes,
    published_african_countries: 54,
    drafts: gates.totals.byStatus,
    thin_public_countries: [
      { country: "Rwanda", count: 5 },
      { country: "Eritrea", count: 6 },
      { country: "Somalia", count: 7 },
    ],
    flagships_wrongly_unpublished: ["injera", "bobotie", "suya", "thieboudienne", "koshari"],
    public_exact_name_duplicate_groups: 28,
    public_alias_losers_still_indexable: 107,
    country_label_issues: ["SY", "Nigeria/Japan"],
  },
  claimed_roadmap_vs_reality: {
    claimed_new_country_additions: 36,
    reality:
      "Kenya, South Africa, Ivory Coast, DR Congo, Sudan, Tunisia and the other named countries already have published recipes. Nyama Choma, Bobotie, Attiéké, Thieboudienne, Ndolé, Cachupa, Egusi, Suya, Doro Wat and Koshari already exist in the database.",
    actual_p1_work: [
      "Restore flagship canonicals that were marked non-African and unpublished",
      "Publish zero-blocker drafts for thin countries",
      "Collapse same-country duplicate URLs",
      "Stop treating a personal offline export as catalog coverage",
    ],
  },
  actions_applied: {
    restored_flagships: live.restored.map((r) => r.slug),
    published_alias_winners: live.publishedWinners.map((r) => r.slug),
    published_thin_country_drafts: live.publishedThin.length,
    unpublished_same_country_duplicates: live.unpublishedLosers.length,
    country_fixes: live.countryFixes,
    kept_cross_country_national_dishes_public: true,
  },
  live_catalog_after: {
    inventory_recipes: after.inventory,
    published_indexable: after.public,
    countries_with_published_recipes: after.countries,
    remaining_exact_name_country_dupes: after.remainingExactDupes.length,
    thinnest_public_countries: after.thinnest,
    densest_public_countries: after.fattest,
    flagship_status: after.flagshipStatus,
  },
  remaining_roadmap: [
    {
      priority: "P1",
      action: "Deepen Gabon, Republic of the Congo, Tanzania, and Uganda",
      why: "These are now the thinnest published hubs after Rwanda/Eritrea/Somalia drafts went live.",
    },
    {
      priority: "P1",
      action: "Publish remaining zero-blocker African drafts that are not duplicates",
      why: "About 260 African drafts already pass the publish gate; releasing unique dishes raises the public catalog toward the 2,246-row inventory.",
    },
    {
      priority: "P2",
      action: "Audit image relevance, especially Unsplash stock photos",
      why: "Hundreds of published recipes still use generic stock imagery.",
    },
    {
      priority: "P2",
      action: "Keep Global cookbook imports unpublished and out of African discovery",
      why: "303 Global recipes remain in inventory; none are currently public.",
    },
    {
      priority: "P2",
      action: "Use /coverage as the public 54-country dashboard",
      why: "A personal export cannot verify continental coverage; the ledger can.",
    },
  ],
};

writeFileSync("output/ladhaquest-culinary-gap-analysis.json", JSON.stringify(analysis, null, 2));
writeFileSync(
  "C:/Users/Administrator/Downloads/ladhaquest-culinary-gap-analysis-2026-12-18.json",
  JSON.stringify(analysis, null, 2)
);
console.log("wrote analysis json");
