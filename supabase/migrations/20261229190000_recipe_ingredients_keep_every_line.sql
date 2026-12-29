-- recipe_ingredients holds EVERY line of a recipe.
--
-- Before this, the table could only store a line that matched a registry ingredient, once per
-- recipe. Everything else sat in recipe_ingredient_parse_queue, and the snapshot trigger rebuilt
-- recipes.ingredients from the table alone, so editing one row deleted the missing lines.
--
-- Now:
--   * ingredient_id may be null (line kept, not matched yet) and an ingredient may appear twice;
--   * deleting a registry ingredient unlinks its lines instead of deleting them;
--   * recipes.ingredients -> table and table -> recipes.ingredients are both kept in step;
--   * matching lives in one place: resolve_ingredient_id().

-- 1. Table ------------------------------------------------------------------------------------

alter table public.recipe_ingredients drop constraint if exists recipe_ingredients_unique;
alter table public.recipe_ingredients alter column ingredient_id drop not null;
alter table public.recipe_ingredients add column if not exists ingredient_name text;
comment on column public.recipe_ingredients.ingredient_name is
  'The recipe''s own name for the ingredient. ingredient_id is the registry match, null when unmatched.';

alter table public.recipe_ingredients drop constraint if exists recipe_ingredients_ingredient_id_fkey;
alter table public.recipe_ingredients
  add constraint recipe_ingredients_ingredient_id_fkey
  foreign key (ingredient_id) references public.ingredients(id) on delete set null;

create index if not exists recipe_ingredients_recipe_ingredient_idx
  on public.recipe_ingredients (recipe_id, ingredient_id);

-- 2. Matching ---------------------------------------------------------------------------------

