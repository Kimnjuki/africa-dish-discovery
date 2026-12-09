# Welcome email series (R1-5 / R-3)

## Edge function

`supabase/functions/newsletter-welcome`

- Sends Resend email for step `1|2|3`
- Updates `newsletter_subscribers.preferences.welcome_series_step` + `welcome_series_sent_at`
- Requires secrets: `RESEND_API_KEY`, optional `RESEND_FROM`

## Client trigger

`NewsletterSignup` invokes step **1** immediately after a successful insert.

## Ops follow-up (steps 2–3)

Schedule a daily cron (Coolify / Supabase cron / GitHub Action) that:

1. Selects active subscribers where `preferences->>'welcome_series_step'` is `1` and `welcome_series_sent_at` is ≥3 days ago → send step 2
2. Same for step 2 → step 3 after another 4 days

Example invoke body:

```json
{ "email": "cook@example.com", "name": "Amina", "step": 2 }
```

Deploy function:

```sh
supabase functions deploy newsletter-welcome
supabase secrets set RESEND_API_KEY=re_xxx
```
