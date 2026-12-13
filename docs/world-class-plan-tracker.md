# LadhaQuest World-Class Plan Tracker

Source: implementation plan JSON (2026-12-13). Rules: one task at a time in `execution_order`; staging first; no production schema changes without backup + explicit approval; stop for owner decisions D1–D6.

## Execution order

| ID | Status | Notes |
| --- | --- | --- |
| T00 | partial | Live pg audit done; `.env` has DIRECT_URL; Docker/pg_dump staging still optional |
| T01 | done | App/sitemap quarantine + DB applied (`content_rights_status`: 396 quarantined, 56 needs_review, 1794 legacy) |
| T02 | done | UI + diet-claims helper shipped; DB columns (`diet_claims_verified*`) applied |
| T10 | done | Applied live: 54 African countries, 265 aliases, 1879/2246 recipes with `country_id` |
| T11 | done | Lifecycle applied; public filters + `/admin/publish-readiness`; D1 default in force (counts shift after T12 demotions) |
| T12 | done | Canonical minutes + `total_time_minutes`; 353 conflicts demoted to draft; `/admin/time-conflicts`; D3 default in force |
| T13 | done | Structured RI cols + parse queue + snapshot trigger; parser tests pass; batch exact-only run; `/admin/ingredient-parse-queue` (coverage still below 98% — queue work remains) |
| T16 | done | Constraint sweep applied (orphan meal_plan removed, planned_meals deduped); app upserts for favorites/reviews live |
| T30 | done | Pantry sanitized + resolved; `pantry-validate` + `splitPantryInput` prose guard; migration applied |
| T38 | todo | Needs T00, T11, T16 |
| T14 | todo | Needs T00 |
| T15 | todo | Needs T00 |
| T17 | todo | Needs T10–T15 |
| T21 | todo | Needs T11; decision D4 |
| T22 | todo | Needs T01, T14 |
| T26 | todo | Needs T11, T13, T14, T22, T21 |
| T20 | todo | Needs T11–T14, T22 |
| T24 | todo | Needs T10, T13, T14, T17 |
| T31 | todo | Needs T13, T30 |
| T32 | todo | Needs T16, T30, T31, T13; decision D6 |
| T33 | todo | Needs T15, T10 |
| T34 | todo | Needs T31–T33, T02 |
| T35 | todo | Needs T12–T14, T16, T33 |
| T36 | todo | Needs T10–T13, T15, T17 |
| T37 | todo | Needs T35 |
| T23 | todo | Needs T10, T17 |
| T39 | todo | Needs several prior |
| T25 | todo | Contract step last |

## Owner decisions (stop when a task needs them)

| ID | Topic | Default if unanswered |
| --- | --- | --- |
| D1 | African-only vs world/diaspora | Non-African → draft + noindex (T11) |
| D2 | Cookbook licence / rewrite | Quarantine (T01) |
| D3 | Time-column conflicts | Keep draft; review queue (T12) |
| D4 | Verified badge reviewers | Badge levels ship; nothing Verified (T21) |
| D5 | Languages | English only |
| D6 | Affiliate disclosure | Affiliates stay hidden |

## T00 blockers to unblock next

1. Paste the Supabase **Database connection URI** (or set `DATABASE_URL` in `.env`) so we can `pg_dump` and run the live `pg_policies` queries.
2. Start **Docker Desktop**, then we can `npx supabase start` and restore into local staging.
