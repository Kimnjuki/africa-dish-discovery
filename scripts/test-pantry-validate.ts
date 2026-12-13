import { pantryInputIsValid, sanitizePantryName } from "../src/lib/pantry-validate.ts";
import { splitPantryInput } from "../src/utils/recipeMatching.ts";

const expect = (cond: boolean, msg: string) => {
  if (!cond) {
    console.error("FAIL", msg);
    process.exitCode = 1;
  } else {
    console.log("OK", msg);
  }
};

expect(!pantryInputIsValid("a rich"), "reject a rich");
expect(!pantryInputIsValid("tender marinated chicken"), "reject tender marinated chicken");
expect(!pantryInputIsValid("spiced tomato-butter cream sauce."), "reject trailing period sauce");
expect(!pantryInputIsValid("black"), "reject bare black");
expect(pantryInputIsValid("tomato"), "accept tomato");
expect(pantryInputIsValid("palm oil"), "accept palm oil");
expect(pantryInputIsValid("chicken"), "accept chicken");

const split = splitPantryInput(
  "a rich, tender marinated chicken, spiced tomato-butter cream sauce."
);
expect(split.length === 0, `prose split empty, got ${JSON.stringify(split)}`);

const list = splitPantryInput("tomatoes, garlic, onions, rice");
expect(
  list.map((x) => x.toLowerCase()).join("|") === "tomatoes|garlic|onions|rice",
  `list split ${JSON.stringify(list)}`
);

expect(sanitizePantryName("a rich") === null, "sanitize null for prose");
expect(sanitizePantryName("Onion") === "Onion", "sanitize keeps onion");

if (!process.exitCode) console.log("\nAll pantry validate tests passed");
