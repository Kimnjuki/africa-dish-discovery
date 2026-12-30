const pages = [
  "/",
  "/press",
  "/countries",
  "/recipe-index",
  "/meals",
  "/collections/eid-celebration",
  "/collections/dishes-with-no-chilli",
  "/collections/recipes-from-the-sahel",
  "/collections/one-pot-dinners-under-30-minutes",
  "/collections/street-food-you-can-make-at-home",
  "/collections/cook-with-millet-fonio-sorghum",
  "/best",
  "/cite",
];

const ua =
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)";

const short = [];
for (const path of pages) {
  const res = await fetch(`https://www.ladhaquest.com${path}`, {
    headers: { "user-agent": ua },
  });
  const html = await res.text();
  const desc =
    (html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) ||
      [])[1] || "";
  if (desc.length < 120) short.push({ path, status: res.status, descLen: desc.length, desc });
}

console.log(JSON.stringify({ checked: pages.length, short }, null, 2));
