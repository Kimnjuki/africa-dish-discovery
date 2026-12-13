-- T16: Constraint sweep — dedupe, unique keys, missing FKs, rating aggregates
-- Expand-safe: backup deleted rows; constraints added IF NOT EXISTS via DO blocks.

-- ---------------------------------------------------------------------------
-- Backup tables for rows we are about to delete
-- ---------------------------------------------------------------------------
create table if not exists public._t16_favorites_dedupe_backup (
  like public.favorites including all
);
create table if not exists public._t16_recipe_reviews_dedupe_backup (
  like public.recipe_reviews including all
);
create table if not exists public._t16_ingredient_availability_dedupe_backup (
  like public.ingredient_availability including all
);
create table if not exists public._t16_ingredient_substitutions_dedupe_backup (
  like public.ingredient_substitutions including all
);
create table if not exists public._t16_user_passport_stamps_dedupe_backup (
  like public.user_passport_stamps including all
);
create table if not exists public._t16_user_badges_dedupe_backup (
  like public.user_badges including all
);
create table if not exists public._t16_user_challenges_dedupe_backup (
  like public.user_challenges including all
);
create table if not exists public._t16_recipe_similarity_scores_dedupe_backup (
  like public.recipe_similarity_scores including all
);

-- favorites
insert into public._t16_favorites_dedupe_backup
select f.* from public.favorites f
where f.user_id is null or f.recipe_id is null
   or f.id in (
     select id from (
       select id, row_number() over (
         partition by user_id, recipe_id, collection_name
         order by created_at, id
       ) rn from public.favorites
     ) d where d.rn > 1
   );

delete from public.favorites where user_id is null or recipe_id is null;
delete from public.favorites f using (
  select id, row_number() over (
    partition by user_id, recipe_id, collection_name order by created_at, id
  ) rn from public.favorites
) d where f.id = d.id and d.rn > 1;

alter table public.favorites alter column user_id set not null;
alter table public.favorites alter column recipe_id set not null;

-- NULL collection_name would bypass UNIQUE in Postgres; normalize first
update public.favorites set collection_name = '' where collection_name is null;
alter table public.favorites alter column collection_name set default '';
alter table public.favorites alter column collection_name set not null;

do $$ begin
  alter table public.favorites
    add constraint favorites_user_recipe_collection_uq
    unique (user_id, recipe_id, collection_name);
exception when duplicate_object then null;
end $$;

-- reviews: keep most recent per user per recipe
insert into public._t16_recipe_reviews_dedupe_backup
select r.* from public.recipe_reviews r
where r.id in (
  select id from (
    select id, row_number() over (
      partition by recipe_id, user_id
      order by coalesce(updated_at, created_at) desc, id
    ) rn from public.recipe_reviews
  ) d where d.rn > 1
);

delete from public.recipe_reviews r using (
  select id, row_number() over (
    partition by recipe_id, user_id
    order by coalesce(updated_at, created_at) desc, id
  ) rn from public.recipe_reviews
) d where r.id = d.id and d.rn > 1;

do $$ begin
  alter table public.recipe_reviews
    add constraint recipe_reviews_recipe_user_uq unique (recipe_id, user_id);
exception when duplicate_object then null;
end $$;

-- ingredient availability
insert into public._t16_ingredient_availability_dedupe_backup
select a.* from public.ingredient_availability a
where a.id in (
  select id from (
    select id, row_number() over (
      partition by ingredient_id, country_code, region
      order by created_at desc, id
    ) rn from public.ingredient_availability
  ) d where d.rn > 1
);

delete from public.ingredient_availability a using (
  select id, row_number() over (
    partition by ingredient_id, country_code, region
    order by created_at desc, id
  ) rn from public.ingredient_availability
) d where a.id = d.id and d.rn > 1;

do $$ begin
  alter table public.ingredient_availability
    add constraint ingredient_availability_uq
    unique (ingredient_id, country_code, region);
exception when duplicate_object then null;
end $$;

-- substitutions
insert into public._t16_ingredient_substitutions_dedupe_backup
select s.* from public.ingredient_substitutions s
where s.id in (
  select id from (
    select id, row_number() over (
      partition by original_ingredient_id, substitute_ingredient_id, reason
      order by created_at desc, id
    ) rn from public.ingredient_substitutions
  ) d where d.rn > 1
);

delete from public.ingredient_substitutions s using (
  select id, row_number() over (
    partition by original_ingredient_id, substitute_ingredient_id, reason
    order by created_at desc, id
  ) rn from public.ingredient_substitutions
) d where s.id = d.id and d.rn > 1;

