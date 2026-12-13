# LadhaQuest World-Class Plan Tracker

Source: implementation plan JSON (2026-12-13). Rules: one task at a time in `execution_order`; staging first; no production schema changes without backup + explicit approval; stop for owner decisions D1–D6.

## Execution order

| ID | Status | Notes |
| --- | --- | --- |
| T00 | partial | Live pg audit done; `.env` has DIRECT_URL; Docker/pg_dump staging still optional |
| T01 | done | App/sitemap quarantine + DB applied |
| T02 | done | UI + diet-claims helper shipped; DB applied |
| T10 | done | Countries + aliases applied |
| T11 | done | Lifecycle + publish-readiness admin |
| T12 | done | Canonical minutes + time-conflicts admin |
| T13 | done | Structured RI + parse queue (coverage &lt;98% remains) |
| T16 | done | Constraint sweep applied |
| T30 | done | Pantry sanitized + validation |
| T38 | ready/pending apply | `20261213090000_t38_rls_roles_privacy.sql` |
| T14 | ready/pending apply | `20261213100000_t14_recipe_steps.sql` + `recipeSteps.ts` + RecipeDetail wiring |
| T15 | ready/pending apply | `20261213110000_t15_taxonomy_terms.sql` |
| T17 | ready/pending apply | `20261213120000_t17_search.sql` + `searchRecipes.ts` |
| T21 | ready/pending apply | `20261213130000_t21_trust_badges.sql` |
| T22 | ready/pending apply | `20261213150000_t22_recipe_media.sql` + `20261213151000_t22_media_assets_rights.sql` + `migrate-images.mjs` |
| T26 | ready/pending apply | `20261213140000_t26_enable_publish_gate.sql` |
| T20 | partial | `RecipeSchema.tsx` minutes + sitemap rights filter; Rich Results CI still open |
| T24 | ready/pending apply | `20261213160000_t24_import_pipeline.sql` + `import-batch.mjs` + `/admin/imports` |
| T31 | ready/pending apply | `pantryRecipeMatch.ts` + `20261213165000_t31_pantry_recipe_matches_rpc.sql` + pantry UI |
| T32 | ready/pending apply | `20261213170000_t32_shopping_pantry_loop.sql` (D6: affiliates hidden in UI) |
| T33 | ready/pending apply | `20261213180000_t33_taste_profile.sql` |
| T34 | ready/pending apply | `20261213190000_t34_meal_plan_candidates.sql` + `lib/meal-planner/candidates.ts` |
| T35 | partial | `20261213200000_t35_cook_streaks.sql` + CookMode `record_cook`; wake lock/offline polish open |
| T36 | ready/pending apply | `20261213210000_t36_collections.sql` + `/collections/:slug` |
| T37 | ready/pending apply | `20261213220000_t37_analytics_views.sql` + `docs/metrics.md` |
| T23 | ready/pending apply | `20261213230000_t23_dish_quality.sql` + `merge-duplicate-dishes.mjs` |
| T39 | ready/pending apply | `20261213240000_t39_data_quality_scorecard.sql` |
| T25 | step1 ready | `20261213250000_t25_block_legacy_writes.sql` + app legacy write removed; step2 drops blocked 7d |

**Apply pending DB (when password works):** `node scripts/apply-world-class-pending.mjs`

## Owner decisions (stop when a task needs them)

| ID | Topic | Default if unanswered |
| --- | --- | --- |
| D1 | African-only vs world/diaspora | Non-African → draft + noindex (T11) |
| D2 | Cookbook licence / rewrite | Quarantine (T01) |
| D3 | Time-column conflicts | Keep draft; review queue (T12) |
| D4 | Verified badge reviewers | Badge levels ship; nothing Verified (T21) |
| D5 | Languages | English only |
| D6 | Affiliate disclosure | Affiliates stay hidden |

## Blockers

1. **Supabase DB password** — `node scripts/_db-ping.mjs` must succeed before apply.
2. Rotate pooler password after any chat paste.
3. Coolify rebuild needs new git SHA after push.