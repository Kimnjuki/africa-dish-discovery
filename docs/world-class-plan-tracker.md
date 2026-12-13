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
| T38 | done | Applied live 2026-12-13 (`20261213090000_t38_rls_roles_privacy.sql`) |
| T14 | done | Applied live + `recipeSteps.ts` + RecipeDetail wiring |
| T15 | done | Applied live (`20261213110000_t15_taxonomy_terms.sql`) |
| T17 | done | Applied live + `searchRecipes.ts` |
| T21 | done | Applied live (`20261213130000_t21_trust_badges.sql`) |
| T22 | partial | Media/rights migration applied; bulk image migrate still open |
| T26 | done | Applied live (`20261213140000_t26_enable_publish_gate.sql`) |
| T20 | partial | `RecipeSchema.tsx` minutes + sitemap rights filter; Rich Results CI still open |
| T24 | done | Applied live + `import-batch.mjs` + `/admin/imports` |
| T31 | done | Applied live + `pantryRecipeMatch.ts` + pantry UI |
| T32 | done | Applied live (staples via slug list; D6 affiliates hidden in UI) |
| T33 | done | Applied live |
| T34 | done | Applied live + `lib/meal-planner/candidates.ts` |
| T35 | partial | Streaks/`record_cook` applied; wake lock/offline polish open |
| T36 | done | Applied live + `/collections/:slug` |
| T37 | done | Applied live + `docs/metrics.md` |
| T23 | partial | Quality views applied; manual dupe merge + dish editor polish open |
| T39 | done | Scorecard + snapshots table applied |
| T25 | step1 done | Legacy write trigger live; step2 column drops after 7 clean days |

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

1. Rotate pooler password after chat paste (last apply 2026-12-13).
2. Coolify: deploy latest `main` after migration fix commit.
3. T13 ingredient parse queue still below 98% coverage.