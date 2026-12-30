import { readFileSync, readdirSync, existsSync } from "node:fs";
import { embeddedRecipe } from "../scripts/lib-content-dates.mjs";
import { recipePhotoCredit, isRecipeIllustration } from "../src/lib/recipePhotoCredits.mjs";
const c = {}, use = {}, ex = {};
let n = 0, rating = 0, noserv = 0, stepimg = 0, faq = 0;
for (const d of readdirSync("public/recipe")) {
  const f = `public/recipe/${d}/index.html`;
  if (!existsSync(f)) continue;
  const h = readFileSync(f, "utf8");
  if (/content="noindex/.test(h)) continue;
  const r = embeddedRecipe(h); n++;
  if (h.includes("aggregateRating")) rating++;
  if (h.includes("FAQPage")) faq++;
  if (!r.servings) noserv++;
  if ((r.steps || []).some((s) => s?.image || s?.image_url)) stepimg++;
  const u = r.image_url || "";
  let k = !u ? "none" : u.replace(/^https?:\/\/[^/]*supabase\.co\/storage\/v1\/object\/public\//, "sb:").replace(/\/[^/]*$/, "");
  if (k.startsWith("http")) k = new URL(u).host;
  if (u.includes("/commons/") && !recipePhotoCredit(r)) k += " NOCREDIT";
  c[k] = (c[k] || 0) + 1; ex[k] ||= u;
  if (u) (use[u] ||= []).push(d);
}
console.log({ n, rating, noserv, stepimg, faq });
for (const [k, v] of Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(v, k, ex[k]);
const rep = Object.entries(use).filter(([, v]) => v.length > 1);
console.log("repeated", rep.length, rep.reduce((a, [, v]) => a + v.length, 0));
console.log(rep.sort((a, b) => b[1].length - a[1].length).slice(0, 8));
