const liveRes = await fetch("https://www.ladhaquest.com/sw.js", { headers: { "Cache-Control": "no-cache" } });
const live = await liveRes.text();
const urls = [...live.matchAll(/\{url:"([^"]+)"/g)].map((m) => m[1]);
const recipeHub = urls.filter((u) => u === "recipes/index.html" || u === "/recipes/index.html");
const recipeLike = urls.filter((u) => /(^|\/)recipes\/index\.html$/.test(u));
console.log(
  JSON.stringify(
    {
      status: liveRes.status,
      lastModified: liveRes.headers.get("last-modified"),
      precacheCount: urls.length,
      exactRecipesIndex: recipeHub,
      recipeLike,
      hasZambian: urls.includes("zambian-recipes/index.html"),
      substringFalsePositive: live.includes("recipes/index.html"),
    },
    null,
    2
  )
);
