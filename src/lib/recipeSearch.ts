/**
 * Africa-first recipe search helpers: synonym / alias expansion + light typo tolerance.
 * Practical stand-in for Meilisearch until a dedicated search service is deployed.
 */

/** Groups of interchangeable dish / staple spellings and local names. */
export const DISH_ALIAS_GROUPS: string[][] = [
  // Orthographic / diaspora spellings of the SAME dish (safe for equal ranking).
  ["jollof", "jolof", "jellof", "djolof", "jollof rice", "jolof rice"],
  ["ugali", "ngali", "ogali"],
  ["nsima", "nshima"],
  ["sadza"],
  ["pap", "mealie meal", "mealiepap", "mealie pap"],
  ["posho"],
  ["injera", "enjera", "injera bread"],
  ["fufu", "foufou", "foofoo", "fufuo"],
  ["pounded yam", "iyan"],
  ["egusi", "egushi", "egusi soup", "melon seed soup"],
  ["suya", "tsire"],
  ["kilishi"],
  ["bobotie", "boboti"],
  ["tagine", "tajine", "tajin"],
  ["couscous", "kusksi", "seksu"],
  ["chapati", "chapatti", "chappati"],
  ["pilau", "pilaf", "pulao", "pilao"],
  ["biryani", "biriyani", "briyani"],
  ["nyama choma", "nyamachoma"],
  ["sukuma wiki", "sukuma", "sukumawiki"],
  ["matoke", "matooke"],
  ["koshari", "koshary", "kosheri", "kushari"],
  ["ful medames", "ful", "foul", "foul medames", "fūl", "fuul"],
  ["shakshuka", "shakshouka", "chakchouka", "chakcouta", "chakchouka alger", "algeria chakcouta"],
  ["ademe", "adémè", "ademe soup", "ademe dessi", "crincrin", "sauce ademe"],
  ["baasto", "baasto somali", "somali pasta", "baasto somalia"],
  ["ranonampango", "ranon'ampango", "ranonpango", "ranon apango", "burnt rice drink madagascar"],
  ["poulet bicyclette", "poulet byciclette", "bicycle chicken burkina"],
  ["fah fah", "fahfah", "fah-fah", "maraq fahfah"],
  ["sfinz", "sfinz recipe", "libyan sfinz"],
  ["mullah roab", "mullah robe", "mullah robe recipe", "sudanese yogurt stew"],
  ["areesh", "gebna areesh", "areesh cheese", "areesh cheese breakfast"],
  ["kalembula", "kalembula in english", "sweet potato leaves zambia"],
  ["gateau piment", "gâteau piment", "mauritian chili cake"],
  ["fouti", "fouti guinea", "fouti ingredientes"],
  ["sopa de pescado", "sopa de pescado bata", "sopa de pescado guinea ecuatorial"],
  ["harira", "hareera"],
  [
    "thieboudienne",
    "thieb",
    "tchep",
    "tchep bou dien",
    "ceebu jen",
    "chebu jen",
    "thiebou dieune",
    "thiebu dieune",
    "ceebujen",
    "senegalese fish rice",
  ],
  ["mafe", "mafé", "maffe", "groundnut stew", "peanut stew", "sauce arachide"],
  ["yassa", "poulet yassa", "chicken yassa"],
  ["waakye", "waache", "wakye"],
  ["banku", "akple"],
  ["kenkey", "komi"],
  ["kelewele", "kelewelle"],
  ["githeri", "githere"],
  ["irio", "mukimo"],
  ["mandazi", "mandaazi"],
  ["mahamri", "mahamri bread", "mamri"],
  ["samosa", "sambusa", "samousa"],
  ["bunny chow", "bunnychow"],
  ["biltong"],
  ["peri peri", "piri piri", "pili pili"],
  ["berbere", "berberé"],
  ["doro wat", "doro wot", "dorowat", "chicken wat"],
  ["kitfo", "ketfo"],
  ["tibs", "tipsi"],
  ["asyenda", "asida", "aseeda", "asida sudan"],
  ["gari", "garri"],
  ["ogi", "akamu", "pap nigeria"],
  ["moin moin", "moi moi", "moimoi", "olele"],
  ["akara", "acara", "bean cake", "kosai", "koose"],
  ["pepper soup", "peppersoup", "point and kill"],
  ["ewedu", "ayoyo"],
  ["okra soup", "okro soup", "okro"],
  ["ogbono", "ogbolo", "draw soup"],
  ["efo riro", "eforiro"],
  ["afang", "afang soup"],
  ["edikang ikong", "edikaikong"],
  ["banga", "banga soup", "palm nut soup", "ofe akwu"],
  ["ofada", "ofada rice", "ayamashe"],
  ["asaro", "yam porridge"],
  ["tuwo", "tuwo shinkafa", "tuwo masara"],
  ["miyan kuka", "kuka soup"],
  ["nkwobi", "nkwo bi"],
  ["isi ewu", "isiewu"],
  ["katapa", "cassava leaves zambia"],
  ["pondu", "saka saka", "sakasaka", "saka-saka", "feuilles de manioc"],
  ["attieke", "attiéké", "atti eke"],
  ["alloco", "aloco", "fried plantain ivory"],
  ["injera pizza", "injera pizza ethiopian"],
  ["cachupa", "cachupa rica", "cachupa pobre"],
  ["urojo", "zanzibar mix"],
  ["isijingi", "pumpkin porridge"],
  ["tarb", "egyptian tarb", "طرب", "tarb egyptian food", "egyptian food tarb"],
  ["feseekh", "fesikh", "فسيخ"],
  ["gurasa", "sudanese bread"],
  ["burukutu", "brukutu", "burukutu drink"],
  ["kwanga", "chikwanga", "chikwangue", "kwanga congo", "kwanga drc"],
  ["briani", "mauritian briani", "mauritius biryani", "briani mauricien"],
  ["pepesup", "pepe soup equatorial guinea", "equatorial guinea pepper soup"],
  ["muboora", "zimbabwe pumpkin leaves", "muboora recipe"],
  ["ablo", "ablo togo", "togolese ablo"],
  ["thiebou yapp", "thiebou yap", "senegalese meat jollof"],
  ["ndole", "ndolé", "ndole soup"],
  ["poulet dg", "poulet directeur general", "poulet directeur général"],
  ["moambe", "poulet moambe", "moambe chicken", "muamba", "mwamba"],
  ["eru", "eru soup"],
  ["achu", "achu soup", "yellow soup cameroon"],
  ["koki", "koki beans", "koki pudding"],
  ["okok", "eru okok"],
  ["mbongo tchobi", "mbongo", "mbongo tchop"],
  ["bobolo", "bobolo cameroon"],
  ["miondo", "myondo"],
  ["fumbwa", "fumbwa stew"],
  ["calulu", "kalulu"],
  ["nyembwe", "poulet nyembwe", "chicken nyembwe"],
  ["maboke", "maboke fish"],
  ["liboke", "liboke de poisson", "liboké"],
  ["gozo", "gozo car"],
  ["ngoundja", "ngoundja stew"],
  ["bambucha", "bambucha stew"],
  ["pepesup", "pepe sup", "pepesoup"],
  ["dambou", "dambou millet"],
  ["tigadeguena", "tigadèguèna", "tigadegena", "tigadene"],
  ["riz gras", "riz au gras", "rizgras"],
  ["benkida", "benkida burkina"],
  ["zoom koom", "zoom-koom", "zomkom"],
  ["daraba", "daraba chad"],
  ["kisra", "kisra bread", "kisser"],
  ["fura da nono", "fura", "fura da nunu"],
  ["laakh", "lakh"],
  ["thiakry", "chakery", "degue", "dégué"],
  ["dibi", "dibi senegal"],
  ["ataya", "attaya", "ataya tea"],
  ["bissap", "bissap juice", "jus de bissap"],
  ["zobo", "zobo drink", "sobolo"],
  ["karkade", "karkadeh", "karkade tea"],
  ["folere", "foléré", "folere drink"],
  ["kunu", "kunu zaki", "kunu aya"],
  ["zrig", "zrig mauritania"],
  ["tangawisi", "tangawizi drink"],
  ["palm wine", "poyo", "emu palm wine", "malafu"],
  ["tô", "toh", "to millet", "tô burkina", "to burkina", "to burkina faso"],
  ["chakalaka", "chakalaka recipe"],
  ["ugali recipe", "ugali"],
  ["injera recipe", "injera"],
  ["egusi soup", "egusi"],
  ["jollof rice", "jollof"],
  ["impwa", "zambia eggplant", "african eggplant zambia"],
  ["mbesses", "mbesses algeria", "algerian mbesses"],
  ["fakoye", "fakoye mali", "baobab leaf stew"],
  ["moul", "moul south sudan"],
  ["tente", "tente mushrooms", "tente zambia"],
  ["mosutlhane", "mosutlhane botswana", "mosutlhane in english"],
  ["banku okro", "banku and okro", "banku okro stew"],
  ["karai fish", "karai", "kari zourit", "seychelles octopus curry"],
  ["madafu", "madafu coconut", "young coconut kenya"],
];

