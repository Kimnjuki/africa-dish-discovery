const urls = [
  "https://www.ladhaquest.com/recipe/delelele-botswana",
  "https://www.ladhaquest.com/recipe/chin-chin-nigeria",
  "https://www.ladhaquest.com/recipe/suya-skewers-ng",
  "https://www.ladhaquest.com/recipe/ugali-kenya",
  "https://www.ladhaquest.com/recipe/fufu-gh",
  "https://www.ladhaquest.com/dish/bofrot-ghana",
  "https://www.ladhaquest.com/dish/millet-couscous-mali",
  "https://www.ladhaquest.com/dish/karantika",
  "https://www.ladhaquest.com/recipe/skilpadjies-south-africa",
  "https://www.ladhaquest.com/dish/skilpadjies-south-africa",
  "https://www.ladhaquest.com/recipe/botswana-seswaa",
  "https://www.ladhaquest.com/recipe/prego-no-pão-mozambique",
];

function extractJsonLd(html) {
  return [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1]
  );
}

function findRecipes(node, acc = []) {
  if (!node) return acc;
  if (Array.isArray(node)) {
    for (const item of node) findRecipes(item, acc);
    return acc;
  }
  if (typeof node !== "object") return acc;
  const t = node["@type"];
  if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) acc.push(node);
  if (node["@graph"]) findRecipes(node["@graph"], acc);
  return acc;
}

for (const url of urls) {
  const res = await fetch(url, { redirect: "manual" });
  const loc = res.headers.get("location") || "";
  const html = await res.text();
  const recipes = [];
  for (const raw of extractJsonLd(html)) {
    try {
      findRecipes(JSON.parse(raw), recipes);
    } catch {
      recipes.push({ parseError: true });
    }
  }
  const recipe = recipes[0] || null;
  console.log(
    JSON.stringify({
      url,
      status: res.status,
      loc,
      h1: (html.match(/<h1[^>]*>([^<]*)<\/h1>/i) || [])[1] || "",
      recipeCount: recipes.length,
      name: recipe?.name || null,
      image: recipe?.image ?? null,
      hasImage: Boolean(recipe && recipe.image && (Array.isArray(recipe.image) ? recipe.image.length : true)),
    })
  );
}
