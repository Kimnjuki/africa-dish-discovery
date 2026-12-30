import { existsSync } from "node:fs";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
const missing = Object.keys(RECIPE_SEO_OVERRIDES).filter(
  (slug) => !existsSync(`public/recipe/${slug}/index.html`)
);
console.log(missing);