-- Singular, accent-free key, so "Tomatoes" and "tomato" are the same ingredient.
create or replace function public.ingredient_match_key(p_name text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select nullif(btrim(string_agg(
    case
      when w in ('leaves') then 'leaf'
      when w in ('chilli','chillies','chilies','chile','chiles','chilis') then 'chili'
      when w = 'yoghurt' then 'yogurt'
      when w in ('molasses','couscous','hummus','asparagus','swiss','brussels','grits','citrus','octopus') then w
      when w ~ '[^aeiou]ies$' and length(w) > 4 then regexp_replace(w, 'ies$', 'y')
      when w ~ '(oes|shes|ches|sses|xes)$' and length(w) > 4 then regexp_replace(w, 'es$', '')
      when w ~ '[^s]s$' and length(w) > 3 then regexp_replace(w, 's$', '')
      else w
    end, ' ' order by ord)), '')
  from regexp_split_to_table(
         regexp_replace(public.norm_text(coalesce(p_name, '')), '[^[:alnum:]'']+', ' ', 'g'), '\s+'
       ) with ordinality as t(w, ord)
$$;

-- Take quantity, unit, brackets and preparation off a line, leaving the ingredient.
create or replace function public.ingredient_core_name(p_text text)
returns text
language plpgsql
immutable
set search_path to 'public'
as $$
declare t text := public.norm_text(coalesce(p_text, ''));
begin
  t := regexp_replace(t, '\([^)]*\)', ' ', 'g');
  t := regexp_replace(t, '[,;:].*$', '');
  t := regexp_replace(t, '^\s*(to taste|juice of|a pinch of|pinch of|a handful of)\s+', '');
  t := regexp_replace(t, '^\s*(about|approx\.?|approximately|optional)\s+', '');
  -- leading amounts such as 2, 1/2, 1.5, 2-3, 200g
  t := regexp_replace(t, '^\s*([0-9]+|[½⅓⅔¼¾⅛⅜⅝⅞⁄/.–-]|\s)+', '');
  t := regexp_replace(t,
    '^\s*(kg|kilograms?|kilos?|g|grams?|ml|millilit(er|re)s?|l|lit(er|re)s?|cups?|tbsps?|tablespoons?|tsps?|teaspoons?|oz|ounces?|lbs?|pounds?|pinch(es)?|handfuls?|bunch(es)?|cloves?|pieces?|pcs?|cans?|tins?|sprigs?|sticks?|slices?|heads?|stalks?|packets?|packages?|fingers?)\.?\s+(of\s+)?', '');
  t := regexp_replace(t, '\s+(to taste|for [a-z ]+|as needed|if needed|optional)\s*$', '');
  return nullif(btrim(regexp_replace(t, '\s+', ' ', 'g')), '');
end
$$;

-- One exact lookup by key, among reviewed entries only or among everything.
create or replace function public.lookup_ingredient_key(p_key text, p_reviewed_only boolean)
returns uuid
language sql
stable
set search_path to 'public'
as $$
  select id from (
    select i.id,
           case when i.review_status = 'approved' then 0 else 2 end as rank,
           length(i.name) as len, i.name
    from public.ingredients i
    where p_key in (public.ingredient_match_key(i.name), public.ingredient_match_key(i.canonical_name))
    union all
    select a.ingredient_id, 1, length(i.name), i.name
    from public.ingredient_aliases a
    join public.ingredients i on i.id = a.ingredient_id
    where a.review_status = 'approved'
      and not coalesce(a.is_ambiguous, false)
      and public.ingredient_match_key(a.alias) = p_key
  ) c
  where p_key is not null and (rank < 2 or not p_reviewed_only)
  order by rank, len, name
  limit 1
$$;

create index if not exists ingredients_match_key_idx
  on public.ingredients (public.ingredient_match_key(name));
create index if not exists ingredients_canonical_match_key_idx
  on public.ingredients (public.ingredient_match_key(canonical_name));
create index if not exists ingredient_aliases_match_key_idx
  on public.ingredient_aliases (public.ingredient_match_key(alias));

-- Match a line to the registry, or return null. Only words that do not change WHAT the ingredient
-- is are dropped (size, freshness, cut). "dried", "smoked", "sweet", "powder" and so on are kept,
-- because dried fish is not fresh fish.
create or replace function public.resolve_ingredient_id(p_text text)
returns uuid
language plpgsql
stable
set search_path to 'public'
as $$
declare
  v_core text := public.ingredient_core_name(p_text);
  v_first text;
  v_trim text;
  v_keys text[];
  v_key text;
  v_reviewed boolean;
  v_id uuid;
begin
  if v_core is null or length(v_core) > 80 then return null; end if;

  -- Plain "pepper" is the seasoning; the registry's "peppers" is the vegetable.
  if v_core = 'pepper' then
    return (select id from public.ingredients where slug = 'pepper');
  end if;
  if v_core ~ '^(sea |coarse |table )?salt (and|&) .*pepper$' then v_core := 'salt'; end if;

  -- "tomato sauce or passata": the recipe's first choice
  v_first := btrim(regexp_replace(v_core, '\s+(or|and/or)\s+.*$|\s*/.*$', ''));

  v_trim := btrim(regexp_replace(' ' || v_first || ' ',
    '\s(extra-large|large|medium|small|big|medium-sized|fresh|freshly|ripe|overripe|very|firm|raw|whole|chopped|finely|roughly|thinly|sliced|diced|minced|crushed|grated|peeled|shelled|hulled|ground|cracked|smooth|unsweetened|boneless|skinless|bone-in|skin-on|cold|clean|warm|hot|lukewarm|boiling|cooked|uncooked|canned|unsalted|plain|pure|good|quality|fine|coarse|sea|table|kosher|flat-leaf|flat|curly|medium-grain|long-grain|short-grain|extra-virgin|extra|virgin|pieces?|chunks?|cubes?|strips?|cloves?|bulbs?|sprigs?|stalks?|sticks?|pods?|threads?)(?=\s)',
    ' ', 'g'));
  v_trim := btrim(regexp_replace(v_trim, '\s+', ' ', 'g'));
  -- "ground beef" must not fall back to whole cuts, and a bare "cloves" is the spice.
  v_keys := array[public.ingredient_match_key(v_core), public.ingredient_match_key(v_first),
                  public.ingredient_match_key(v_trim)];

  foreach v_reviewed in array array[true, false] loop
    foreach v_key in array v_keys loop
      v_id := public.lookup_ingredient_key(v_key, v_reviewed);
      if v_id is not null then return v_id; end if;
    end loop;
  end loop;
  return null;
end
$$;

-- Everyday synonyms the registry lacked. Same food, different wording; nothing regional or doubtful.
insert into public.ingredient_aliases
  (ingredient_id, alias, alias_normalized, language, match_confidence, is_ambiguous, source, review_status)
select i.id, v.alias, public.norm_text(v.alias), 'en', 1, false, 'ingredient-sync-2026-12', 'approved'
from (values
  ('scotch bonnet chili','Scotch Bonnet'),('scotch bonnet pepper','Scotch Bonnet'),
  ('dried yeast','yeast'),('instant yeast','yeast'),('dried hibiscus flowers','Dried Hibiscus'),
  ('dried black-eyed peas','Black-Eyed Peas'),('dried chickpeas','Chickpeas'),('dried cowpeas','cowpeas'),
  ('dried fava beans','Fava Beans'),('dried pigeon peas','Pigeon Peas'),
  ('dried red kidney beans','Kidney Beans'),('red kidney beans','Kidney Beans'),
  ('stewing beef','Beef'),('beef stewing meat','Beef'),('beef shin','Beef'),
  ('minced beef','ground beef'),('chicken thigh','Chicken'),('chicken leg','Chicken'),
  ('free-range chicken','Chicken'),('lamb shoulder','Lamb'),
  ('white rice','Rice'),('broken rice','Rice'),('wheat flour','flour'),
  ('bicarbonate of soda','baking soda'),('vegetable stock cube','Stock Cube'),
  ('beef stock cube','Stock Cube'),('fish stock cube','Stock Cube'),
  ('orange-flower water','orange blossom water'),('green cabbage','cabbage'),('white cabbage','cabbage'),
  ('sheep''s milk butter','Butter'),('double cream','heavy cream'),('tomato passata','Tomato Sauce'),
  ('molokhia leaves','Molokhia'),('utazi leaves','Utazi'),('uziza leaves','Uziza')
) v(alias, target)
join lateral (
  select id from public.ingredients where public.norm_text(name) = public.norm_text(v.target)
  order by (review_status = 'approved') desc limit 1
) i on true
where not exists (
  select 1 from public.ingredient_aliases a where public.ingredient_match_key(a.alias) = public.ingredient_match_key(v.alias)
    and a.review_status = 'approved')
on conflict do nothing;

-- 3. Table -> recipes.ingredients ---------------------------------------------------------------

create or replace function public.rebuild_recipe_ingredients_snapshot(p_recipe uuid)
returns void
language plpgsql
set search_path to 'public'
as $$
declare v_prev text := coalesce(current_setting('app.ingredients_sync', true), '');
begin
  perform set_config('app.ingredients_sync', 'on', true);
  update public.recipes r
  set ingredients = coalesce((
        select jsonb_agg(
                 jsonb_build_object(
                   'name', coalesce(ri.ingredient_name, i.name, ri.display_text, ri.raw_text),
                   'display', coalesce(ri.display_text, ri.raw_text,
                     trim(concat_ws(' ', ri.quantity, coalesce(ri.unit, ri.unit_normalized),
                                    coalesce(ri.ingredient_name, i.name)))),
                   'quantity', case
                     when ri.quantity ~ '^\d+(\.\d+)?$' then to_jsonb(ri.quantity::numeric)
                     when ri.quantity is not null then to_jsonb(ri.quantity)
                     else to_jsonb(ri.quantity_numeric) end,
                   'unit', coalesce(ri.unit, ri.unit_normalized),
                   'group', ri.group_label,
                   'optional', ri.is_optional,
                   'preparation_note', ri.preparation_note
                 )
                 order by coalesce(ri.sort_order, 9999), ri.created_at, ri.id
               )
        from public.recipe_ingredients ri
        left join public.ingredients i on i.id = ri.ingredient_id
        where ri.recipe_id = p_recipe
      ), '[]'::jsonb),
      updated_at = now()
  where r.id = p_recipe;
  perform set_config('app.ingredients_sync', v_prev, true);
end
$$;

create or replace function public.trg_recipe_ingredients_snapshot()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if current_setting('app.bulk_import', true) = 'on'
     or current_setting('app.ingredients_sync', true) = 'on' then
    return null;
  end if;
  perform public.rebuild_recipe_ingredients_snapshot(coalesce(new.recipe_id, old.recipe_id));
  return null;
end
$$;

-- An unlinked line is never "resolved".
create or replace function public.trg_recipe_ingredients_status()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if new.ingredient_id is null and new.resolution_status = 'resolved' then
    new.resolution_status := 'needs_match';
  end if;
  return new;
end
$$;
drop trigger if exists recipe_ingredients_status on public.recipe_ingredients;
create trigger recipe_ingredients_status
  before insert or update on public.recipe_ingredients
  for each row execute function public.trg_recipe_ingredients_status();

-- 4. recipes.ingredients -> table ---------------------------------------------------------------

create or replace function public.sync_recipe_ingredients_from_json(p_recipe uuid)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_prev text := coalesce(current_setting('app.ingredients_sync', true), '');
  v_count integer;
begin
  perform set_config('app.ingredients_sync', 'on', true);

  -- Matches a person picked in the admin queue survive a re-sync of the same line.
  create temporary table if not exists _kept_matches (line_key text primary key, ingredient_id uuid) on commit drop;
  truncate _kept_matches;
  insert into _kept_matches
  select distinct on (public.norm_text(raw_text)) public.norm_text(raw_text), ingredient_id
  from public.recipe_ingredients
  where recipe_id = p_recipe and source = 't13-admin-queue'
    and ingredient_id is not null and raw_text is not null
  on conflict do nothing;

  delete from public.recipe_ingredients where recipe_id = p_recipe;

  insert into public.recipe_ingredients
    (recipe_id, ingredient_id, ingredient_name, quantity, unit, quantity_numeric, quantity_max,
     unit_normalized, raw_text, display_text, preparation_note, group_label, is_optional,
     sort_order, source, review_status, resolution_status, parse_confidence)
  select p_recipe, m.ingredient_id, l.name, l.qty, l.unit,
         case when l.qty ~ '^\d+(\.\d+)?$' then l.qty::numeric
              when l.qty ~ '^\d+(\.\d+)?\s*[-–]\s*\d+(\.\d+)?$'
                then (regexp_match(l.qty, '^(\d+(?:\.\d+)?)'))[1]::numeric end,
         case when l.qty ~ '^\d+(\.\d+)?\s*[-–]\s*\d+(\.\d+)?$'
                then (regexp_match(l.qty, '(\d+(?:\.\d+)?)$'))[1]::numeric end,
         case lower(l.unit)
           when 'litres' then 'l' when 'litre' then 'l' when 'liters' then 'l' when 'liter' then 'l'
           when 'grams' then 'g' when 'gram' then 'g' when 'cups' then 'cup' when 'cloves' then 'clove'
           when 'tablespoons' then 'tbsp' when 'tablespoon' then 'tbsp'
           when 'teaspoons' then 'tsp' when 'teaspoon' then 'tsp'
           when 'pieces' then 'piece' when 'cans' then 'can' when 'tins' then 'tin'
           when 'bunches' then 'bunch' when 'pinches' then 'pinch' when 'handfuls' then 'handful'
           else lower(l.unit) end,
         l.display, l.display, l.note, l.grp, l.opt, l.ord::int,
         case when k.ingredient_id is not null then 't13-admin-queue' else 'recipe-json-sync' end,
         'approved',
         case when m.ingredient_id is null then 'needs_match' else 'resolved' end,
         case when m.ingredient_id is null then 0 else 1 end
  from public.recipes r
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(r.ingredients) = 'array' then r.ingredients else '[]'::jsonb end
  ) with ordinality as e(line, ord)
  cross join lateral (
    select e.ord,
           case when jsonb_typeof(e.line) = 'string' then e.line #>> '{}'
                else coalesce(nullif(btrim(e.line->>'name'), ''), nullif(btrim(e.line->>'item'), ''),
                              nullif(btrim(e.line->>'ingredient'), ''), nullif(btrim(e.line->>'text'), ''),
                              nullif(btrim(e.line->>'display'), ''), nullif(btrim(e.line->>'display_text'), '')) end as name,
           nullif(btrim(coalesce(e.line->>'quantity', e.line->>'amount', e.line->>'qty')), '') as qty,
           nullif(btrim(e.line->>'unit'), '') as unit,
           nullif(btrim(coalesce(e.line->>'preparation_note', e.line->>'notes', e.line->>'note')), '') as note,
           nullif(btrim(coalesce(e.line->>'group', e.line->>'group_label')), '') as grp,
           coalesce(lower(coalesce(e.line->>'optional', e.line->>'is_optional')) = 'true', false) as opt,
           case when jsonb_typeof(e.line) = 'string' then e.line #>> '{}'
                else coalesce(nullif(btrim(e.line->>'display'), ''), nullif(btrim(e.line->>'display_text'), ''),
                              nullif(btrim(e.line->>'text'), ''),
                              concat_ws(' ', nullif(btrim(coalesce(e.line->>'quantity', e.line->>'amount', e.line->>'qty')), ''),
                                        nullif(btrim(e.line->>'unit'), ''),
                                        coalesce(e.line->>'name', e.line->>'item', e.line->>'ingredient'))) end as display
  ) l
  left join _kept_matches k on k.line_key = public.norm_text(l.display)
  cross join lateral (
    select coalesce(k.ingredient_id, public.resolve_ingredient_id(l.name)) as ingredient_id
  ) m
  where r.id = p_recipe and nullif(btrim(l.name), '') is not null;
  get diagnostics v_count = row_count;

  -- The review queue lists exactly the lines that still need a match.
  delete from public.recipe_ingredient_parse_queue q
  where q.recipe_id = p_recipe and q.status <> 'rejected';
  delete from public.recipe_ingredient_parse_queue q
  where q.recipe_id = p_recipe and q.status = 'rejected'
    and not exists (select 1 from public.recipe_ingredients ri
                    where ri.recipe_id = p_recipe and ri.sort_order = q.line_no
                      and ri.ingredient_id is null and ri.raw_text = q.raw_text);
  insert into public.recipe_ingredient_parse_queue
    (recipe_id, line_no, raw_text, parsed, candidate_ingredient_ids, status)
  select recipe_id, sort_order, raw_text,
         jsonb_build_object('name', ingredient_name, 'quantity_numeric', quantity_numeric,
                            'unit_normalized', unit_normalized, 'preparation_note', preparation_note),
         '{}', 'pending'
  from public.recipe_ingredients
  where recipe_id = p_recipe and ingredient_id is null
  on conflict (recipe_id, line_no) do nothing;

  perform set_config('app.ingredients_sync', v_prev, true);
  return v_count;
