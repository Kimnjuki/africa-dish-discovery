-- T15: Taxonomy terms (diet, allergen, occasion, course, equipment, technique, flavor)
-- and recipe_terms join table.  Idempotent: IF NOT EXISTS + ON CONFLICT DO NOTHING.

-- ── Core taxonomy tables ──────────────────────────────────────────────────────
create table if not exists public.taxonomy_terms (
  id          uuid    primary key default gen_random_uuid(),
  type        text    not null check (type in
                ('diet','allergen','occasion','course','equipment','technique','flavor')),
  slug        text    not null,
  label       text    not null,
  aliases     text[]  not null default '{}',
  description text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (type, slug)
);

create table if not exists public.recipe_terms (
  recipe_id    uuid not null references public.recipes(id)        on delete cascade,
  term_id      uuid not null references public.taxonomy_terms(id) on delete cascade,
  source       text not null default 'editor'
                 check (source       in ('editor','derived','legacy','import')),
  verification text not null default 'unverified'
                 check (verification in ('unverified','legacy_claim','derived','verified')),
  created_at   timestamptz not null default now(),
  primary key (recipe_id, term_id)
);

create index if not exists recipe_terms_term_idx
  on public.recipe_terms(term_id, recipe_id);

-- ── Seed canonical term vocabulary ───────────────────────────────────────────
insert into public.taxonomy_terms (type, slug, label, aliases) values
-- diet
('diet','vegan',        'Vegan',        '{plant-based,"plant based"}'),
('diet','vegetarian',   'Vegetarian',   '{"vegetarian option"}'),
('diet','pescatarian',  'Pescatarian',  '{}'),
('diet','gluten-free',  'Gluten-free',  '{"gluten free"}'),
('diet','dairy-free',   'Dairy-free',   '{"dairy free"}'),
('diet','nut-free',     'Nut-free',     '{"nut free"}'),
('diet','halal',        'Halal',        '{}'),
('diet','kosher',       'Kosher',       '{}'),
('diet','alcohol-free', 'Alcohol-free', '{"non-alcoholic"}'),
-- allergen (EU 14)
('allergen','gluten',       'Gluten (cereals)',  '{wheat}'),
('allergen','crustaceans',  'Crustaceans',       '{shellfish,prawns,shrimp,crab,lobster}'),
('allergen','eggs',         'Eggs',              '{egg}'),
('allergen','fish',         'Fish',              '{}'),
('allergen','peanuts',      'Peanuts',           '{peanut,groundnut,groundnuts}'),
('allergen','soybeans',     'Soy',               '{soy,soya}'),
('allergen','milk',         'Milk (dairy)',       '{dairy,lactose}'),
('allergen','tree-nuts',    'Tree nuts',          '{nuts,nut,almonds,cashews,walnuts}'),
('allergen','celery',       'Celery',             '{}'),
('allergen','mustard',      'Mustard',            '{}'),
('allergen','sesame',       'Sesame',             '{}'),
('allergen','sulphites',    'Sulphites',          '{sulfites}'),
('allergen','lupin',        'Lupin',              '{}'),
('allergen','molluscs',     'Molluscs',           '{mollusks,oysters,mussels,snails}'),
-- occasion
('occasion','everyday',      'Everyday',      '{}'),
('occasion','celebration',   'Celebration',   '{festive,holiday,"cultural festival"}'),
('occasion','ramadan',       'Ramadan',       '{}'),
('occasion','eid',           'Eid',           '{}'),
('occasion','easter',        'Easter',        '{}'),
('occasion','street-food',   'Street food',   '{"street food"}'),
('occasion','family-meal',   'Family meal',   '{"family gathering","sunday lunch"}'),
('occasion','breakfast',     'Breakfast',     '{}'),
-- course
('course','soup',      'Soup',         '{soups}'),
('course','stew',      'Stew',         '{}'),
('course','main',      'Main course',  '{main,"main course","main courses",meal}'),
('course','side',      'Side dish',    '{side,"side dish"}'),
('course','staple',    'Staple',       '{staples}'),
('course','snack',     'Snack',        '{snacks,appetizer,starter}'),
('course','dessert',   'Dessert',      '{pastry,sweet}'),
('course','drink',     'Drink',        '{drinks,beverage}'),
('course','breakfast', 'Breakfast dish','{porridge}')
on conflict (type, slug) do nothing;

