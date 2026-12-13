-- T39: Data-quality scorecard + weekly snapshot store

create or replace view public.data_quality_scorecard as
select 'recipes_total' as metric,
       count(*)::numeric as numerator,
       count(*)::numeric as denominator
from public.recipes
union all
select 'recipes_with_country_id',
       count(*) filter (where country_id is not null or geo_scope = 'global'),
       count(*)
from public.recipes
union all
select 'recipes_published',
       count(*) filter (where status = 'published'),
       count(*)
from public.recipes
union all
select 'recipes_with_both_time_fields',
       count(*) filter (where prep_time_minutes is not null and cook_time_minutes is not null),
       count(*)
from public.recipes
union all
select 'recipes_with_structured_ingredients',
       count(*) filter (where exists (
         select 1 from public.recipe_ingredients ri where ri.recipe_id = r.id
       )),
       count(*)
from public.recipes r
union all
select 'recipes_with_structured_steps',
       count(*) filter (where exists (
         select 1 from public.recipe_steps s where s.recipe_id = r.id
       )),
       count(*)
from public.recipes r
union all
select 'recipes_with_dish',
       count(*) filter (where dish_id is not null),
       count(*)
from public.recipes
union all
select 'recipes_rights_confirmed',
       count(*) filter (where content_rights_status in (
         'original','licensed','public_domain','cc_licensed'
       )),
       count(*)
from public.recipes
union all
select 'recipes_image_on_own_storage',
       count(*) filter (where image_url ~ 'supabase\.co/storage/'),
       count(*) filter (where image_url is not null)
from public.recipes
union all
select 'ingredients_with_nutrition',
       count(*) filter (where nutrition is not null),
       count(*)
from public.ingredients
union all
select 'ingredients_with_allergen_data',
       count(*) filter (where allergens is not null),
       count(*)
from public.ingredients
union all
select 'dishes_not_template',
       count(*) filter (where content_quality <> 'template'),
       count(*)
from public.dishes
union all
select 'dishes_with_sources',
       count(*) filter (where jsonb_array_length(cultural_sources) > 0),
       count(*)
from public.dishes
union all
select 'pantry_rows_resolved',
       count(*) filter (where ingredient_id is not null),
       count(*)
from public.pantry_items;

create table if not exists public.data_quality_snapshots (
  taken_on date not null default current_date,
  metric text not null,
  numerator numeric,
  denominator numeric,
  primary key (taken_on, metric)
);