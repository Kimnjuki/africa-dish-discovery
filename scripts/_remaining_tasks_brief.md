# Remaining tasks brief

One-line "what to do" for the next execution-order slice:

| ID | What to do |
|----|------------|
| **T38** | Enable RLS + roles/privacy policies (pgTAP first); harden pantry/plans/lists and hide drafts/quarantine from anon. |
| **T14** | Create `recipe_steps`, backfill from 3 JSON shapes, fix `\uXXXX` escapes, switch cook mode/JSON-LD/editor to the table. |
| **T15** | Seed controlled `taxonomy_terms` / `recipe_terms`, triage unmatched tags, refactor filters/forms off free-text arrays. |
| **T17** | Ship weighted FTS + trigram search with dish/ingredient synonyms, suggest API, search log, publish-time refresh. |
| **T21** | Add Verified/Community/Historic/AI-assisted trust badges + admin verification flow (D4: nothing Verified without a reviewer record). |
| **T22** | Own-storage image pipeline with alt text, attribution, and licence status (links steps via `recipe_step_id`). |
| **T26** | Turn on the publish gate so only readiness-complete recipes can go `published`. |
| **T20** | Complete Recipe JSON-LD, canonical URLs, and sitemap from normalized fields. |
| **T24** | Staging import pipeline for Sahel/Central Africa (and future datasets) through parse/normalize/search. |
| **T31** | Pantry-aware "what can I cook now" matching against normalized ingredients. |

---

## Owner decision defaults (relevant)

| ID | Default if unanswered |
|----|------------------------|
| **D4** | Badge levels ship, but nothing is marked Verified until a reviewer record exists (task T21). |
| **D5** | English only; translation tables stay as is. (T14 notes `recipe_step_translations` when translations start.) |
| **D1** | Non-African recipes stay `draft` + `noindex` until decided (T11). |
| **D2** | Cookbook-sourced stay quarantined / not published (T01). |
| **D3** | Time conflicts stay draft; appear in `recipe_time_conflicts` (T12). |
| **D6** | Affiliate links stay hidden. |

---

## T38 — Row-level security, roles and privacy hardening

- **depends_on:** T00, T11, T16
- **files_to_touch:** `supabase/migrations`, `supabase/tests`, `docs/privacy.md`
- **acceptance_criteria:**
  - Every public table has RLS enabled; the T00 "RLS off" query returns zero rows for user-data and admin tables.
  - A pgTAP test proves user A cannot read or write user B's pantry, taste profile, plans, lists or interactions.
  - Anonymous clients cannot read `contact_submissions`, `newsletter_subscribers`, `ai_audit_log` or `user_roles`.
  - Draft/quarantined recipes are invisible to anonymous clients.
- **cursor_prompt:** Implement T38 in staging. Write pgTAP tests first (two users, cross-access attempts), then the policies. Complete the "repeat the pattern" list at the end of the migration for the remaining tables. Verify the app still works through the anon key and a logged-in user.
- **sql_migration:** `scripts/_t38_sql_extract.sql`

## T14 — recipe_steps table; normalise three JSON shapes; repair escaped unicode

- **depends_on:** T00
- **files_to_touch:** `lib/step-parser.ts`, `components/CookMode`, `admin/recipe-editor`
- **acceptance_criteria:**
  - Every recipe with legacy steps has the same number of `recipe_steps` rows; no step text contains the literal characters `\u`.
  - Cook mode and JSON-LD read `recipe_steps` only.
  - Steps shown to readers display accented characters correctly (e.g. "sauté").
- **cursor_prompt:** Implement T14. Apply to staging, run the verification queries, then update the recipe page, editor and JSON-LD builder to read `recipe_steps`. Add `lib/step-parser.ts` that extracts `duration_seconds` from phrases like "15 minutes", "1-2 hours", "overnight" (null for overnight) with unit tests.
- **owner defaults:** D5 — English only for now; add `recipe_step_translations` when translations start.
- **sql_migration:** `scripts/_t14_sql_extract.sql`

## T15 — Controlled vocabularies (diets, allergens, occasions, courses, equipment) replacing free-text tags

- **depends_on:** T00
- **files_to_touch:** `supabase/seed/taxonomy.sql`, `components/Filters`, `admin/recipe-editor`
- **acceptance_criteria:**
  - All filter UIs read `taxonomy_terms` / `recipe_terms`.
  - `taxonomy_unmatched` is triaged (aliases added or values discarded).
  - No free-text tag input exists in recipe forms for diet, allergen, occasion or course.
  - "Vegan", "vegan" and "plant-based" return the same results.
- **cursor_prompt:** Implement T15. Apply to staging, review `taxonomy_unmatched` with the human, add aliases, then refactor filters and forms to use `taxonomy_terms`. Keep legacy array columns read-only until T25, then stop writing to them.
- **sql_migration:** `scripts/_t15_sql_extract.sql`

## T17 — Search: weighted full-text, trigram typo tolerance, dish and ingredient synonyms

- **depends_on:** T10, T11, T12, T13, T15
- **files_to_touch:** `app/api/search`, `components/SearchBox`, `supabase/migrations`
- **acceptance_criteria:**
  - Searching "thieboudienne", "ceebu jen" and "thiéboudienne" returns the same dish/recipe (after aliases).
  - Searching "safou" returns recipes using African pear once aliased; same for "soumbala" → dawadawa.
  - A one-letter typo of a recipe name still returns the recipe in the top 5.
  - Diet filter only returns diet terms `derived` or `verified`, never `legacy_claim`.
  - Search p95 latency &lt; 150 ms on the full catalog (EXPLAIN ANALYZE attached).
- **cursor_prompt:** Implement T17. Apply to staging, seed aliases for the five acceptance cases, wire `/api/search` and `/api/search/suggest` to `search_recipes()` and a suggest query, call `refresh_recipe_search` from the recipe publish/edit path, and log queries to `search_log`. Add a weekly admin report of zero-result queries.
- **sql_migration:** `scripts/_t17_sql_extract.sql`
