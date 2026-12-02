-- Optional cook-along video for Recipe.video JSON-LD (GSC enrichment).
-- Only populate with real YouTube/Vimeo (or similar) URLs — never invent for SEO.
ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS video_url text;

COMMENT ON COLUMN public.recipes.video_url IS
  'Public cook video URL (YouTube/Vimeo). Emitted as schema.org Recipe.video when set.';
