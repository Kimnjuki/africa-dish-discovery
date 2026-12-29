/**
 * Placeholder cooking steps (Dec 29 2026): 205 published recipes carried template text
 * ("set a clean pot, bowl, or pan ready", "building flavours slowly", …) instead of a method.
 *   - 8 with search traffic get an original, researched recipe
 *   - 7 same-dish duplicates are retired (draft + noindex) and 301 via recipeSlugAliases
 *   - 190 are set noindex but stay published, so their pages keep loading
 *   - "Chef verified" is removed from every one of them that carried it
 *
 * Worklist: output/placeholder-recipes-2026-12-29.csv
 *
 *   node scripts/apply-placeholder-recipe-fixes.mjs           # dry run
 *   node scripts/apply-placeholder-recipe-fixes.mjs --apply   # write + log before/after
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recipeAliasRedirectTarget } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");

for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) {
    process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase URL + secret key required");
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

async function rest(path, init = {}) {
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  if (!res.ok) throw new Error(`${init.method || "GET"} ${path.slice(0, 120)} → ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const write = (method, path, body) =>
  rest(path, { method, headers: { Prefer: "return=minimal" }, body: body === undefined ? undefined : JSON.stringify(body) });

/** Ingredient row; `base` is the plain name looked up in the ingredients table. */
function ing(name, display, quantity = null, unit = null, { note = null, group = null, optional = false, base = name } = {}) {
  return { base, row: { name, unit, group, display, optional, quantity, preparation_note: note } };
}

const COUNTRY_ID = {
  Algeria: "3556d454-2971-481d-8b21-823d3f6ae06c",
  Libya: "6082d0de-556e-4fca-bce9-46da93d240da",
};

