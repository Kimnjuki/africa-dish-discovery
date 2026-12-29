/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** Paths of the keyword pillar pages, filled in by vite.config.ts. */
declare const __SEO_PILLAR_PATHS__: string[];

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_GTM_ID?: string;
  readonly VITE_GA_MEASUREMENT_ID?: string;
  readonly VITE_PLAUSIBLE_DOMAIN?: string;
  readonly VITE_BRAND_SAME_AS?: string;
  readonly VITE_AMAZON_ASSOCIATE_TAG?: string;
  readonly VITE_PANTRY_EXPERIMENT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