/** Ingredient aliases used when filtering by ingredient facet / query tokens. */
export const INGREDIENT_ALIAS_GROUPS: string[][] = [
  ["egusi", "egushi", "melon seeds", "melon seed"],
  ["scotch bonnet", "scotchbonnet", "habanero", "ata rodo"],
  ["palm oil", "red palm oil", "zomi", "ire"],
  ["cassava", "manioc", "yuca", "mhogo"],
  ["plantain", "plantains", "matoke", "gonja"],
  ["okra", "okro", "lady finger"],
  ["teff", "tef"],
  ["fonio", "acha"],
  ["sorghum", "mtama", "guinea corn"],
  ["millet", "bajra", "bulrush millet"],
  ["groundnut", "groundnuts", "peanut", "peanuts", "arachide"],
  ["irú", "iru", "locust beans", "dawadawa", "ogiri", "soumbala", "sumbala"],
  ["crayfish", "dried crayfish", "dried shrimp"],
  ["stockfish", "panla", "okporoko"],
  ["yam", "puna yam", "white yam", "ji"],
  ["cocoyam", "taro", "edo", "aroid"],
  ["ugu", "ugwu", "fluted pumpkin", "pumpkin leaves", "fluted pumpkin leaves"],
  ["sukuma wiki", "sukuma", "sukumawiki", "collard greens"],
  ["bitterleaf", "bitter leaf", "onugbu", "ewuro"],
  ["morogo", "amaranth leaves", "imifino", "african spinach"],
  ["molokhia", "mulukhiyah", "jute leaf", "egyptian spinach", "ademe", "crincrin", "ayoyo"],
  ["piri piri", "peri peri", "pili pili"],
  ["ogbono", "ogbolo", "bush mango", "dika nut"],
  ["uziza", "ashanti pepper"],
  ["garri", "gari", "cassava flakes"],
  ["semolina", "semovita", "semo"],
  ["fufu flour", "fufu", "poundo", "poundo yam"],
  ["suet", "tallow"],
  ["ghee", "clarified butter", "samn"],
  ["tahini", "tahina", "sesame paste"],
  ["freekeh", "frikeh", "faro"],
  ["bulgur", "bulgar", "burghul"],
  ["baobab", "baobab powder", "bouye", "kuka", "lalo"],
  ["moringa", "moringa leaf", "zogale", "never die leaf"],
  ["hibiscus", "hibiscus flowers", "zobo leaves", "bissap flowers", "roselle"],
  ["tamarind", "tamarind paste", "tamarin"],
  ["shea", "shea butter", "karite"],
  ["ras el hanout", "ras-el-hanout"],
  ["suya spice", "yaji", "suya pepper"],
  ["harissa", "harissa paste"],
  ["smoked fish", "dried fish", "eja kika"],
  ["dried okra", "okro powder", "gbegiri"],
  ["cassava leaves", "cassava leaf", "pondu leaves", "isombe"],
  ["millet flour", "millet meal"],
  ["sorghum flour", "guinea corn flour"],
  ["fonio flour", "fonio"],
];

