-- T31 (SQL): pantry coverage RPC for meal planner + dashboards

create or replace function public.pantry_recipe_matches(p_limit integer default 24)
returns table (recipe_id uuid, coverage numeric)
language sql
stable
security invoker
set search_path = public
as $$
  with pantry as (
    select p.ingredient_id
    from public.pantry_items p
    where p.user_id = auth.uid()
      and p.ingredient_id is not null
      and (p.expires_at is null or p.expires_at >= current_date)
  ),
  staples as (
    select i.id
    from public.ingredients i
  where i.is_staple
     or i.slug in (
       'salt','water','oil','pepper','black-pepper','vegetable-oil','cooking-oil'
     )
  ),
  required as (
    select ri.recipe_id, ri.ingredient_id
    from public.recipe_ingredients ri
    where not ri.is_optional and ri.ingredient_id is not null
  ),
  scored as (
    select r.id as recipe_id,
      case when count(req.ingredient_id) = 0 then 1::numeric
      else count(*) filter (
        where req.ingredient_id in (select ingredient_id from pantry)
           or req.ingredient_id in (select id from staples)
      )::numeric / count(*)::numeric
      end as coverage
    from public.recipes r
    join required req on req.recipe_id = r.id
    where r.status = 'published' and not coalesce(r.noindex, false)
    group by r.id
  )
  select s.recipe_id, s.coverage
  from scored s
  order by s.coverage desc, s.recipe_id
  limit least(greatest(p_limit, 1), 500);
$$;

grant execute on function public.pantry_recipe_matches(integer) to authenticated, service_role;