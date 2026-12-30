import { readFileSync } from "node:fs";

for (const slug of ["delelele-botswana", "alexandrian-liver", "lahoh-djiboutien-djibouti"]) {
  const html = readFileSync(`public/recipe/${slug}/index.html`, "utf8");
  const m = html.match(/id="recipe-schema-[^"]+">(\{.*?\})<\/script>/);
  const data = JSON.parse(m[1]);
  console.log(
    JSON.stringify(
      {
        slug,
        image: data.image,
        stepImage: data.recipeInstructions[0].image,
      },
      null,
      2
    )
  );
}
