create table if not exists public.pantry_items_backup_20261213 as select * from public.pantry_items;

-- split the three known multi-item rows
insert into public.pantry_items (user_id, ingredient_name, added_at, quantity, unit)
select p.user_id, tok, p.added_at, null, null
from public.pantry_items p
cross join lateral unnest(string_to_array(lower(btrim(p.ingredient_name)), ' ')) as tok
where p.id in ('063e166e-4588-475e-8a23-fa4bbd52a645','7eb2ffec-7f4f-4cc0-8ba3-ca924c650176','d1cbcb9a-abc1-48b8-8a7c-8b4694266901');
delete from public.pantry_items
where id in ('063e166e-4588-475e-8a23-fa4bbd52a645','7eb2ffec-7f4f-4cc0-8ba3-ca924c650176','d1cbcb9a-abc1-48b8-8a7c-8b4694266901');

-- delete prose fragments and fake quantities
delete from public.pantry_items
where lower(btrim(ingredient_name)) in ('a rich','black','tender marinated chicken','spiced tomato-butter cream sauce.')
   or ingredient_name ~ '\.$';

alter table public.pantry_items
  add column if not exists normalized_name text,
  add column if not exists status text not null default 'unresolved' check (status in ('resolved','unresolved')),
  add column if not exists source text not null default 'manual' check (source in ('manual','scan','purchase','import','recipe_add'));
alter table public.pantry_items alter column quantity drop not null, alter column unit drop not null;

update public.pantry_items set normalized_name = public.norm_text(ingredient_name);
update public.pantry_items set quantity = null, unit = null where quantity = 1 and unit = 'piece';

-- resolve to ingredients where confidence is high
update public.pantry_items p
set ingredient_id = (select r.ingredient_id from public.resolve_ingredient(p.normalized_name) r where r.score >= 0.92 order by r.score desc limit 1)
where p.ingredient_id is null;
update public.pantry_items set status = 'resolved' where ingredient_id is not null;

-- dedupe, then enforce uniqueness
delete from public.pantry_items a using (
  select id, row_number() over (partition by user_id, coalesce(ingredient_id::text, normalized_name) order by added_at desc, id) rn from public.pantry_items) d
where a.id = d.id and d.rn > 1;

create unique index if not exists pantry_user_ingredient_uidx on public.pantry_items(user_id, ingredient_id) where ingredient_id is not null;
create unique index if not exists pantry_user_unresolved_uidx on public.pantry_items(user_id, normalized_name) where ingredient_id is null;
alter table public.pantry_items alter column user_id set not null;

create or replace function public.pantry_input_is_valid(p_text text) returns boolean language sql immutable as $$
  select p_text is not null
     and length(btrim(p_text)) between 2 and 60
     and p_text !~ '[,;\n]'
     and p_text !~ '\.$'
     and array_length(string_to_array(btrim(p_text), ' '), 1) <= 4
$$;
alter table public.pantry_items add constraint pantry_name_valid check (public.pantry_input_is_valid(ingredient_name)) not valid;
