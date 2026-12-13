-- T11: Recipe lifecycle — status, published_at, noindex, publish-readiness view
-- D1 default: non-African → draft + noindex=true
-- Trigger assert_recipe_publishable is defined but NOT enabled (T26).

do $$ begin
  create type public.recipe_status as enum ('draft','in_review','published','archived');
exception when duplicate_object then null;
end $$;

alter table public.recipes
  add column if not exists status public.recipe_status not null default 'draft',
  add column if not exists published_at timestamptz,
  add column if not exists noindex boolean not null default false;

-- Interim backfill: publish only what is complete enough today
update public.recipes
set status = 'published',
    published_at = coalesce(updated_at, created_at)
where content_rights_status in (
    'original','licensed','public_domain','cc_licensed','legacy_unreviewed'
  )
  and coalesce(is_african, false)
  and ingredients is not null
  and jsonb_typeof(ingredients) = 'array'
  and jsonb_array_length(ingredients) >= 3
  and steps is not null
  and jsonb_typeof(steps) = 'array'
  and jsonb_array_length(steps) >= 2
  and image_url is not null
  and btrim(image_url) <> '';

-- D1 default: non-African content waits (draft + noindex)
update public.recipes
set noindex = true
where not coalesce(is_african, false);

update public.recipes
set status = 'draft',
    published_at = null
where not coalesce(is_african, false);

update public.recipes
set status = 'draft',
    published_at = null
where content_rights_status = 'quarantined';

create index if not exists recipes_status_published_idx
  on public.recipes (status, published_at desc)
  where status = 'published';

create or replace view public.recipe_publish_readiness as
select
  r.id,
  r.slug,
  r.name,
  r.status,
  r.noindex,
  r.content_rights_status,
  r.country,
  r.is_african,
  array_remove(array[
    case
      when r.country_id is null and r.geo_scope = 'country'
      then 'missing_country'
    end,
    case
      when r.content_rights_status in ('needs_review', 'quarantined')
      then 'rights_unconfirmed'
    end,
    case
      when (
        select count(*)::int
        from public.recipe_ingredients ri
        where ri.recipe_id = r.id
      ) < 3
      then 'ingredients_not_normalised'
    end,
    case
      when r.prep_time_minutes is null or r.cook_time_minutes is null
      then 'missing_times'
    end,
    case when r.servings is null then 'missing_servings' end,
    case when coalesce(r.summary, '') = '' then 'missing_summary' end,
    case when not coalesce(r.is_african, false) then 'non_african_pending_d1' end,
    case
      when r.image_url is null or btrim(r.image_url) = ''
      then 'missing_image'
    end,
    case
      when r.steps is null
        or jsonb_typeof(r.steps) <> 'array'
        or jsonb_array_length(r.steps) < 2
      then 'missing_steps'
    end
  ], null) as blockers
from public.recipes r;

create or replace function public.assert_recipe_publishable()
returns trigger
language plpgsql
as $$
declare
  v_blockers text[];
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    select blockers into v_blockers
    from public.recipe_publish_readiness
    where id = new.id;

    if v_blockers is not null and array_length(v_blockers, 1) > 0 then
      raise exception 'Recipe % cannot be published: %',
        new.slug,
        array_to_string(v_blockers, ', ');
    end if;

    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

-- trigger is created in T26:
-- create trigger trg_assert_publishable
--   before insert or update of status on public.recipes
--   for each row execute function public.assert_recipe_publishable();

grant select on public.recipe_publish_readiness to anon, authenticated, service_role;

-- Verification helpers:
-- select status, count(*) from public.recipes group by 1;
-- select count(*) filter (where noindex) from public.recipes;
-- select slug, blockers from public.recipe_publish_readiness
--   where status = 'draft' order by array_length(blockers,1) nulls first limit 20;
