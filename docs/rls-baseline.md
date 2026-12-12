# RLS baseline (T00)

Generated: 2026-12-12T23:02:04.208Z
Project: https://qfctezxqcomhrasrsvjg.supabase.co (`qfctezxqcomhrasrsvjg`)

## Method

- **Live catalog SQL** (`pg_tables` / `pg_policies`): blocked — no `DATABASE_URL` / DB password in env; MCP `user-supabase` points at a different project (fuel/sales tools).
- **PostgREST probe** (anon vs service_role): `backups/t00-rls-rest-probe.json`
- **Migration inventory**: `backups/t00-migration-rls-parse.json` (ENABLE RLS + CREATE POLICY from `supabase/migrations`)
- **Enums**: from `src/integrations/supabase/types.ts` (generated types)

## Staging / backup status

| Step | Status | Notes |
| --- | --- | --- |
| Full `pg_dump` backup | **blocked** | Need Postgres connection string (Dashboard → Database → URI) |
| Local staging (`supabase start`) | **blocked** | Docker Desktop engine not running (`dockerDesktopLinuxEngine` pipe missing) |
| Policy mutations | not started | Deferred to T38 |

## Enums

| Type | Labels |
| --- | --- |
| `app_role` (user_roles.role) | `admin`, `moderator`, `user` |
| `recipe_variant_type` | `Traditional_Village`, `Modern_City`, `Diaspora_Quick`, `Fusion`, `Health_Conscious` |

## Public tables (OpenAPI) — RLS posture

Legend: **mig RLS** = ENABLE found in migrations; **mig policies** = CREATE POLICY count in migrations; **anon/svc** = PostgREST `Content-Range` (total rows visible).

| Table | Mig RLS | Mig policies | Anon range | Service range | Notes |
| --- | --- | ---: | --- | --- | --- |
| `affiliate_suppliers` | yes | 1 | 0-0/30 | 0-0/30 |  |
| `ai_audit_log` | yes | 0 | */0 | */0 | Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38 |
| `badges` | yes | 1 | */0 | */0 |  |
| `blog_posts` | yes | 1 | */0 | */0 |  |
| `contact_submissions` | yes | 3 | */0 | */0 | Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38 |
| `creator_profiles` | yes | 4 | */0 | */0 |  |
| `cultural_stories` | yes | 2 | 0-0/107 | 0-0/107 |  |
| `discover_africa` | **no/unknown** | 0 | 0-0/1594 | 0-0/1594 |  |
| `discover_filters` | yes | 0 | */0 | */0 |  |
| `dishes` | yes | 1 | 0-0/1574 | 0-0/1574 | Public catalog readable (expected) |
| `events` | yes | 1 | 0-0/1 | 0-0/1 |  |
| `favorites` | **no/unknown** | 0 | */0 | */0 | Empty or filtered; confirm with pg_policies |
| `ingredient_aliases` | yes | 2 | 0-0/714 | 0-0/714 |  |
| `ingredient_availability` | yes | 1 | 0-0/228 | 0-0/228 |  |
| `ingredient_substitutions` | yes | 2 | 0-0/86 | 0-0/86 |  |
| `ingredients` | yes | 3 | 0-0/681 | 0-0/681 |  |
| `meal_plan_templates` | yes | 1 | */0 | */0 |  |
| `meal_plans` | yes | 5 | */0 | 0-0/2 | Owner data filtered for anon (good) |
| `media_assets` | yes | 1 | 0-0/159 | 0-0/159 |  |
| `missing_items_report` | yes | 2 | */0 | 0-0/860 |  |
| `missing_recipes_report` | yes | 2 | */0 | 0-0/275 |  |
| `missing_recipes_staging` | yes | 2 | */0 | */0 |  |
| `newsletter_subscribers` | yes | 3 | */0 | */0 | Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38 |
| `pantry_items` | yes | 6 | */0 | 0-0/21 | Owner data filtered for anon (good) |
| `personalized_recommendations` | yes | 2 | */0 | 0-0/416 |  |
| `planned_meals` | yes | 5 | */0 | 0-0/2 | Owner data filtered for anon (good) |
| `profiles` | **no/unknown** | 4 | */0 | 0-0/8 | Owner data filtered for anon (good); Policies in migrations but no ENABLE found — verify live rowsecurity |
| `pronunciation_guides` | yes | 1 | 0-0/400 | 0-0/400 |  |
| `recipe_ingredients` | yes | 2 | 0-0/14385 | 0-0/14385 |  |
| `recipe_ratings_summary` | **no/unknown** | 0 | */0 | */0 |  |
| `recipe_reviews` | yes | 5 | */0 | */0 |  |
| `recipe_similarity_scores` | yes | 1 | */0 | */0 |  |
| `recipe_translations` | yes | 2 | 0-0/4 | 0-0/4 |  |
| `recipes` | **no/unknown** | 3 | 0-0/2246 | 0-0/2246 | Public catalog readable (expected); Policies in migrations but no ENABLE found — verify live rowsecurity |
| `regions` | yes | 1 | 0-0/13 | 0-0/13 |  |
| `saved_items` | yes | 4 | */0 | */0 | Empty or filtered; confirm with pg_policies |
| `shopping_list_items` | **no/unknown** | 0 | */0 | 0-0/13 | Owner data filtered for anon (good) |
| `shopping_lists` | yes | 4 | */0 | */0 | Empty or filtered; confirm with pg_policies |
| `trends` | **no/unknown** | 0 | 0-0/10 | 0-0/10 |  |
| `uploads` | yes | 9 | */0 | */0 | Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38 |
| `user_badges` | yes | 1 | */0 | */0 |  |
| `user_challenges` | **no/unknown** | 2 | */0 | */0 | Policies in migrations but no ENABLE found — verify live rowsecurity |
| `user_passport_stamps` | yes | 2 | */0 | */0 |  |
| `user_recipe_interactions` | yes | 2 | */0 | */0 | Empty or filtered; confirm with pg_policies |
| `user_roles` | yes | 2 | */0 | */0 | Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38 |
| `user_taste_profiles` | yes | 3 | */0 | 0-0/4 | Owner data filtered for anon (good) |
| `venue_offerings` | yes | 1 | */0 | */0 |  |
| `venues` | yes | 1 | */0 | */0 |  |
| `view_leaderboard_global` | **no/unknown** | 0 | */0 | */0 |  |
| `view_leaderboard_regional` | **no/unknown** | 0 | */0 | */0 |  |

