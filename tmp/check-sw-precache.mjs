import { readFileSync } from "node:fs";

const local = readFileSync("dist/sw.js", "utf8");
const live = await fetch("https://www.ladhaquest.com/sw.js", { headers: { "Cache-Control": "no-cache" } }).then((r) =>
  r.text()
);

function urls(sw) {
  return [...sw.matchAll(/\{url:"([^"]+)"/g)].map((m) => m[1]);
}

const localUrls = urls(local);
const liveUrls = urls(live);
console.log(
  JSON.stringify(
    {
      localCount: localUrls.length,
      liveCount: liveUrls.length,
      localHasRecipesIndex: localUrls.includes("recipes/index.html"),
      liveHasRecipesIndex: liveUrls.includes("recipes/index.html"),
      localHasRecipesHubHtml: localUrls.includes("recipes.html"),
      liveSampleRecipes: liveUrls.filter((u) => u.startsWith("recipes")).slice(0, 10),
      localSampleRecipes: localUrls.filter((u) => u.startsWith("recipes")).slice(0, 10),
    },
    null,
    2
  )
);
