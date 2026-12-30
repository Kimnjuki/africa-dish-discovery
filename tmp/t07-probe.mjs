import { api } from "./pg/db.mjs";
import { readFileSync } from "node:fs";
import * as A from "../src/lib/recipeSlugAliases.mjs";
const rows = await api("rest/v1/recipes?slug=ilike.*taameya*&select=slug,name,status,noindex,content_rights_status,tags,history,category,is_african,continent,created_at,updated_at,published_at");
for (const r of rows) console.log(JSON.stringify({ ...r, history: (r.history || "").slice(0, 600), canon: A.canonicalRecipeSlug(r.slug), excl: [...A.RECIPE_SITEMAP_EXCLUDES].includes(r.slug) }));
console.log(await api("rest/v1/collections?select=*"));
console.log((await api("rest/v1/blog_posts?select=slug,published_at,updated_at,is_published")).slice(0, 20));
