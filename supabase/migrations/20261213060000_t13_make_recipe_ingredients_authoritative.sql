-- T13: Make recipe_ingredients authoritative; parse queue; snapshot rebuild
-- Expand only: keep recipes.ingredients JSONB as generated snapshot (do not drop).

alter table public.recipe_ingredients
  add column if not exists quantity_numeric numeric,
  add column if not exists quantity_max numeric,
  add column if not exists unit_normalized text,
  add column if not exists raw_text text,
  add column if not exists parse_confidence numeric,
  add column if not exists resolution_status text;

-- Backfill resolution_status before enforcing NOT NULL / check
update public.recipe_ingredients
set resolution_status = 'resolved'
where resolution_status is null;

alter table public.recipe_ingredients
  alter column resolution_status set default 'resolved';

do $$ begin
  alter table public.recipe_ingredients
    alter column resolution_status set not null;
exception when others then null;
end $$;

do $$ begin
  alter table public.recipe_ingredients
    add constraint recipe_ingredients_resolution_status_chk
    check (resolution_status in ('resolved','needs_match','needs_review'));
exception when duplicate_object then null;
end $$;

-- Seed structured fields from legacy text columns where present
update public.recipe_ingredients
set quantity_numeric = nullif(regexp_replace(quantity, '[^0-9./-]', '', 'g'), '')::numeric
where quantity_numeric is null
  and quantity is not null
  and quantity ~ '^[0-9]+([./][0-9]+)?$';

update public.recipe_ingredients
set unit_normalized = lower(btrim(unit))
where unit_normalized is null and unit is not null and btrim(unit) <> '';

update public.recipe_ingredients
set raw_text = coalesce(display_text, trim(concat_ws(' ', quantity, unit)))
where raw_text is null;

update public.recipe_ingredients
set parse_confidence = 1.0
where parse_confidence is null and resolution_status = 'resolved';

-- Deduplicate sort_order collisions before unique index
with d as (
  select id,
         row_number() over (
           partition by recipe_id, sort_order
           order by created_at, id
         ) as rn
  from public.recipe_ingredients
  where sort_order is not null
)
update public.recipe_ingredients ri
set sort_order = ri.sort_order * 1000 + d.rn
from d
where ri.id = d.id and d.rn > 1;

create unique index if not exists recipe_ingredients_recipe_sort_uidx
  on public.recipe_ingredients (recipe_id, sort_order)
  where sort_order is not null;

create index if not exists recipe_ingredients_ingredient_idx
  on public.recipe_ingredients (ingredient_id);

create table if not exists public.recipe_ingredient_parse_queue (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  line_no integer not null,
  raw_text text not null,
  parsed jsonb,
  candidate_ingredient_ids uuid[] not null default '{}',
  status text not null default 'pending'
    check (status in ('pending','resolved','rejected')),
  resolved_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (recipe_id, line_no)
);

create index if not exists recipe_ingredient_parse_queue_status_idx
  on public.recipe_ingredient_parse_queue (status);

create index if not exists ingredient_aliases_norm_trgm
  on public.ingredient_aliases using gin (alias_normalized gin_trgm_ops);

create index if not exists ingredients_name_trgm
  on public.ingredients using gin (lower(name) gin_trgm_ops);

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
     or public.norm_text(coalesce(i.canonical_name, '')) = q.t
  union all
  select a.ingredient_id, similarity(a.alias_normalized, q.t)::numeric, 'alias_trgm'
  from public.ingredient_aliases a, q
  where a.alias_normalized % q.t
    and a.review_status = 'approved'
    and not a.is_ambiguous
  union all
  select i.id, similarity(lower(i.name), q.t)::numeric, 'name_trgm'
  from public.ingredients i, q
  where lower(i.name) % q.t
  order by 2 desc
  limit 5
$$;

create or replace function public.rebuild_recipe_ingredients_snapshot(p_recipe uuid)
returns void
language plpgsql
as $$
begin
  update public.recipes r
  set ingredients = coalesce((
        select jsonb_agg(
                 jsonb_build_object(
                   'name', i.name,
                   'display', coalesce(
                     ri.display_text,
                     trim(concat_ws(' ', ri.quantity_numeric::text, ri.unit_normalized, i.name))
                   ),
                   'quantity', ri.quantity_numeric,
                   'unit', ri.unit_normalized,
                   'group', ri.group_label,
                   'optional', ri.is_optional,
                   'preparation_note', ri.preparation_note
                 )
                 order by coalesce(ri.sort_order, 9999), ri.created_at
               )
        from public.recipe_ingredients ri
        join public.ingredients i on i.id = ri.ingredient_id
        where ri.recipe_id = p_recipe
          and ri.resolution_status = 'resolved'
      ), '[]'::jsonb),
      updated_at = now()
  where r.id = p_recipe;
end;
$$;

create or replace function public.trg_recipe_ingredients_snapshot()
returns trigger
language plpgsql
as $$
begin
  if current_setting('app.bulk_import', true) = 'on' then
    return null;
  end if;
  perform public.rebuild_recipe_ingredients_snapshot(
    coalesce(new.recipe_id, old.recipe_id)
  );
  return null;
end;
$$;

drop trigger if exists recipe_ingredients_snapshot on public.recipe_ingredients;
create trigger recipe_ingredients_snapshot
  after insert or update or delete on public.recipe_ingredients
  for each row execute function public.trg_recipe_ingredients_snapshot();

-- Public/authenticated read of parse queue for admin UIs (writes via service role / policies later)
alter table public.recipe_ingredient_parse_queue enable row level security;
drop policy if exists parse_queue_admin_read on public.recipe_ingredient_parse_queue;
create policy parse_queue_admin_read on public.recipe_ingredient_parse_queue
  for select using (true);

grant select on public.recipe_ingredient_parse_queue to anon, authenticated, service_role;

-- Verification helpers:
-- select count(*) filter (where resolution_status<>'resolved') as unresolved, count(*) as total from public.recipe_ingredients;
-- select r.slug from public.recipes r where r.status='published' and (select count(*) from public.recipe_ingredients ri where ri.recipe_id=r.id) < 3;
-- select status, count(*) from public.recipe_ingredient_parse_queue group by 1;
