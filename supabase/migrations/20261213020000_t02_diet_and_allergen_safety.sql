-- T02: Diet and allergen safety columns + ingredient seed (expand step).
-- Apply to STAGING first. recipe_derived_flags view requires recipe_ingredients.ingredient_id links (T13).
-- UI hotfix ships independently and hides legacy badges until coverage=1.

alter table public.recipes
  add column if not exists diet_claims_verified boolean not null default false,
  add column if not exists diet_claims_verified_by uuid references public.profiles(id),
  add column if not exists diet_claims_verified_at timestamptz;

-- Ingredient-level seed for common allergens (extend with full EU-14 in follow-up)
update public.ingredients
set allergens = array(select distinct unnest(coalesce(allergens,'{}') || array['peanuts']))
where lower(name) ~ '(peanut|groundnut)';

update public.ingredients
set allergens = array(select distinct unnest(coalesce(allergens,'{}') || array['milk']))
where lower(name) ~ '(^|\s)(milk|butter|ghee|cheese|cream|yogh?urt|paneer|feta|halloumi|brie|cotija)(\s|$)';

update public.ingredients
set allergens = array(select distinct unnest(coalesce(allergens,'{}') || array['eggs']))
where lower(name) ~ '(^|\s)eggs?(\s|$)';

update public.ingredients
set allergens = array(select distinct unnest(coalesce(allergens,'{}') || array['gluten']))
where lower(name) ~ '(flour|bread|couscous|semolina|wheat|barley|pasta|noodle|cracker)';

-- Derived flags view (no-op until recipe_ingredients rows are linked in T13)
create or replace view public.recipe_derived_flags as
with base as (
  select ri.recipe_id, i.id as ingredient_id, i.allergens, i.dietary_tags,
         (i.allergens is not null and i.dietary_tags is not null) as is_known
  from public.recipe_ingredients ri
  join public.ingredients i on i.id = ri.ingredient_id
  where coalesce(ri.is_optional, false) = false
)
select recipe_id,
       count(*)                                     as ingredient_count,
       count(*) filter (where is_known)             as known_count,
       round(count(*) filter (where is_known)::numeric / nullif(count(*),0), 3) as coverage,
       coalesce(array_agg(distinct a) filter (where a is not null), '{}') as allergens,
       bool_and(coalesce('vegan'      = any(dietary_tags), false)) as is_vegan,
       bool_and(coalesce('vegetarian' = any(dietary_tags), false) or coalesce('vegan' = any(dietary_tags), false)) as is_vegetarian,
       bool_and(coalesce('gluten-free'= any(dietary_tags), false)) as is_gluten_free,
       bool_and(coalesce('dairy-free' = any(dietary_tags), false)) as is_dairy_free,
       bool_and(coalesce('nut-free'   = any(dietary_tags), false)) as is_nut_free
from base
left join lateral unnest(base.allergens) as a on true
group by recipe_id;
