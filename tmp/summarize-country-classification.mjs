import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync("tmp/country-redirect-classification.json", "utf8"));
const dish = data.classified.filter((r) => r.from.startsWith("/dish/"));
const recipe = data.classified.filter((r) => r.from.startsWith("/recipe/"));
function tally(rows) {
  const out = {};
  for (const row of rows) out[row.action] = (out[row.action] || 0) + 1;
  return out;
}
const publishSlugs = [...new Set(data.classified.filter((r) => r.action === "publish" || r.action === "unhide").map((r) => r.slug))];
const egypt = publishSlugs.filter((s) => s.endsWith("-egypt-mina"));
console.log(JSON.stringify({
  dish: tally(dish),
  recipe: tally(recipe),
  publishUnique: publishSlugs.length,
  publishEgyptMina: egypt.length,
  publishOther: publishSlugs.filter((s) => !s.endsWith("-egypt-mina")).length,
  unresolvedDish: dish.filter((r) => r.action === "unresolved"),
  gsc: data.classified.filter((r) => [
    "/dish/moul-south-sudan","/dish/chimodho-zimbabwe","/dish/chambo-ya-kuuka-malawi",
    "/dish/botswana-seswaa-botswana","/dish/palava-sauce-liberia-ghana",
    "/dish/matooke-groundnut-sauce-uganda","/dish/firfir-chechebsa-ethiopia-eritrea",
    "/dish/matoke-ugandan-banana-stew-uganda","/dish/luwombo-steamed-in-banana-leaves-uganda",
    "/dish/dholl-puri-with-cari-gros-pois-mauritius","/recipe/fruta-pão-assada-sao-tome-and-principe",
    "/recipe/fruta-pao-assada-sao-tome-and-principe","/dish/swazi-emasi-etinkhobe-soured-milk-with-pumpkin-eswatini",
    "/recipe/chimodho-zimbabwe","/recipe/isombe-rwanda-drc","/recipe/dumboy-liberia",
    "/recipe/okpeye-nigeria","/recipe/obushera-uganda","/recipe/palava-sauce-liberia-ghana",
  ].includes(r.from)),
}, null, 2));
