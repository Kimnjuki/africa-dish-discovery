const urls = [
  "https://www.ladhaquest.com/sw.js",
  "https://www.ladhaquest.com/workbox-a665390a.js",
  "https://www.ladhaquest.com/recipes",
  "https://www.ladhaquest.com/recipes/",
  "https://www.ladhaquest.com/recipes/index.html",
  "https://www.ladhaquest.com/recipe/index.html",
  "https://www.ladhaquest.com/blog/index.html",
  "https://www.ladhaquest.com/academy/index.html",
  "http://127.0.0.1:4173/recipes/index.html",
  "http://127.0.0.1:4173/recipes",
];

for (const url of urls) {
  const res = await fetch(url, { redirect: "manual" });
  const loc = res.headers.get("location") || "";
  const text = url.endsWith("sw.js") ? await res.text() : "";
  console.log(
    JSON.stringify({
      url,
      status: res.status,
      loc,
      type: res.headers.get("content-type"),
      swHasRecipesIndex: text.includes("recipes/index.html"),
      swHasWorkbox: text.includes("workbox-a665390a"),
    })
  );
}
