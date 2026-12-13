# Remaining LadhaQuest tasks (brief 2)

Source: `segment_006.md` implementation plan JSON (`execution_order` phase 2 tail). Staging first; one task per PR.

---

## T22 — Image pipeline: own storage, alt text, attribution, licence status

**One-liner:** Migrate recipe images to owned storage with alt/attribution/rights metadata; eliminate external hosts on published recipes.

**Depends on:** T01, T14

**Key acceptance:** No published recipe on external image hosts; non-empty `alt_text` + allowed `rights_status`; Wikimedia/Unsplash/Flickr show attribution; `external_image_audit` empty for published; LCP image &lt; 200 KB mobile.

**Cursor (summary):** Apply migration on staging, run `external_image_audit`, ship `scripts/migrate-images.ts` (dry-run CSV: host, licence verdict, action); auto-migrate only when licence is programmatically confirmable.

**Files:** `scripts/migrate-images.ts`, `components/RecipeImage`, Supabase storage policies

**SQL:** `scripts/_t22_sql_extract.sql`

---

## T20 — Complete Recipe JSON-LD, canonical URLs and sitemap

**One-liner:** Full valid Recipe JSON-LD + sitemap/canonicals for every published recipe (no empty fields; no fake ratings).

**Depends on:** T11, T12, T13, T14, T22

**Key acceptance:** 100% published recipes emit full Recipe schema (name, image, author, dates, times, ingredients, instructions, cuisine/category); omit empty fields; no `aggregateRating` when `rating_count = 0`; Rich Results Test eligible on samples.

**Cursor (summary):** Use `reference_code`; Vitest for omissions, ISO-8601 durations, rating gating; CI fetches ~20 random published pages and validates JSON-LD.

**Files:** `lib/seo/recipe-jsonld.ts`, `app/recipes/[slug]/page`, `app/sitemap.xml`, `tests/seo`

**SQL:** none

---

## T24 — Staging pipeline for Sahel/Central Africa (and future imports)

**One-liner:** Batch import → `import_rows` → human approve → transactional publish; idempotent loads; legacy gaps → `data_quality_issues`.

**Depends on:** T10, T13, T14, T17

**Key acceptance:** Sahel/Central dataset in `import_rows` with source/licence; nothing hits `recipes` without human approval; re-run = no dupes; legacy `missing_*` copied to `data_quality_issues` then read-only.

**Cursor (summary):** Staging migration; `scripts/import-batch.ts` (hashing), normaliser (country/dish/issues), admin approve/reject in one TX (dish/recipe/ingredients/steps). Confirm dataset file + licence with owner first.

**Files:** `admin/imports`, `scripts/import-batch.ts`, `supabase/migrations`

**SQL:** `scripts/_t24_sql_extract.sql`

---

## T32 — Recipe → shopping list → pantry → recommendations loop

**One-liner:** Multi-recipe shopping lists (deduped, pantry-aware) that feed pantry and “Cook now” recommendations.

**Depends on:** T16, T30, T31, T13

**Key acceptance:** 3 recipes → one deduped list minus pantry/staples; check-off updates pantry and recommendations; affiliate links only on list with disclosure; orphan items attached to a list.

**Cursor (summary):** Three UI states (pick recipes, review, shopping mode); Playwright E2E pick → list → check → pantry.

**Files:** `app/shopping-lists`, `lib/api/shopping`, `supabase/migrations`

**SQL:** `scripts/_t32_sql_extract.sql`

---

## T33 — Richer taste profile (household, budget, equipment, allergy severity, units)

**One-liner:** Fast skippable onboarding + settings for taste prefs; allergies RLS-private and analytics-safe.

**Depends on:** T15, T10

**Key acceptance:** Onboarding &lt; 1 min, non-allergy fields skippable; allergy RLS owner-only, excluded from analytics; export/delete taste data in settings.

**Cursor (summary):** Onboarding + settings; tests that allergy fields never leak to analytics.

**Files:** `components/Onboarding`, `lib/taste-profile.ts`, `app/settings/preferences`

**SQL:** `scripts/_t33_sql_extract.sql`

---

## T34 — Weekly meal plan (deterministic; AI explanations only)

**One-liner:** Constraint-safe meal planner with household scaling and shopping list; optional LLM copy behind allowlist + audit log.

**Depends on:** T31, T32, T33, T02

**Key acceptance:** Peanut-allergy users never get bad/incomplete-allergen recipes (fixture tests); household_size=4 scales servings/quantities; plan includes consolidated shopping list minus pantry; LLM output rejected if recipe ids outside allowlist (logged).

