import { url } from "./pg/db.mjs";
for (const [n, key] of [["svc", process.env.SUPABASE_SECRET_KEY], ["anon", process.env.SUPABASE_PUBLISHABLE_KEY]]) {
  const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const g = async (p, body, extra = {}) => {
    const r = await fetch(`${url}/rest/v1/${p}`, { method: body ? "POST" : "GET", headers: { ...h, ...extra }, body: body && JSON.stringify(body) });
    const t = await r.text();
    return [r.status, r.ok ? JSON.parse(t) : t.slice(0, 150)];
  };
  const show = async (p) => { const [s, d] = await g(p); console.log(n, p.slice(0, 30), s, s < 300 ? d.length : d); return d; };
  await show("recipe_ratings_summary?select=recipe_id,average_rating,total_reviews&total_reviews=gt.0");
  await show("blog_posts?select=slug,title,excerpt,content,published_at,updated_at,image_url,author_name&is_published=eq.true");
  const cols = await show("collections?select=slug,title,intro,seo_title,seo_description,min_recipes,is_active&is_active=eq.true");
  const slugs = new Set([...(Array.isArray(cols) ? cols.map((c) => c.slug) : []), "cook-with-millet-fonio-sorghum", "dishes-with-no-chilli", "recipes-from-the-sahel", "street-food-you-can-make-at-home", "one-pot-dinners-under-30-minutes"]);
  for (const s of slugs) {
    const [a, d] = await g("rpc/collection_recipes", { p_slug: s });
    const [b] = await g("rpc/collection_recipes", { p_slug: s }, { Prefer: "return=representation" });
    console.log(" ", s, a, b, a < 300 ? d.length : d);
  }
  await show("recipes?select=slug&slug=not.is.null&status=eq.published&limit=1000");
}
