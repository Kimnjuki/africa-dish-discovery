-- Speed up resolve_ingredient: require similarity threshold before ranking.
create or replace function public.resolve_ingredient(
  p_text text,
  p_country_code text default null
)
returns table (ingredient_id uuid, score numeric, via text)
language sql
stable
as $$
  with q as (select public.norm_text(p_text) as t)
  select a.ingredient_id, 1.0::numeric, 'alias_exact'::text
  from public.ingredient_aliases a, q
  where a.alias_normalized = q.t
    and a.review_status = 'approved'
    and (p_country_code is null or a.country_code in ('', p_country_code))
  union all
  select i.id, 0.98::numeric, 'name_exact'
  from public.ingredients i, q
  where public.norm_text(i.name) = q.t
     or (i.canonical_name is not null and public.norm_text(i.canonical_name) = q.t)
  union all
  select a.ingredient_id, similarity(a.alias_normalized, q.t)::numeric, 'alias_trgm'
  from public.ingredient_aliases a, q
  where a.review_status = 'approved'
    and not a.is_ambiguous
    and a.alias_normalized % q.t
    and similarity(a.alias_normalized, q.t) >= 0.45
  union all
  select i.id, similarity(lower(i.name), q.t)::numeric, 'name_trgm'
  from public.ingredients i, q
  where lower(i.name) % q.t
    and similarity(lower(i.name), q.t) >= 0.45
  order by 2 desc
  limit 5
$$;
