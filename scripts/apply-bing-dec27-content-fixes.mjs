/**
 * Bing Webmaster report (Dec 27 2026) content fixes for AI-cited and
 * query-ranking recipes:
 *   - restore missing hero ingredients (boo stew, chakery, shiro wat, areesh, tsebhi derho)
 *   - remove duplicated ingredient rows (ifisashi, chakchouka)
 *   - fill out thin sambusa / sayadeya rice records that rank for Bing queries
 *   - retire same-dish duplicates (draft + noindex) that now 301 via recipeSlugAliases
 *
 *   node scripts/apply-bing-dec27-content-fixes.mjs           # dry run
 *   node scripts/apply-bing-dec27-content-fixes.mjs --apply   # write + log before/after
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
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

/** Ingredient row in the {name, unit, group, display, optional, quantity, preparation_note} shape. */
function ing(name, display, quantity = null, unit = null, preparation_note = null) {
  return { name, unit, group: null, display, optional: false, quantity, preparation_note };
}

const byName = (rows, name) => rows.find((r) => String(r.name || "").toLowerCase() === name.toLowerCase());

/** @type {Record<string, (row: any) => Record<string, unknown>>} */
const RECIPE_PATCHES = {
  "boo-stew-uganda": (row) => ({
    ingredients: [
      ing("Cowpea leaves", "500g fresh cowpea leaves (boo), or frozen cowpea leaves, thawed", 500, "g", "finely chopped"),
      ...row.ingredients.filter((r) => r.name !== "Cowpea leaves"),
    ],
  }),
  "chakery-senegal": (row) => ({
    ingredients: [
      ing("thiakry", "250g thiakry (millet couscous)", 250, "g", null),
      ...row.ingredients.filter((r) => r.name !== "thiakry"),
    ],
  }),
  "shiro-wat-ethiopia": (row) => ({
    ingredients: [
      ing("Shiro powder", "1 cup shiro powder (seasoned roasted chickpea flour)", 1, "cup", null),
      ing("Niter Kibbeh", "3 tbsp niter kibbeh or vegetable oil", 3, "tbsp", null),
      ...row.ingredients.filter((r) => !["Shiro powder", "Niter Kibbeh", "Ginger"].includes(r.name)),
      ing("Ginger", "1 tsp grated fresh ginger", 1, "tsp", "grated"),
      ing("Injera", "Injera, to serve", null, null, null),
    ].filter((r, i, all) => all.findIndex((x) => x.name === r.name) === i),
  }),
  "areesh-cheese-with-nigella": () => ({
    ingredients: [
      ing("areesh cheese", "250 g gebna areesh (fresh Egyptian curd cheese) or drained cottage cheese", 250, "g", null),
      ing("olive oil", "2 tbsp extra-virgin olive oil", 2, "tablespoons", null),
      ing("nigella seeds", "1 tsp nigella seeds (habbet el baraka)", 1, "tsp", null),
      ing("dried mint", "1 tsp dried mint", 1, "tsp", null),
      ing("parsley", "2 tbsp chopped fresh parsley", 2, "tbsp", "chopped"),
      ing("salt", "Pinch of salt", null, null, null),
    ],
  }),
  "tsebhi-derho-eritrea": (row) => ({
    ingredients: [
      ...row.ingredients,
      ing("Niter Kibbeh", "3 tbsp niter kibbeh (spiced clarified butter)", 3, "tbsp", null),
      ing("Ginger", "1 tbsp grated fresh ginger", 1, "tbsp", "grated"),
      ing("tomato paste", "2 tbsp tomato paste", 2, "tbsp", null),
      ing("Water", "2 cups water or chicken stock", 2, "cup", null),
    ].filter((r, i, all) => all.findIndex((x) => x.name === r.name) === i),
  }),
  "ifisashi-zambia": (row) => {
    const greens = byName(row.ingredients, "mixed greens");
    return {
      ingredients: [
        greens,
        ing("Peanut Butter", "1/2 cup peanut butter (or ground roasted groundnuts)", 0.5, "cup", null),
        ing("tomato", "3 tomatoes, diced", 3, "piece", "diced"),
        ing("Onion", "1 onion, chopped", 1, "piece", "chopped"),
        ing("Water", "1 cup water", 1, "cup", null),
        ing("salt", "Salt, to taste", null, null, null),
      ].filter(Boolean),
    };
  },
  "chakchouka-algeria": (row) => ({
    ingredients: row.ingredients.filter((r) => !["Eggs", "Tomatoes", "to taste salt"].includes(r.name)),
  }),
  sambusa: () => ({
    ingredients: [
      ing("ground beef", "1 lb ground beef (or lamb)", 1, "lb", null),
      ing("Onion", "2 onions, finely chopped", 2, "piece", "finely chopped"),
      ing("Cumin", "1 tsp ground cumin", 1, "tsp", null),
      ing("coriander", "1 tsp ground coriander", 1, "tsp", null),
      ing("Cilantro", "1 small bunch cilantro, chopped", 1, "bunch", "chopped"),
      ing("salt", "Salt and black pepper, to taste", null, null, null),
      ing("sambusa wrappers", "20 sambusa wrappers, or spring roll or phyllo sheets cut into strips", 20, "piece", null),
      ing("flour", "1 tbsp flour mixed with 1 tbsp water, to seal", 1, "tbsp", null),
      ing("oil", "Oil, for deep frying", null, null, null),
    ],
    steps: [
      { step: 1, instruction: "Brown the ground beef with the onion, cumin, coriander, salt, and pepper over medium heat until cooked through and dry, 10–12 minutes. Stir in the cilantro." },
      { step: 2, instruction: "Spread the filling on a tray and let it cool completely so it does not tear the wrappers." },
      { step: 3, instruction: "Place a spoonful of filling at one corner of a wrapper strip." },
      { step: 4, instruction: "Fold the strip over itself into a tight triangle all the way to the end, then seal the edge with the flour paste." },
      { step: 5, instruction: "Deep-fry at 175°C (350°F) until golden and crisp, 3–4 minutes, then drain on paper towels." },
    ],
  }),
  "sayadeya-rice": (row) => ({
    ingredients: [
      ...row.ingredients,
      { name: "vegetable oil", text: "3 tbsp vegetable oil", unit: "tbsp", notes: "", amount: "3" },
      { name: "ground black pepper", text: "1/2 tsp ground black pepper", unit: "tsp", notes: "", amount: "0.5" },
      { name: "ground cardamom", text: "1/2 tsp ground cardamom", unit: "tsp", notes: "", amount: "0.5" },
      { name: "tomato", text: "1 tomato, halved", unit: "", notes: "halved", amount: "1" },
      { name: "hot green pepper", text: "2 hot green peppers, halved", unit: "", notes: "halved", amount: "2" },
      { name: "water", text: "2.25 cups water or fish stock", unit: "cups", notes: "", amount: "2.25" },
      { name: "salt", text: "1 tsp salt", unit: "tsp", notes: "", amount: "1" },
    ].filter((r, i, all) => all.findIndex((x) => x.name === r.name) === i),
    steps: [
      "Rinse the rice until the water runs clear, then drain.",
      "Heat the oil in a heavy pot and cook the diced onion over medium heat, stirring often, until very dark brown but not burnt, 15–20 minutes.",
      "Stir in the tomato paste, cumin, black pepper, cardamom, and salt and cook for 1 minute.",
      "Add the rice and stir to coat, then pour in the water or fish stock and add the tomato and hot pepper halves. Bring to a boil.",
      "Cover, reduce the heat to low, and simmer until the liquid is absorbed and the rice is tender, about 20 minutes. Rest 5 minutes, fluff, and serve with fried or baked fish.",
    ],
  }),
};

