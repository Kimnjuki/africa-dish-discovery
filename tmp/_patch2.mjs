import { readFileSync, writeFileSync } from "node:fs";
const f = "supabase/migrations/20261229190000_recipe_ingredients_keep_every_line.sql"; let s = readFileSync(f, "utf8"); const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 60)); s = s.replace(a, b); };
rep("      when w in ('leaves') then 'leaf'\n", "      when w in ('leaves') then 'leaf'\n      when w in ('chilli','chillies','chilies','chile','chiles','chilis') then 'chili'\n      when w = 'yoghurt' then 'yogurt'\n");
rep("  t := regexp_replace(t, '[,;:].*$', '');\n", "  t := regexp_replace(t, '[,;:].*$', '');\n  t := regexp_replace(t, '^\\s*(to taste|juice of|a pinch of|pinch of|a handful of)\\s+', '');\n");
rep("create or replace function public.lookup_ingredient_key(p_key text)\n", "create or replace function public.lookup_ingredient_key(p_key text, p_reviewed_only boolean)\n");
rep("-- One exact lookup (by key), reviewed entries before parser proposals.", "-- One exact lookup by key, among reviewed entries only or among everything.");
rep("           case when i.review_status = 'approved' then 0 else 2 end as rank,", "           case when i.review_status = 'approved' then 0 else 2 end as rank,");
rep("  where p_key is not null\n", "  where p_key is not null and (rank < 2 or not p_reviewed_only)\n");
const a = s.indexOf("create or replace function public.resolve_ingredient_id("), b = s.indexOf("-- 3. Table -> recipes.ingredients");
s = s.slice(0, a) + `create or replace function public.resolve_ingredient_id(p_text text)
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
  v_first := btrim(regexp_replace(v_core, '\\s+(or|and/or)\\s+.*$|\\s*/.*$', ''));

  v_trim := btrim(regexp_replace(' ' || v_first || ' ',
    '\\s(extra-large|large|medium|small|big|medium-sized|fresh|freshly|ripe|overripe|very|firm|raw|whole|chopped|finely|roughly|thinly|sliced|diced|minced|crushed|grated|peeled|shelled|hulled|ground|cracked|smooth|unsweetened|boneless|skinless|bone-in|skin-on|cold|clean|warm|hot|lukewarm|boiling|cooked|uncooked|canned|unsalted|plain|pure|good|quality|fine|coarse|sea|table|kosher|flat-leaf|flat|curly|medium-grain|long-grain|short-grain|extra-virgin|extra|virgin|pieces?|chunks?|cubes?|strips?|cloves?|bulbs?|sprigs?|stalks?|sticks?|pods?|threads?)(?=\\s)',
    ' ', 'g'));
  v_trim := btrim(regexp_replace(v_trim, '\\s+', ' ', 'g'));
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

` + s.slice(b);
writeFileSync(f, s);
