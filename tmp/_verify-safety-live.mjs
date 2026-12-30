const html = await (await fetch("https://www.ladhaquest.com/")).text();
const jsMatch = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
console.log("home js", jsMatch?.[0] || "(none)");

const pantry = await (await fetch("https://www.ladhaquest.com/recipe-index")).text();
const pantryJs = pantry.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
console.log("index js", pantryJs?.[0] || "(none)");

const jsUrl = `https://www.ladhaquest.com/${(jsMatch || pantryJs)?.[0]}`;
const js = await (await fetch(jsUrl)).text();
const markers = [
  "Allergen information is being verified",
  "content-rights review",
  "everything soup cookbook",
  "diet-claims",
  "isPubliclyListable",
];
for (const m of markers) {
  console.log(m, js.includes(m) ? "YES" : "no");
}

// Also check lazy chunks referenced
const chunks = [...js.matchAll(/assets\/(?:RecipeIndex|RecipeDetail|FeaturedRecipes)-[A-Za-z0-9_-]+\.js/g)].map(
  (x) => x[0]
);
console.log("chunks", [...new Set(chunks)]);
for (const c of [...new Set(chunks)]) {
  const body = await (await fetch(`https://www.ladhaquest.com/${c}`)).text();
  console.log(
    c,
    "allergen notice",
    body.includes("Allergen information is being verified"),
    "rights",
    body.includes("content-rights") || body.includes("isPubliclyListable") || body.includes("cookbook")
  );
}
