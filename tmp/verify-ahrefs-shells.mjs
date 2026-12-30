import { existsSync, readFileSync } from "node:fs";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";

const missing = Object.keys(RECIPE_SEO_OVERRIDES).filter(
  (slug) => !existsSync(`public/recipe/${slug}/index.html`)
);
const egypt = readFileSync("public/country/egypt/index.html", "utf8");
const ri = readFileSync("public/recipe-index/index.html", "utf8");
const countries = readFileSync("public/countries/index.html", "utf8");
const about = readFileSync("public/about/index.html", "utf8");
console.log({
  missingOverrides: missing,
  egyptMina: egypt.includes("egypt-mina"),
  egyptMolokhia: egypt.includes("/recipe/molokhia-bouillabaisse"),
  egyptQuery: egypt.includes("recipe-index?country"),
  egyptRecipeLinks: (egypt.match(/href="\/recipe\//g) || []).length,
  riMolokhia: ri.includes("/recipe/molokhia-bouillabaisse"),
  riGoulash: ri.includes("/recipe/goulash-with-ground-beef"),
  riKarkadeh: ri.includes("/recipe/karkadeh-iced-hibiscus-tea"),
  riEgusi: ri.includes("/recipe/egusi-soup-nigeria"),
  riCount: (ri.match(/href="\/recipe\//g) || []).length,
  countryLinks: (countries.match(/href="\/country\//g) || []).length,
  aboutEmailOff: about.includes("email_off"),
  molokhiaShell: existsSync("public/recipe/molokhia-bouillabaisse/index.html"),
  ishinkShell: existsSync("public/recipe/ishink-niger/index.html"),
  frutaShell: existsSync("public/recipe/fruta-pao-assada-sao-tome-and-principe/index.html"),
});
