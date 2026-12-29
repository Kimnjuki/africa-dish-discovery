/**
 * Estimated nutrition per serving from an ingredient list with amounts.
 * Values are kcal, protein, carbs, fat per 100 g of the food as bought (standard food tables, rounded).
 * Returns null, never a guess, when an ingredient that matters has no amount or no known value.
 */
const F = (kcal, protein, carbs, fat, piece = 0, edible = 1) => ({ v: [kcal, protein, carbs, fat], piece, edible });

// First match wins, so specific names come before general ones. piece = grams for "1 onion".
const FOODS = [
  [/orange blossom|rose water|baking (powder|soda)|bicarbonate|saffron|\bsalt\b|yeast|vinegar|bay lea|\bice\b|casings|green tea|spearmint|\bmint\b|verbena|\bsage\b|wormwood|\bwater\b/, F(0, 0, 0, 0)],
  [/cinnamon|cumin|paprika|cayenne|turmeric|black pepper|white pepper|anise|coriander seeds?|\bcoriander$|cardamom|ras el hanout|fennel seeds|ground ginger|chil(l)?i powder|berbere/, F(330, 13, 55, 13, 3)],
  [/cilantro|parsley|fresh coriander/, F(30, 3, 5, 0.6, 10)],
  [/peanut (paste|butter)|groundnut paste/, F(590, 25, 20, 50)],
  [/coconut milk/, F(197, 2, 3, 21)],
  [/argan oil|(olive|vegetable|palm|cooking|neutral|sunflower|groundnut) oil|\boil\b/, F(890, 0, 0, 99)],
  [/mayonnaise/, F(690, 1, 2, 75)],
  [/smen|ghee/, F(870, 0, 0, 98)],
  [/\bbutter\b/, F(717, 1, 0, 81)],
  [/lamb fat|beef fat/, F(780, 5, 0, 85)],
  [/almonds?/, F(580, 21, 20, 50)],
  [/groundnuts?|peanuts?/, F(585, 25, 20, 49)],
  [/sesame/, F(573, 18, 23, 50)],
  [/pumpkin seeds/, F(560, 30, 11, 49)],
  [/raisins/, F(300, 3, 79, 0.5)],
  [/prunes/, F(240, 2, 64, 0.4)],
  [/date paste/, F(282, 2.5, 75, 0.4)],
  [/\bdates?\b/, F(282, 2.5, 75, 0.4, 10)],
  [/honey/, F(304, 0.3, 82, 0)],
  [/sugar/, F(390, 0, 100, 0)],
  [/cassava flour/, F(340, 1.5, 83, 0.5)],
  [/maize flour/, F(360, 8, 76, 3.5)],
  [/couscous/, F(376, 13, 77, 0.6)],
  [/semolina/, F(360, 12.5, 73, 1)],
  [/vermicelli/, F(371, 13, 75, 1.5)],
  [/warqa/, F(290, 8, 58, 2, 20)],
  [/msemen|rghaif/, F(320, 7, 45, 12, 90)],
  [/baguette|khobz/, F(270, 9, 55, 1.5, 125)],
  [/flour/, F(360, 10.5, 75, 1.2)],
  [/dried maize/, F(365, 9.4, 74, 4.7)],
  [/chickpeas \(cooked|cooked\) chickpeas/, F(164, 9, 27, 2.6)],
  [/chickpeas/, F(364, 19, 61, 6)],
  [/lentils/, F(352, 25, 63, 1)],
  [/fava beans/, F(341, 26, 58, 1.5)],
  [/white beans|\bbeans\b|cowpeas/, F(335, 22, 61, 1.2)],
  [/\bpeas\b/, F(81, 5, 14, 0.4)],
  [/chicken or turkey|whole chicken|chicken \(8 pieces|^chicken$|chicken pieces/, F(215, 18.5, 0, 15, 1400, 0.66)],
  [/chicken or lamb stock|stock/, F(12, 1, 1, 0.4)],
  [/chicken thighs/, F(200, 17, 0, 14, 0, 0.8)],
  [/\bchicken\b/, F(215, 18.5, 0, 15, 1400, 0.66)],
  [/lamb sh(oulder|ank)|beef shank/, F(230, 17.5, 0, 17.5, 0, 0.78)],
  [/ground lamb|lamb or beef|kefta|ground beef|beef or lamb/, F(250, 17.5, 0, 20)],
  [/beef or goat|\bbeef\b/, F(200, 20, 0, 13)],
  [/termites/, F(350, 25, 6, 25)],
  [/dagaa|mukene/, F(320, 60, 0, 8)],
  [/smoked fish|smoked or fresh fish/, F(180, 30, 0, 6)],
  [/salted fish/, F(110, 25, 0, 1)],
  [/sardines/, F(170, 20, 0, 10, 0, 0.7)],
  [/capitaine or firm/, F(100, 20, 0, 2, 1200, 0.5)],
  [/fish/, F(100, 20, 0, 2, 0, 0.9)],
  [/tuna/, F(116, 26, 0, 1, 120)],
  [/egg yolk/, F(322, 16, 3.6, 27, 17)],
  [/eggplant/, F(25, 1, 6, 0.2, 400)],
  [/\begg/, F(143, 12.6, 0.7, 9.5, 50)],
  [/processed cheese/, F(300, 13, 6, 25, 17)],
  [/cheese/, F(300, 20, 2, 24)],
  [/raib|yogh?urt/, F(61, 3.3, 4.7, 3.3)],
  [/milk/, F(61, 3.2, 4.8, 3.3)],
  [/espresso/, F(5, 0, 1, 0)],
  [/french fries/, F(290, 3.5, 38, 14)],
  [/green olives/, F(145, 1, 4, 15, 5)],
  [/preserved lemon/, F(25, 1, 6, 0.3, 60)],
  [/lemon juice/, F(22, 0.4, 7, 0.2)],
  [/lemon/, F(29, 1, 9, 0.3, 60)],
  [/orange/, F(47, 0.9, 12, 0.1, 140)],
  [/avocado/, F(160, 2, 8.5, 14.7, 140)],
  [/plantain|gonja/, F(122, 1.3, 32, 0.4, 180)],
  [/cooking bananas/, F(120, 1.3, 31, 0.3, 120)],
  [/banana/, F(89, 1.1, 23, 0.3, 110)],
  [/baobab/, F(250, 2.5, 80, 0.5)],
  [/harissa|mustard|tomato paste/, F(80, 4, 14, 2)],
  [/fresh ginger/, F(80, 2, 18, 0.8)],
  [/\bginger\b/, F(330, 9, 70, 4, 3)],
  [/garlic/, F(149, 6, 33, 0.5, 4)],
  [/onion/, F(40, 1, 9, 0.1, 130)],
  [/tomato/, F(18, 0.9, 3.9, 0.2, 110)],
  [/bell pepper/, F(26, 1, 6, 0.3, 150)],
  [/chil(l)?i|scotch bonnet/, F(40, 2, 9, 0.4, 10)],
  [/potato/, F(77, 2, 17, 0.1, 170)],
  [/carrot/, F(41, 0.9, 10, 0.2, 70)],
  [/zucchini/, F(17, 1.2, 3, 0.3, 200)],
  [/turnip/, F(28, 0.9, 6, 0.1, 120)],
  [/beetroot/, F(43, 1.6, 10, 0.2, 90)],
  [/pumpkin/, F(26, 1, 6.5, 0.1)],
  [/cabbage/, F(25, 1.3, 6, 0.1, 1000)],
  [/celery/, F(14, 0.7, 3, 0.2, 40)],
  [/fennel/, F(31, 1.2, 7, 0.2, 230)],
  [/okra/, F(33, 1.9, 7, 0.2)],
  [/spinach|mallow|sorrel|mchicha/, F(25, 2.8, 4, 0.4)],
];
const UNIT_G = { g: 1, gram: 1, grams: 1, kg: 1000, ml: 1, l: 1000, litre: 1000, liter: 1000, litres: 1000, tbsp: 15, tsp: 5, cup: 240, cups: 240, pinch: 0.3, bunch: 60 };
const DRY_SPOON = /cinnamon|cumin|paprika|turmeric|pepper|anise|ginger|cardamom|coriander|flour|tea|sage|verbena|semolina|sesame/; // lighter than water
const FREE = /\bto taste\b|^pinch|optional pinch|\bsalt\b|water|garnish|\bice\b/;

/** @returns {{ calories: number, protein: number, carbs: number, fats: number } | { missing: string }} */
export function nutritionFromIngredients(lines, servings) {
  const total = [0, 0, 0, 0];
  let frying = false;
  let batter = 0;
  for (const raw of lines) {
    const line = raw.toLowerCase().trim();
    if (/oil for frying|for frying\)|^[3-9]\d\d ml vegetable oil/.test(line)) { frying = true; continue; }
    if (/^(to taste|pinch|optional)/.test(line) && !/sugar|honey/.test(line)) continue;
    const m = line.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    const food = FOODS.find(([re]) => re.test(line))?.[1];
    if (!m) {
      if (FREE.test(line) && !/sugar|honey/.test(line)) continue;
      if (/^fresh coriander|bay lea/.test(line)) continue;
      return { missing: raw };
    }
    if (!food) return { missing: raw };
    const unit = m[2].match(/^([a-z]+)\b/)?.[1];
    let grams;
    if (UNIT_G[unit]) grams = Number(m[1]) * UNIT_G[unit] * (/^t(b)?sp/.test(unit) && DRY_SPOON.test(m[2]) ? 0.5 : 1);
    else grams = Number(m[1]) * food.piece;
    if (!grams && food.v[0] > 0) return { missing: raw };
    batter += grams;
    food.v.forEach((x, i) => { total[i] += (x * grams * food.edible) / 100; });
  }
  if (frying) {
    // Fried food keeps roughly 8% of its own weight in oil.
    total[0] += batter * 0.08 * 8.9;
    total[3] += batter * 0.08;
  }
  const [calories, protein, carbs, fats] = total.map((x) => Math.round(x / servings));
  return { calories, protein, carbs, fats };
}
