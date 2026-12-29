-- "What can I cook": rank recipes by how much of each one a set of ingredients covers.
--
-- The pantry page used to download recipe_ingredients and score it in the browser, but the API
-- returns at most 1,000 rows, so most recipes were never considered. This works for guests too,
-- because the ingredients are passed in instead of being read from a signed-in user's pantry.
--
-- Same rules as pantry_recipe_matches(): each ingredient counts once, staples count as owned, and
-- a line with no registry match counts as missing.
create or replace function public.match_recipes_for_ingredients(
  p_ingredient_ids uuid[],
  p_min_coverage numeric default 0,
  p_limit integer default 50
)
returns table(recipe_id uuid, coverage numeric, missing_count integer)
language sql
stable
set search_path to 'public'
as $$
  with keyed as materialized (
    select i.id, public.ingredient_match_key(i.name) as k,
           i.slug in ('salt','water','oil','pepper','black-pepper','vegetable-oil','cooking-oil') as staple
    from public.ingredients i
  ),
  owned as (
    select distinct k from keyed where id = any (p_ingredient_ids) and k is not null
  ),
  required as (
    select distinct ri.recipe_id,
           coalesce(g.k, 'unmatched:' || ri.id::text) as k,
           coalesce(g.staple, false) as staple
    from public.recipe_ingredients ri
    join public.recipes r on r.id = ri.recipe_id
    left join keyed g on g.id = ri.ingredient_id
    where not coalesce(ri.is_optional, false)
      and r.status = 'published' and not coalesce(r.noindex, false)
  ),
  scored as (
    select q.recipe_id,
           count(*) as total,
           count(*) filter (where q.staple or o.k is not null) as covered,
           count(*) filter (where o.k is not null) as from_pantry
    from required q
    left join owned o on o.k = q.k
    group by q.recipe_id
  )
  select s.recipe_id, round(s.covered::numeric / s.total, 4), (s.total - s.covered)::integer
  from scored s
  -- at least one real pantry item, so salt and water alone never suggest a recipe
  where s.from_pantry > 0 and s.covered::numeric / s.total >= p_min_coverage
  order by s.covered::numeric / s.total desc, s.total - s.covered, s.recipe_id
  limit least(greatest(p_limit, 1), 500)
$$;

grant execute on function public.match_recipes_for_ingredients(uuid[], numeric, integer)
  to anon, authenticated, service_role;
