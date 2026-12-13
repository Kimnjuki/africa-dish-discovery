-- T33: Richer taste profile (allergies JSON stays RLS-private via T38)

alter table public.user_taste_profiles
  add column if not exists country_id uuid references public.countries(id),
  add column if not exists household_size smallint check (household_size between 1 and 30),
  add column if not exists children_count smallint check (children_count between 0 and 20),
  add column if not exists budget_level text check (budget_level in ('low','medium','high')),
  add column if not exists weekly_food_budget numeric check (weekly_food_budget >= 0),
  add column if not exists budget_currency text,
  add column if not exists equipment text[] not null default '{}',
  add column if not exists measurement_system text not null default 'metric'
    check (measurement_system in ('metric','imperial','local')),
  add column if not exists allergies jsonb not null default '[]'::jsonb,
  add column if not exists technique_confidence jsonb not null default '{}'::jsonb,
  add column if not exists disliked_ingredient_ids uuid[] not null default '{}',
  add column if not exists consent_personalization boolean not null default false,
  add column if not exists consented_at timestamptz;

alter table public.profiles add column if not exists timezone text not null default 'UTC';

create or replace function public.user_allergen_slugs(p_user uuid)
returns text[]
language sql
stable
set search_path = public
as $$
  select coalesce(array_agg(a->>'allergen_slug'), '{}')
  from public.user_taste_profiles t,
       jsonb_array_elements(t.allergies) a
  where t.user_id = p_user
    and (a->>'severity') in ('allergy','anaphylaxis')
$$;