/** Same-dish duplicates: loser history is folded into the winner when the winner's is much thinner. */
const RETIRE = [
  ["sambusa-so", { mergeHistory: false }],
  ["dorho-tsebhi-eritrea", { mergeHistory: true }],
  ["nyembwe-gabonais-palm-chicken", { mergeHistory: false }],
  ["ifisashi-zambian-greens-peanut", { mergeHistory: true }],
  ["emahewu-emaswati-eswatini", { mergeHistory: false }],
  ["shiro-wot-ethiopia", { mergeHistory: false }],
  ["sukuma-wiki-ke", { mergeHistory: false }],
  ["mahshi-kromb", { mergeHistory: false }],
];

async function fetchRows(slugs) {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=id,slug,status,noindex,ingredients,steps,history&slug=in.(${slugs.join(",")})`,
    { headers }
  );
  if (!res.ok) throw new Error(`fetch ${res.status} ${await res.text()}`);
  return new Map((await res.json()).map((r) => [r.slug, r]));
}

async function patch(slug, body) {
  const res = await fetch(`${url}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`patch ${slug} ${res.status} ${await res.text()}`);
}

const winners = RETIRE.map(([loser]) => recipeAliasRedirectTarget(loser));
if (winners.some((w) => !w)) throw new Error("Every retired slug needs an alias pair in recipeSlugAliases.mjs");
const rows = await fetchRows([...new Set([...Object.keys(RECIPE_PATCHES), ...RETIRE.map(([s]) => s), ...winners])]);

/** @type {{ slug: string, before: Record<string, unknown>, after: Record<string, unknown> }[]} */
const changes = [];
const pending = new Map();
const queue = (slug, body) => pending.set(slug, { ...(pending.get(slug) || {}), ...body });

for (const [slug, build] of Object.entries(RECIPE_PATCHES)) {
  const row = rows.get(slug);
  if (!row) throw new Error(`missing recipe ${slug}`);
  queue(slug, build(row));
}

RETIRE.forEach(([loser, opts], i) => {
  const winner = winners[i];
  const loserRow = rows.get(loser);
  const winnerRow = rows.get(winner);
  if (!loserRow || !winnerRow) throw new Error(`missing ${loser} or ${winner}`);
  if (winnerRow.status !== "published") throw new Error(`winner ${winner} is not published`);
  queue(loser, { status: "draft", noindex: true });
  const winnerHistory = String(winnerRow.history || "");
  const loserHistory = String(loserRow.history || "");
  if (opts.mergeHistory && loserHistory.length > winnerHistory.length + 200) {
    queue(winner, { history: `${winnerHistory.trim()}\n\n${loserHistory.trim()}`.trim() });
  }
});

for (const [slug, body] of pending) {
  const row = rows.get(slug);
  const before = Object.fromEntries(Object.keys(body).map((k) => [k, row[k]]));
  changes.push({ slug, before, after: body });
  const summary = Object.entries(body)
    .map(([k, v]) => `${k}=${Array.isArray(v) ? `${v.length} items` : typeof v === "string" ? `${v.length} chars` : v}`)
    .join(" ");
  console.log(`${apply ? "PATCH" : "dry"} ${slug}: ${summary}`);
  if (apply) await patch(slug, body);
}

if (apply) {
  const out = resolve(root, "output", "bing-dec27-content-fixes.json");
  if (!existsSync(dirname(out))) mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify({ appliedAt: new Date().toISOString(), changes }, null, 2)}\n`);
  console.log(`Logged ${changes.length} before/after rows → ${out}`);
}
