import { readFileSync } from "node:fs";

const slugs = [
  "dishes-with-no-chilli",
  "recipes-from-the-sahel",
  "street-food-you-can-make-at-home",
  "cook-with-millet-fonio-sorghum",
  "one-pot-dinners-under-30-minutes",
];

for (const slug of slugs) {
  const html = readFileSync(`public/collections/${slug}/index.html`, "utf8");
  const main = (html.match(/<main>[\s\S]*?<\/main>/i) || [""])[0];
  const links = [...main.matchAll(/href="(\/recipe\/[^"]+)"/g)].map((m) => m[1]);
  const intro = (main.match(/<p>([^<]*)<\/p>/) || [])[1] || "";
  const navOk = html.includes('href="/recipe-index">Recipe index');
  console.log(
    JSON.stringify({
      slug,
      recipeLinks: links.length,
      unique: new Set(links).size,
      introLen: intro.length,
      intro: intro.slice(0, 90),
      navOk,
    })
  );
}