export interface ExpandedQuery {
  original: string;
  normalized: string;
  /** Substrings / phrases to try against recipe haystacks (longest first). */
  terms: string[];
  /** Suggested canonical spelling when the query looked like a typo. */
  suggestion: string | null;
  /** True when expansion added synonyms or typo corrections beyond the raw query. */
  expanded: boolean;
}

export interface SearchableRecipe {
  name?: string | null;
  country?: string | null;
  summary?: string | null;
  tags?: string[] | null;
  category?: string | null;
  ingredients?: unknown;
  local_names?: string[] | null;
  /** Normalized names + aliases from recipe_ingredients (preferred for ingredient facets). */
  graph_ingredient_text?: string | null;
}

const MAX_EDIT_SHORT = 1;
const MAX_EDIT_LONG = 2;

/** Tokens that are useful alone, but too broad when they appear inside a dish phrase. */
const GENERIC_QUERY_TOKENS = new Set([
  "rice",
  "soup",
  "stew",
  "bread",
  "recipe",
  "flour",
  "oil",
  "leaves",
  "leaf",
  "seed",
  "seeds",
  "juice",
  "sauce",
  "drink",
  "tea",
  "and",
  "with",
]);

function buildAliasIndex(groups: string[][]): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const group of groups) {
    const normalizedGroup = [...new Set(group.map((g) => normalizeSearchText(g)).filter(Boolean))];
    if (normalizedGroup.length === 0) continue;
    for (const alias of normalizedGroup) {
      const existing = index.get(alias);
      if (existing) {
        for (const a of normalizedGroup) {
          if (!existing.includes(a)) existing.push(a);
        }
      } else {
        index.set(alias, [...normalizedGroup]);
      }
    }
  }
  return index;
}

