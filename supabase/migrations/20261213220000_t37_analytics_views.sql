-- T37: Retention + funnel baselines (privacy-safe aggregates only)

create or replace view public.v_signup_retention as
with cohorts as (
  select id as user_id,
         date_trunc('week', created_at)::date as cohort_week,
         created_at::date as signup_day
  from public.profiles
),
activity as (
  select distinct user_id, created_at::date as day
  from public.user_recipe_interactions
  where user_id is not null
)
select c.cohort_week,
       count(distinct c.user_id) as users,
       round(100.0 * count(distinct c.user_id) filter (
         where exists (
           select 1 from activity a
           where a.user_id = c.user_id and a.day = c.signup_day + 1
         )
       ) / nullif(count(distinct c.user_id), 0), 1) as d1_pct,
       round(100.0 * count(distinct c.user_id) filter (
         where exists (
           select 1 from activity a
           where a.user_id = c.user_id
             and a.day between c.signup_day + 7 and c.signup_day + 8
         )
       ) / nullif(count(distinct c.user_id), 0), 1) as d7_pct,
       round(100.0 * count(distinct c.user_id) filter (
         where exists (
           select 1 from activity a
           where a.user_id = c.user_id
             and a.day between c.signup_day + 30 and c.signup_day + 31
         )
       ) / nullif(count(distinct c.user_id), 0), 1) as d30_pct
from cohorts c
group by c.cohort_week
order by c.cohort_week desc;

create or replace view public.v_funnel_30d as
select count(distinct user_id) filter (where interaction_type = 'view') as viewers,
       count(distinct user_id) filter (where interaction_type = 'save') as savers,
       count(distinct user_id) filter (where interaction_type = 'cook') as cookers
from public.user_recipe_interactions
where created_at >= now() - interval '30 days';