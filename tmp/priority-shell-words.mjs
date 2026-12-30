import { readFileSync, existsSync } from "node:fs";

const slugs = [
  "garri-nigeria",
  "chapati",
  "achara-ng",
  "afang-soup-nigeria",
  "kisra-sudan",
  "okpa-nigeria",
  "white-bean-and-tomato-salad",
];

for (const slug of slugs) {
  const file = `public/recipe/${slug}/index.html`;
  if (!existsSync(file)) {
    console.log(JSON.stringify({ slug, missing: true }));
    continue;
  }
  const html = readFileSync(file, "utf8");
  const words = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const ingredients = (html.match(/<h2>Ingredients<\/h2>\s*<ul>([\s\S]*?)<\/ul>/) || [])[1] || "";
  console.log(
    JSON.stringify({
      slug,
      words,
      keepCooking: html.includes("Keep cooking"),
      placeholderPiece: /1 piece /i.test(html),
      ingredientSample: ingredients.replace(/<[^>]+>/g, " | ").slice(0, 180),
    })
  );
}
