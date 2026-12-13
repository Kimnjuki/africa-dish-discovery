# LadhaQuest metrics (T37)

Record a **two-week baseline** on staging before product experiments.

## Definitions

| Metric | Definition | Source |
| --- | --- | --- |
| D1 retention | % of signup cohort with any interaction on day 1 after signup | `v_signup_retention.d1_pct` |
| D7 retention | % with activity on days 7–8 after signup | `v_signup_retention.d7_pct` |
| D30 retention | % with activity on days 30–31 after signup | `v_signup_retention.d30_pct` |
| 30d funnel viewers | Distinct users with `view` in last 30 days | `v_funnel_30d.viewers` |
| 30d funnel savers | Distinct users with `save` in last 30 days | `v_funnel_30d.savers` |
| 30d funnel cookers | Distinct users with `cook` in last 30 days | `v_funnel_30d.cookers` |

## Privacy

- Never send `user_taste_profiles.allergies` or raw allergy strings to client analytics.
- Funnel/retention views are aggregate SQL only; admin dashboard uses service role or staff RLS.

## Scorecard (T39)

Weekly job (manual until pg_cron): copy rows from `data_quality_scorecard` into `data_quality_snapshots`.