end
$$;
revoke all on function public.sync_recipe_ingredients_from_json(uuid) from public, anon, authenticated;
grant execute on function public.sync_recipe_ingredients_from_json(uuid) to service_role;

create or replace function public.trg_recipes_sync_ingredients()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if current_setting('app.ingredients_sync', true) = 'on' then return null; end if;
  perform public.sync_recipe_ingredients_from_json(new.id);
  perform public.refresh_recipe_search(new.id);
  return null;
end
$$;
revoke all on function public.trg_recipes_sync_ingredients() from public, anon, authenticated;

drop trigger if exists recipes_sync_ingredients_insert on public.recipes;
create trigger recipes_sync_ingredients_insert
  after insert on public.recipes
  for each row execute function public.trg_recipes_sync_ingredients();
drop trigger if exists recipes_sync_ingredients_update on public.recipes;
create trigger recipes_sync_ingredients_update
  after update of ingredients on public.recipes
  for each row when (old.ingredients is distinct from new.ingredients)
  execute function public.trg_recipes_sync_ingredients();

-- 5. Admin queue: attach a match to the EXISTING line -------------------------------------------
-- The page used to insert a second row (and had no write access, so it always failed).

create or replace function public.resolve_recipe_ingredient_line(p_queue_id uuid, p_ingredient_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare q public.recipe_ingredient_parse_queue;
begin
  if not (public.has_role(auth.uid(), 'admin'::public.app_role)
          or public.has_role(auth.uid(), 'moderator'::public.app_role)) then
    raise exception 'not authorised';
  end if;
  select * into q from public.recipe_ingredient_parse_queue where id = p_queue_id for update;
  if q.id is null then raise exception 'queue row not found'; end if;

  if p_ingredient_id is null then
    update public.recipe_ingredient_parse_queue
    set status = 'rejected', resolved_by = auth.uid() where id = p_queue_id;
    return;
  end if;

  update public.recipe_ingredients
  set ingredient_id = p_ingredient_id, resolution_status = 'resolved',
      parse_confidence = 1, source = 't13-admin-queue'
  where recipe_id = q.recipe_id and sort_order = q.line_no and raw_text = q.raw_text;
  if not found then raise exception 'this recipe line has changed; refresh the queue'; end if;

  update public.recipe_ingredient_parse_queue
  set status = 'resolved', resolved_by = auth.uid() where id = p_queue_id;
  perform public.refresh_recipe_search(q.recipe_id);
end
$$;
revoke all on function public.resolve_recipe_ingredient_line(uuid, uuid) from public, anon;
grant execute on function public.resolve_recipe_ingredient_line(uuid, uuid) to authenticated, service_role;

-- 6. Pantry and shopping lists ------------------------------------------------------------------

-- Every line counts, once per ingredient. A line we could not match counts as "not in the pantry",
-- so a recipe never looks more complete than it is.
create or replace function public.pantry_recipe_matches(p_limit integer default 24)
returns table(recipe_id uuid, coverage numeric)
language sql
stable
set search_path to 'public'
as $$
  with pantry as (
    select distinct public.ingredient_match_key(i.name) as k
    from public.pantry_items p
    join public.ingredients i on i.id = p.ingredient_id
    where p.user_id = auth.uid()
      and (p.expires_at is null or p.expires_at >= current_date)
  ),
  required as (
    select distinct ri.recipe_id,
           coalesce(public.ingredient_match_key(i.name), 'unmatched:' || ri.id::text) as k,
           coalesce(i.slug in ('salt','water','oil','pepper','black-pepper','vegetable-oil','cooking-oil'), false) as staple
    from public.recipe_ingredients ri
    join public.recipes r on r.id = ri.recipe_id
    left join public.ingredients i on i.id = ri.ingredient_id
    where not ri.is_optional
      and r.status = 'published' and not coalesce(r.noindex, false)
  ),
  scored as (
    select req.recipe_id,
           count(*) filter (where req.staple or req.k in (select k from pantry))::numeric
             / count(*)::numeric as coverage
    from required req
    group by req.recipe_id
  )
  select s.recipe_id, s.coverage
  from scored s
  order by s.coverage desc, s.recipe_id
  limit least(greatest(p_limit, 1), 500)
$$;

-- Lists include unmatched lines under the recipe's own name, and carry the amount when a single
-- line or matching units make it safe to state one.
create or replace function public.create_shopping_list_from_recipes(p_recipe_ids uuid[], p_list_name text default 'Shopping list')
returns uuid
language plpgsql
set search_path to 'public'
as $$
declare v_user uuid := auth.uid(); v_list uuid;
begin
  if v_user is null then raise exception 'not authenticated'; end if;
  insert into public.shopping_lists (user_id, name) values (v_user, p_list_name) returning id into v_list;

  insert into public.shopping_list_items
    (user_id, shopping_list_id, ingredient_id, ingredient_name, recipe_id, is_pantry_missing,
     affiliate_supplier_id, quantity_numeric, unit)
  select v_user, v_list, g.ingredient_id, g.item_name, g.recipe_id, true,
         (select s.id from public.affiliate_suppliers s
          where s.ingredient_id = g.ingredient_id order by s.created_at limit 1),
         g.qty, case when g.qty is not null then g.unit end
  from (
    select l.k,
           (array_agg(l.ingredient_id order by l.name) filter (where l.ingredient_id is not null))[1] as ingredient_id,
           (array_agg(l.name order by l.name))[1] as item_name,
           (array_agg(l.recipe_id))[1] as recipe_id,
           case when count(distinct coalesce(l.unit, '')) = 1 and count(*) = count(l.quantity_numeric)
                then sum(l.quantity_numeric) end as qty,
           min(l.unit) as unit
    from (
      select ri.recipe_id, ri.ingredient_id, ri.quantity_numeric,
             coalesce(ri.unit_normalized, ri.unit) as unit,
             coalesce(i.name, ri.ingredient_name, ri.display_text) as name,
             coalesce(public.ingredient_match_key(i.name),
                      public.ingredient_match_key(ri.ingredient_name), ri.id::text) as k,
             i.slug
      from public.recipe_ingredients ri
      left join public.ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = any (p_recipe_ids) and not ri.is_optional
    ) l
    where coalesce(l.slug, '') not in ('salt','water','oil','pepper','black-pepper','vegetable-oil','cooking-oil')
      and not exists (
        select 1 from public.pantry_items p
        join public.ingredients pi on pi.id = p.ingredient_id
        where p.user_id = v_user
          and public.ingredient_match_key(pi.name) = l.k
          and (p.expires_at is null or p.expires_at >= current_date)
      )
    group by l.k
  ) g
  where g.item_name is not null;

  return v_list;
end
$$;

-- Diet and allergen flags: an unmatched line is an unknown, so it must lower coverage and can
-- never leave a recipe looking vegan, nut-free and so on.
create or replace view public.recipe_derived_flags as
with base as (
  select ri.recipe_id, i.id as ingredient_id, i.allergens, i.dietary_tags,
         (i.allergens is not null and i.dietary_tags is not null) as is_known, ri.id as line_id
  from public.recipe_ingredients ri
  left join public.ingredients i on i.id = ri.ingredient_id
  where coalesce(ri.is_optional, false) = false
)
select base.recipe_id,
       count(distinct base.line_id) as ingredient_count,
       count(distinct base.line_id) filter (where base.is_known) as known_count,
       round((count(distinct base.line_id) filter (where base.is_known))::numeric
             / nullif(count(distinct base.line_id), 0)::numeric, 3) as coverage,
       coalesce(array_agg(distinct a.a) filter (where a.a is not null), '{}'::text[]) as allergens,
       bool_and(coalesce('vegan' = any (base.dietary_tags), false)) as is_vegan,
       bool_and(coalesce('vegetarian' = any (base.dietary_tags), false)
                or coalesce('vegan' = any (base.dietary_tags), false)) as is_vegetarian,
       bool_and(coalesce('gluten-free' = any (base.dietary_tags), false)) as is_gluten_free,
       bool_and(coalesce('dairy-free' = any (base.dietary_tags), false)) as is_dairy_free,
       bool_and(coalesce('nut-free' = any (base.dietary_tags), false)) as is_nut_free
from base
left join lateral unnest(base.allergens) a(a) on true
group by base.recipe_id;
