const urls = [
  "https://www.ladhaquest.com/version.txt",
  "https://www.ladhaquest.com/",
  "https://www.ladhaquest.com/sahel-recipes",
  "https://www.ladhaquest.com/collections",
  "https://www.ladhaquest.com/blog",
  "https://www.ladhaquest.com/passport",
  "https://www.ladhaquest.com/recipe/white-bean-and-tomato-salad",
  "https://www.ladhaquest.com/recipe/molokhia-egyptian-egypt",
  "https://www.ladhaquest.com/recipes/index.html",
  "https://www.ladhaquest.com/recipes",
  "https://www.ladhaquest.com/sitemap-pages.xml",
  "https://www.ladhaquest.com/sw.js",
];

for (const url of urls) {
  const res = await fetch(url, { redirect: "manual" });
  const loc = res.headers.get("location") || "";
  const text = await res.text();
  const h1 = (text.match(/<h1[^>]*>([^<]*)<\/h1>/i) || [])[1] || "";
  console.log(
    JSON.stringify({
      url,
      status: res.status,
      loc,
      version: url.endsWith("version.txt") ? text.trim() : undefined,
      h1,
      robots: (text.match(/name="robots"\s+content="([^"]+)"/) || [])[1] || "",
      hasFeaturedRecipes: text.includes("Featured recipes"),
      hasTo: text.includes("/recipe/to-burkina-faso"),
      hasSahel: text.includes("/sahel-recipes"),
      hasNoChilli: text.includes("/collections/dishes-with-no-chilli"),
      hasBlogPost: text.includes("/blog/moroccan-tagine-recipe"),
      sitemapHasSahel: text.includes("https://www.ladhaquest.com/sahel-recipes</loc>"),
      swHasRecipesIndex: text.includes("recipes/index.html"),
      homepageH1: h1.includes("LadhaQuest — Authentic African Recipes"),
    })
  );
}
