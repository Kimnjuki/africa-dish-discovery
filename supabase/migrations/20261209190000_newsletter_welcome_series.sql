-- Track welcome drip progress on newsletter_subscribers.preferences (JSONB).
-- Keys used by newsletter-welcome edge function:
--   welcome_series_step (1..3)
--   welcome_series_sent_at (ISO timestamp)

COMMENT ON COLUMN public.newsletter_subscribers.preferences IS
  'Subscriber prefs JSON. Includes weekly_recipes, special_offers, and welcome_series_step / welcome_series_sent_at for the R1-5 drip.';
