# Rewriting thin recipes for LadhaQuest (African recipe site)

Each recipe in your batch has a method too short to cook from. Write a complete, original, cookable version of every one.
Workspace: C:\Users\Administrator\Downloads\africa-dish-discovery-main (Windows, PowerShell).

- Input: `tmp/thin-batches/NN.json`, one recipe per line (slug, name, country, category, servings, times in minutes, tags, allergens, ingredients, current steps, description).
- Output: `scripts/data/thin-recipes/NN-<short-name>.txt` (NN = your batch number). Create only this file. Do not edit any other file, touch the database, use git, or run anything with `--apply`.
- See `scripts/data/thin-recipes/01-copied.txt` for the format and the expected quality. Read it first.

## Format (strict)

    # recipe-slug                      (exactly as in the input, accents included)
    serves 4 | prep 15 | cook 40 | rest 60 | category Stew
    about: one-line description        (ONLY if the existing description is wrong for the dish)
    - 500 g yam, peeled and cubed
    - salt, to taste
    1. First step.
    2. Second step.
    note: safety note                  (only when there is a real hazard)

`rest` = soaking, marinating, rising, chilling (minutes; leave out if none). `category` only when the current one is wrong or a compound: use one of Main Course, Stew, Soup, Side, Bread, Porridge, Snack, Drink, Dessert, Breakfast, Salad, Sauce, Condiment, Appetizer.
No blank fields, no other line types.

## Ingredients
- One ingredient per line, each with a number, or "to taste" / "for serving" / "for garnish". Decimals only (0.5, never 1/2 or ½). No ranges.
- Metric: g, kg, ml, litres, tsp, tbsp. No cups. Give countable things a weight when size matters: `- 3 ripe plantains (about 750 g)`, `- 1 bunch spinach (about 250 g)`.
- `amount unit name, preparation`. Quantity first, name before the comma, preparation after it.
- For deep frying write exactly: `- 700 ml vegetable oil, for frying`.
- Keep every ingredient that genuinely belongs to the dish. If the list includes import filler that is wrong for the dish (for example "clean bottle" or fish in a sweet), leave it out.
- Keep amounts already given if they are sensible for the servings. Fix obviously wrong ones.
- Add only what the dish needs to work (water, oil, salt, onion, aromatics, or an essential the import lost). Do NOT introduce meat, fish, shellfish, peanuts, tree nuts, sesame, milk, eggs, wheat or alcohol that neither the existing recipe nor its description mentions. Never call a stock just "stock" or "stock cube": say vegetable, chicken, beef or fish, and if the recipe is tagged vegetarian or vegan it must be vegetable.

## Method
- 5 to 8 steps, roughly 90 to 170 words in total (drinks and very simple dishes may be 4 to 6 steps, at least 70 words). One stage per step.
- Every step is a full sentence ending in a full stop. Give heat level, minutes and a sign to look for ("until the oil rises to the top"). Every ingredient must be used in the method by name, and nothing may appear in the method that is not in the list (plain water to top up is fine).
- Times in the steps must agree with prep/cook/rest in the header.
- Be true to the dish and the country. Use what you know about how it is really made; if two versions exist, follow the description and ingredients given. If the input method is wrong for the dish, correct it. If the current name or description is ambiguous, follow the description. Do not make cultural, historical or health claims you are unsure of, and never say a recipe was tested or is someone's family recipe.
- Write in your own words. Do not copy from cookbooks or websites. No two recipes may share a sentence of more than 8 words, so similar dishes (several porridges, several greens stews) must be written separately and reflect real differences.
- Plain British English, short sentences, instruction first. No em dashes, no semicolons, no marketing words ("delicious", "elevate", "burst of flavour").

## Safety (check each one)
- Chicken and other poultry: cook until the juices run clear and there is no pink. Mince: no pink. Fish: until it flakes.
- Dried kidney beans: soak, then boil hard for 10 minutes before simmering. Cassava: peel, cook fully, throw away the soaking or boiling water. Cassava leaves: pound or chop finely and boil uncovered at least 30 to 60 minutes. Never raw.
- Raw taro or cocoyam and their leaves must be cooked fully. Bitter or wild plants: buy as food.
- Fermented drinks: scald equipment, never seal tightly, add `note: Contains alcohol.`
- Distilled spirits: never describe distilling. Write a serving recipe (short or long drink) using a sealed, commercially bottled spirit, with a note about methanol in home-distilled spirits. See batch 01.
- Raw meat, raw fish, raw milk, raw blood: use the cooked or pasteurised way if the dish allows it, otherwise add a clear note. Honey: note for babies under 12 months only in uncooked drinks or desserts.
- Hot oil: 170 to 180°C, pan no more than half full. Lye or potash: use food-grade.

## Leave out
Skip a slug (and list it in your final answer with the reason) only if it cannot honestly be a home recipe: a protected or endangered animal, whale or bushmeat with no legal substitute, a brand product, or a dish you cannot identify at all from name, description and ingredients. For generic bushmeat dishes, use the substitute (goat, beef, rabbit or venison) and say so in the ingredient line. Do not invent a dish.

## Check your work
Run: `node scripts/apply-thin-recipe-rewrites.mjs --file NN --offline --foods --kcal`
- Fix every `STOP`.
- Read each warning. Fix real problems ("dropped", "not used in steps", "adds something not vegan", time mismatches). Leave a warning only if it is a false alarm or a deliberate correction.
- "no value: ..." means nutrition cannot be calculated for that line. Reword it if the food has a plainer common name, otherwise leave it.
- Look at the calories per serving. An absurd figure usually means a wrong amount or serving count, so fix the recipe, not the number.
- Make sure every slug in your input is either written or listed as skipped.

Write in chunks if that helps (about 12 to 16 recipes at a time), but it must all end up in the one file.

## Final answer (short)
Number written, slugs skipped with reasons, and any recipe you are genuinely unsure is authentic (slug and a few words why). Nothing else.