do $$ begin
  alter table public.ingredient_substitutions
    add constraint ingredient_substitutions_uq
    unique (original_ingredient_id, substitute_ingredient_id, reason);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.ingredient_substitutions
    add constraint ingredient_substitutions_not_self
    check (original_ingredient_id <> substitute_ingredient_id);
exception when duplicate_object then null;
end $$;

-- gamification
insert into public._t16_user_passport_stamps_dedupe_backup
select a.* from public.user_passport_stamps a
where a.id in (
  select id from (
    select id, row_number() over (
      partition by user_id, dish_id order by earned_at, id
    ) rn from public.user_passport_stamps
  ) d where d.rn > 1
);
delete from public.user_passport_stamps a using (
  select id, row_number() over (
    partition by user_id, dish_id order by earned_at, id
  ) rn from public.user_passport_stamps
) d where a.id = d.id and d.rn > 1;
do $$ begin
  alter table public.user_passport_stamps
    add constraint user_passport_stamps_uq unique (user_id, dish_id);
exception when duplicate_object then null;
end $$;

insert into public._t16_user_badges_dedupe_backup
select a.* from public.user_badges a
where a.id in (
  select id from (
    select id, row_number() over (
      partition by user_id, badge_id order by awarded_at, id
    ) rn from public.user_badges
  ) d where d.rn > 1
);
delete from public.user_badges a using (
  select id, row_number() over (
    partition by user_id, badge_id order by awarded_at, id
  ) rn from public.user_badges
) d where a.id = d.id and d.rn > 1;
do $$ begin
  alter table public.user_badges
    add constraint user_badges_uq unique (user_id, badge_id);
exception when duplicate_object then null;
end $$;

insert into public._t16_user_challenges_dedupe_backup
select a.* from public.user_challenges a
where a.id in (
  select id from (
    select id, row_number() over (
      partition by user_id, event_id order by completed_at nulls last, id
    ) rn from public.user_challenges
  ) d where d.rn > 1
);
delete from public.user_challenges a using (
  select id, row_number() over (
    partition by user_id, event_id order by completed_at nulls last, id
  ) rn from public.user_challenges
) d where a.id = d.id and d.rn > 1;
do $$ begin
  alter table public.user_challenges
    add constraint user_challenges_uq unique (user_id, event_id);
exception when duplicate_object then null;
end $$;

-- similarity: store each unordered pair once
insert into public._t16_recipe_similarity_scores_dedupe_backup
select * from public.recipe_similarity_scores
where recipe_a_id > recipe_b_id
   or id in (
     select id from (
       select id, row_number() over (
         partition by least(recipe_a_id, recipe_b_id), greatest(recipe_a_id, recipe_b_id)
         order by calculated_at desc, id
       ) rn from public.recipe_similarity_scores
     ) d where d.rn > 1
   );

update public.recipe_similarity_scores
set recipe_a_id = recipe_b_id, recipe_b_id = recipe_a_id
where recipe_a_id > recipe_b_id;

delete from public.recipe_similarity_scores a using (
  select id, row_number() over (
    partition by recipe_a_id, recipe_b_id order by calculated_at desc, id
  ) rn from public.recipe_similarity_scores
) d where a.id = d.id and d.rn > 1;

do $$ begin
  alter table public.recipe_similarity_scores
    add constraint recipe_similarity_ordered check (recipe_a_id < recipe_b_id);
exception when duplicate_object then null;
end $$;
do $$ begin
  alter table public.recipe_similarity_scores
    add constraint recipe_similarity_uq unique (recipe_a_id, recipe_b_id);
exception when duplicate_object then null;
end $$;

-- Drop rows whose user_id is not in auth.users (cannot create profiles for them)
create table if not exists public._t16_meal_plans_orphan_backup (like public.meal_plans including all);
create table if not exists public._t16_saved_items_orphan_backup (like public.saved_items including all);
create table if not exists public._t16_recipe_reviews_orphan_backup (like public.recipe_reviews including all);

insert into public._t16_meal_plans_orphan_backup
select m.* from public.meal_plans m
where m.user_id is not null
  and not exists (select 1 from auth.users u where u.id = m.user_id);

delete from public.meal_plans m
where m.user_id is not null
  and not exists (select 1 from auth.users u where u.id = m.user_id);

insert into public._t16_saved_items_orphan_backup
select s.* from public.saved_items s
where s.user_id is not null
  and not exists (select 1 from auth.users u where u.id = s.user_id);

delete from public.saved_items s
where s.user_id is not null
  and not exists (select 1 from auth.users u where u.id = s.user_id);

