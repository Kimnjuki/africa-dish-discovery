import { readFileSync, writeFileSync } from "node:fs";

const urls = readFileSync("tmp/gsc-validate-urls.txt", "utf8")
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);

const UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function recipesFromHtml(html) {
  const out = [];
  for (const m of html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  )) {
    try {
      const data = JSON.parse(m[1]);
      const nodes = Array.isArray(data) ? data : data["@graph"] || [data];
      for (const node of nodes) {
        const t = node?.["@type"];
        if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) out.push(node);
      }
    } catch {
      out.push({ parseError: true });
    }
  }
  return out;
}

const imageCache = new Map();
async function checkImage(url) {
  if (!url) return { ok: false, reason: "no-image-url" };
  if (imageCache.has(url)) return imageCache.get(url);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": UA },
    });
    const type = res.headers.get("content-type") || "";
    const robots = (res.headers.get("x-robots-tag") || "").toLowerCase();
    const ok =
      res.status === 200 &&
      /^image\//i.test(type) &&
      !/\bnoindex\b|\bnone\b/.test(robots);
    const info = {
      ok,
      status: res.status,
      type,
      robots: res.headers.get("x-robots-tag") || "",
      final: res.url,
      reason: ok
        ? ""
        : res.status !== 200
          ? `image-http-${res.status}`
          : !/^image\//i.test(type)
            ? `image-type-${type || "none"}`
            : `image-robots-${robots}`,
    };
    imageCache.set(url, info);
    return info;
  } catch (err) {
    const info = { ok: false, status: 0, reason: String(err?.message || err) };
    imageCache.set(url, info);
    return info;
  }
}

async function fetchPage(url) {
  const first = await fetch(url, {
    redirect: "manual",
    headers: { "User-Agent": UA },
  });
  const loc = first.headers.get("location") || "";
  let status = first.status;
  let html = "";
  let finalUrl = url;
  if (status >= 300 && status < 400 && loc) {
    finalUrl = new URL(loc, url).toString();
    const followed = await fetch(finalUrl, {
      redirect: "follow",
      headers: { "User-Agent": UA },
    });
    status = followed.status;
    html = await followed.text();
    finalUrl = followed.url;
  } else {
    html = await first.text();
  }
  return { firstStatus: first.status, loc, status, html, finalUrl };
}

const rows = [];
for (const url of urls) {
  try {
    const page = await fetchPage(url);
    const recipes = recipesFromHtml(page.html);
    const recipe = recipes.find((r) => !r.parseError) || null;
    const images = recipe
      ? Array.isArray(recipe.image)
        ? recipe.image
        : recipe.image
          ? [recipe.image]
          : []
      : [];
    const firstImage = images[0] ? String(images[0]) : "";
    const img = firstImage ? await checkImage(firstImage) : { ok: false, reason: "missing-image-field" };
    const robots = (page.html.match(/name=["']robots["'][^>]*content=["']([^"']+)/i) || [])[1] || "";
    const issues = [];
    if (page.firstStatus === 404 || page.status === 404) issues.push("404");
    if (page.firstStatus >= 500 || page.status >= 500) issues.push("5xx");
    if (!recipe) issues.push("no-recipe-schema");
    if (recipe && !String(recipe.name || "").trim()) issues.push("missing-name");
    if (recipe && !images.length) issues.push("missing-image-field");
    if (recipe && images.length && !img.ok) issues.push(img.reason || "bad-image");
    if (/noindex/i.test(robots) && page.status === 200) issues.push("noindex");
    rows.push({
      url,
      firstStatus: page.firstStatus,
      loc: page.loc,
      finalUrl: page.finalUrl,
      finalStatus: page.status,
      recipe: Boolean(recipe),
      name: recipe?.name || "",
      image: firstImage,
      imageOk: Boolean(img.ok),
      imageStatus: img.status || 0,
      imageType: img.type || "",
      imageRobots: img.robots || "",
      robots,
      issues,
    });
  } catch (err) {
    rows.push({
      url,
      firstStatus: 0,
      issues: [String(err?.message || err)],
    });
  }
}

const failing = rows.filter((r) => r.issues?.length);
const summary = {
  total: rows.length,
  ok: rows.filter((r) => !r.issues?.length).length,
  failing: failing.length,
  byIssue: {},
};
for (const row of failing) {
  for (const issue of row.issues) {
    summary.byIssue[issue] = (summary.byIssue[issue] || 0) + 1;
  }
}

writeFileSync(
  "tmp/gsc-validate-audit.json",
  JSON.stringify({ summary, failing, rows }, null, 2)
);
console.log(JSON.stringify(summary, null, 2));
console.log("---FAILING---");
for (const row of failing) {
  console.log(
    JSON.stringify({
      url: row.url,
      issues: row.issues,
      firstStatus: row.firstStatus,
      loc: row.loc,
      finalUrl: row.finalUrl,
      finalStatus: row.finalStatus,
      name: row.name,
      image: row.image,
      imageStatus: row.imageStatus,
      imageType: row.imageType,
      imageRobots: row.imageRobots,
    })
  );
}
