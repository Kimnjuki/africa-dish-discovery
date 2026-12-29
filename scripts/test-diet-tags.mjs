import assert from "node:assert/strict";
import { dietLabelConflict, withoutWrongDietLabels } from "../src/lib/dietTagCheck.mjs";
import { buildRecipeKeywords } from "../src/lib/recipeSchemaKeywords.mjs";

const wrong = [
  ["vegetarian", "1 lb ground beef (or lamb)"],
  ["vegetarian", "crayfish"],
  ["vegetarian", "2.25 cups water or fish stock"],
  ["vegetarian", "Chicken stock"],
  ["vegetarian", "White Ants"],
  ["vegan", "3 tbsp niter kibbeh or vegetable oil"],
  ["vegan", "Fresh cow's milk"],
  ["vegan", "honey"],
  ["dairy-free", "smen or butter"],
  ["gluten-free", "20 sambusa wrappers"],
  ["gluten-free", "2 tbsp flour"],
  ["gluten-free", "corn flour and wheat flour"],
  ["nut-free", "groundnut paste"],
  ["halal", "1/2 cup white wine"],
];
const fine = [
  ["vegetarian", "Fresh cow's milk"],
  ["vegetarian", "oyster mushrooms"],
  ["vegetarian", "eggs"],
  ["vegan", "coconut milk"],
  ["vegan", "peanut butter"],
  ["vegan", "butter beans"],
  ["vegan", "garden eggs"],
  ["vegan", "kidney beans"],
  ["gluten-free", "Teff flour (injera flour)"],
  ["gluten-free", "Cassava flour (Manihot esculenta flour)"],
  ["gluten-free", "millet couscous"],
  ["gluten-free", "attiéké"],
  ["nut-free", "nutmeg"],
  ["nut-free", "grated coconut"],
  ["halal", "white wine vinegar"],
];
for (const [label, item] of wrong) assert.ok(dietLabelConflict(label, { ingredients: [item] }), `${item} should rule out ${label}`);
for (const [label, item] of fine) assert.equal(dietLabelConflict(label, { ingredients: [{ name: item }] }), null, `${item} should not rule out ${label}`);

const mafe = { name: "Mafe", tags: ["stew", "Vegan"], dietary_tags: ["vegetarian", "halal"], ingredients: [{ display: "beef, cubed" }] };
assert.deepEqual(withoutWrongDietLabels(mafe.tags, mafe), ["stew"]);
assert.doesNotMatch(buildRecipeKeywords(mafe), /vegan|vegetarian/);
assert.doesNotMatch(buildRecipeKeywords(mafe), /halal/, "unverified safety labels stay out");
assert.match(buildRecipeKeywords({ ...mafe, diet_claims_verified: true }), /halal/);
assert.ok(dietLabelConflict("vegetarian", { name: "Crab Sayadeya", ingredients: [] }), "the name counts too");
const says = (label, line) => dietLabelConflict(label, { name: "x", ingredients: [{ display: line }] });
assert.ok(says("gluten-free", "rougag flatbreads"));
assert.equal(says("gluten-free", "4 pieces Kisra (sorghum flatbread)"), null);
assert.equal(says("gluten-free", "1 roll kitchen twine"), null);
assert.equal(says("vegan", "400ml heavy coconut milk (second extract, or cream)"), null);
console.log("diet tag checks passed");