**Cursor (summary):** `lib/meal-planner` unit tests (allergy hard constraints first); Edge Function + plan UI; AI explanation behind feature flag + `ai_audit_log`.

**Files:** `lib/meal-planner/`, `app/meal-plan`, `supabase/functions/generate-meal-plan`

**SQL:** `scripts/_t34_sql_extract.sql`

---

## T35 — Cook mode, timers, scaling, units, streaks, passport

**One-liner:** Mobile cook mode (offline, wake lock, dual timers) plus scaling/units and one-per-day cook streak/passport stamp.

**Depends on:** T12, T13, T14, T16, T33

**Key acceptance:** Offline for opened recipe; wake lock where supported; two concurrent timers; scaling 4→6 reversible; metric/imperial toggle; “I cooked this” once/day for interaction + passport + streak.

**Cursor (summary):** Cook Mode route; unit tests scaling/units/timers; mobile Playwright; Lighthouse LCP &lt; 2.5s Slow 4G on recipe page.

**Files:** `components/CookMode`, `lib/scaling.ts`, `lib/units.ts`, `lib/timers.ts`, `app/api/cook`

**SQL:** `scripts/_t35_sql_extract.sql`

---

## T36 — Curated collection pages (real search intents)

**One-liner:** SEO collection pages with `collection_recipes(slug)`, thin-data noindex, and region/allergen-safe query rules.

**Depends on:** T10, T11, T12, T13, T15, T17

**Key acceptance:** Seeded collections resolve via `collection_recipes(slug)`; below `min_recipes` → noindex + no sitemap; Sahel via `country_regions` not text; “no chilli” excludes chilli-family ingredients.

**Cursor (summary):** Collection pages (intro, filters, ItemList JSON-LD); thin guard; admin “below min_recipes” todo list.

**Files:** `app/collections/[slug]`, `admin/collections`, `supabase/seed/collections.sql`

**SQL:** `scripts/_t36_sql_extract.sql`

---

## T37 — Analytics, baselines, experiments

**One-liner:** Retention/funnel SQL views, privacy-safe client analytics, admin dashboard, and `docs/metrics.md` before experiments.

**Depends on:** T35

**Key acceptance:** 8-week retention/funnel data; every metric defined in `docs/metrics.md`; 2-week baseline recorded pre-experiment.

**Cursor (summary):** Views + admin dashboard + analytics wrapper stripping sensitive fields + metrics doc.

**Files:** `lib/analytics`, `admin/dashboard`, `docs/metrics.md`

**SQL:** `scripts/_t37_sql_extract.sql`

---

## T23 — Dish pages: dedupe, native names, pronunciation, sources

**One-liner:** Real dish detail pages—merge dupes, kill template filler, single pronunciation path, priority dishes get audio.

**Depends on:** T10, T17

**Key acceptance:** `duplicate_dishes` empty; no published `recipes_without_dish`; template dishes noindex/unsitemap’d; `pronunciation_guides` only read path; priority-100 dishes have audio.

**Cursor (summary):** Staging migration; review dupes with human; `scripts/merge-duplicate-dishes.ts` (transactional FK repoint); admin dish editor + completeness meter.

**Files:** `admin/dishes`, `app/dishes/[slug]`, `scripts/merge-duplicate-dishes.ts`

**SQL:** `scripts/_t23_sql_extract.sql`

---

## T39 — Data-quality scorecard

**One-liner:** Full-DB scorecard view + weekly snapshots and admin trend dashboard (uncomment metrics as migrations land).

**Depends on:** T01, T10, T11, T13, T14, T23, T30

**Key acceptance:** Weekly full-DB runs; dashboard trend arrows; targets agreed with owner.

**Cursor (summary):** Comment out scorecard lines for not-yet-migrated columns; uncomment as tasks complete.

**Files:** `admin/dashboard`, `supabase/migrations`

**SQL:** `scripts/_t39_sql_extract.sql`

---

## T25 — Contract: stop legacy writes, then drop columns

**One-liner:** Phase 1 only—grep-remove all app writes to deprecated columns; wait 7 clean days before drop migration.

**Depends on:** T10, T12, T13, T14, T15, T21

**Key acceptance:** Zero repo references to deprecated columns (except migrations); legacy-write trigger idle 7 days before step 2.

**Cursor (summary):** Step 1 only; markdown checklist of replaced references; no column drops until human confirms clean week.

**Files:** repo-wide, `supabase/migrations`

**SQL:** `scripts/_t25_sql_extract.sql` (step 2 / drops—do not run until step 1 verified)