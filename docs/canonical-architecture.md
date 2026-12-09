# Canonical architecture: dish hub vs recipe page

**Status:** Implemented decision (T-A1)  
**Site:** https://www.ladhaquest.com

## Intent split

| Intent | URL pattern | Indexable? | Notes |
| --- | --- | --- | --- |
| Cook / how-to | `/recipe/{slug}` | Yes (when indexGate passes) | Primary ranking URL. Title/meta, Recipe JSON-LD, Cook Mode. |
| Definition / encyclopedia | `/dish/{slug}` | Prefer 301 → `/recipe/{slug}` | Historical dish URLs redirect in nginx + client alias maps. Atlas may still *link* with dish language internally but should resolve to recipe canonicals for SEO. |
| Country hub | `/country/{slug}` + `/…-recipes` pillars | Yes | Editorial + programmatic country authority. |
| Comparison / definition guides | `/guides/{slug}` | Yes | Snippet-friendly definition + comparison intent. |

## Rules

1. **One cookable URL wins.** Near-duplicate recipe slugs redirect via `RECIPE_ALIAS_PAIRS` (nginx auto-map + `url_redirects` table).
2. **Do not create new `/dish/` + `/recipe/` pairs** for the same content. Uploader/editorial flows use `indexGate`.
3. **Import artefacts** (`*-egypt-mina`, etc.) stay noindex and/or redirect to the stripped winner.
4. **Non-African imports** stay demoted (`isAfricanRecipe` / indexGate) so topical authority compounds on African cuisine.
5. **Sitemaps list winners only** (`RECIPE_SITEMAP_EXCLUDES`).

## Checklist before publishing a new recipe URL

- [ ] Slug is ASCII, unique, and not an import suffix
- [ ] `evaluateIndexGate()` passes (summary, image, ingredients, steps, African flag)
- [ ] No existing near-duplicate that should be the canonical
- [ ] Local names / country attribution present when known
- [ ] Image is dish-faithful (not a generic stock stand-in)

## Related code

- `src/lib/recipeSlugAliases.mjs`
- `src/lib/indexGate.ts`
- `src/components/seo/CanonicalPathRedirect.tsx`
- `scripts/write-recipe-alias-nginx.mjs`
- `supabase/migrations/*url_redirects*`
