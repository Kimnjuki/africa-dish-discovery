/**
 * Compares diet labels with a recipe's own name and ingredient list.
 * It can only prove a label wrong. A label it lets through is still unverified, so
 * never show one as a fact (see diet-claims.ts). Unclear wording counts against the label.
 * Shared by the app, prerender-seo.mjs and scripts/fix-diet-tags.mjs.
 */

// Phrases that contain a trigger word but are not that food.
const NOT_ANIMAL =
  /\bcoconut milk \([^)]*\bcream\)|\b(coconut|almond|oat|soya?|rice|cashew|nut|tiger ?nut|plant(-based)?|vegan|non-dairy|dairy-free) (milk|cream|butter|yogh?urt|cheese)\b|\b(peanut|groundnut|almond|cashew|sesame|shea|cocoa|cacao|palm|nut|seed|apple|cookie|sunflower)[ -]?(nut )?butter\b|\bcream(ed)? (of (tartar|coconut)|corn|coconut)\b|\b(palm ?nut|coconut|palm|corn) cream\b|\bcreamed coconut\b|\bbutter ?(beans?|nut|cup|head|milk squash)\b|\bmilk (thistle|tree)\b|\begg ?plants?\b|\bgarden eggs?\b|\beggs? ?fruit\b|\bgoat peppers?\b|\b(oyster|chicken of the woods|beefsteak) (mushrooms?|tomato(es)?)\b|\bbeef(steak)? tomato(es)?\b|\bfish mint\b|\bduck ?weed\b|\b(meat|egg|dairy|milk)-free\b|\b(vegan|vegetarian|plant-based|mock|soya?) (meat|mince|chicken|beef|sausages?|fish|egg|stock)\b|\bcoconut (meat|flesh)\b|\b(meat|flesh) of (the )?coconuts?\b|\b(like|as|for|with) (meat|fish)\b(?=.*\b(marinade|rub|serving)\b)|\bcrab ?apples?\b|\bcustard (mustard|apples?)\b|\blamb'?s? (lettuce|quarters)\b|\bmeat tenderi[sz]er\b/g;
