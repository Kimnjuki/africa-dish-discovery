-- Growth playbook: data-driven redirects + freeze duplicate recipe slugs.
-- Also adds dish_aliases for spelling variants (brukutu/burukutu, etc.).

CREATE TABLE IF NOT EXISTS public.url_redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  old_path text NOT NULL,
  new_path text NOT NULL,
  status_code integer NOT NULL DEFAULT 301,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_hit_at timestamptz,
  CONSTRAINT url_redirects_old_path_key UNIQUE (old_path),
  CONSTRAINT url_redirects_status_check CHECK (status_code IN (301, 302, 307, 308, 410))
);

CREATE INDEX IF NOT EXISTS url_redirects_new_path_idx ON public.url_redirects (new_path);

COMMENT ON TABLE public.url_redirects IS
  'Data-driven 301/410 map for slug consolidations; edge config can sync from this table.';

CREATE TABLE IF NOT EXISTS public.dish_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dish_id uuid REFERENCES public.dishes (id) ON DELETE CASCADE,
  recipe_id uuid REFERENCES public.recipes (id) ON DELETE CASCADE,
  alias text NOT NULL,
  language text,
  country_code text,
  is_primary boolean NOT NULL DEFAULT false,
  spelling_variant boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dish_aliases_alias_key UNIQUE (alias),
  CONSTRAINT dish_aliases_target_check CHECK (dish_id IS NOT NULL OR recipe_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS dish_aliases_dish_id_idx ON public.dish_aliases (dish_id);
CREATE INDEX IF NOT EXISTS dish_aliases_recipe_id_idx ON public.dish_aliases (recipe_id);

COMMENT ON TABLE public.dish_aliases IS
  'Alternate spellings / local names for dish and recipe search + schema alternateName.';

-- Unique recipe slugs (only when no duplicates remain).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.recipes
    WHERE slug IS NOT NULL AND btrim(slug) <> ''
    GROUP BY slug
    HAVING COUNT(*) > 1
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS recipes_slug_uidx ON public.recipes (slug);
  ELSE
    RAISE NOTICE 'recipes_slug_uidx skipped: duplicate slugs still present — dedupe before re-running';
  END IF;
END $$;

-- RLS: redirects are public-read for edge sync; writes are service-role / admin only.
ALTER TABLE public.url_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dish_aliases ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'url_redirects' AND policyname = 'url_redirects_public_read'
  ) THEN
    CREATE POLICY url_redirects_public_read ON public.url_redirects
      FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'dish_aliases' AND policyname = 'dish_aliases_public_read'
  ) THEN
    CREATE POLICY dish_aliases_public_read ON public.dish_aliases
      FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;
