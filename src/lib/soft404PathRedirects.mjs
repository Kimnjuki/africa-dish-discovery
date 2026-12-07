/**
 * GSC Soft 404 sources that need an explicit one-hop 301 (truncations, orphans).
 * Kept outside the prerender-generated dish map so deploy fixes don't wait on a
 * full Supabase prerender run.
 *
 * @type {Array<[string, string]>} [fromPath, toPath]
 */
export const SOFT404_PATH_REDIRECTS = [
  // Truncated crawl of poisson-salé-aux-bananes-gabon
  ["/dish/poisson-sal", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sal", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/dish/poisson-sale", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sale", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/dish/poisson-sale-aux-bananes-gabon", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sale-aux-bananes-gabon", "/recipe/poisson-salé-aux-bananes-gabon"],
];

/**
 * Paths that should hard-404 (no close replacement). Prefer real 404/410 over
 * a 200 + noindex homepage shell (Google Soft 404).
 * @type {string[]}
 */
export const SOFT404_HARD_NOT_FOUND = [
  "/dish/borscht-soup",
  "/story/borscht-soup",
  "/recipe/borscht-soup",
];
