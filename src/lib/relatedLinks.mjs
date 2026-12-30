/**
 * Curated contextual links. The prerendered shells and the app both read this file,
 * so crawlers and visitors get the same links.
 */
import { canonicalizeInternalHref } from "./publicInternalHref.mjs";
import { countryDisplayName } from "./countryCanonical.mjs";
import { COLLECTION_LINKS } from "./collectionLinks.mjs";
import { nextInRotation } from "./seoTitle.mjs";

/** [blog slug, dish label, recipe slug, country slugs] */
const BLOG = [
  ["authentic-jollof-rice-recipe", "Jollof rice", "jollof-rice-nigeria", ["nigeria", "ghana"]],
  ["ethiopian-doro-wat-recipe", "Doro wat", "doro-wat-ethiopia", ["ethiopia"]],
  ["nigerian-egusi-soup-recipe", "Egusi soup", "egusi-soup-nigeria", ["nigeria"]],
  ["moroccan-tagine-recipe", "Moroccan tagine", "tagine", ["morocco"]],
  ["south-african-bobotie-recipe", "Bobotie", "bobotie", ["south-africa"]],
  ["senegalese-thieboudienne-recipe", "Thieboudienne", "thieboudienne", ["senegal"]],
  ["ghanaian-banku-tilapia-recipe", "Banku and tilapia", "banku-and-tilapia-ghana", ["ghana"]],
  ["kenyan-nyama-choma-recipe", "Nyama choma", "nyama-choma", ["kenya"]],
  ["egyptian-koshari-recipe", "Koshari", "koshari", ["egypt"]],
  ["congolese-moambe-chicken-recipe", "Moambe chicken", "moambe-chicken-drc", ["democratic-republic-of-the-congo", "republic-of-the-congo"]],
  ["nigerian-suya-recipe", "Suya", "suya", ["nigeria"]],
  ["tanzanian-pilau-recipe", "Pilau", "pilau", ["tanzania"]],
];

/** Lessons in course order: [slug, label, practice recipes, countries] */
const LESSONS = [
  ["mise-en-place-african-kitchen", "Mise en place for African stews", [["egusi-soup-nigeria", "Egusi soup recipe"], ["beef-stew-ugali-kenya", "Beef stew with ugali recipe"]], ["nigeria", "cameroon"]],
  ["know-your-heat-jiko-gas-electric", "Know your heat: jiko, charcoal and gas", [["nyama-choma", "Nyama choma recipe"], ["jollof-rice-nigeria", "Jollof rice recipe"]], ["kenya", "uganda"]],
  ["tempering-spices-and-pepper-bases", "Tempering spices and pepper bases", [["doro-wat-ethiopia", "Doro wat recipe"], ["pilau", "Tanzanian pilau recipe"]], ["tanzania", "somalia", "morocco"]],
  ["ugali-and-swallow-texture", "Getting ugali and swallow texture right", [["ugali-kenya", "Kenyan ugali recipe"], ["fufu-ghana", "Ghanaian fufu recipe"], ["nshima-zambia", "Nshima recipe"]], ["kenya", "zambia", "zimbabwe", "malawi", "democratic-republic-of-the-congo"]],
  ["safe-fermentation-basics", "Safe fermentation basics", [["injera", "Injera recipe"], ["banku-ghana", "Banku recipe"]], ["ethiopia", "eritrea", "ghana"]],
  ["diaspora-grocery-strategy", "Diaspora grocery strategy", [["misir-wat-ethiopia", "Misir wat recipe"], ["suya", "Suya recipe"]], []],
];

/** Countries whose dishes a collection features. */
const COLLECTION_COUNTRIES = {
  "ramadan-iftar": ["egypt", "senegal", "nigeria"],
  "eid-celebration": ["nigeria", "morocco"],
  "christmas-african-feast": ["ethiopia", "south-africa", "kenya"],
  "independence-day-cookout": ["ghana", "south-africa"],
  "back-to-school-meal-prep": ["kenya", "south-africa"],
  "cook-with-millet-fonio-sorghum": ["guinea", "mauritania", "lesotho", "botswana"],
  "recipes-from-the-sahel": ["mali", "niger", "chad", "burkina-faso", "mauritania"],
  "street-food-you-can-make-at-home": ["morocco", "tanzania", "namibia", "kenya"],
};