/** Nutrition is estimated from the listed quantities with standard food-composition values. */
const REWRITES = {
  mbesses: {
    country: "Algeria",
    country_id: COUNTRY_ID.Algeria,
    tags: ["Algeria", "North Africa", "African", "Pastry"],
    summary:
      "Mbesses, also called mtekba, is an Algerian semolina cake: buttery semolina pressed flat, cut into diamonds, browned on a griddle and eaten with warm honey.",
    brief_description: "Algerian griddled semolina cake with warm orange blossom honey.",
    history:
      "Mbesses, also known as mtekba, is an Algerian semolina cake made for the afternoon coffee table. It needs neither eggs nor an oven: fat is rubbed into the semolina, just enough water is added to hold it together, and the slab is cooked on a griddle. It is a close relative of Moroccan harcha. Smen, or a mix of butter and oil, can take the place of the butter.",
    servings: 8,
    prep_time_minutes: 15,
    passive_time_minutes: 20,
    cook_time_minutes: 20,
    calories: 394, protein: 8, carbs: 61, fats: 13,
    allergen_tags: ["dairy", "gluten"],
    dietary_tags: ["vegetarian"],
    difficulty: "Easy",
    ingredients: [
      ing("medium semolina", "500 g medium semolina", 500, "g"),
      ing("butter", "125 g butter, melted (or smen)", 125, "g", { note: "melted" }),
      ing("salt", "1/2 tsp salt", 0.5, "tsp"),
      ing("warm water", "150 ml warm water, plus a little more if needed", 150, "ml"),
      ing("honey", "150 g honey, to serve", 150, "g"),
      ing("orange blossom water", "1 tbsp orange blossom water", 1, "tbsp"),
    ],
    steps: [
      "Mix the semolina and salt in a wide bowl. Pour in the melted butter and rub it through with your fingertips until every grain looks coated and sandy, about 3 minutes.",
      "Leave the mixture to rest for 20 minutes so the semolina absorbs the butter.",
      "Sprinkle over the warm water a little at a time, gathering the mixture gently with your hands. Stop when it holds together if you squeeze it. Do not knead, or the cake will turn tough.",
      "Tip onto a board and press into an even slab about 1 cm thick. Smooth the edges, then cut into diamonds or squares.",
      "Warm a heavy griddle or frying pan over medium-low heat. Cook the pieces in batches, without crowding, for 4–5 minutes until the underside is deep golden.",
      "Turn each piece carefully with a spatula and cook the other side for 4–5 minutes. Lower the heat if the outside browns before the middle feels firm.",
      "Warm the honey with the orange blossom water over low heat for 1 minute. Pour it over the hot mbesses and serve with coffee or mint tea.",
    ],
    history_sources: [{ url: "https://en.wikipedia.org/wiki/Mbesses", title: "Mbesses", publisher: "Wikipedia" }],
  },

  sfinz: {
    country: "Libya",
    country_id: COUNTRY_ID.Libya,
    tags: ["Libya", "North Africa", "African", "Breakfast"],
    summary:
      "Sfinz is Libya's fried breakfast dough: a very soft yeasted dough, stretched thin by hand and fried until crisp at the edges, with honey, date syrup or an egg.",
    brief_description: "Libyan hand-stretched fried dough for breakfast.",
    history:
      "Sfinz is a Libyan fried dough eaten hot at breakfast. It belongs to the same family as Moroccan sfenj, but it is usually stretched into a wide, thin round rather than shaped as a ring. It is served sweet with honey or date syrup, or savoury with an egg cracked onto the dough while it fries.",
    servings: 8,
    prep_time_minutes: 20,
    passive_time_minutes: 90,
    cook_time_minutes: 25,
    calories: 327, protein: 6.5, carbs: 56, fats: 8,
    allergen_tags: ["gluten"],
    dietary_tags: ["vegetarian", "dairy-free"],
    difficulty: "Medium",
    ingredients: [
      ing("flour", "500 g plain flour", 500, "g"),
      ing("yeast", "7 g instant yeast (1 sachet)", 7, "g"),
      ing("sugar", "1 tsp sugar", 1, "tsp"),
      ing("salt", "1 tsp salt", 1, "tsp"),
      ing("warm water", "375 ml warm water", 375, "ml"),
      ing("vegetable oil", "Vegetable oil, for deep frying and for your hands"),
      ing("honey", "4 tbsp honey or date syrup, to serve", 4, "tbsp"),
      ing("eggs", "Eggs, 1 per sfinz, for the savoury version", null, null, { optional: true, base: "egg" }),
    ],
    steps: [
      "Stir the flour, yeast, sugar and salt together in a large bowl. Add the warm water and mix to a wet, sticky dough.",
      "Beat the dough in the bowl with your hand or a stand mixer for 5 minutes, until it is smooth and stretches without tearing. It should stay much softer than bread dough.",
      "Cover and leave in a warm place until doubled and full of bubbles, about 90 minutes.",
      "Heat 5 cm of oil in a deep, wide pan to 175–180°C (350°F). Never fill the pan more than halfway.",
      "Oil your hands well. Pull off a piece of dough the size of a small orange and stretch it into a thin round about 15 cm across, thinner in the middle than at the rim.",
      "Lower it into the oil away from you. Fry for 1–2 minutes until golden underneath, spooning hot oil over the top, then turn and fry for 1 minute more.",
      "For the savoury version, crack an egg onto the middle as soon as the dough goes into the oil, then spoon hot oil over it. Turn and cook until the white and yolk are both set.",
      "Drain on a rack or paper towels and repeat with the rest of the dough. Eat hot with honey or date syrup, or with salt and harissa if you added an egg.",
    ],
    history_sources: [],
  },

  "kaak-warka": {
    tags: ["Tunisia", "North Africa", "African", "Pastry"],
    summary:
      "Kaak warka is a Tunisian ring biscuit from Zaghouan: a rope of rose-scented almond paste rolled in very thin butter dough and baked pale for weddings and Eid.",
    brief_description: "Tunisian ring biscuits filled with rose-scented almond paste.",
    history:
      "Kaak warka is associated with Zaghouan, a Tunisian town known for its rose waters, and is served at weddings and Eid. Kaak means a ring-shaped biscuit and warka means leaf. The name describes how thinly the dough is rolled around the almond filling: it is a simple butter dough, not the warqa sheets used for brik.",
    servings: 20,
    prep_time_minutes: 75,
    passive_time_minutes: 30,
    cook_time_minutes: 20,
    calories: 252, protein: 5, carbs: 28, fats: 14,
    allergen_tags: ["dairy", "gluten", "nuts"],
    dietary_tags: ["vegetarian"],
    difficulty: "Hard",
    ingredients: [
      ing("flour", "400 g plain flour", 400, "g", { group: "Dough" }),
      ing("butter", "150 g butter, melted and cooled", 150, "g", { note: "melted and cooled", group: "Dough" }),
      ing("salt", "Pinch of salt", null, null, { group: "Dough" }),
      ing("water", "100–130 ml cool water", 100, "ml", { group: "Dough" }),
      ing("ground almonds", "300 g blanched almonds, finely ground", 300, "g", { note: "finely ground", group: "Filling" }),
      ing("icing sugar", "200 g icing sugar", 200, "g", { group: "Filling", base: "powdered sugar" }),
      ing("rose water", "4 tbsp rose water or geranium water", 4, "tbsp", { group: "Filling" }),
    ],
    steps: [
      "Mix the flour and salt, then work in the melted butter. Add the water a little at a time until you have a smooth, supple dough. Wrap and rest for 30 minutes.",
      "Mix the ground almonds and icing sugar. Add the rose water one spoonful at a time and knead to a firm paste that rolls without cracking or sticking.",
      "Roll the almond paste into about 40 ropes, each 1 cm thick and 15 cm long. Keep them covered.",
      "Heat the oven to 160°C (325°F) and line two baking trays.",
      "Roll out a quarter of the dough as thinly as you can, about 1 mm. It should be almost see-through. Keep the rest wrapped.",
      "Lay a rope of almond paste along the edge, roll the dough around it once with a small overlap, and trim. Roll gently under your palms to seal the seam and leave a little empty dough at each end.",
      "Bend each rope into a ring, tuck one end over the other and press to seal. Prick each ring two or three times with a fine needle so steam can escape.",
      "Bake for 15–20 minutes. The rings should be dry and set but still pale, with no browning.",
      "Cool completely on the tray, because they firm up as they cool. Store in an airtight tin for up to 2 weeks.",
    ],
    history_sources: [],
  },

  mbakbka: {
    tags: ["Libya", "North Africa", "African", "Main"],
    summary:
      "Mbakbka is Libya's one-pot pasta: lamb and chickpeas simmered in a spiced tomato broth, with the pasta cooked straight in the sauce and served slightly soupy.",
    brief_description: "Libyan one-pot pasta with lamb, chickpeas and spiced tomato broth.",
    history:
      "Mbakbka, also written mbakbaka, is an everyday Libyan one-pot meal. Pasta became common in Libya during the Italian colonial period, but this method is Libyan: the pasta goes into the spiced meat broth uncooked, so its starch thickens the sauce. Bzaar, the Libyan spice mix built on turmeric, coriander and caraway, gives it its flavour.",
    servings: 6,
    prep_time_minutes: 20,
    passive_time_minutes: null,
    cook_time_minutes: 80,
    calories: 734, protein: 32, carbs: 80, fats: 30,
    allergen_tags: ["gluten"],
    dietary_tags: ["dairy-free", "nut-free", "halal"],
    difficulty: "Medium",
    ingredients: [
      ing("lamb", "800 g lamb shoulder on the bone, cut into chunks", 800, "g", { note: "cut into chunks" }),
      ing("vegetable oil", "4 tbsp vegetable or olive oil", 4, "tbsp"),
      ing("onions", "2 onions, finely chopped", 2, "piece", { note: "finely chopped", base: "onion" }),
      ing("garlic", "4 garlic cloves, crushed", 4, "clove", { note: "crushed" }),
      ing("tomato paste", "4 tbsp tomato paste", 4, "tbsp"),
      ing("turmeric", "1 tsp ground turmeric", 1, "tsp"),
      ing("ground coriander", "1 tsp ground coriander", 1, "tsp"),
      ing("caraway", "1/2 tsp ground caraway", 0.5, "tsp"),
      ing("chilli powder", "1 tsp chilli powder or hot paprika", 1, "tsp", { base: "chili powder" }),
      ing("salt", "2 tsp salt", 2, "tsp"),
      ing("water", "1.5 litres hot water", 1500, "ml"),
      ing("chickpeas", "240 g cooked chickpeas (1 can, drained)", 240, "g", { note: "drained" }),
      ing("green chillies", "2 whole green chillies", 2, "piece", { base: "green chilies" }),
      ing("pasta", "500 g short pasta, such as elbows or small shells", 500, "g"),
      ing("lemon", "1 lemon, cut into wedges, to serve", 1, "piece", { note: "cut into wedges" }),
    ],
    steps: [
      "Heat the oil in a large heavy pot over medium-high heat. Brown the lamb with half the salt for 8–10 minutes, turning until coloured on all sides.",
      "Add the onions and cook for 6–8 minutes until soft and golden. Stir in the garlic for 1 minute.",
      "Add the tomato paste, turmeric, coriander, caraway and chilli powder. Fry for 3 minutes, stirring, until the paste darkens and the oil separates.",
      "Pour in the hot water, add the rest of the salt and bring to a boil. Cover and simmer over low heat for 45–50 minutes, until the lamb is tender.",
      "Stir in the chickpeas and whole green chillies, then taste the broth. It should be well seasoned, because the pasta will absorb it.",
      "Bring back to a steady boil and add the dry pasta. Cook uncovered for 10–14 minutes, stirring often so it does not stick, until just tender. Add a splash of hot water if the pot looks dry.",
      "Take off the heat while the sauce is still loose, because it thickens quickly. Rest for 3 minutes and serve with lemon wedges and harissa.",
    ],
    history_sources: [],
  },

  mofletta: {
    tags: ["Morocco", "North Africa", "African", "Breakfast"],
    summary:
      "Mofletta is a paper-thin Moroccan Jewish pancake for Mimouna, the night Passover ends. The rounds cook in one growing stack and are eaten with butter and honey.",
    brief_description: "Paper-thin Moroccan Jewish pancakes for Mimouna.",
    history:
      "Mofletta, or mufleta, is the best-known food of Mimouna, the celebration Moroccan Jews hold on the night Passover ends. After a week without leavened food, a simple flour dough is among the first things made. Families open their homes and serve the pancakes hot with butter and honey. Moroccan Jewish communities carried the tradition to Israel, France and Canada.",
    servings: 10,
    prep_time_minutes: 35,
    passive_time_minutes: 30,
    cook_time_minutes: 30,
    calories: 343, protein: 5, carbs: 49, fats: 14,
    allergen_tags: ["dairy", "gluten"],
    dietary_tags: ["vegetarian"],
    difficulty: "Medium",
    ingredients: [
      ing("flour", "500 g plain flour", 500, "g"),
      ing("sugar", "1 tbsp sugar", 1, "tbsp"),
      ing("salt", "1 tsp salt", 1, "tsp"),
      ing("warm water", "about 330 ml warm water", 330, "ml"),
      ing("vegetable oil", "4 tbsp vegetable oil, for shaping", 4, "tbsp"),
      ing("butter", "100 g soft butter, to serve", 100, "g"),
      ing("honey", "120 g honey, to serve", 120, "g"),
    ],
    steps: [
      "Mix the flour, sugar and salt in a large bowl. Add most of the warm water and bring together, adding the rest as needed for a soft, slightly tacky dough.",
      "Knead for 5–7 minutes until smooth and elastic.",
      "Oil a tray and your hands. Divide the dough into 20 balls, coat each one in oil, cover, and rest for 30 minutes. Resting is what lets the dough stretch without tearing.",
      "On an oiled surface, press and stretch one ball with your fingertips into a very thin round about 20 cm across. Small holes do not matter.",
      "Heat a dry frying pan over medium heat. Cook the first round for about 1 minute until it has golden spots, then turn it over.",
      "Lay a second raw round on top of the cooked side. After 30–60 seconds, flip the whole stack so the raw round meets the pan.",
      "Keep adding a raw round on top and flipping the stack until all the dough is used. The stack keeps the inner pancakes soft and warm.",
      "Wrap the stack in a clean towel. Peel off the pancakes one at a time, spread with butter and honey, roll up and eat warm.",
    ],
    history_sources: [{ url: "https://en.wikipedia.org/wiki/Mofletta", title: "Mofletta", publisher: "Wikipedia" }],
  },

  zlabia: {
    country: "Algeria",
    country_id: COUNTRY_ID.Algeria,
    tags: ["Algeria", "North Africa", "African", "Pastry"],
    summary:
      "Zlabia is a syrup-soaked fritter loved in Algeria and Tunisia during Ramadan: fermented saffron batter piped in spirals, fried crisp and dipped in honey syrup.",
    brief_description: "Spiral fritters fried crisp and dipped in honey syrup.",
    history:
      "Zlabia, also written zlabiya, is a spiral fritter soaked in syrup. In North Africa it is most closely associated with Algeria and Tunisia, where it is a favourite Ramadan sweet, and it is made in parts of Morocco too. It belongs to a wide family of syrup fritters that includes the jalebi of South Asia. The long rest lets the batter ferment, which gives the fritter its light, hollow crunch.",
    servings: 10,
    prep_time_minutes: 25,
    passive_time_minutes: 150,
    cook_time_minutes: 35,
    calories: 356, protein: 3, carbs: 65, fats: 9,
    allergen_tags: ["gluten"],
    dietary_tags: ["vegetarian", "dairy-free", "nut-free"],
    difficulty: "Medium",
    ingredients: [
      ing("flour", "300 g plain flour", 300, "g", { group: "Batter" }),
      ing("cornflour", "100 g cornflour (cornstarch)", 100, "g", { group: "Batter", base: "cornstarch" }),
      ing("yeast", "5 g instant yeast", 5, "g", { group: "Batter" }),
      ing("salt", "1/2 tsp salt", 0.5, "tsp", { group: "Batter" }),
      ing("saffron", "Pinch of saffron, or 1/4 tsp turmeric", null, null, { group: "Batter" }),
      ing("warm water", "about 450 ml warm water", 450, "ml", { group: "Batter" }),
      ing("sugar", "500 g sugar", 500, "g", { group: "Syrup" }),
      ing("water", "300 ml water", 300, "ml", { group: "Syrup" }),
      ing("honey", "3 tbsp honey", 3, "tbsp", { group: "Syrup" }),
      ing("lemon juice", "1 tbsp lemon juice", 1, "tbsp", { group: "Syrup" }),
      ing("orange blossom water", "1 tbsp orange blossom water", 1, "tbsp", { group: "Syrup" }),
      ing("vegetable oil", "Vegetable oil, for deep frying"),
    ],
    steps: [
      "Soak the saffron in 2 tablespoons of the warm water for 10 minutes.",
      "Whisk the flour, cornflour, yeast and salt. Add the saffron water and most of the remaining warm water, then whisk for 3 minutes to a smooth batter that falls from the whisk in a ribbon, like thick cream.",
      "Cover and leave in a warm place for 2–3 hours, until bubbly and lightly sour.",
      "Meanwhile, boil the sugar, 300 ml water and lemon juice for 8–10 minutes until slightly syrupy. Take off the heat, stir in the honey and orange blossom water, and leave until just warm.",
      "Stir the batter to knock out large bubbles, then pour it into a squeeze bottle or a piping bag with a 5 mm opening.",
      "Heat 4 cm of oil in a wide pan to 170–175°C (340°F). Never fill the pan more than halfway.",
      "Pipe the batter into the oil in a spiral about 10 cm wide, working from the outside in. Fry for about 90 seconds on each side until crisp and golden.",
      "Lift out, drain for a few seconds, and put straight into the warm syrup for 1 minute, turning once. The fritter must be hot and the syrup only warm, or it will go soft.",
      "Drain on a rack and repeat. Zlabia is crispest on the day it is made.",
    ],
    history_sources: [],
  },

  "black-tahina": {
    tags: ["Setting the Table", "Egypt", "Egyptian"],
    summary:
      "Black tahina is a dark version of Egypt's tahina sauce: toasted black sesame ground to a paste, then whisked with lemon, garlic, cumin and ice water.",
    brief_description: "Dark, nutty tahina sauce made with toasted black sesame.",
    history:
      "Tahina, sesame paste loosened with lemon, garlic and water, is on almost every Egyptian table beside ful, taameya, fish and grilled meat. This is a modern variation that swaps the usual pale sesame for black seeds. They are normally sold with their hulls on, so the sauce is darker, nuttier and slightly more bitter. Arabic: طحينة سوداء.",
    servings: 6,
    prep_time_minutes: 15,
    passive_time_minutes: null,
    cook_time_minutes: 5,
    calories: 138, protein: 3, carbs: 5, fats: 13,
    allergen_tags: ["sesame"],
    dietary_tags: ["vegan", "vegetarian", "dairy-free", "gluten-free", "nut-free"],
    difficulty: "Easy",
    ingredients: [
      ing("black sesame seeds", "100 g black sesame seeds", 100, "g", { base: "sesame seeds" }),
      ing("neutral oil", "2 tbsp neutral oil", 2, "tbsp"),
      ing("lemon juice", "3 tbsp lemon juice", 3, "tbsp"),
      ing("garlic", "1 small garlic clove, crushed", 1, "clove", { note: "crushed" }),
      ing("cumin", "1/4 tsp ground cumin", 0.25, "tsp"),
      ing("salt", "1/2 tsp salt", 0.5, "tsp"),
      ing("ice water", "80–100 ml ice water", 80, "ml"),
    ],
    steps: [
      "Toast the sesame seeds in a dry pan over medium-low heat for 3–5 minutes, stirring all the time. Black seeds do not show colour, so go by smell: stop when they are fragrant and start to pop. Tip onto a plate to cool.",
      "Grind the cooled seeds in a small food processor or spice grinder to a fine powder, scraping down the sides.",
      "Add the oil and keep grinding for 3–5 minutes until you have a loose, glossy paste.",
      "Scrape the paste into a bowl and stir in the lemon juice, garlic, cumin and salt. It will seize and look stiff, which is normal.",
      "Whisk in the ice water a tablespoon at a time until the sauce loosens and turns smooth and pourable.",
      "Rest for 5 minutes, then taste and adjust the lemon and salt. Serve with grilled meat, fish or bread. It keeps for 4 days covered in the fridge; whisk in a little water if it thickens.",
    ],
    history_sources: [],
  },

  "cassava-leaves-uganda": {
    tags: ["Uganda", "East Africa", "African"],
    summary:
      "Cassava leaves, or sombe, are a western Ugandan dish of pounded leaves boiled uncovered for an hour, drained, then simmered with groundnut paste and tomato.",
    brief_description: "Pounded cassava leaves simmered in groundnut sauce.",
    history:
      "Cassava leaves are known as sombe among the Bakonzo of western Uganda. The dish is shared with neighbours in eastern DR Congo, Rwanda and Burundi, where it is called sombe or isombe. The leaves are always pounded and boiled for a long time. This is partly for tenderness, but mainly because raw cassava leaves contain compounds that release cyanide.",
    servings: 6,
    prep_time_minutes: 30,
    passive_time_minutes: null,
    cook_time_minutes: 105,
    calories: 280, protein: 12, carbs: 24, fats: 18,
    allergen_tags: ["peanut"],
    dietary_tags: ["vegan", "vegetarian", "dairy-free", "gluten-free", "halal"],
    difficulty: "Medium",
    cuisine_type: "Ugandan",
    verification_status: null,
    safety_notes:
      "Never eat cassava leaves raw or undercooked. They contain compounds that release cyanide. Pound the leaves, boil them uncovered in plenty of water for at least 60 minutes, and throw that water away. Do not eat the dish if it tastes bitter. Contains peanuts.",
    ingredients: [
      ing("cassava leaves", "500 g pounded cassava leaves, frozen or fresh (from about 1 kg young leaves on the stalk)", 500, "g", { note: "pounded", base: "cassava leaf" }),
      ing("water", "2.5 litres water, for boiling", 2500, "ml"),
      ing("vegetable oil", "2 tbsp vegetable oil", 2, "tbsp"),
      ing("onion", "1 large onion, chopped", 1, "piece", { note: "chopped" }),
      ing("tomatoes", "2 large tomatoes, chopped", 2, "piece", { note: "chopped", base: "tomato" }),
      ing("groundnut paste", "150 g unsweetened groundnut paste (peanut butter)", 150, "g", { base: "peanut paste" }),
      ing("hot water", "500 ml hot water, for the sauce", 500, "ml", { base: "warm water" }),
      ing("salt", "1 tsp salt", 1, "tsp"),
    ],
    steps: [
      "If using fresh leaves, choose young, tender ones and strip off the stalks. Wash well and pound in a mortar for about 15 minutes, or blend with a little water, until finely broken down. Thaw frozen leaves.",
      "Bring 2.5 litres of water to a boil in a large pot. Add the leaves and boil uncovered for at least 60 minutes. Leave the lid off so the cyanide compounds can escape, and top up with boiling water if the leaves start to show.",
      "Drain the leaves and throw the cooking water away.",
      "Heat the oil in a clean pot over medium heat. Cook the onion for 5 minutes until soft, then add the tomatoes and cook for 5 minutes until they break down.",
      "Whisk the groundnut paste with the hot water until smooth. Pour it into the pot, then add the drained leaves and salt.",
      "Simmer over low heat for 30–35 minutes, stirring often so the groundnut does not catch, until thick and creamy and the leaves are completely soft.",
      "Taste and adjust the salt. If the leaves taste bitter, do not eat them. Serve hot with kalo, posho, matooke or rice.",
    ],
    history_sources: [{ url: "https://en.wikipedia.org/wiki/Sombe", title: "Sombe", publisher: "Wikipedia" }],
  },
};

