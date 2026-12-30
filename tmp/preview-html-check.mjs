const urls = [
  "/blog/index.html",
  "/blog/moroccan-tagine-recipe/index.html",
  "/academy/index.html",
  "/academy/mise-en-place-african-kitchen/index.html",
  "/collections/index.html",
  "/country/egypt/index.html",
  "/country/mali/index.html",
  "/recipe/garri-nigeria/index.html",
  "/recipe/white-bean-and-tomato-salad/index.html",
  "/passport/index.html",
  "/sahel-recipes/index.html",
  "/east-african-recipes/index.html",
];

for (const path of urls) {
  const res = await fetch(`http://127.0.0.1:4173${path}`);
  const html = await res.text();
  const h1 = (html.match(/<h1[^>]*>([^<]*)<\/h1>/i) || [])[1] || "";
  const robots = (html.match(/name="robots" content="([^"]*)"/) || [])[1] || "";
  const canon = (html.match(/rel="canonical" href="([^"]*)"/) || [])[1] || "";
  console.log(
    JSON.stringify({
      path,
      status: res.status,
      h1,
      robots,
      canon,
      hasBlogPost: html.includes("/blog/moroccan-tagine-recipe"),
      hasLesson: html.includes("/academy/mise-en-place-african-kitchen"),
      hasWhiteBean: html.includes("/recipe/white-bean-and-tomato-salad"),
      hasSahelRecipe: html.includes("/recipe/to-burkina-faso") || html.includes("/recipe/kisra-sudan"),
      hasEastRecipe: html.includes("/recipe/injera"),
      hasMaliSahel: html.includes('href="/sahel-recipes"'),
      hasGarriDisplay: html.includes("2 cups garri"),
      blogPosting: html.includes("BlogPosting"),
      keepCooking: html.includes("Keep cooking"),
      featuredRecipes: html.includes("Featured recipes"),
    })
  );
}
