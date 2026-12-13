-- T35: Cook interactions, passport stamps, daily streak bookkeeping

create table if not exists public.user_streaks (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_cooked_on date,
  updated_at timestamptz not null default now()
);

create index if not exists uri_user_time_idx
  on public.user_recipe_interactions(user_id, created_at desc);
create index if not exists uri_recipe_type_time_idx
  on public.user_recipe_interactions(recipe_id, interaction_type, created_at desc);

alter table public.user_streaks enable row level security;
drop policy if exists streaks_owner on public.user_streaks;
create policy streaks_owner on public.user_streaks
  for select using (user_id = (select auth.uid()));

create or replace function public.record_cook(
  p_recipe uuid,
  p_duration_seconds integer default null,
  p_completion numeric default 1
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_tz text;
  v_today date;
  v_last date;
  v_cur integer;
  v_dish uuid;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select coalesce(timezone, 'UTC') into v_tz from public.profiles where id = v_user;
  v_today := (now() at time zone coalesce(v_tz, 'UTC'))::date;

  insert into public.user_recipe_interactions (
    user_id, recipe_id, interaction_type, duration_seconds, completion_percentage
  )
  values (v_user, p_recipe, 'cook', p_duration_seconds, p_completion);

  select dish_id into v_dish from public.recipes where id = p_recipe;
  if v_dish is not null and to_regclass('public.user_passport_stamps') is not null then
    insert into public.user_passport_stamps (user_id, dish_id)
    values (v_user, v_dish)
    on conflict (user_id, dish_id) do nothing;
  end if;

  select last_cooked_on, current_streak into v_last, v_cur
  from public.user_streaks
  where user_id = v_user;

  if not found then
    insert into public.user_streaks (user_id, current_streak, longest_streak, last_cooked_on)
    values (v_user, 1, 1, v_today);
  elsif v_last = v_today then
    null;
  else
    v_cur := case when v_last = v_today - 1 then v_cur + 1 else 1 end;
    update public.user_streaks
      set current_streak = v_cur,
          longest_streak = greatest(longest_streak, v_cur),
          last_cooked_on = v_today,
          updated_at = now()
    where user_id = v_user;
  end if;
end $$;

grant execute on function public.record_cook(uuid, integer, numeric) to authenticated, service_role;