const dishAliasIndex = buildAliasIndex(DISH_ALIAS_GROUPS);
const ingredientAliasIndex = buildAliasIndex(INGREDIENT_ALIAS_GROUPS);

/** All known single-token keys used for fuzzy typo correction. */
const DISH_DICTIONARY = [...dishAliasIndex.keys()].sort((a, b) => b.length - a.length);

export function normalizeSearchText(value: string): string {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['']/g, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const prev = new Array<number>(cols);
  const curr = new Array<number>(cols);
  for (let j = 0; j < cols; j++) prev[j] = j;
  for (let i = 1; i < rows; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j < cols; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j < cols; j++) prev[j] = curr[j];
  }
  return prev[cols - 1];
}

function maxEditsFor(token: string): number {
  if (token.length <= 3) return 0;
  if (token.length <= 5) return MAX_EDIT_SHORT;
  return MAX_EDIT_LONG;
}

function preferredCanonical(group: string[]): string {
  return [...group].sort((a, b) => a.length - b.length || a.localeCompare(b))[0] || group[0];
}

function findFuzzyDishGroup(token: string): { group: string[]; canonical: string; distance: number } | null {
  if (token.length < 4) return null;
  const limit = maxEditsFor(token);
  if (limit === 0) return null;

  let best: { group: string[]; canonical: string; distance: number } | null = null;
  for (const key of DISH_DICTIONARY) {
    if (Math.abs(key.length - token.length) > limit) continue;
    // Prefer comparable length keys (avoid matching short tokens to long phrases badly)
    if (key.includes(" ") && token.length < 6) continue;
    const d = levenshtein(token, key);
    if (d === 0) {
      const group = dishAliasIndex.get(key)!;
      return { group, canonical: preferredCanonical(group), distance: 0 };
    }
    if (d <= limit && (!best || d < best.distance)) {
      const group = dishAliasIndex.get(key)!;
      best = { group, canonical: preferredCanonical(group), distance: d };
    }
  }
  return best;
}

function addGroupTerms(terms: Set<string>, group: string[]) {
  const members = new Set(group.map((alias) => normalizeSearchText(alias)).filter(Boolean));
  for (const alias of members) {
    terms.add(alias);
    const parts = alias.split(/\s+/);
    if (parts.length < 2) continue;
    // Only promote a split token when it is itself an alias for this dish/ingredient.
    // Blind splits turn "jollof rice" into "rice" and "fonio flour" into "flour".
    for (const part of parts) {
      if (members.has(part)) terms.add(part);
    }
  }
}

/**
 * Expand a free-text query with African dish synonyms and light typo corrections.
 */
