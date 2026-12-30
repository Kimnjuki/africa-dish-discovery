import { existsSync, readFileSync, readdirSync } from "node:fs";

const read = (slug) => readFileSync(`public/recipe/${slug}/index.html`, "utf8");
const meta = (html) => (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
const recipeName = (html) => (html.match(/"@type"\s*:\s*"Recipe"\s*,\s*"name"\s*:\s*"([^"]*)"/) || [])[1];

const checks = [
  ["boo-stew-uganda", /cowpea leaves \(boo\)/i],
  ["chakery-senegal", /thiakry \(millet couscous\)/i],
  ["shiro-wat-ethiopia", /shiro powder \(seasoned/i],
  ["areesh-cheese-with-nigella", /nigella seeds/i],
  ["sambusa", /sambusa wrappers/i],
  ["sayadeya-rice", /ground cardamom/i],
  ["tsebhi-derho-eritrea", /Bemba|Tigrinya people\. The use of berbere|niter kibbeh \(spiced/i],
];
for (const [slug, re] of checks) console.log(re.test(read(slug)) ? "ok  " : "FAIL", "content", slug);

for (const slug of ["boo-stew-uganda", "queen-cake-uganda", "somali-biryani-somalia", "shiro-wat-ethiopia", "chakchouka-algeria", "sambusa", "hssoua"]) {
  const html = read(slug);
  console.log(/FAQPage/.test(html) ? "ok  " : "FAIL", "faq", slug);
}
for (const slug of ["chakery-senegal", "boo-stew-uganda", "kitfo-leb-leb-ethiopia"]) {
  console.log("name", slug, "→", recipeName(read(slug)));
}

for (const loser of ["sambusa-so", "dorho-tsebhi-eritrea", "nyembwe-gabonais-palm-chicken", "ifisashi-zambian-greens-peanut", "emahewu-emaswati-eswatini", "shiro-wot-ethiopia", "sukuma-wiki-ke", "mahshi-kromb"]) {
  console.log(existsSync(`public/recipe/${loser}/index.html`) ? "FAIL still has shell" : "ok   no shell", loser);
}
const sitemap = readFileSync("public/sitemap-recipes.xml", "utf8");
for (const loser of ["sambusa-so", "shiro-wot-ethiopia", "t-burkina-faso"]) {
  console.log(sitemap.includes(`/recipe/${loser}<`) ? "FAIL in sitemap" : "ok   not in sitemap", loser);
}

let bad = 0, total = 0;
const dupFiller = /(ingredients, method[^.]*\.).*\1/i;
for (const slug of readdirSync("public/recipe")) {
  const f = `public/recipe/${slug}/index.html`;
  if (!existsSync(f)) continue;
  const d = meta(readFileSync(f, "utf8"));
  if (!d) continue;
  total += 1;
  const txt = d.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  if (txt.length > 160 || dupFiller.test(txt) || /with ingredients, method, and serving notes\.\s*\S/.test(txt) || !/[.!?…)]$/.test(txt)) {
    bad += 1;
    if (bad <= 8) console.log("BAD desc", slug, "|", txt);
  }
}
console.log(`descriptions: ${total - bad}/${total} clean`);
for (const slug of ["boo-stew-uganda", "kop-south-sudan", "jollof-rice-ghana", "nshima-zambia"]) {
  if (existsSync(`public/recipe/${slug}/index.html`)) console.log("desc", slug, "|", meta(read(slug)));
}
