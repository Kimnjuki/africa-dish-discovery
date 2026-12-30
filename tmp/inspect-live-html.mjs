import fs from "node:fs";
import path from "node:path";

const dir = "C:/Users/Administrator/Downloads/africa-dish-discovery-main/tmp/live-html";
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && !f.startsWith("sitemap"));

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const reports = [];
for (const f of files) {
  const html = fs.readFileSync(path.join(dir, f), "utf8");
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
  const robots = (html.match(/<meta[^>]+name=["']robots["'][^>]*>/i) || [])[0] || "";
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [])[0] || "";
  const desc = (html.match(/<meta[^>]+name=["']description["'][^>]*>/i) || [])[0] || "";
  const jsonLd = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1],
  );
  const types = [];
  for (const block of jsonLd) {
    try {
      const parsed = JSON.parse(block);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of arr) types.push(item["@type"] || item["@graph"]?.map((g) => g["@type"]).join("+"));
    } catch {
      types.push("parse_error");
    }
  }
  const dateModified = (html.match(/"dateModified"\s*:\s*"([^"]+)"/) || [])[1] || "";
  const hrefs = [...html.matchAll(/href=["'](\/[^"']+)["']/g)].map((m) => m[1]);
  const words = stripTags(html).split(" ").filter(Boolean).length;
  reports.push({
    file: f,
    bytes: html.length,
    title: title.replace(/\s+/g, " ").trim(),
    robots,
    canonical,
    desc,
    schemaTypes: types,
    dateModified,
    words,
    hrefCount: hrefs.length,
    hasNoscriptNav: /noscript|lq-seo|Explore LadhaQuest|African recipes/i.test(html),
    hubLinks: hrefs.filter((h) =>
      /sahel-recipes|east-african-recipes|cameroonian-recipes|african-breakfast|blog\/|academy\/|collections\//.test(h),
    ),
    blogPostLinks: hrefs.filter((h) => h.startsWith("/blog/")),
    collectionLinks: hrefs.filter((h) => h.startsWith("/collections/")),
    academyLinks: hrefs.filter((h) => h.startsWith("/academy/")),
  });
}

const sitemapPages = fs.readFileSync(path.join(dir, "sitemap-pages.xml"), "utf8");
const sitemapRecipes = fs.readFileSync(path.join(dir, "sitemap-recipes.xml"), "utf8");
const sitemapBlog = fs.readFileSync(path.join(dir, "sitemap-blog.xml"), "utf8");
const robots = fs.readFileSync(path.join(dir, "robots.txt"), "utf8");
const extra = {
  sitemapPageLocs: (sitemapPages.match(/<loc>/g) || []).length,
  sitemapRecipeLocs: (sitemapRecipes.match(/<loc>/g) || []).length,
  sitemapBlogLocs: (sitemapBlog.match(/<loc>/g) || []).length,
  liveKeywordHubsInPagesSitemap: [
    "east-african-recipes",
    "central-african-recipes",
    "sahel-recipes",
    "north-african-recipes",
    "cameroonian-recipes",
    "congolese-recipes",
    "malian-recipes",
    "chadian-recipes",
    "burkinabe-recipes",
    "african-breakfast-recipes",
    "african-street-food",
    "african-drinks",
  ].filter((p) => sitemapPages.includes(`/${p}`)),
  googlebotInLiveRobots: robots.includes("Googlebot"),
  gptbotDisallow: /GPTBot/i.test(robots),
  googleExtended: /Google-Extended/i.test(robots),
  cloudflareManaged: robots.slice(0, 400),
};

const out = { pages: reports, extra };
fs.writeFileSync(
  "C:/Users/Administrator/Downloads/africa-dish-discovery-main/tmp/live-html-inspect.json",
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out, null, 2));