const parseCsvLine = (line) =>
  [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"'));
const csv = readFileSync(resolve(root, "output/placeholder-recipes-2026-12-29.csv"), "utf8").trim().split(/\r?\n/);
const head = parseCsvLine(csv[0]);
const list = csv.slice(1).map((line) => {
  const cells = parseCsvLine(line);
  const cell = (name) => cells[head.indexOf(name)];
  return { action: cell("Suggested action"), slug: cell("URL").split("/recipe/")[1], badge: cell("Marked chef verified") === "yes" };
});
const slugsFor = (action) => list.filter((r) => r.action === action).map((r) => r.slug);
const hide = slugsFor("hide");
const redirect = slugsFor("redirect");
const badges = list.filter((r) => r.badge).map((r) => r.slug);

// The approved scope. Refuse to run if the worklist has drifted from it.
const expected = { rewrite: 8, redirect: 7, hide: 190, badges: 72 };
const actual = { rewrite: slugsFor("rewrite").length, redirect: redirect.length, hide: hide.length, badges: badges.length };
if (JSON.stringify(expected) !== JSON.stringify(actual)) throw new Error(`worklist drifted: ${JSON.stringify(actual)}`);
if (slugsFor("rewrite").sort().join() !== Object.keys(REWRITES).sort().join()) throw new Error("rewrite list mismatch");
const winners = redirect.map((slug) => recipeAliasRedirectTarget(slug));
if (winners.some((w) => !w)) throw new Error("Every retired slug needs an alias pair in recipeSlugAliases.mjs");

const all = [...new Set([...list.map((r) => r.slug), ...winners])];
const rows = new Map();
for (let i = 0; i < all.length; i += 80) {
  const chunk = all.slice(i, i + 80).map(encodeURIComponent).join(",");
  for (const r of await rest(`recipes?select=*&slug=in.(${chunk})`)) rows.set(r.slug, r);
}
for (const slug of all) if (!rows.has(slug)) throw new Error(`missing recipe ${slug}`);
for (const w of winners) {
  const r = rows.get(w);
  if (r.status !== "published" || r.noindex) throw new Error(`winner ${w} is not live`);
}

const pending = new Map();
const queue = (slug, body) => pending.set(slug, { ...(pending.get(slug) || {}), ...body });
for (const slug of hide) queue(slug, { noindex: true });
for (const slug of redirect) queue(slug, { status: "draft", noindex: true });
for (const slug of badges) queue(slug, { is_verified_authentic: false });

const structured = [];
for (const [slug, def] of Object.entries(REWRITES)) {
  const { ingredients, steps, ...fields } = def;
  const recipe = rows.get(slug);
  queue(slug, {
    ...fields,
    ingredients: ingredients.map((i) => i.row),
    steps: steps.map((instruction, i) => ({ step: i + 1, instruction })),
    content_rights_status: "original",
    rights_notes: "Written for LadhaQuest on 2026-12-29 from general research on the dish; no source text reused.",
    updated_at: new Date().toISOString(),
  });
  // The recipe page renders recipe_steps, and search reads recipe_ingredients, ahead of the JSON columns.
  const names = [...new Set(ingredients.map((i) => i.base))];
  const found = new Map();
  for (const name of names) {
    const hit = await rest(`ingredients?select=id,name&name=ilike.${encodeURIComponent(name)}&order=name&limit=1`);
    if (hit[0]) found.set(name, hit[0].id);
  }
  const used = new Set();
  structured.push({
    slug,
    recipeId: recipe.id,
    before: {
      recipe_steps: await rest(`recipe_steps?select=*&recipe_id=eq.${recipe.id}&order=step_number`),
      recipe_ingredients: await rest(`recipe_ingredients?select=*&recipe_id=eq.${recipe.id}&order=sort_order`),
    },
    steps: steps.map((instruction, i) => ({ recipe_id: recipe.id, step_number: i + 1, instruction })),
    ingredients: ingredients.flatMap(({ base, row }, i) => {
      const id = found.get(base);
      if (!id || used.has(id)) return [];
      used.add(id);
      return [{
        recipe_id: recipe.id, ingredient_id: id, quantity: row.quantity == null ? null : String(row.quantity), unit: row.unit,
        display_text: row.display, raw_text: row.display, preparation_note: row.preparation_note, group_label: row.group,
        is_optional: row.optional, sort_order: i, source: "ladhaquest-rewrite-2026-12-29",
      }];
    }),
    unmatched: names.filter((n) => !found.has(n)),
  });
}

const changes = [...pending].map(([slug, after]) => ({
  slug,
  before: Object.fromEntries(Object.keys(after).map((k) => [k, rows.get(slug)[k]])),
  after,
}));
const count = (test) => changes.filter((c) => test(c.after)).length;
console.log(JSON.stringify({
  mode: apply ? "APPLY" : "dry run",
  recipes: changes.length,
  rewritten: count((a) => a.steps),
  retired: count((a) => a.status === "draft"),
  hiddenButPublished: count((a) => a.noindex && !a.status),
  badgesRemoved: count((a) => a.is_verified_authentic === false),
}, null, 1));
for (const s of structured) {
  const def = REWRITES[s.slug];
  console.log(`${s.slug}: summary ${def.summary.length} chars, ${def.ingredients.length} ingredients (${s.ingredients.length} linked${s.unmatched.length ? `, no match: ${s.unmatched.join(", ")}` : ""}), ${s.steps.length} steps`);
}

if (apply) {
  // Log first: the originals must be on disk before anything is overwritten.
  const out = resolve(root, "output", "placeholder-recipe-fixes-2026-12-29.json");
  mkdirSync(dirname(out), { recursive: true });
  if (existsSync(out)) {
    // Re-run after a partial write: keep the originals captured the first time.
    const first = JSON.parse(readFileSync(out, "utf8"));
    for (const [now, then] of [[changes, first.changes], [structured, first.structured]]) {
      for (const row of now) row.before = then.find((r) => r.slug === row.slug)?.before ?? row.before;
    }
  }
  writeFileSync(out, `${JSON.stringify({ writtenAt: new Date().toISOString(), changes, structured }, null, 2)}\n`);
  console.log(`Logged originals → ${out}`);
  for (const s of structured) {
    await write("DELETE", `recipe_steps?recipe_id=eq.${s.recipeId}`);
    await write("POST", "recipe_steps", s.steps);
    await write("DELETE", `recipe_ingredients?recipe_id=eq.${s.recipeId}`);
    await write("POST", "recipe_ingredients", s.ingredients);
  }
  // After recipe_steps: its trigger rebuilds recipes.steps, so the JSON column is written last.
  for (const { slug, after } of changes) await write("PATCH", `recipes?slug=eq.${encodeURIComponent(slug)}`, after);
  console.log(`Wrote ${changes.length} recipes`);
}
