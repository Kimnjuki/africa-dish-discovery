-- T21: Trust badges (Community / Historic / AI-assisted / Verified) + verification audit trail.
-- D4 default: trust_badge = 'verified' only when a recipe_verifications row exists.

alter table public.recipes
  add column if not exists trust_badge text not null default 'community';

alter table public.recipes
  drop constraint if exists recipes_trust_badge_check;

alter table public.recipes
  add constraint recipes_trust_badge_check
  check (trust_badge in ('community', 'historic', 'ai_assisted', 'verified'));

comment on column public.recipes.trust_badge is
  'Trust level for display; verified requires recipe_verifications (D4).';

-- ── verification records ─────────────────────────────────────────────────────
create table if not exists public.recipe_verifications (
  id           uuid        primary key default gen_random_uuid(),
  recipe_id    uuid        not null references public.recipes(id) on delete cascade,
  reviewer_id  uuid        not null references auth.users(id) on delete restrict,
  badge        text        not null,
  notes        text,
  created_at   timestamptz not null default now(),
  constraint recipe_verifications_badge_check
    check (badge in ('community', 'historic', 'ai_assisted', 'verified'))
);

create index if not exists recipe_verifications_recipe_idx
  on public.recipe_verifications (recipe_id, created_at desc);

create index if not exists recipe_verifications_reviewer_idx
  on public.recipe_verifications (reviewer_id, created_at desc);

-- ── D4: block verified badge without audit row ───────────────────────────────
create or replace function public.assert_trust_badge_verified()
returns trigger
language plpgsql
as $$
begin
  if new.trust_badge = 'verified' then
    if not exists (
      select 1
      from public.recipe_verifications rv
      where rv.recipe_id = new.id
    ) then
      raise exception
        'Recipe % cannot use trust_badge verified without recipe_verifications (D4)',
        coalesce(new.slug, new.id::text);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_assert_trust_badge_verified on public.recipes;

create trigger trg_assert_trust_badge_verified
  before insert or update of trust_badge on public.recipes
  for each row
  execute function public.assert_trust_badge_verified();

alter table public.recipe_verifications enable row level security;

drop policy if exists recipe_verifications_public_read on public.recipe_verifications;
create policy recipe_verifications_public_read
  on public.recipe_verifications
  for select
  using (
  exists (
    select 1
    from public.recipes r
    where r.id = recipe_verifications.recipe_id
      and r.status = 'published'
  )
  or public.has_role('admin')
  or public.has_role('moderator')
);

drop policy if exists recipe_verifications_staff_write on public.recipe_verifications;
create policy recipe_verifications_staff_write
  on public.recipe_verifications
  for all
  using (public.has_role('admin') or public.has_role('moderator'))
  with check (public.has_role('admin') or public.has_role('moderator'));

grant select on public.recipe_verifications to anon, authenticated, service_role;

-- Verification helpers:
-- select trust_badge, count(*) from public.recipes group by 1;
-- select r.slug, rv.badge, rv.created_at from public.recipe_verifications rv join public.recipes r on r.id = rv.recipe_id order by rv.created_at desc limit 20;