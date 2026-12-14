-- favorites
delete from public.favorites where user_id is null or recipe_id is null;
delete from public.favorites f using (
  select id, row_number() over (partition by user_id, recipe_id, collection_name order by created_at, id) rn from public.favorites) d
where f.id = d.id and d.rn > 1;
alter table public.favorites alter column user_id set not null, alter column recipe_id set not null;
alter table public.favorites add constraint favorites_user_recipe_collection_uq unique (user_id, recipe_id, collection_name);

-- reviews: keep the most recent review per user per recipe
delete from public.recipe_reviews r using (
  select id, row_number() over (partition by recipe_id, user_id order by coalesce(updated_at, created_at) desc, id) rn from public.recipe_reviews) d
where r.id = d.id and d.rn > 1;
alter table public.recipe_reviews add constraint recipe_reviews_recipe_user_uq unique (recipe_id, user_id);

-- ingredient availability and substitutions
delete from public.ingredient_availability a using (
  select id, row_number() over (partition by ingredient_id, country_code, region order by created_at desc, id) rn from public.ingredient_availability) d
where a.id = d.id and d.rn > 1;
alter table public.ingredient_availability add constraint ingredient_availability_uq unique (ingredient_id, country_code, region);

delete from public.ingredient_substitutions s using (
  select id, row_number() over (partition by original_ingredient_id, substitute_ingredient_id, reason order by created_at desc, id) rn from public.ingredient_substitutions) d
where s.id = d.id and d.rn > 1;
alter table public.ingredient_substitutions
  add constraint ingredient_substitutions_uq unique (original_ingredient_id, substitute_ingredient_id, reason),
  add constraint ingredient_substitutions_not_self check (original_ingredient_id <> substitute_ingredient_id);

-- gamification
delete from public.user_passport_stamps a using (select id, row_number() over (partition by user_id, dish_id order by earned_at, id) rn from public.user_passport_stamps) d where a.id=d.id and d.rn>1;
alter table public.user_passport_stamps add constraint user_passport_stamps_uq unique (user_id, dish_id);
delete from public.user_badges a using (select id, row_number() over (partition by user_id, badge_id order by awarded_at, id) rn from public.user_badges) d where a.id=d.id and d.rn>1;
alter table public.user_badges add constraint user_badges_uq unique (user_id, badge_id);
delete from public.user_challenges a using (select id, row_number() over (partition by user_id, event_id order by completed_at nulls last, id) rn from public.user_challenges) d where a.id=d.id and d.rn>1;
alter table public.user_challenges add constraint user_challenges_uq unique (user_id, event_id);

-- similarity: store each unordered pair once
update public.recipe_similarity_scores set recipe_a_id = recipe_b_id, recipe_b_id = recipe_a_id where recipe_a_id > recipe_b_id;
delete from public.recipe_similarity_scores a using (select id, row_number() over (partition by recipe_a_id, recipe_b_id order by calculated_at desc, id) rn from public.recipe_similarity_scores) d where a.id=d.id and d.rn>1;
alter table public.recipe_similarity_scores add constraint recipe_similarity_ordered check (recipe_a_id < recipe_b_id), add constraint recipe_similarity_uq unique (recipe_a_id, recipe_b_id);

-- missing foreign keys (NOT VALID then VALIDATE)
alter table public.meal_plans add constraint meal_plans_user_fk foreign key (user_id) references public.profiles(id) on delete cascade not valid;
alter table public.meal_plans validate constraint meal_plans_user_fk;
alter table public.saved_items add constraint saved_items_user_fk foreign key (user_id) references public.profiles(id) on delete cascade not valid;
alter table public.saved_items validate constraint saved_items_user_fk;
alter table public.recipe_reviews drop constraint if exists recipe_reviews_user_id_fkey;
-- if VALIDATE fails, some reviewers have no profiles row: create the missing profiles first
alter table public.recipe_reviews add constraint recipe_reviews_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade not valid;
alter table public.recipe_reviews validate constraint recipe_reviews_user_id_fkey;
alter table public.planned_meals add constraint planned_meals_slot_uq unique (meal_plan_id, day_of_week, meal_type, recipe_id);

-- rating aggregates
alter table public.recipes add column if not exists avg_rating numeric(3,2), add column if not exists rating_count integer not null default 0;
create or replace function public.refresh_recipe_rating(p_recipe uuid) returns void language sql as $$
  update public.recipes r set
    avg_rating = (select round(avg(rating)::numeric, 2) from public.recipe_reviews where recipe_id = p_recipe and moderation_status = 'approved'),
    rating_count = (select count(*) from public.recipe_reviews where recipe_id = p_recipe and moderation_status = 'approved')
  where r.id = p_recipe
$$;
create or replace function public.trg_recipe_reviews_rating() returns trigger language plpgsql as $$
begin
  perform public.refresh_recipe_rating(coalesce(new.recipe_id, old.recipe_id));
  return null;
end $$;
drop trigger if exists recipe_reviews_rating on public.recipe_reviews;
create trigger recipe_reviews_rating after insert or update or delete on public.recipe_reviews for each row execute function public.trg_recipe_reviews_rating();
select public.refresh_recipe_rating(id) from public.recipes;

alter table public.blog_posts alter column author_name set default 'LadhaQuest Team';