## Migration ENABLE RLS inventory (47 tables)

- `affiliate_suppliers`
- `ai_audit_log`
- `badges`
- `blog_posts`
- `contact_submissions`
- `creator_profiles`
- `cultural_stories`
- `discover_filters`
- `dish_aliases`
- `dishes`
- `events`
- `household_grocery_items`
- `household_members`
- `households`
- `ingredient_aliases`
- `ingredient_availability`
- `ingredient_substitutions`
- `ingredients`
- `meal_plan_templates`
- `meal_plans`
- `media_assets`
- `missing_items_report`
- `missing_recipes_report`
- `missing_recipes_staging`
- `newsletter_subscribers`
- `pantry_items`
- `personalized_recommendations`
- `planned_meals`
- `pronunciation_guides`
- `recipe_folder_items`
- `recipe_folders`
- `recipe_ingredients`
- `recipe_reviews`
- `recipe_similarity_scores`
- `recipe_translations`
- `regions`
- `saved_items`
- `shopping_lists`
- `uploads`
- `url_redirects`
- `user_badges`
- `user_passport_stamps`
- `user_recipe_interactions`
- `user_roles`
- `user_taste_profiles`
- `venue_offerings`
- `venues`

## Migration policies (119)

Full bodies: `backups/t00-migration-rls-parse.json`.

### `affiliate_suppliers`
- Anyone can view affiliate suppliers [SELECT]

### `badges`
- Anyone can view badges [SELECT]

### `blog_posts`
- Anyone can read published blog posts [SELECT]

### `contact_submissions`
- Anyone can submit contact form [INSERT]
- Admins can view contact submissions [SELECT]
- Admins can update contact submissions [UPDATE]

### `creator_profiles`
- Public can view creator profiles [SELECT]
- Users can insert own creator profile [INSERT]
- Users can update own creator profile [UPDATE]
- Admins can update any creator profile [UPDATE]

### `cultural_stories`
- Anyone can view cultural stories [SELECT]
- Authenticated users can create stories [INSERT]

### `dishes`
- Anyone can view dishes [SELECT]

### `events`
- Events are publicly viewable [SELECT]

### `household_grocery_items`
- Members read shared grocery [SELECT]
- Members write shared grocery [INSERT]
- Members update shared grocery [UPDATE]
- Members delete shared grocery [DELETE]

### `household_members`
- Members can view household roster [SELECT]
- Owners can remove members [DELETE]

### `households`
- Members can view their household [SELECT]
- Owners can update their household [UPDATE]

### `ingredient_aliases`
- Public read ingredient_aliases [SELECT]
- Admins manage ingredient_aliases [ALL]

### `ingredient_availability`
- Public read ingredient_availability [SELECT]

### `ingredient_substitutions`
- Anyone can view substitutions [SELECT]
- Admins manage ingredient_substitutions [ALL]

### `ingredients`
- Ingredients are publicly viewable [SELECT]
- Anyone can view ingredients [SELECT]
- Admins update ingredients graph [UPDATE]

### `meal_plan_templates`
- Anyone can view meal plan templates [SELECT]

### `meal_plans`
- Users can view their own meal plans [SELECT]
- Users can create their own meal plans [INSERT]
- Users can update their own meal plans [UPDATE]
- Users can delete their own meal plans [DELETE]
- Anyone can view shared meal plans [SELECT]

### `media_assets`
- Anyone can view media assets [SELECT]

### `missing_items_report`
- Admins can view missing items report [SELECT]
- Admins can manage missing items report [ALL]

### `missing_recipes_report`
- Admins can view missing recipes report [SELECT]
- Admins can manage missing recipes report [ALL]

