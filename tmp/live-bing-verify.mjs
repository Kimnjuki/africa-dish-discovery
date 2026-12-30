const urls = [
  "https://www.ladhaquest.com/version.txt",
  "https://www.ladhaquest.com/",
  "https://www.ladhaquest.com/best",
  "https://www.ladhaquest.com/best/african-dishes",
  "https://www.ladhaquest.com/best/african-cuisines",
  "https://www.ladhaquest.com/best/african-stews",
  "https://www.ladhaquest.com/best/african-chicken-dishes",
  "https://www.ladhaquest.com/best/african-street-food",
  "https://www.ladhaquest.com/cite",
  "https://www.ladhaquest.com/press",
  "https://www.ladhaquest.com/countries",
  "https://www.ladhaquest.com/recipe-index",
  "https://www.ladhaquest.com/meals",
  "https://www.ladhaquest.com/collections/eid-celebration",
  "https://www.ladhaquest.com/collections/dishes-with-no-chilli",
  "https://www.ladhaquest.com/collections/recipes-from-the-sahel",
  "https://www.ladhaquest.com/collections/one-pot-dinners-under-30-minutes",
  "https://www.ladhaquest.com/collections/street-food-you-can-make-at-home",
  "https://www.ladhaquest.com/collections/cook-with-millet-fonio-sorghum",
  "https://www.ladhaquest.com/sitemap-pages.xml",
  "https://www.ladhaquest.com/llms.txt",
];

const ua =
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)";

function meta(html, name) {
  const re = new RegExp(
    `<meta\\s+name=["']${name}["']\\s+content=["']([^"']*)["']`,
    "i"
  );
  return (html.match(re) || [])[1] || "";
}

const out = [];
for (const url of urls) {
  const res = await fetch(url, {
    redirect: "manual",
    headers: { "user-agent": ua },
  });
  const text = await res.text();
  const desc = meta(text, "description");
  const title = (text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  out.push({
    url,
    status: res.status,
    location: res.headers.get("location"),
    title: title.slice(0, 100),
    descLen: desc.length,
    desc: desc.slice(0, 150),
    robots: meta(text, "robots"),
    hasBest: text.includes("/best"),
    hasCite: text.includes("/cite"),
    has2100: text.includes("2,100"),
    recipeLinks: (text.match(/href=["']\/recipe\//g) || []).length,
    body: url.endsWith("version.txt") ? text.trim().slice(0, 200) : undefined,
    sitemapBest: url.includes("sitemap") ? text.includes("https://www.ladhaquest.com/best") : undefined,
    sitemapCite: url.includes("sitemap") ? text.includes("https://www.ladhaquest.com/cite") : undefined,
    llmsBest: url.endsWith("llms.txt") ? text.includes("/best") : undefined,
  });
}

console.log(JSON.stringify(out, null, 2));
