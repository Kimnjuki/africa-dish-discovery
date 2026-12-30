import { readFileSync, writeFileSync } from "node:fs";
function edit(file, pairs) {
  const raw = readFileSync(file, "utf8");
  const crlf = raw.includes("\r\n");
  let t = raw.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) {
    const n = t.split(a).length - 1;
    if (n !== 1) throw new Error(`${file}: anchor found ${n}x: ${a.slice(0, 80)}`);
    t = t.replace(a, () => b);
  }
  writeFileSync(file, crlf ? t.replace(/\n/g, "\r\n") : t);
  console.log("edited", file, pairs.length);
}

edit("scripts/prerender-seo.mjs", [
  [
    `async function fetchAfricanRecipes() {\n`,
    `/**
 * Every published recipe, including noindex ones. A noindex recipe still needs a shell
 * (nginx 404s /recipe/* without one); it is kept off hubs, related links and sitemaps instead.
 */
async function fetchAfricanRecipes() {\n`,
  ],
  [`&slug=not.is.null&status=eq.published&noindex=eq.false&order=slug.asc`, `&slug=not.is.null&status=eq.published&order=slug.asc`],
  [
    `    \`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />\`
  );
  out = out.replace(
    /<link\\s+rel="canonical"\\s+href="[^"]*"\\s*\\/?>/i,
    \`<link rel="canonical" href="\${canonical}" />\`
  );
  out = out.replace(
    /<meta\\s+property="og:title"\\s+content="[^"]*"\\s*\\/?>/i,
    \`<meta property="og:title" content="\${escapeHtml(title)}" />\`
  );
  out = out.replace(
    /<meta\\s+property="og:description"\\s+content="[^"]*"\\s*\\/?>/i,
    \`<meta property="og:description" content="\${escapeHtml(description)}" />\`
  );
  out = out.replace(
    /<meta\\s+property="og:type"\\s+content="[^"]*"\\s*\\/?>/i,
    \`<meta property="og:type" content="article" />\``,
    null,
  ],
  [
    `    for (const recipe of recipes) {
      if (!recipe.slug) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      // Cookbook *-egypt-mina`,
    `    for (const recipe of recipes) {
      if (!recipe.slug || recipe.noindex === true) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      // Cookbook *-egypt-mina`,
  ],
].map(([a, b]) => [a, b ?? a.replace(
  `\`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />\``,
  `recipe.noindex === true
      ? \`<meta name="robots" content="noindex, follow" />\`
      : \`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />\``
)]));

edit("scripts/cleanup-unpublished-recipe-shells.mjs", [
  [` * Drop prerendered /recipe shells that are not published + indexable.\n`, ` * Drop prerendered /recipe shells whose recipe is not published.\n * Published noindex recipes keep their shell: the page must load, just not rank.\n`],
  [`&status=eq.published&noindex=eq.false&offset=`, `&status=eq.published&order=slug.asc&offset=`],
]);

edit("scripts/apply-bing-seo.mjs", [
  [
    `  const canonical = canonicalRecipeSlug(slug);
  return existsSync(resolve(publicDir, "recipe", canonical, "index.html"));`,
    `  const file = resolve(publicDir, "recipe", canonicalRecipeSlug(slug), "index.html");
  // Published noindex recipes keep a shell but must not be promoted in lists.
  return existsSync(file) && !/<meta name="robots" content="noindex/i.test(readFileSync(file, "utf8"));`,
  ],
]);

edit("src/lib/recipeSlugAliases.mjs", [
  [
    `  ["mahshi-kromb", "mahshi-cromb-cairo-egypt"],\n];`,
    `  ["mahshi-kromb", "mahshi-cromb-cairo-egypt"],
  // Placeholder-step recipes (Dec 29) that duplicate a properly written dish
  ["eboo-boo-uganda", "boo-stew-uganda"],
  ["cowpea-leaves-in-groundnut-uganda", "boo-stew-uganda"],
  ["bamboo-sauce-uganda", "malewa-smoked-bamboo-uganda"],
  ["dressed-chicken-luwombo-uganda", "luwombo-uganda"],
  ["steamed-matooke-uganda", "matoke-uganda"],
  ["skoudehkaris-djibouti", "skoudehkaris-djiboutien-spiced"],
  ["cachupa-rica-cape-verde", "cachupa"],
];`,
  ],
]);

const map = { "eboo-boo-uganda": "boo-stew-uganda", "cowpea-leaves-in-groundnut-uganda": "boo-stew-uganda", "bamboo-sauce-uganda": "malewa-smoked-bamboo-uganda", "dressed-chicken-luwombo-uganda": "luwombo-uganda", "steamed-matooke-uganda": "matoke-uganda", "skoudehkaris-djibouti": "skoudehkaris-djiboutien-spiced", "cachupa-rica-cape-verde": "cachupa" };
edit("src/lib/soft404PathRedirects.mjs", Object.entries(map).flatMap(([l, w]) => ["dish", "story"].map((k) => [`["/${k}/${l}", "/recipe/${l}"]`, `["/${k}/${l}", "/recipe/${w}"]`])));

const D = {
  "cassava-leaves-uganda": "How to cook Ugandan cassava leaves (sombe) safely: pounded leaves boiled uncovered for an hour, drained, then simmered in groundnut sauce. Serves 6, vegan.",
  sfinz: "How to make sfinz, Libya's fried breakfast dough: a soft yeasted dough stretched thin by hand, fried until crisp, then served with honey or an egg. Serves 8.",
  mbesses: "How to make Algerian mbesses (mtekba): semolina rubbed with butter, pressed into diamonds, browned on a griddle and served with orange blossom honey. Serves 8.",
  "kaak-warka": "Tunisian kaak warka (kaak warqa): thin pastry rings filled with rose-scented almond paste, about 250 kcal for two. Ingredients, shaping and baking method.",
  zlabia: "How to make zlabia (zlabiya), the Algerian and Tunisian syrup fritter: a fermented saffron batter piped in spirals, fried crisp, then dipped in honey syrup.",
};
for (const [k, v] of Object.entries(D)) console.log(k, v.length);
const file = "src/lib/recipeSeoOverrides.mjs";
const raw = readFileSync(file, "utf8"), crlf = raw.includes("\r\n");
let t = raw.replace(/\r\n/g, "\n");
for (const [slug, desc] of Object.entries(D)) {
  const re = new RegExp(`(\\n  "?${slug}"?: \\{\\n    title: "[^"]*",\\n    description:\\n      )"[^"]*"`);
  if (!re.test(t)) throw new Error(`override ${slug}`);
  t = t.replace(re, (_, a) => `${a}${JSON.stringify(desc)}`);
}
const loser = /\n  "cachupa-rica-cape-verde": \{\n    title: "[^"]*",\n    description:\n      "[^"]*",\n  \},/;
if (!loser.test(t)) throw new Error("cachupa-rica override");
t = t.replace(loser, "");
writeFileSync(file, crlf ? t.replace(/\n/g, "\r\n") : t);
console.log("overrides done");
