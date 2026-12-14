alter table public.media_assets
  add column if not exists alt_text text,
  add column if not exists caption text,
  add column if not exists width integer,
  add column if not exists height integer,
  add column if not exists attribution_url text,
  add column if not exists source_url text,
  add column if not exists is_ai_generated boolean not null default false,
  add column if not exists rights_status content_rights_status not null default 'needs_review',
  add column if not exists blurhash text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists recipe_step_id uuid references public.recipe_steps(id) on delete set null;

create unique index if not exists media_one_primary_per_recipe
  on public.media_assets(recipe_id) where is_primary_thumbnail;

create or replace view public.external_image_audit as
select substring(image_url from 'https?://([^/]+)') as host, count(*) as recipes,
       array_agg(slug order by slug) filter (where true) as sample_slugs
from public.recipes
where image_url is not null and image_url !~ '^https?://[^/]*supabase\.co/storage/'
group by 1 order by 2 desc;