const NOT_WHEAT =
  /\b(rice|corn|maize|cassava|manioc|tapioca|potato|plantain|banana|yam|cocoyam|taro|chickpea|gram|besan|millet|sorghum|teff|t'?ef|fonio|groundnut|peanut|almond|coconut|bean|cowpea|black[- ]eyed ?(pea|bean)|pea|lentil|acha|breadfruit|soya?|soybean|baobab|amaranth|buckwheat|quinoa|bambara( ?(nut|groundnut|bean))?|egusi|lotus|water ?lily|enset|kocho|bulla|shiro|broad bean|fava bean|elubo|okpa|fufu|dura|mahangu|gari|garri|gluten[- ]free|mealie|okra|nut|guinea ?corn|carob|locust ?bean|n[eé]r[eé]|cassava maize|cassava ?\/ ?maize|sweet potato|tiger ?nut|arrowroot)s?([ -](meal|starch))?[ -](flour|couscous|flat ?breads?|bread|pasta|noodles?|semolina|vermicelli)\b|\bcorn ?flour\b|\b(maize|corn|sorghum|millet|cassava|rice|yam|plantain|teff)\b[^,;()]{0,24}\bflour\b|\bflour (of|from) (maize|corn|sorghum|millet|cassava|rice|yam|teff)\b|\bgluten[- ]free\b[^,;]*|\bbread ?fruits?\b|\bbuck ?wheat\b|\b(sorghum|millet|maize|corn) malt\b|\batti[eé]k[eé][^,;]*|\b(banana|sorghum|millet|maize) beer\b|\bwheat[- ]free\b[^,;]*|\bfarinha\b[^,;]*|\bflour corn\b|\brolls?( of)? (kitchen )?(twine|string|foil|parchment|baking paper)\b/g;
const NOT_NUT = /\b(coconuts?|nutmegs?|butternut|doughnuts?|palm ?nuts?|kola ?nuts?|tiger ?nuts?|nut-free|bambara ?(nuts?|groundnuts?|beans?)|water ?chestnuts?|chestnut mushrooms?|areca nuts?|betel nuts?|nut milk bag)\b/g;
const NOT_ALCOHOL = /\b(wine|cider|malt|spirit|sherry|champagne|rice|beer) vinegar\b|\bvinegar\b|\broot beer\b|\bginger (beer|ale)\b|\bnon-alcoholic [a-z]+\b|\balcohol-free [a-z]+\b|\bvine leaves\b/g;

const RED_MEAT =
  "meats?|beef|veal|lamb|mutton|goats?(?!'?s? (?:milk|cheese|butter))|pork|bacon|hams?|pancetta|gammon|chouri[cç]o|chorizo|salami|pepperoni|sausages?|boerewors|merguez|sujuk|soudjouk|biltong|droewors|venison|kudu|springbok|ostrich|game|bush ?meat|grasscutter|cane rat|rabbit|hare|camel(?! milk)|donkey|oxtails?|ox|cow ?(foot|feet|heel|skin|tail|leg)s?|cow(?!'?s? milk)|ponmo|kpomo|kanda|tripe|shaki|offal|innards|intestines?|liver|kidneys?(?! beans?)|gizzards?|hearts? of (beef|goat|lamb)|trotters?|shanks?|brisket|sirloin|steaks?|minced? (beef|meat|lamb)|mince|ground meat|marrow ?bones?|bone (broth|marrow)|bones?|lard|suet|tallow|gelatine?|carcass|ribs|kofta|hot ?dogs?|corned beef|viande|b[oœ]euf|mouton|agneau|ch[eè]vre|porc|carne|cabrito|nyama|nama";
const POULTRY = "chickens?|hens?|cockerel|rooster|turkey|ducks?|goose|guinea ?fowls?|fowl|quails?|pigeons?(?! peas?)|squab|poultry|poulet|frango|galinha|kuku|pintade|drumsticks|wings";
const FISH =
  "fish|fishes|tilapia|tuna|cod|bacalhau|bacalao|morue|haddock|hake|snoek|snappers?|mackerels?|sardines?|salmon|trout|catfish|barracuda|kingfish|grouper|bream|sea ?bass|mullets?|bouri|feseekh|herrings?|bonga|anchov(y|ies)|dagaa|omena|kapenta|matemba|mukene|usipa|chambo|nile perch|perch|carp|eels?|stockfish|panla|okporoko|poisson|peixe|pescado|samaki|thiof|gu[eé]dj|kobi|momone|koobi|swordfish|shark|monkfish|sole|ch?apwa|capitaine|yellowtail|marlin|mahi|fillets? of fish|fish sauce|worcestershire sauce|caviar|roe";
const SHELLFISH =
  "seafood|shellfish|prawns?|shrimps?|crabs?|crayfish|lobsters?|clams?|mussels?|oysters?(?! mushrooms?)|periwinkles?|limpets?|cockles?|scallops?|squids?|calamari|octopus|cuttlefish|crevettes?|camar[aã]o|camar[oõ]es|conch|abalone|yeet|y[eé]t|langoustines?|am[eê]ijoas|choco frito|snails?|escargots?|caracois";
const INSECTS = "caterpillars?|mopane worms?|mopani|madora|amacimbi|ifinkubala|termites?|white ants|flying ants|locusts?(?! beans?)|grasshoppers?|nsenene|crickets|masonja|larvae|palm weevils?|worms";
const DAIRY =
  "milk|buttermilk|butter|ghee|samn(a|eh)?|samneh|smen|niter kibb?eh|kibb?eh|nitir qibe|kibe|cream|cr[eè]me|cheeses?|feta|parmesan|mozzarella|cheddar|ricotta|halloumi|ayib|wara|warankashi|yogh?urts?|yaourt|nono|raib|leben|laban|amasi|maas|mursik|curds?|whey|custard|ice cream|condensed milk|evaporated milk|dulce de leche|mascarpone|labneh|kefir|lait|fromage|beurre|leite|queijo|manteiga|mbanik";
const EGG = "eggs?|egg ?(yolks?|whites?)|yolks?|mayonnaise|mayo|meringue|oeufs?|ovos?";
const HONEY = "honey|honeycomb|beeswax|royal jelly";
const WHEAT =
  "flour|flat ?breads?|wheat|semolina|semoule|couscous|bulg[ou]r|freekeh|frik|barley|rye|spelt|farro|kamut|seitan|bread(crumbs?)?|breads|baguettes?|buns?|rolls?|toast|rusks?|croutons?|pita|naan|chapatis?|roti|tortillas?|pasta|spaghetti|macaroni|vermicelli|penne|lasagne?|noodles?|orzo|fettuccine|phyllo|filo|fillo|puff pastry|pastry|pie crust|warq?a|ouarka|brick|brik|malsouka|(sambusa|samosa|spring roll|wonton|dumpling) (wrappers?|sheets?|pastry|leaves)|wrappers|biscuits?|cookies?|crackers?|cake|kunafa|kataifi|malt|beer|soy sauce|weet-?bix|cornflakes";
const NUTS =
  "nuts?|peanuts?|groundnuts?|arachides?|amendoim|almonds?|cashews?|walnuts?|hazelnuts?|pistachios?|pecans?|macadamias?|brazil ?nuts?|pine ?nuts?|chestnuts?|marzipan|frangipane|praline|nutella|satay sauce";
const PORK = "pork|bacon|hams?|pancetta|gammon|lard|chouri[cç]o|chorizo|salami|pepperoni|porc|prosciutto|pig('?s)?( (feet|trotters?|ears?))?|warthog";
const ALCOHOL = "wine|beer|lager|stout|rum|brandy|whisk(e)?y|vodka|gin|liqueurs?|sherry|port wine|cognac|amarula|champagne|cider|aguardente|cacha[cç]a|waragi|tej|tella|ogogoro|palm wine|burukutu|pito|mead|vinho|bi[eè]re";

const word = (list) => new RegExp(`(?<![\\p{L}-])(?:${list})(?![\\p{L}])`, "iu");
const NAMED_WHEAT = word("wheat|semolina|semoule|bulg[ou]r|freekeh|frik|barley|rye|spelt|all[- ]purpose|plain flour|white flour|self[- ]rais(ing|ed)|baguettes?|spaghetti|macaroni|soy sauce");
const ANY_MEAT = [RED_MEAT, POULTRY, FISH, SHELLFISH, INSECTS].join("|");

/** label → [foods that contradict it, look-alike phrases to ignore] */
const RULES = {
  vegetarian: [word(ANY_MEAT), NOT_ANIMAL],
  vegan: [word([ANY_MEAT, DAIRY, EGG, HONEY].join("|")), NOT_ANIMAL],
  pescatarian: [word([RED_MEAT, POULTRY].join("|")), NOT_ANIMAL],
  "gluten-free": [word(WHEAT), NOT_WHEAT],
  "dairy-free": [word(DAIRY), NOT_ANIMAL],
  "nut-free": [word(NUTS), NOT_NUT],
  halal: [word([PORK, ALCOHOL].join("|")), NOT_ALCOHOL],
  "alcohol-free": [word(ALCOHOL), NOT_ALCOHOL],
  kosher: [word([PORK, SHELLFISH, INSECTS, "catfish", "eels?", "rabbit", "camel", "shark"].join("|")), NOT_ANIMAL],
};

const normalLabel = (tag) => String(tag ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");

function ingredientTexts(value) {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = list.split(/\n+/);
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((i) =>
      typeof i === "string"
        ? i
        : [i?.quantity, i?.name, i?.item, i?.ingredient, i?.display, i?.text, i?.preparation_note, i?.notes].filter(Boolean).join(" ")
    )
    .filter(Boolean);
}

/** Ingredient (or recipe name) that contradicts `label`, or null when nothing does. */
export function dietLabelConflict(label, recipe) {
  const rule = RULES[normalLabel(label)];
  if (!rule) return null;
  const [food, lookAlikes] = rule;
  const texts = [...ingredientTexts(recipe?.ingredients), recipe?.name || ""];
  return (
    texts.find((t) => {
      const text = t.toLowerCase();
      const rest = text.replace(lookAlikes, " ");
      // "Teff flour (injera flour)": once a wheat-free grain is named, a bare "flour" is that grain.
      if (rule === RULES["gluten-free"] && rest !== text) return NAMED_WHEAT.test(rest);
      return food.test(rest);
    }) ?? null
  );
}

/** `tags` without the diet labels this recipe's ingredients contradict. */
export function withoutWrongDietLabels(tags, recipe) {
  return Array.isArray(tags) ? tags.filter((tag) => !dietLabelConflict(tag, recipe)) : tags;
}