export function expandSearchQuery(raw: string): ExpandedQuery {
  const original = String(raw || "");
  const normalized = normalizeSearchText(original);
  if (!normalized) {
    return { original, normalized: "", terms: [], suggestion: null, expanded: false };
  }

  const terms = new Set<string>([normalized]);
  let suggestion: string | null = null;
  let expanded = false;

  // Whole-phrase alias hit (e.g. "jolof rice", "nyama choma")
  const phraseGroup = dishAliasIndex.get(normalized);
  if (phraseGroup) {
    addGroupTerms(terms, phraseGroup);
    expanded = phraseGroup.some((a) => a !== normalized);
    if (expanded) suggestion = preferredCanonical(phraseGroup);
  } else {
    const fuzzyPhrase = findFuzzyDishGroup(normalized);
    if (fuzzyPhrase && fuzzyPhrase.distance > 0) {
      addGroupTerms(terms, fuzzyPhrase.group);
      suggestion = fuzzyPhrase.canonical;
      expanded = true;
    }
  }

  const phraseIngredient = ingredientAliasIndex.get(normalized);
  if (phraseIngredient) {
    addGroupTerms(terms, phraseIngredient);
    if (phraseIngredient.some((a) => a !== normalized)) expanded = true;
  }

  const tokens = normalized.split(/\s+/).filter((t) => t.length > 0);
  for (const token of tokens) {
    // In a multi-word query, only keep tokens that are themselves dish/ingredient aliases.
    // This stops "palm oil" from matching every recipe that mentions palm.
    if (tokens.length > 1) {
      if (GENERIC_QUERY_TOKENS.has(token)) continue;
      if (!dishAliasIndex.has(token) && !ingredientAliasIndex.has(token)) continue;
    }
    terms.add(token);
    const exact = dishAliasIndex.get(token);
    if (exact) {
      addGroupTerms(terms, exact);
      if (exact.some((a) => a !== token)) {
        expanded = true;
        if (!suggestion) suggestion = preferredCanonical(exact);
      }
      continue;
    }
    const fuzzy = findFuzzyDishGroup(token);
    if (fuzzy) {
      addGroupTerms(terms, fuzzy.group);
      expanded = true;
      if (fuzzy.distance > 0 && !suggestion) suggestion = fuzzy.canonical;
    }
  }

  // Ingredient aliases when the query looks like a single ingredient word
  if (tokens.length === 1) {
    const ing = ingredientAliasIndex.get(tokens[0]);
    if (ing) {
      addGroupTerms(terms, ing);
      expanded = true;
    } else {
      // light fuzzy on ingredient keys
      let bestIng: string[] | null = null;
      let bestD = 99;
      for (const key of ingredientAliasIndex.keys()) {
        if (Math.abs(key.length - tokens[0].length) > 2) continue;
        if (key.includes(" ")) continue;
        const d = levenshtein(tokens[0], key);
        if (d > 0 && d <= maxEditsFor(tokens[0]) && d < bestD) {
          bestD = d;
          bestIng = ingredientAliasIndex.get(key)!;
        }
      }
      if (bestIng) {
        addGroupTerms(terms, bestIng);
        expanded = true;
        if (!suggestion) suggestion = preferredCanonical(bestIng);
      }
    }
  }

  const sortedTerms = [...terms].sort((a, b) => b.length - a.length || a.localeCompare(b));
  return { original, normalized, terms: sortedTerms, suggestion, expanded };
}

/**
 * Expand an ingredient filter string with local aliases.
 */
export function expandIngredientQuery(raw: string): string[] {
  const normalized = normalizeSearchText(raw);
  if (!normalized) return [];
  const terms = new Set<string>([normalized]);
  const exact = ingredientAliasIndex.get(normalized);
  if (exact) addGroupTerms(terms, exact);
  const tokens = normalized.split(/\s+/);
  for (const token of tokens) {
    if (tokens.length > 1 && GENERIC_QUERY_TOKENS.has(token)) continue;
    const g = ingredientAliasIndex.get(token);
    if (g) addGroupTerms(terms, g);
  }
  return [...terms].sort((a, b) => b.length - a.length);
}

function recipeHaystack(recipe: SearchableRecipe): string {
  const ingText = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
        .map((ing) => {
          if (typeof ing === "string") return ing;
          if (ing && typeof ing === "object") {
            const o = ing as Record<string, unknown>;
            return String(o.name || o.ingredient || o.item || o.text || "");
          }
          return "";
        })
        .join(" ")
    : typeof recipe.ingredients === "string"
      ? recipe.ingredients
      : "";

  return normalizeSearchText(
    [
      recipe.name || "",
      ...(recipe.local_names || []),
      recipe.country || "",
      recipe.summary || "",
      recipe.category || "",
      ...(recipe.tags || []),
      ingText,
      recipe.graph_ingredient_text || "",
    ].join(" ")
  );
}

/** Avoid short-term false positives (e.g. "pap" inside "paprika", "acha" inside "achara"). */
export function haystackContainsTerm(haystack: string, term: string): boolean {
  if (!term || term.length < 2) return false;
  if (term.length >= 5) return haystack.includes(term);
  if (haystack === term) return true;
  const padded = ` ${haystack} `;
  if (padded.includes(` ${term} `)) return true;
  // Prefix matching is only for longer typed fragments ("jollo" → "jollof").
  // Four-letter aliases such as "acha" must stay whole-word.
  if (term.length >= 5) {
    return padded.split(/\s+/).some((w) => w === term || w.startsWith(term));
  }
  return false;
}

