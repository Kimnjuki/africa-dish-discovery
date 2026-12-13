-- T30: Fix pantry — sanitize rows, resolve to ingredients, validate input

create table if not exists public.pantry_items_backup_20261213 as
select * from public.pantry_items;

-- Split known multi-item space-separated rows into tokens (skip existing names)
insert into public.pantry_items (user_id, ingredient_name, added_at, quantity, unit)
select p.user_id, tok, p.added_at, null, null
from public.pantry_items p
cross join lateral unnest(string_to_array(lower(btrim(p.ingredient_name)), ' ')) as tok
where p.id in (
  '063e166e-4588-475e-8a23-fa4bbd52a645',
  '7eb2ffec-7f4f-4cc0-8ba3-ca924c650176',
  'd1cbcb9a-abc1-48b8-8a7c-8b4694266901'
)
and length(tok) >= 2
and not exists (
  select 1 from public.pantry_items x
  where x.user_id = p.user_id
    and lower(btrim(x.ingredient_name)) = tok
);

delete from public.pantry_items
where id in (
  '063e166e-4588-475e-8a23-fa4bbd52a645',
  '7eb2ffec-7f4f-4cc0-8ba3-ca924c650176',
  'd1cbcb9a-abc1-48b8-8a7c-8b4694266901'
);

-- Delete prose fragments
delete from public.pantry_items
where lower(btrim(ingredient_name)) in (
    'a rich',
    'black',
    'tender marinated chicken',
    'spiced tomato-butter cream sauce.'
  )
   or ingredient_name ~ '\.$';

alter table public.pantry_items
  add column if not exists normalized_name text,
  add column if not exists status text,
  add column if not exists source text;

update public.pantry_items set status = coalesce(status, 'unresolved') where status is null;
update public.pantry_items set source = coalesce(source, 'manual') where source is null;

alter table public.pantry_items alter column status set default 'unresolved';
alter table public.pantry_items alter column source set default 'manual';
alter table public.pantry_items alter column status set not null;
alter table public.pantry_items alter column source set not null;

do $$ begin
  alter table public.pantry_items
    add constraint pantry_items_status_chk
    check (status in ('resolved','unresolved'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.pantry_items
    add constraint pantry_items_source_chk
    check (source in ('manual','scan','purchase','import','recipe_add'));
exception when duplicate_object then null;
end $$;

-- Quantity/unit already nullable in live; keep idempotent
alter table public.pantry_items alter column quantity drop not null;
alter table public.pantry_items alter column unit drop not null;

update public.pantry_items
set normalized_name = public.norm_text(ingredient_name)
where normalized_name is null;

-- Clear fake default quantities
update public.pantry_items
set quantity = null, unit = null
where quantity = 1 and lower(coalesce(unit, '')) = 'piece';

-- Resolve high-confidence matches
update public.pantry_items p
set ingredient_id = (
  select r.ingredient_id
  from public.resolve_ingredient(p.normalized_name) r
  where r.score >= 0.92
  order by r.score desc
  limit 1
)
where p.ingredient_id is null
  and p.normalized_name is not null
  and length(p.normalized_name) >= 2;

update public.pantry_items
set status = 'resolved'
where ingredient_id is not null;

update public.pantry_items
set status = 'unresolved'
where ingredient_id is null;

-- Dedupe
delete from public.pantry_items a using (
  select id,
         row_number() over (
           partition by user_id, coalesce(ingredient_id::text, normalized_name)
           order by added_at desc nulls last, id
         ) rn
  from public.pantry_items
) d
where a.id = d.id and d.rn > 1;

create unique index if not exists pantry_user_ingredient_uidx
  on public.pantry_items (user_id, ingredient_id)
  where ingredient_id is not null;

create unique index if not exists pantry_user_unresolved_uidx
  on public.pantry_items (user_id, normalized_name)
  where ingredient_id is null;

-- Only enforce user_id NOT NULL when no nulls remain
do $$ begin
  if not exists (select 1 from public.pantry_items where user_id is null) then
    alter table public.pantry_items alter column user_id set not null;
  end if;
end $$;

create or replace function public.pantry_input_is_valid(p_text text)
returns boolean
language sql
immutable
as $$
  select p_text is not null
     and length(btrim(p_text)) between 2 and 60
     and p_text !~ '[,;\n]'
     and p_text !~ '\.$'
     and array_length(string_to_array(btrim(p_text), ' '), 1) <= 4
$$;

do $$ begin
  alter table public.pantry_items
    add constraint pantry_name_valid
    check (public.pantry_input_is_valid(ingredient_name)) not valid;
exception when duplicate_object then null;
end $$;

-- Verification:
-- select status, count(*) from public.pantry_items group by 1;
-- select ingredient_name from public.pantry_items
--   where array_length(string_to_array(ingredient_name,' '),1) > 4;
