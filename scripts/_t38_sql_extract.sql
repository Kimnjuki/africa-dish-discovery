create or replace function public.has_role(p_role text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role::text = p_role)
$$;

-- user-owned tables
alter table public.pantry_items enable row level security;
create policy pantry_owner on public.pantry_items for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.favorites enable row level security;
create policy favorites_owner on public.favorites for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.shopping_lists enable row level security;
create policy shopping_lists_owner on public.shopping_lists for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter table public.shopping_list_items enable row level security;
create policy shopping_items_owner on public.shopping_list_items for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.user_taste_profiles enable row level security;
create policy taste_owner on public.user_taste_profiles for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.user_recipe_interactions enable row level security;
create policy interactions_insert_own on public.user_recipe_interactions for insert with check (user_id = (select auth.uid()));
create policy interactions_select_own on public.user_recipe_interactions for select using (user_id = (select auth.uid()));

alter table public.meal_plans enable row level security;
create policy meal_plans_owner on public.meal_plans for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter table public.planned_meals enable row level security;
create policy planned_meals_owner on public.planned_meals for all
  using (exists (select 1 from public.meal_plans p where p.id = meal_plan_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meal_plans p where p.id = meal_plan_id and p.user_id = (select auth.uid())));

-- reviews
alter table public.recipe_reviews enable row level security;
create policy reviews_read on public.recipe_reviews for select using (moderation_status = 'approved' or user_id = (select auth.uid()) or public.has_role('admin') or public.has_role('editor'));
create policy reviews_insert_own on public.recipe_reviews for insert with check (user_id = (select auth.uid()));
create policy reviews_update_own on public.recipe_reviews for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- public content: only published recipes are readable by the public; staff see everything
alter table public.recipes enable row level security;
create policy recipes_public_read on public.recipes for select using (status = 'published' or public.has_role('admin') or public.has_role('editor') or created_by = (select auth.uid()));
create policy recipes_staff_write on public.recipes for all using (public.has_role('admin') or public.has_role('editor')) with check (public.has_role('admin') or public.has_role('editor'));

-- inbound forms: insert-only
alter table public.contact_submissions enable row level security;
create policy contact_insert_any on public.contact_submissions for insert with check (true);
create policy contact_admin_read on public.contact_submissions for select using (public.has_role('admin'));
alter table public.newsletter_subscribers enable row level security;
create policy newsletter_insert_any on public.newsletter_subscribers for insert with check (true);
create policy newsletter_admin_read on public.newsletter_subscribers for select using (public.has_role('admin'));

-- admin-only
alter table public.ai_audit_log enable row level security;
create policy ai_audit_admin on public.ai_audit_log for all using (public.has_role('admin')) with check (public.has_role('admin'));
alter table public.user_roles enable row level security;
create policy roles_read_own on public.user_roles for select using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy roles_admin_write on public.user_roles for all using (public.has_role('admin')) with check (public.has_role('admin'));

create or replace function public.get_shared_meal_plan(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('plan', to_jsonb(m), 'meals', coalesce((select jsonb_agg(to_jsonb(pm)) from public.planned_meals pm where pm.meal_plan_id = m.id), '[]'::jsonb))
  from public.meal_plans m where m.share_token = p_token and m.is_public
$$;
-- Public READ policies are also needed (select using (true) or joined to published recipes) for recipe_ingredients, recipe_steps, media_assets, dishes, dish_aliases, countries, ingredients, taxonomy_terms, collections once RLS is enabled on them.
-- Repeat the owner-policy pattern for: user_challenges, user_badges, user_passport_stamps, personalized_recommendations, saved_items, creator_profiles (public read, owner write).
-- Add equivalent staff-only policies for uploads, import_batches, import_rows, data_quality_issues, search_log.
