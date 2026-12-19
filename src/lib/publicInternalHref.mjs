/**
 * Canonicalize internal hrefs so crawlers and the SPA never emit 301/404 recipe URLs.
 */
import { canonicalRecipeSlug } from "./recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "./soft404PathRedirects.mjs";

const redirectMap = new Map(SOFT404_PATH_REDIRECTS);

function redirectOf(pathname) {
  if (!pathname) return null;
  if (redirectMap.has(pathname)) return redirectMap.get(pathname);
  const noSlash = pathname.replace(/\/$/, "") || "/";
  if (redirectMap.has(noSlash)) return redirectMap.get(noSlash);
  if (redirectMap.has(`${noSlash}/`)) return redirectMap.get(`${noSlash}/`);
  return null;
}

/**
 * @param {string | null | undefined} href
 * @returns {string}
 */
export function canonicalizeInternalHref(href) {
  if (!href) return "";
  let path = String(href);
  const absolute = path.startsWith("https://www.ladhaquest.com");
  if (absolute) path = path.slice("https://www.ladhaquest.com".length) || "/";
  if (!path.startsWith("/")) return String(href);

  const hashIndex = path.search(/[?#]/);
  const pathname = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const suffix = hashIndex >= 0 ? path.slice(hashIndex) : "";

  let next = pathname;
  const match = pathname.match(/^\/(recipe|dish|story)\/(.+)$/);
  if (match) {
    let slug = match[2].replace(/\/$/, "");
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // keep raw slug
    }
    const canon = canonicalRecipeSlug(slug) || slug;
    next = `/recipe/${canon}`;
    const redirected =
      redirectOf(next) ||
      redirectOf(`/recipe/${slug}`) ||
      redirectOf(`/${match[1]}/${slug}`) ||
      redirectOf(`/${match[1]}/${canon}`);
    if (redirected) next = redirected;
  } else {
    const redirected = redirectOf(pathname);
    if (redirected) next = redirected;
  }

  const out = `${next}${suffix}`;
  return absolute ? `https://www.ladhaquest.com${out}` : out;
}