/**
 * Returns true when any expanded term appears in the recipe haystack.
 */
export function recipeMatchesExpanded(recipe: SearchableRecipe, expanded: ExpandedQuery): boolean {
  if (!expanded.normalized) return true;
  const haystack = recipeHaystack(recipe);
  const nameHaystack = normalizeSearchText(
    [recipe.name || "", ...(recipe.local_names || [])].join(" "),
  );
  for (const term of expanded.terms) {
    // Two-letter tokens such as "to" (normalized Tô) should hit names, not every summary.
    if (term.length <= 2) {
      if (haystackContainsTerm(nameHaystack, term)) return true;
      continue;
    }
    if (haystackContainsTerm(haystack, term)) return true;
  }
  return false;
}

export function recipeMatchesQuery(recipe: SearchableRecipe, rawQuery: string): boolean {
  return recipeMatchesExpanded(recipe, expandSearchQuery(rawQuery));
}

export function ingredientMatchesQuery(ingredientBlob: string, rawQuery: string): boolean {
  const terms = expandIngredientQuery(rawQuery);
  if (!terms.length) return true;
  const hay = normalizeSearchText(ingredientBlob);
  return terms.some((t) => haystackContainsTerm(hay, t));
}

/**
 * Prefer graph-mapped ingredient text; fall back to JSON blob when graph is empty.
 */
export function recipeHasIngredient(recipe: SearchableRecipe, rawQuery: string): boolean {
  const graph = recipe.graph_ingredient_text?.trim();
  if (graph) return ingredientMatchesQuery(graph, rawQuery);
  const raw = Array.isArray(recipe.ingredients)
    ? JSON.stringify(recipe.ingredients)
    : typeof recipe.ingredients === "string"
      ? recipe.ingredients
      : "";
  return ingredientMatchesQuery(raw, rawQuery);
}

/**
 * Simple relevance score for ranking client-side results (higher is better).
 */
export function scoreRecipeMatch(recipe: SearchableRecipe, expanded: ExpandedQuery): number {
  if (!expanded.normalized) return 0;
  const name = normalizeSearchText(recipe.name || "");
  const haystack = recipeHaystack(recipe);
  let score = 0;
  for (const term of expanded.terms) {
    if (term.length < 2) continue;
    if (name === term) score += 100;
    else if (name.startsWith(term) && term.length >= 3) score += 60;
    else if (haystackContainsTerm(name, term)) score += 40;
    else if (term.length >= 3 && haystackContainsTerm(haystack, term)) score += 10;
  }
  if (expanded.suggestion && name.includes(expanded.suggestion)) score += 15;
  const locals = (recipe.local_names || []).map((n) => normalizeSearchText(n));
  if (locals.some((n) => n && (n === expanded.normalized || haystackContainsTerm(n, expanded.normalized)))) {
    score += 50;
  }
  return score;
}

/** Why a query hit this recipe, when it was not a plain English-name match. */
export function explainRecipeMatch(recipe: SearchableRecipe, expanded: ExpandedQuery): string | null {
  if (!expanded.normalized) return null;
  const name = normalizeSearchText(recipe.name || "");
  const locals = (recipe.local_names || []).map((n) => normalizeSearchText(n)).filter(Boolean);
  const hitLocal = locals.some(
    (n) => n === expanded.normalized || haystackContainsTerm(n, expanded.normalized)
  );
  const hitName = name === expanded.normalized || haystackContainsTerm(name, expanded.normalized);
  if (hitLocal && !hitName) return "Matched a local name";
  if (expanded.expanded && !hitName) return "Matched an alias or close spelling";
  return null;
}

/** Filter + rank a recipe list for a free-text query. */
export function searchRecipes<T extends SearchableRecipe>(recipes: T[], rawQuery: string): T[] {
  const expanded = expandSearchQuery(rawQuery);
  if (!expanded.normalized) return recipes;
  return recipes
    .filter((r) => recipeMatchesExpanded(r, expanded))
    .map((r) => ({ r, s: scoreRecipeMatch(r, expanded) }))
    .sort((a, b) => b.s - a.s || (a.r.name || "").localeCompare(b.r.name || ""))
    .map((x) => x.r);
}
