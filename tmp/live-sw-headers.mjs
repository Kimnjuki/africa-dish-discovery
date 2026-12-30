const urls = [
  "https://www.ladhaquest.com/sw.js",
  "https://www.ladhaquest.com/recipes/index.html",
  "https://www.ladhaquest.com/version.txt",
  "https://www.ladhaquest.com/",
];

for (const url of urls) {
  const res = await fetch(url, { redirect: "manual", headers: { "Cache-Control": "no-cache" } });
  const text = await res.text();
  const interesting = {};
  for (const key of [
    "cache-control",
    "cdn-cache-control",
    "cf-cache-status",
    "age",
    "etag",
    "last-modified",
    "location",
    "content-type",
  ]) {
    const value = res.headers.get(key);
    if (value) interesting[key] = value;
  }
  console.log(
    JSON.stringify({
      url,
      status: res.status,
      headers: interesting,
      snippet: url.endsWith("sw.js")
        ? {
            hasRecipesIndex: text.includes("recipes/index.html"),
            workbox: (text.match(/workbox-[a-z0-9]+/) || [])[0] || "",
            precacheCount: (text.match(/url:/g) || []).length,
          }
        : url.endsWith("version.txt")
          ? text.trim()
          : url.endsWith("/")
            ? (text.match(/src="(\/assets\/index-[^"]+)"/) || [])[1] || ""
            : undefined,
    })
  );
}
