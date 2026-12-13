-- T12: Canonical time model (minutes) + conflict review queue
-- Expand only: keep legacy prep_time / cook_time until a later contract step.
-- D3 default: conflicting rows stay in recipe_time_conflicts; published conflicts → draft.

-- Clear impossible canonical values so later UPDATEs can pass CHECKs
update public.recipes
set prep_time_minutes = null
where prep_time_minutes is not null
  and (prep_time_minutes < 0 or prep_time_minutes > 1440);

update public.recipes
set cook_time_minutes = null
where cook_time_minutes is not null
  and (cook_time_minutes < 0 or cook_time_minutes > 2880);

-- Backfill only where canonical is NULL (never overwrite conflicts)
update public.recipes
set prep_time_minutes = prep_time
where prep_time_minutes is null
  and prep_time is not null
  and prep_time between 0 and 1440;

update public.recipes
set cook_time_minutes = cook_time
where cook_time_minutes is null
  and cook_time is not null
  and cook_time between 0 and 2880;

alter table public.recipes
  add column if not exists passive_time_minutes integer;

do $$ begin
  alter table public.recipes
    add constraint recipes_prep_minutes_chk
    check (prep_time_minutes is null or prep_time_minutes between 0 and 1440) not valid;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.recipes
    add constraint recipes_cook_minutes_chk
    check (cook_time_minutes is null or cook_time_minutes between 0 and 2880) not valid;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.recipes
    add constraint recipes_passive_minutes_chk
    check (passive_time_minutes is null or passive_time_minutes between 0 and 20160) not valid;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.recipes
    add column total_time_minutes integer
    generated always as (
      coalesce(prep_time_minutes, 0) + coalesce(cook_time_minutes, 0)
    ) stored;
exception
  when duplicate_column then null;
end $$;

create or replace view public.recipe_time_conflicts as
select
  id,
  slug,
  name,
  status,
  prep_time,
  prep_time_minutes,
  cook_time,
  cook_time_minutes,
  case
    when prep_time is not null
      and prep_time_minutes is not null
      and prep_time <> prep_time_minutes
    then true else false
  end as prep_conflict,
  case
    when cook_time is not null
      and cook_time_minutes is not null
      and cook_time <> cook_time_minutes
    then true else false
  end as cook_conflict
from public.recipes
where (prep_time is not null and prep_time_minutes is not null and prep_time <> prep_time_minutes)
   or (cook_time is not null and cook_time_minutes is not null and cook_time <> cook_time_minutes);

create index if not exists recipes_total_time_idx on public.recipes (total_time_minutes);

grant select on public.recipe_time_conflicts to anon, authenticated, service_role;

-- D3 default: demote published conflicts to draft until an editor resolves them
update public.recipes r
set status = 'draft',
    published_at = null
from public.recipe_time_conflicts c
where r.id = c.id
  and r.status = 'published';

-- Verification:
-- select count(*) filter (where prep_time_minutes is null) as prep_null,
--        count(*) filter (where cook_time_minutes is null) as cook_null from public.recipes;
-- select count(*) from public.recipe_time_conflicts;