-- ── Back-fill recipe_terms from legacy tag arrays ─────────────────────────────
-- Diet tags → legacy_claim (never shown as verified facts)
insert into public.recipe_terms (recipe_id, term_id, source, verification)
select distinct r.id, t.id, 'legacy', 'legacy_claim'
from   public.recipes r
cross join lateral unnest(coalesce(r.dietary_tags, '{}')) tag
join   public.taxonomy_terms t
       on t.type = 'diet'
      and (t.slug = public.norm_text(tag)
           or public.norm_text(tag) = any(t.aliases))
on conflict do nothing;

-- Allergen tags
insert into public.recipe_terms (recipe_id, term_id, source, verification)
select distinct r.id, t.id, 'legacy', 'legacy_claim'
from   public.recipes r
cross join lateral unnest(coalesce(r.allergen_tags, '{}')) tag
join   public.taxonomy_terms t
       on t.type = 'allergen'
      and (t.slug = public.norm_text(tag)
           or public.norm_text(tag) = any(t.aliases))
on conflict do nothing;

-- Occasion tags
insert into public.recipe_terms (recipe_id, term_id, source, verification)
select distinct r.id, t.id, 'legacy', 'unverified'
from   public.recipes r
cross join lateral unnest(coalesce(r.occasion_tags, '{}')) tag
join   public.taxonomy_terms t
       on t.type = 'occasion'
      and (t.slug = public.norm_text(tag)
           or public.norm_text(tag) = any(t.aliases))
on conflict do nothing;

-- Category → course mapping
insert into public.recipe_terms (recipe_id, term_id, source, verification)
select distinct r.id, t.id, 'legacy', 'unverified'
from   public.recipes r
join   public.taxonomy_terms t
       on t.type = 'course'
      and (t.slug = public.norm_text(r.category)
           or public.norm_text(r.category) = any(t.aliases))
where  r.category is not null
on conflict do nothing;

-- ── Diagnostic view: unmatched legacy tags ───────────────────────────────────
create or replace view public.taxonomy_unmatched as
  select 'diet' as type, r.id as recipe_id, tag as raw_value
  from   public.recipes r
  cross join lateral unnest(coalesce(r.dietary_tags, '{}')) tag
  where  not exists (
    select 1 from public.taxonomy_terms t
    where  t.type = 'diet'
      and  (t.slug = public.norm_text(tag) or public.norm_text(tag) = any(t.aliases))
  )
union all
  select 'allergen', r.id, tag
  from   public.recipes r
  cross join lateral unnest(coalesce(r.allergen_tags, '{}')) tag
  where  not exists (
    select 1 from public.taxonomy_terms t
    where  t.type = 'allergen'
      and  (t.slug = public.norm_text(tag) or public.norm_text(tag) = any(t.aliases))
  )
union all
  select 'occasion', r.id, tag
  from   public.recipes r
  cross join lateral unnest(coalesce(r.occasion_tags, '{}')) tag
  where  not exists (
    select 1 from public.taxonomy_terms t
    where  t.type = 'occasion'
      and  (t.slug = public.norm_text(tag) or public.norm_text(tag) = any(t.aliases))
  )
union all
  select 'course', r.id, r.category
  from   public.recipes r
  where  r.category is not null
    and  not exists (
      select 1 from public.taxonomy_terms t
      where  t.type = 'course'
        and  (t.slug = public.norm_text(r.category)
              or public.norm_text(r.category) = any(t.aliases))
    );
