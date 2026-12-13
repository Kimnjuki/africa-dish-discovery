-- T32: Multi-recipe shopping lists ↔ pantry loop (D6: affiliate IDs stored but UI stays hidden)

alter table public.shopping_list_items
  add column if not exists shopping_list_id uuid references public.shopping_lists(id) on delete cascade,
  add column if not exists quantity_numeric numeric,
  add column if not exists unit text;

insert into public.shopping_lists (user_id, name)
select distinct i.user_id, 'My list'
from public.shopping_list_items i
where i.user_id is not null
  and not exists (select 1 from public.shopping_lists l where l.user_id = i.user_id)
on conflict do nothing;

update public.shopping_list_items i
set shopping_list_id = (
  select l.id from public.shopping_lists l
  where l.user_id = i.user_id
  order by l.created_at
  limit 1
)
where i.shopping_list_id is null and i.user_id is not null;

create index if not exists shopping_items_list_idx on public.shopping_list_items(shopping_list_id);
create unique index if not exists shopping_items_list_ingredient_uidx
  on public.shopping_list_items(shopping_list_id, ingredient_id)
  where ingredient_id is not null;

do $$
begin
  if to_regclass('public.affiliate_suppliers') is not null then
    alter table public.affiliate_suppliers
      add column if not exists country_id uuid references public.countries(id);
  end if;
end $$;

create or replace function public.create_shopping_list_from_recipes(
  p_recipe_ids uuid[],
  p_list_name text default 'Shopping list'
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare v_user uuid := auth.uid(); v_list uuid;
begin
  if v_user is null then raise exception 'not authenticated'; end if;
  insert into public.shopping_lists (user_id, name) values (v_user, p_list_name) returning id into v_list;

  insert into public.shopping_list_items
    (user_id, shopping_list_id, ingredient_id, ingredient_name, recipe_id, is_pantry_missing, affiliate_supplier_id)
  select v_user, v_list, i.id, i.name, (array_agg(ri.recipe_id))[1], true,
         case when to_regclass('public.affiliate_suppliers') is not null then
           (select s.id from public.affiliate_suppliers s where s.ingredient_id = i.id order by s.created_at limit 1)
         end
  from public.recipe_ingredients ri
  join public.ingredients i on i.id = ri.ingredient_id
  where ri.recipe_id = any (p_recipe_ids)
    and not ri.is_optional
    and i.slug not in (
      'salt','water','oil','pepper','black-pepper','vegetable-oil','cooking-oil'
    )
    and not exists (
      select 1 from public.pantry_items p
      where p.user_id = v_user
        and p.ingredient_id = i.id
        and (p.expires_at is null or p.expires_at >= current_date)
    )
  group by i.id, i.name;

  return v_list;
end $$;

create or replace function public.mark_shopping_item_purchased(p_item uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare v_user uuid := auth.uid(); v_ing uuid; v_name text; v_shelf integer;
begin
  update public.shopping_list_items
  set checked = true
  where id = p_item and user_id = v_user
  returning ingredient_id, ingredient_name into v_ing, v_name;

  if v_ing is null then return; end if;

  select shelf_life_days into v_shelf from public.ingredients where id = v_ing;

  insert into public.pantry_items (
    user_id, ingredient_id, ingredient_name, normalized_name, status, source, added_at, expires_at
  )
  values (
    v_user, v_ing, v_name, public.norm_text(v_name), 'resolved', 'purchase', now(),
    case when v_shelf is not null then current_date + v_shelf end
  )
  on conflict (user_id, ingredient_id) where ingredient_id is not null
  do update set
    added_at = now(),
    expires_at = excluded.expires_at,
    source = 'purchase',
    status = 'resolved';

end $$;

grant execute on function public.create_shopping_list_from_recipes(uuid[], text) to authenticated, service_role;
grant execute on function public.mark_shopping_item_purchased(uuid) to authenticated, service_role;