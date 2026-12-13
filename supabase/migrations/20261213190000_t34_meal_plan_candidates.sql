-- T34: Hard-constraint meal plan candidate pool (scoring in app)

create or replace function public.meal_plan_candidates(
  p_user uuid,
  p_max_minutes integer default null
)
returns table (
  recipe_id uuid,
  country_id uuid,
  total_time_minutes integer,
  course text,
  pantry_coverage numeric,
  allergen_coverage numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with allergies as (
    select unnest(public.user_allergen_slugs(p_user)) as slug
  ),
  cov as (
    select recipe_id, coverage, allergens
    from public.recipe_derived_flags
  ),
  pm as (
    select recipe_id, coverage
    from public.pantry_recipe_matches(500)
  )
  select
    r.id,
    r.country_id,
    r.total_time_minutes,
    (
      select t.slug
      from public.recipe_terms rt
      join public.taxonomy_terms t on t.id = rt.term_id
      where rt.recipe_id = r.id and t.type = 'course'
      limit 1
    ),
    coalesce(pm.coverage, 0),
    coalesce(c.coverage, 0)
  from public.recipes r
  left join cov c on c.recipe_id = r.id
  left join pm on pm.recipe_id = r.id
  where r.status = 'published'
    and not coalesce(r.noindex, false)
    and (p_max_minutes is null or r.total_time_minutes <= p_max_minutes)
    and not exists (
      select 1 from allergies a
      where a.slug = any (coalesce(c.allergens, '{}'))
    )
    and (
      not exists (select 1 from allergies)
      or coalesce(c.coverage, 0) = 1
    );
$$;

grant execute on function public.meal_plan_candidates(uuid, integer) to authenticated, service_role;