-- T36: Curated collection pages + rule resolver

insert into public.regions (name) values ('Sahel') on conflict (name) do nothing;

insert into public.country_regions (country_id, region_id)
select c.id, r.id
from public.countries c
join public.regions r on r.name = 'Sahel'
where c.iso2 in ('MR','SN','ML','BF','NE','TD','SD','ER','GM')
on conflict do nothing;

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  intro text,
  rule jsonb not null default '{}'::jsonb,
  min_recipes integer not null default 8,
  seo_title text,
  seo_description text,
  hero_media_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if to_regclass('public.media_assets') is not null then
    alter table public.collections
      drop constraint if exists collections_hero_media_id_fkey;
    alter table public.collections
      add constraint collections_hero_media_id_fkey
      foreign key (hero_media_id) references public.media_assets(id) on delete set null;
  end if;
end $$;

create table if not exists public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  position integer not null default 0,
  editor_note text,
  primary key (collection_id, recipe_id)
);

insert into public.taxonomy_terms (type, slug, label, aliases)
values ('technique', 'one-pot', 'One-pot', '{"one pot"}')
on conflict (type, slug) do nothing;

insert into public.collections (slug, title, rule) values
('one-pot-dinners-under-30-minutes', 'One-pot dinners under 30 minutes',
 '{"max_total_minutes":30,"course_slugs":["main","stew","soup"],"technique_slugs":["one-pot"]}'),
('recipes-from-the-sahel', 'Recipes from the Sahel', '{"region_slug":"sahel"}'),
('cook-with-millet-fonio-sorghum', 'Cook with millet, fonio or sorghum',
 '{"ingredients_any":["millet","fonio","sorghum"]}'),
('dishes-with-no-chilli', 'Dishes with no chilli',
 '{"exclude_ingredients":["chilli","scotch-bonnet","habanero","pili-pili"],"heat_level_max":0}'),
('street-food-you-can-make-at-home', 'Street food you can make at home',
 '{"occasion_slugs":["street-food"]}')
on conflict (slug) do nothing;

create or replace function public.collection_recipes(p_slug text)
returns table (recipe_id uuid)
language plpgsql
stable
set search_path = public
as $$
declare v_rule jsonb; v_id uuid;
begin
  select id, rule into v_id, v_rule
  from public.collections
  where slug = p_slug and is_active;

  if v_id is null then return; end if;

  return query
  select r.id
  from public.recipes r
  where r.status = 'published'
    and not coalesce(r.noindex, false)
    and (v_rule->>'max_total_minutes' is null
         or r.total_time_minutes <= (v_rule->>'max_total_minutes')::int)
    and (v_rule->>'heat_level_max' is null
         or coalesce(r.heat_level, 0) <= (v_rule->>'heat_level_max')::int)
    and (v_rule->>'region_slug' is null or exists (
      select 1
      from public.country_regions cr
      join public.regions g on g.id = cr.region_id
      where cr.country_id = r.country_id
        and lower(g.name) = v_rule->>'region_slug'))
    and (v_rule->'course_slugs' is null or exists (
      select 1 from public.recipe_terms rt
      join public.taxonomy_terms t on t.id = rt.term_id
      where rt.recipe_id = r.id and t.type = 'course'
        and t.slug in (select jsonb_array_elements_text(v_rule->'course_slugs'))))
    and (v_rule->'technique_slugs' is null or exists (
      select 1 from public.recipe_terms rt
      join public.taxonomy_terms t on t.id = rt.term_id
      where rt.recipe_id = r.id and t.type = 'technique'
        and t.slug in (select jsonb_array_elements_text(v_rule->'technique_slugs'))))
    and (v_rule->'occasion_slugs' is null or exists (
      select 1 from public.recipe_terms rt
      join public.taxonomy_terms t on t.id = rt.term_id
      where rt.recipe_id = r.id and t.type = 'occasion'
        and t.slug in (select jsonb_array_elements_text(v_rule->'occasion_slugs'))))
    and (v_rule->'ingredients_any' is null or exists (
      select 1 from public.recipe_ingredients ri
      join public.ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = r.id
        and i.slug in (select jsonb_array_elements_text(v_rule->'ingredients_any'))))
    and (v_rule->'exclude_ingredients' is null or not exists (
      select 1 from public.recipe_ingredients ri
      join public.ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = r.id
        and i.slug in (select jsonb_array_elements_text(v_rule->'exclude_ingredients'))))
  union
  select ci.recipe_id
  from public.collection_items ci
  join public.recipes r on r.id = ci.recipe_id
  where ci.collection_id = v_id and r.status = 'published';
end $$;

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;

drop policy if exists collections_public_read on public.collections;
create policy collections_public_read on public.collections for select using (is_active);

drop policy if exists collection_items_public_read on public.collection_items;
create policy collection_items_public_read on public.collection_items for select using (true);

grant execute on function public.collection_recipes(text) to anon, authenticated, service_role;