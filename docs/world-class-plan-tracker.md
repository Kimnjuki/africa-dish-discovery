# LadhaQuest World-Class Plan Tracker

Source: implementation plan JSON (2026-12-13). All phase-2 migrations applied live 2026-12-13 unless noted.

## Execution order

| ID | Status | Notes |
| --- | --- | --- |
| T00 | partial | Staging/pg_dump optional |
| T01–T16, T30 | done | Prior phase |
| T38–T39, T25 step1 | done | Applied live |
| T14–T17, T21, T26 | done | Applied + app wiring |
| T22 | partial | Audit admin + migrations; bulk migrate-images still manual |
| T20 | partial | `test:recipe-jsonld`, sitemap T36 collections; live Rich Results CI open |
| T24 | done | Imports admin + pipeline |
| T31–T34 | done | Pantry match, shopping RPC, meal planner candidates |
| T35 | done | Wake lock + `record_cook` + streaks RPC |
| T36 | done | Collection pages + indexable collections in sitemap |
| T37 | done | Analytics views + `docs/metrics.md` + `dq:snapshot` |
| T23 | partial | Admin dedupe views; run `merge-duplicate-dishes.mjs` with human review |
| T13 | partial | Published line coverage ~100%; parse queue admin + `parse:resolve-queue` |
| T15 app | partial | Recipe index diet facet uses verified `recipe_terms` only |
| T25 | step1 done | Step 2 drops after 7 clean days |

## Ops scripts

| Script | Purpose |
| --- | --- |
| `npm run db:apply-world-class` | Apply migrations ≥ T38 |
| `npm run dq:snapshot` | Weekly scorecard snapshot |
| `npm run parse:resolve-queue` | Auto-resolve single-candidate parse rows |
| `node scripts/migrate-images.mjs` | External image host audit |
| `node scripts/merge-duplicate-dishes.mjs --dry-run` | Dish dedupe preview |

## Admin routes

`/admin/publish-readiness`, `/admin/data-quality` (scorecard), `/admin/imports`, `/admin/dish-dedup`, `/admin/external-images`, `/admin/ingredient-parse-queue`

## Owner decisions (D1–D6)

Defaults in force unless owner overrides (see prior table in git history).