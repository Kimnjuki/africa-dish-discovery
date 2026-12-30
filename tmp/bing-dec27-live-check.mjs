const site = "https://www.ladhaquest.com";
const ua = { "User-Agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" };

const pages = [
  ["/recipe/boo-stew-uganda", /cowpea leaves \(boo\)/i],
  ["/recipe/chakery-senegal", /"@type"\s*:\s*"Recipe"\s*,\s*"name"\s*:\s*"Chakery"/],
  ["/recipe/sambusa", /sambusa wrappers/i],
  ["/recipe/shiro-wat-ethiopia", /FAQPage/],
  ["/recipe/kop-south-sudan", /fermented sorghum milk drink/i],
  ["/llms.txt", /boo-stew-uganda \(top cited/],
];
for (const [path, re] of pages) {
  const res = await fetch(site + path, { headers: ua });
  const html = await res.text();
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  console.log(res.status, re.test(html) ? "ok  " : "MISS", path, desc ? `| ${desc}` : "");
}

const redirects = [
  ["/recipe/t-burkina-faso", "/recipe/to-burkina-faso"],
  ["/recipe/moroccan-roasted-chickpea-and-eggplant-salad", "/recipe/zaalouk-morocco"],
  ["/recipe/sambusa-so", "/recipe/sambusa"],
  ["/recipe/shiro-wot-ethiopia", "/recipe/shiro-wat-ethiopia"],
  ["/recipe/dorho-tsebhi-eritrea", "/recipe/tsebhi-derho-eritrea"],
];
for (const [from, to] of redirects) {
  const res = await fetch(site + from, { headers: ua, redirect: "manual" });
  const loc = res.headers.get("location") || "";
  console.log(res.status, res.status === 301 && loc.endsWith(to) ? "ok  " : "FAIL", from, "→", loc);
}

const sitemap = await (await fetch(`${site}/sitemap-recipes.xml`, { headers: ua })).text();
console.log(sitemap.includes("/recipe/sambusa-so<") ? "FAIL sitemap still lists sambusa-so" : "ok   sitemap excludes retired slugs");
