-- T38: RLS, roles, privacy hardening (idempotent; skip missing tables)

create or replace function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role::text = p_role
  )
$$;

do $$
declare
  t text;
begin
  if to_regclass('public.pantry_items') is not null then
    alter table public.pantry_items enable row level security;
    drop policy if exists pantry_owner on public.pantry_items;
    create policy pantry_owner on public.pantry_items
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.favorites') is not null then
    alter table public.favorites enable row level security;
    drop policy if exists favorites_owner on public.favorites;
    create policy favorites_owner on public.favorites
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.shopping_lists') is not null then
    alter table public.shopping_lists enable row level security;
    drop policy if exists shopping_lists_owner on public.shopping_lists;
    create policy shopping_lists_owner on public.shopping_lists
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.shopping_list_items') is not null then
    alter table public.shopping_list_items enable row level security;
    drop policy if exists shopping_items_owner on public.shopping_list_items;
    create policy shopping_items_owner on public.shopping_list_items
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.user_taste_profiles') is not null then
    alter table public.user_taste_profiles enable row level security;
    drop policy if exists taste_owner on public.user_taste_profiles;
    create policy taste_owner on public.user_taste_profiles
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.user_recipe_interactions') is not null then
    alter table public.user_recipe_interactions enable row level security;
    drop policy if exists interactions_insert_own on public.user_recipe_interactions;
    drop policy if exists interactions_select_own on public.user_recipe_interactions;
    create policy interactions_insert_own on public.user_recipe_interactions
      for insert with check (user_id = (select auth.uid()));
    create policy interactions_select_own on public.user_recipe_interactions
      for select using (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.meal_plans') is not null then
    alter table public.meal_plans enable row level security;
    drop policy if exists meal_plans_owner on public.meal_plans;
    create policy meal_plans_owner on public.meal_plans
      for all using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.planned_meals') is not null then
    alter table public.planned_meals enable row level security;
    drop policy if exists planned_meals_owner on public.planned_meals;
    create policy planned_meals_owner on public.planned_meals for all
      using (exists (
        select 1 from public.meal_plans p
        where p.id = meal_plan_id and p.user_id = (select auth.uid())
      ))
      with check (exists (
        select 1 from public.meal_plans p
        where p.id = meal_plan_id and p.user_id = (select auth.uid())
      ));
  end if;

  if to_regclass('public.recipe_reviews') is not null then
    alter table public.recipe_reviews enable row level security;
    drop policy if exists reviews_read on public.recipe_reviews;
    drop policy if exists reviews_insert_own on public.recipe_reviews;
    drop policy if exists reviews_update_own on public.recipe_reviews;
    create policy reviews_read on public.recipe_reviews for select using (
      coalesce(moderation_status, 'approved') = 'approved'
      or user_id = (select auth.uid())
      or public.has_role('admin')
      or public.has_role('moderator')
    );
    create policy reviews_insert_own on public.recipe_reviews
      for insert with check (user_id = (select auth.uid()));
    create policy reviews_update_own on public.recipe_reviews
      for update using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;

  if to_regclass('public.recipes') is not null then
    alter table public.recipes enable row level security;
    drop policy if exists recipes_public_read on public.recipes;
    drop policy if exists recipes_staff_write on public.recipes;
    create policy recipes_public_read on public.recipes for select using (
      status = 'published'
      or public.has_role('admin')
      or public.has_role('moderator')
      or created_by = (select auth.uid())
    );
    create policy recipes_staff_write on public.recipes for all
      using (public.has_role('admin') or public.has_role('moderator'))
      with check (public.has_role('admin') or public.has_role('moderator'));
  end if;

  foreach t in array array[
    'recipe_ingredients','recipe_steps','dishes','countries','country_aliases',
    'ingredients','taxonomy_terms','recipe_terms','dish_aliases'
  ]
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists %I on public.%I', t || '_public_read', t);
      execute format(
        'create policy %I on public.%I for select using (true)',
        t || '_public_read', t
      );
    end if;
  end loop;

  foreach t in array array[
    'user_challenges','user_badges','user_passport_stamps','saved_items'
  ]
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists %I on public.%I', t || '_owner', t);
      execute format(
        'create policy %I on public.%I for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
        t || '_owner', t
      );
    end if;
  end loop;

  if to_regclass('public.contact_submissions') is not null then
    alter table public.contact_submissions enable row level security;
    drop policy if exists contact_insert_any on public.contact_submissions;
    drop policy if exists contact_admin_read on public.contact_submissions;
    create policy contact_insert_any on public.contact_submissions for insert with check (true);
    create policy contact_admin_read on public.contact_submissions
      for select using (public.has_role('admin'));
  end if;

  if to_regclass('public.newsletter_subscribers') is not null then
    alter table public.newsletter_subscribers enable row level security;
    drop policy if exists newsletter_insert_any on public.newsletter_subscribers;
    drop policy if exists newsletter_admin_read on public.newsletter_subscribers;
    create policy newsletter_insert_any on public.newsletter_subscribers for insert with check (true);
    create policy newsletter_admin_read on public.newsletter_subscribers
      for select using (public.has_role('admin'));
  end if;

  if to_regclass('public.ai_audit_log') is not null then
    alter table public.ai_audit_log enable row level security;
    drop policy if exists ai_audit_admin on public.ai_audit_log;
    create policy ai_audit_admin on public.ai_audit_log for all
      using (public.has_role('admin')) with check (public.has_role('admin'));
  end if;

  if to_regclass('public.user_roles') is not null then
    alter table public.user_roles enable row level security;
    drop policy if exists roles_read_own on public.user_roles;
    drop policy if exists roles_admin_write on public.user_roles;
    create policy roles_read_own on public.user_roles for select
      using (user_id = (select auth.uid()) or public.has_role('admin'));
    create policy roles_admin_write on public.user_roles for all
      using (public.has_role('admin')) with check (public.has_role('admin'));
  end if;

  if to_regclass('public.creator_profiles') is not null then
    alter table public.creator_profiles enable row level security;
    drop policy if exists creator_profiles_public_read on public.creator_profiles;
    drop policy if exists creator_profiles_owner_write on public.creator_profiles;
    create policy creator_profiles_public_read on public.creator_profiles for select using (true);
    create policy creator_profiles_owner_write on public.creator_profiles for all
      using (user_id = (select auth.uid()) or public.has_role('admin'))
      with check (user_id = (select auth.uid()) or public.has_role('admin'));
  end if;
end $$;

create or replace function public.get_shared_meal_plan(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'plan', to_jsonb(m),
    'meals', coalesce((
      select jsonb_agg(to_jsonb(pm))
      from public.planned_meals pm
      where pm.meal_plan_id = m.id
    ), '[]'::jsonb)
  )
  from public.meal_plans m
  where m.share_token = p_token and coalesce(m.is_public, false)
$$;