insert into public._t16_recipe_reviews_orphan_backup
select r.* from public.recipe_reviews r
where r.user_id is not null
  and not exists (select 1 from auth.users u where u.id = r.user_id);

delete from public.recipe_reviews r
where r.user_id is not null
  and not exists (select 1 from auth.users u where u.id = r.user_id);

-- Ensure profiles exist for remaining FK targets before VALIDATE
insert into public.profiles (id)
select distinct user_id from public.meal_plans
where user_id is not null
  and not exists (select 1 from public.profiles p where p.id = meal_plans.user_id)
on conflict (id) do nothing;

insert into public.profiles (id)
select distinct user_id from public.saved_items
where user_id is not null
  and not exists (select 1 from public.profiles p where p.id = saved_items.user_id)
on conflict (id) do nothing;

insert into public.profiles (id)
select distinct user_id from public.recipe_reviews
where user_id is not null
  and not exists (select 1 from public.profiles p where p.id = recipe_reviews.user_id)
on conflict (id) do nothing;

-- missing foreign keys (NOT VALID then VALIDATE)
do $$ begin
  alter table public.meal_plans
    add constraint meal_plans_user_fk
    foreign key (user_id) references public.profiles(id) on delete cascade not valid;
exception when duplicate_object then null;
end $$;
alter table public.meal_plans validate constraint meal_plans_user_fk;

do $$ begin
  alter table public.saved_items
    add constraint saved_items_user_fk
    foreign key (user_id) references public.profiles(id) on delete cascade not valid;
exception when duplicate_object then null;
end $$;
alter table public.saved_items validate constraint saved_items_user_fk;

alter table public.recipe_reviews drop constraint if exists recipe_reviews_user_id_fkey;
do $$ begin
  alter table public.recipe_reviews
    add constraint recipe_reviews_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade not valid;
exception when duplicate_object then null;
end $$;
alter table public.recipe_reviews validate constraint recipe_reviews_user_id_fkey;

create table if not exists public._t16_planned_meals_dedupe_backup (
  like public.planned_meals including all
);
insert into public._t16_planned_meals_dedupe_backup
select p.* from public.planned_meals p
where p.id in (
  select id from (
    select id, row_number() over (
      partition by meal_plan_id, day_of_week, meal_type, recipe_id
      order by created_at, id
    ) rn from public.planned_meals
  ) d where d.rn > 1
);
delete from public.planned_meals p using (
  select id, row_number() over (
    partition by meal_plan_id, day_of_week, meal_type, recipe_id
    order by created_at, id
  ) rn from public.planned_meals
) d where p.id = d.id and d.rn > 1;

do $$ begin
  alter table public.planned_meals
    add constraint planned_meals_slot_uq
    unique (meal_plan_id, day_of_week, meal_type, recipe_id);
exception when duplicate_object then null;
end $$;

-- rating aggregates
alter table public.recipes
  add column if not exists avg_rating numeric(3, 2),
  add column if not exists rating_count integer not null default 0;

create or replace function public.refresh_recipe_rating(p_recipe uuid)
returns void
language sql
as $$
  update public.recipes r set
    avg_rating = (
      select round(avg(rating)::numeric, 2)
      from public.recipe_reviews
      where recipe_id = p_recipe
        and coalesce(moderation_status, 'approved') = 'approved'
    ),
    rating_count = (
      select count(*)::int
      from public.recipe_reviews
      where recipe_id = p_recipe
        and coalesce(moderation_status, 'approved') = 'approved'
    )
  where r.id = p_recipe;
$$;

create or replace function public.trg_recipe_reviews_rating()
returns trigger
language plpgsql
as $$
begin
  perform public.refresh_recipe_rating(coalesce(new.recipe_id, old.recipe_id));
  return null;
end;
$$;

drop trigger if exists recipe_reviews_rating on public.recipe_reviews;
create trigger recipe_reviews_rating
  after insert or update or delete on public.recipe_reviews
  for each row execute function public.trg_recipe_reviews_rating();

-- Backfill aggregates (batched via SQL)
select public.refresh_recipe_rating(id) from public.recipes
where exists (
  select 1 from public.recipe_reviews rr where rr.recipe_id = recipes.id
);

alter table public.blog_posts alter column author_name set default 'LadhaQuest Team';

-- Verification:
-- select conname from pg_constraint where conname in (
--   'favorites_user_recipe_collection_uq','recipe_reviews_recipe_user_uq',
--   'ingredient_availability_uq','user_badges_uq','meal_plans_user_fk'
-- );
-- select slug, avg_rating, rating_count from public.recipes where rating_count > 0 limit 10;
