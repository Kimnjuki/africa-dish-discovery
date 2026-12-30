import { indexableRecipes, searchTraffic } from "../scripts/lib-seo-worklist.mjs";
const items = indexableRecipes();
const t = searchTraffic();
const u = {};
for (const { slug, recipe } of items) {
  const url = recipe.image_url || "";
  if (url.includes("unsplash")) (u[url.split("?")[0]] ||= []).push(slug);
}
const g = Object.values(u).sort((a, b) => b.length - a.length);
console.log("distinct unsplash", g.length, "reused", g.filter((x) => x.length > 1).reduce((a, x) => a + x.length, 0));
console.log(g.slice(0, 4).map((x) => x.slice(0, 8)));
for (const { slug, recipe } of items) if (t.get(`/recipe/${slug}`)?.clicks) console.log(slug, recipe.image_url);
const src = items.flatMap(({ recipe }) => (recipe.history_sources || []).filter((s) => s?.type === "image").map((s) => [recipe.image_url, s]));
console.log(src.length, JSON.stringify(src.slice(0, 2)));
console.log(items.filter(({ recipe }) => /flickr/.test(recipe.image_url || "")).slice(0, 3).map(({ recipe }) => [recipe.slug, recipe.history_sources]));
