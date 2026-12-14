alter table public.dishes
  add column if not exists content_quality text not null default 'draft' check (content_quality in ('template','draft','reviewed')),
  add column if not exists noindex boolean not null default false;

-- flag generic filler text
update public.dishes set content_quality = 'template', noindex = true
where cultural_significance ~* '^A (signature|beloved|traditional|classic|popular)? ?dish (from|deeply rooted)'
   or cultural_significance ilike '%reflecting the diverse cultural influences%'
   or cultural_significance ilike '%representing the distinctive culinary identity%';

update public.dishes set content_quality = 'reviewed'
where content_quality = 'draft' and jsonb_array_length(coalesce(cultural_sources,'[]'::jsonb)) > 0
  and original_name_native is not null and length(coalesce(cultural_significance,'')) > 120;

-- duplicate detection (resolve manually or with scripts/merge-duplicate-dishes.ts)
create or replace view public.duplicate_dishes as
select lower(name) as name_key, country_id, array_agg(id order by created_at) as dish_ids, count(*) as n
from public.dishes group by lower(name), country_id having count(*) > 1;

create unique index if not exists dishes_slug_uidx on public.dishes(slug) where slug is not null;

-- pronunciation: migrate dish-level fields into pronunciation_guides
insert into public.pronunciation_guides (dish_id, phonetic_spelling, audio_url, language)
select d.id, d.phonetic_spelling, d.audio_pronunciation_url, 'und'
from public.dishes d
where d.phonetic_spelling is not null
  and not exists (select 1 from public.pronunciation_guides p where p.dish_id = d.id);

-- every recipe should point to a dish: list the gaps
create or replace view public.recipes_without_dish as
select id, slug, name, country_id from public.recipes where dish_id is null;