### `missing_recipes_staging`
- Admins can view missing recipes staging [SELECT]
- Admins can manage missing recipes staging [ALL]

### `newsletter_subscribers`
- Anyone can subscribe to newsletter [INSERT]
- Users can update own subscription [UPDATE]
- Admins can view newsletter subscribers [SELECT]

### `pantry_items`
- Users can view own pantry [SELECT]
- Users can add to pantry [INSERT]
- Users can update own pantry [UPDATE]
- Users can remove from pantry [DELETE]
- Users can update own pantry items [UPDATE]
- Household members can view shared pantry [SELECT]

### `personalized_recommendations`
- Users can view own recommendations [SELECT]
- System can manage recommendations [ALL]

### `planned_meals`
- Users can view meals in their plans [SELECT]
- Users can add meals to their plans [INSERT]
- Users can update meals in their plans [UPDATE]
- Users can delete meals from their plans [DELETE]
- Anyone can view meals of shared plans [SELECT]

### `profiles`
- Users can create own profile [INSERT]
- Profiles are viewable by authenticated users [SELECT]
- Users can view own profile [SELECT]
- Household members can view co-member profiles [SELECT]

### `pronunciation_guides`
- Anyone can view pronunciation guides [SELECT]

### `recipe_folder_items`
- Users manage own folder items [ALL]

### `recipe_folders`
- Users manage own folders [ALL]

### `recipe_ingredients`
- Recipe ingredients are publicly viewable [SELECT]
- Anyone can view recipe ingredients [SELECT]

### `recipe_reviews`
- Anyone can view recipe reviews [SELECT]
- Authenticated users can create reviews [INSERT]
- Users can update their own reviews [UPDATE]
- Users can delete their own reviews [DELETE]
- Public can view approved reviews [SELECT]

### `recipe_similarity_scores`
- Anyone can view similarity scores [SELECT]

### `recipe_translations`
- Anyone can view translations [SELECT]
- Authenticated users can create translations [INSERT]

### `recipes`
- Admins can insert recipes [INSERT]
- Admins can update any recipe [UPDATE]
- Admins can insert recipes [INSERT]

### `regions`
- Regions are publicly viewable [SELECT]

### `saved_items`
- Users can view their own saved items [SELECT]
- Users can add their own saved items [INSERT]
- Users can update their own saved items [UPDATE]
- Users can delete their own saved items [DELETE]

### `shopping_lists`
- Users can view own shopping lists [SELECT]
- Users can create own shopping lists [INSERT]
- Users can update own shopping lists [UPDATE]
- Users can delete own shopping lists [DELETE]

### `storage`
- Public can view recipe uploads [SELECT]
- Users can upload to own folder [INSERT]
- Users can update own files [UPDATE]
- Users can delete own files [DELETE]
- Cooked photos are publicly readable [SELECT]
- Users upload own cooked photos [INSERT]
- Users update own cooked photos [UPDATE]
- Users delete own cooked photos [DELETE]

### `uploads`
- Admins can view all uploads [SELECT]
- Admins can update uploads [UPDATE]
- Admins can delete uploads [DELETE]
- Users can insert own pending uploads [INSERT]
- Users can view own uploads [SELECT]
- Admins can view all uploads [SELECT]
- Admins can update uploads [UPDATE]
- Admins can delete uploads [DELETE]
- Users can edit own pending uploads [UPDATE]

### `user_badges`
- Users view own badges [SELECT]

### `user_challenges`
- Users update own challenges [UPDATE]
- Users can insert own challenges [INSERT]

### `user_passport_stamps`
- Users view own stamps [SELECT]
- Users insert own stamps [INSERT]

### `user_recipe_interactions`
- Users can view own interactions [SELECT]
- Users can create own interactions [INSERT]

### `user_roles`
- Users can view their own roles [SELECT]
- Admins can manage roles [ALL]

### `user_taste_profiles`
- Users can view own taste profile [SELECT]
- Users can create own taste profile [INSERT]
- Users can update own taste profile [UPDATE]

### `venue_offerings`
- Anyone can view venue offerings [SELECT]

### `venues`
- Anyone can view venues [SELECT]

## Findings for T38

1. Anon cannot read other users' pantry/profiles/shopping data in the REST probe (0 rows vs non-zero service counts).
2. `recipes` / `dishes` are fully readable by anon (expected for encyclopedia).
3. Several tables have policies in migrations without a matching ENABLE in-repo (`recipes`, `profiles`, `user_challenges`) — live `rowsecurity` must be confirmed via SQL before changing policies.
4. `ai_audit_log` has ENABLE in migrations but **0 policies** parsed — default-deny if RLS is on; confirm.
5. Do **not** change policies in T00; T38 owns hardening + pgTAP.

## Acceptance checklist

- [x] `docs/rls-baseline.md` written (this file)
- [x] Enum labels for `recipe_variant_type` and `app_role` recorded
- [ ] Backup file exists and test restore into staging succeeded — **needs DATABASE_URL + Docker**
- [ ] Live `pg_tables`/`pg_policies` output attached — **needs DATABASE_URL**
