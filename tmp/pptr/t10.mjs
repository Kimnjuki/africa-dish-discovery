import { readFileSync, writeFileSync } from "node:fs";
import { open, go, ld, sleep, ready } from "./h.mjs";
import { indexableRecipes, toCsv } from "../../scripts/lib-seo-worklist.mjs";
import { schemaPhotoProblem } from "../../src/lib/recipeSchemaPhoto.mjs";
const items = indexableRecipes();
const prob = (i) => schemaPhotoProblem({ slug: i.slug, image_url: i.recipe.image_url });
const good = items.filter((i) => !prob(i));
const sample = Array.from({ length: 20 }, (_, k) => good[Math.floor((k * good.length) / 20)]);
const extra = ["stock", "wrong_dish", "illustration", "missing"].map((k) => items.find((i) => prob(i) === k));
let inconsistent = 0;
for (const i of items) {
  if (Boolean(i.schema.image) === Boolean(prob(i)) || JSON.stringify(i.schema).includes("og-image.jpg")) inconsistent++;
}
console.log("with image", good.length, "without", items.length - good.length, "inconsistent", inconsistent);
const { b, p } = await open();
const rows = [];
const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
for (const i of [...sample, ...extra]) {
  const path = `/recipe/${i.slug}`;
  const html = readFileSync(`public${path}/index.html`, "utf8");
  const shellCrumbs = JSON.parse(html.match(/id="breadcrumb-schema">([\s\S]*?)<\/script>/)[1]);
  const shellImg = html.match(/<img src="([^"]*)"/)?.[1]?.replace(/&amp;/g, "&") || "";
  await go(p, path, 1500);
  const nodes = await ld(p);
  const rec = nodes.filter((n) => n["@type"] === "Recipe"), cr = nodes.filter((n) => n["@type"] === "BreadcrumbList");
  const v = await p.evaluate(() => ({
    text: document.querySelector("main").textContent,
    h1: document.querySelector("h1")?.textContent,
    crumbs: [...document.querySelectorAll('nav[aria-label="Breadcrumb"] li')].map((l) => l.textContent.trim()),
    img: document.querySelector("main header img")?.getAttribute("src") || "",
    steps: document.querySelectorAll('[id^="step"]').length,
  }));
  const r = rec[0] || {};
  const issues = [];
  if (rec.length !== 1) issues.push("recipe nodes " + rec.length);
  if (cr.length !== 1) issues.push("crumb nodes " + cr.length);
  else if (JSON.stringify({ ...cr[0], _id: undefined }) !== JSON.stringify(shellCrumbs)) issues.push("crumbs differ");
  if (v.crumbs.join(">") !== shellCrumbs.itemListElement.map((c) => c.name).join(">")) issues.push("visible crumbs " + v.crumbs);
  if (JSON.stringify(r.image) !== JSON.stringify(i.schema.image)) issues.push("image differs");
  if (v.img !== shellImg) issues.push("hero differs " + v.img);
  if (!norm(v.text).includes(norm(r.name))) issues.push("name not visible: " + v.h1);
  const body = norm(v.text);
  const missS = (r.recipeInstructions || []).filter((s) => !body.includes(norm(s.text).slice(0, 40))).length;
  const missI = (r.recipeIngredient || []).filter((s) => !body.includes(norm(s))).length;
  if (missS) issues.push(`${missS}/${r.recipeInstructions.length} steps not visible`);
  if (missI) issues.push(`${missI}/${r.recipeIngredient.length} ingredients not visible`);
  if (r.aggregateRating || r.review || r.video) issues.push("unexpected rating/review/video");
  rows.push({ url: path, schema_image: r.image ? "yes" : `omitted (${prob(i)})`, breadcrumbs: v.crumbs.join(" > "), ingredients: r.recipeIngredient?.length, steps: r.recipeInstructions?.length, issues: issues.join("; ") });
  if (issues.length) console.log(path, issues.join("; "), missI ? r.recipeIngredient.filter((s) => !body.includes(norm(s))).slice(0, 2) : "");
}
await go(p, "/recipe/chapati", 800);
await p.evaluate(() => document.querySelector('nav[aria-label="Breadcrumb"] a[href^="/country/"]').click());
await sleep(800); await ready(p, 800);
console.log(await p.evaluate(() => location.pathname), (await ld(p)).filter((n) => n["@type"] === "BreadcrumbList").map((n) => n["@id"] || n.itemListElement.map((c) => c.name).join(">")));
await b.close();
const o = await open(390, 800);
await o.p.setJavaScriptEnabled(false);
await o.p.goto(process.env.BASE + "/recipe/chapati", { waitUntil: "load" });
await o.p.evaluate(() => document.querySelector("main").scrollIntoView());
console.log("no-js overflow", await o.p.evaluate(() => document.documentElement.scrollWidth));
await o.p.screenshot({ path: "tmp/t10.png" });
await o.b.close();
writeFileSync("tmp/t10-sample.csv", toCsv(rows));
console.log("errs", p.errs);