const BEST = {
  "/best/african-dishes": "50 best African dishes to cook",
  "/best/african-stews": "Best African stews and soups",
  "/best/african-chicken-dishes": "Best African chicken dishes",
  "/best/african-street-food": "Best African street food to cook at home",
  "/best/african-cuisines": "African cuisine ranking",
};
const BEST_COUNTRIES = {
  "/best/african-stews": ["senegal", "nigeria", "ethiopia", "cameroon"],
  "/best/african-chicken-dishes": ["senegal", "morocco", "egypt", "mozambique"],
  "/best/african-street-food": ["kenya", "nigeria", "south-africa"],
};

/** @type {Map<string, { href: string, label: string }[]>} */
const graph = new Map();
function link(from, href, label) {
  const a = canonicalizeInternalHref(from), b = canonicalizeInternalHref(href);
  if (a === b) return;
  const list = graph.get(a) || [];
  if (!list.some((l) => l.href === b)) list.push({ href: b, label });
  graph.set(a, list);
}
const countryLabel = (c) => `${countryDisplayName(c)} food guide`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

for (const [slug, dish, recipe, countries] of BLOG) {
  const post = `/blog/${slug}`, rec = `/recipe/${recipe}`, guide = `${cap(dish)} guide`;
  link(post, rec, `${cap(dish)} recipe`);
  link(rec, post, guide);
  for (const c of countries) {
    link(post, `/country/${c}`, countryLabel(c));
    link(`/country/${c}`, post, guide);
  }
}
for (const [slug, label, recipes, countries] of LESSONS) {
  const lesson = `/academy/${slug}`;
  for (const [recipe, name] of recipes) {
    link(lesson, `/recipe/${recipe}`, name);
    link(`/recipe/${recipe}`, lesson, `Lesson: ${label}`);
  }
  for (const c of countries) link(`/country/${c}`, lesson, `Lesson: ${label}`);
}
for (const [slug, countries] of Object.entries(COLLECTION_COUNTRIES)) {
  const col = COLLECTION_LINKS.find((c) => c.slug === slug);
  for (const c of countries) {
    link(`/country/${c}`, col.href, `${col.label} collection`);
    link(col.href, `/country/${c}`, countryLabel(c));
  }
}
for (const [href, countries] of Object.entries(BEST_COUNTRIES)) for (const c of countries) link(`/country/${c}`, href, BEST[href]);
for (const hub of ["/countries", "/recipe-index"]) for (const [href, label] of Object.entries(BEST)) link(hub, href, label);

link("/african-street-food", "/best/african-street-food", BEST["/best/african-street-food"]);
link("/african-street-food", "/collections/street-food-you-can-make-at-home", "Street food you can make at home");
link("/sahel-recipes", "/collections/recipes-from-the-sahel", "Recipes from the Sahel");
link("/african-staple-foods", "/collections/cook-with-millet-fonio-sorghum", "Cook with millet, fonio, and sorghum");
link("/african-staple-foods", "/academy/ugali-and-swallow-texture", `Lesson: ${LESSONS[3][1]}`);
link("/african-diaspora-recipes", "/academy/diaspora-grocery-strategy", `Lesson: ${LESSONS[5][1]}`);
link("/vegetarian-african-recipes", "/collections/dishes-with-no-chilli", "Dishes with no chilli");

export const RELATED_LINKS_HEADING = "Related reading";

/**
 * @param {string|null|undefined} path
 * @returns {{ href: string, label: string }[]}
 */
export function relatedLinks(path) {
  return path ? graph.get(canonicalizeInternalHref(path)) || [] : [];
}

/** Every curated link, for checks. */
export function allRelatedLinks() {
  return [...graph].flatMap(([from, list]) => list.map((l) => ({ from, ...l })));
}

/** Previous and next lesson in course order, wrapping round. */
export function lessonNeighbours(slug) {
  const i = LESSONS.findIndex(([s]) => s === slug);
  if (i < 0) return [];
  const at = (d, word) => { const [s, label] = LESSONS[(i + d + LESSONS.length) % LESSONS.length]; return { href: `/academy/${s}`, label: `${word}: ${label}` }; };
  return [at(-1, "Previous lesson"), at(1, "Next lesson")];
}

/** The same neighbouring posts on the shell and in the app. */
export function moreBlogPosts(posts, slug, count = 3) {
  const sorted = [...posts].sort((a, b) => String(a.title || a.slug).localeCompare(String(b.title || b.slug), "en"));
  return nextInRotation(sorted, sorted.findIndex((p) => p.slug === slug), count);
}
