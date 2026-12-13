-- T22: Structured recipe media rows (step-level or hero); does not replace recipes.image_url.
-- Depends on: T01 (rights), T14 (recipe_steps), T38 (has_role).

create table if not exists public.recipe_media (
  id              uuid        primary key default gen_random_uuid(),
  recipe_id       uuid        not null references public.recipes(id) on delete cascade,
  recipe_step_id  uuid        references public.recipe_steps(id) on delete set null,
  storage_path    text        not null check (length(btrim(storage_path)) > 0),
  alt_text        text,
  attribution     text,
  licence_status  text        not null default 'legacy_unreviewed'
    check (licence_status in (
      'original',
      'licensed',
      'public_domain',
      'cc_licensed',
      'legacy_unreviewed',
      'needs_review',
      'quarantined'
    )),
  sort_order      integer     not null default 0,
  created_at      timestamptz not null default now()
);

create index if not exists recipe_media_recipe_idx
  on public.recipe_media(recipe_id, sort_order);

create index if not exists recipe_media_step_idx
  on public.recipe_media(recipe_step_id)
  where recipe_step_id is not null;

alter table public.recipe_media enable row level security;

drop policy if exists recipe_media_public_read on public.recipe_media;
create policy recipe_media_public_read
  on public.recipe_media
  for select
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_media.recipe_id
        and r.status = 'published'
        and coalesce(r.noindex, false) = false
        and coalesce(r.content_rights_status, 'legacy_unreviewed')
          not in ('quarantined', 'needs_review')
    )
    or public.has_role('admin')
    or public.has_role('moderator')
  );

drop policy if exists recipe_media_staff_write on public.recipe_media;
create policy recipe_media_staff_write
  on public.recipe_media
  for all
  using (public.has_role('admin') or public.has_role('moderator'))
  with check (public.has_role('admin') or public.has_role('moderator'));

grant select on public.recipe_media to anon, authenticated, service_role;
grant insert, update, delete on public.recipe_media to authenticated, service_role;