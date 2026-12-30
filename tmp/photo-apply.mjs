import { existsSync, readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const credits = JSON.parse(readFileSync("tmp/final.json", "utf8"));
const NONE = ["boulou", "malsouka", "marqa", "shorba-baida", "t-fina", "tajine-lham", "zrir"];
const slugs = [...Object.keys(credits), ...NONE, "mahjouba"];
const log = "output/maghreb-recipe-photos-2026-12-29.json";
const before = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")).before : await api(`rest/v1/recipes?select=slug,image_url,status,noindex&slug=in.(${slugs.join(",")})`);
if (before.length !== slugs.length) throw new Error("missing rows");
writeFileSync(log, JSON.stringify({ before, credits, removed: NONE }, null, 2));
const patch = (slug, body) => api(`rest/v1/recipes?slug=eq.${slug}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ ...body, updated_at: new Date().toISOString() }) });
for (const slug of Object.keys(credits)) {
  const path = `recipe-uploads/recipe-images/commons/${slug}.jpg`;
  await api(`storage/v1/object/${path}`, { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: readFileSync(`tmp/final/${slug}.jpg`) });
  const pub = `${url}/storage/v1/object/public/${path}`;
  const r = await fetch(pub); if (!r.ok || !/image\/jpeg/.test(r.headers.get("content-type"))) throw new Error(`not served: ${slug}`);
  await patch(slug, { image_url: pub });
}
for (const slug of NONE) await patch(slug, { image_url: null });
await patch("mahjouba", { status: "draft", noindex: true });
const now = await api(`rest/v1/recipes?select=slug,image_url,status,noindex&slug=in.(${slugs.join(",")})`);
console.log("own photo", now.filter((r) => /commons\//.test(r.image_url)).length, "| no photo", now.filter((r) => !r.image_url).map((r) => r.slug).join(","), "| mahjouba", JSON.stringify(now.find((r) => r.slug === "mahjouba")?.status));
const entries = Object.entries(credits).map(([s, c]) => `  ${JSON.stringify(s)}: ${JSON.stringify({ author: c.author, license: c.license, licenseUrl: c.licenseUrl.replace("http://", "https://").replace(/\/?(deed\.en)?$/, "/"), source: c.source })},`).join("\n");
writeFileSync("src/lib/recipePhotoCredits.mjs", `/**
 * Credits for Wikimedia Commons photos we host. The licences require author, licence and source
 * to be shown with the photo. Files live in recipe-images/commons/ and were resized for the web.
 */
const CREDITS = {
${entries}
};

/**
 * Credit for the photo currently on a recipe. Null when the recipe has since moved to another photo.
 * @param {{ slug?: string|null, image_url?: string|null }|null|undefined} recipe
 * @returns {{ author: string, license: string, licenseUrl: string, source: string }|null}
 */
export function recipePhotoCredit(recipe) {
  if (!recipe?.slug || !String(recipe.image_url || "").includes("/recipe-images/commons/")) return null;
  return CREDITS[recipe.slug] || null;
}
`);
