import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const LIST_SELECT =
  "id,name,slug,country,summary,brief_description,category,prep_time,cook_time,servings,difficulty,tags,dietary_tags,image_url,calories,protein,carbs,fats,ingredients,steps,created_at,is_african,continent";
/** Recent browse pool only (no query) — never the sole source for name search. */
const BROWSE_LIMIT = 80;
/** Cap rows returned from name/slug/summary ilike across the full Africa set. */
const NAME_MATCH_LIMIT = 120;
const AI_CANDIDATE_LIMIT = 40;
const AI_TIMEOUT_MS = 8000;

type RecipeRow = Record<string, unknown>;
// deno-lint-ignore no-explicit-any
type Sb = any;

function normalize(value: string): string {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['']/g, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Safe fragment for PostgREST `ilike.%…%` (strip wildcards / or-separators). */
function sanitizeIlikeTerm(term: string): string {
  return normalize(term).replace(/[%_,.()]/g, " ").replace(/\s+/g, " ").trim();
}

function expandDbTerms(query: string, searchTerms: unknown): string[] {
  const raw: string[] = [];
  if (Array.isArray(searchTerms)) {
    for (const t of searchTerms) raw.push(String(t || ""));
  }
  if (query) raw.push(query);

  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    const n = sanitizeIlikeTerm(r);
    if (!n) continue;
    const add = (t: string) => {
      if (t.length < 2 || seen.has(t)) return;
      seen.add(t);
      out.push(t);
    };
    if (n.length >= 3) add(n);
    // Keep short dish names such as Tô (normalized "to") for exact name/slug lookup.
    else if (n.length === 2) add(n);
    // Do not split "jollof rice" into "rice" or "palm oil" into "oil".
    if (n.includes(" ")) add(n.replace(/\s+/g, "-"));
  }
  return out.slice(0, 14);
}

function haystackContainsTerm(haystack: string, term: string): boolean {
  if (!term || term.length < 2) return false;
  if (term.length >= 5) return haystack.includes(term);
  if (haystack === term) return true;
  const padded = ` ${haystack} `;
  if (padded.includes(` ${term} `)) return true;
  if (term.length >= 5) {
    return padded.split(/\s+/).some((w) => w === term || w.startsWith(term));
  }
  return false;
}

function recipeHaystack(recipe: RecipeRow): string {
  const ingredients = recipe.ingredients;
  let ingText = "";
  if (Array.isArray(ingredients)) {
    ingText = ingredients
      .map((ing) => {
        if (typeof ing === "string") return ing;
        if (ing && typeof ing === "object") {
          const o = ing as RecipeRow;
          return String(o.name || o.ingredient || o.item || o.text || "");
        }
        return "";
      })
      .join(" ");
  }
  const tags = Array.isArray(recipe.tags) ? (recipe.tags as string[]).join(" ") : "";
  const dietary = Array.isArray(recipe.dietary_tags)
    ? (recipe.dietary_tags as string[]).join(" ")
    : "";
  return normalize(
    [
      recipe.name,
      recipe.slug,
      recipe.country,
      recipe.summary,
      recipe.brief_description,
      recipe.category,
      tags,
      dietary,
      ingText,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

function matchesAnyTerm(recipe: RecipeRow, terms: string[]): boolean {
  const haystack = recipeHaystack(recipe);
  const name = normalize(
    [recipe.name, recipe.slug ? String(recipe.slug).replace(/-/g, " ") : ""]
      .filter(Boolean)
      .join(" "),
  );
  return terms.some((raw) => {
    const term = normalize(raw);
    if (term.length <= 2) return haystackContainsTerm(name, term);
    return haystackContainsTerm(haystack, term);
  });
}

function scoreRecipe(recipe: RecipeRow, terms: string[]): number {
  const haystack = recipeHaystack(recipe);
  const name = normalize(String(recipe.name || ""));
  const slug = normalize(String(recipe.slug || "").replace(/-/g, " "));
  let score = 0;
  for (const raw of terms) {
    const term = normalize(raw);
    if (!term) continue;
    if (name === term || slug === term) score += 14;
    else if (name.includes(term)) score += 10;
    else if (slug.includes(term)) score += 8;
    if (haystackContainsTerm(haystack, term)) score += 3;
  }
  return score;
}

function mergeById(rows: RecipeRow[]): RecipeRow[] {
  const map = new Map<string, RecipeRow>();
  for (const row of rows) {
    const id = String(row.id || "");
    if (!id || map.has(id)) continue;
    map.set(id, row);
  }
  return [...map.values()];
}

function applyFilters(dbQuery: Sb, filters: Record<string, unknown> | undefined): Sb {
  let q = dbQuery;
  if (filters?.country) q = q.eq("country", filters.country);
  if (filters?.difficulty) q = q.eq("difficulty", filters.difficulty);
  if (filters?.maxTime) q = q.lte("cook_time", filters.maxTime);
  if (Array.isArray(filters?.dietary) && filters.dietary.length > 0) {
    q = q.overlaps("tags", filters.dietary);
  }
  return q;
}

async function fetchNameMatches(
  supabase: Sb,
  terms: string[],
  filters: Record<string, unknown> | undefined,
): Promise<RecipeRow[]> {
  const parts: string[] = [];
  for (const term of terms) {
    // Short tokens such as "to" (Tô) must not wildcard-match the catalog.
    if (term.length < 3) {
      parts.push(`name.ilike.${term}`);
      parts.push(`slug.ilike.${term}-%`);
      continue;
    }
    // Prefer name/slug; summary catches “peanut stew” style paraphrases.
    parts.push(`name.ilike.%${term}%`);
    parts.push(`slug.ilike.%${term}%`);
    if (term.length >= 4) parts.push(`summary.ilike.%${term}%`);
  }
  if (!parts.length) return [];

  let q = supabase
    .from("recipes")
    .select(LIST_SELECT)
    .or("is_african.eq.true,continent.eq.Africa")
    .or(parts.join(","));
  q = applyFilters(q, filters);

  const { data, error } = await q.limit(NAME_MATCH_LIMIT);
  if (error) {
    console.error("Name-match fetch error:", error);
    throw error;
  }
  return (data || []) as RecipeRow[];
}

async function fetchBrowsePool(
  supabase: Sb,
  filters: Record<string, unknown> | undefined,
): Promise<RecipeRow[]> {
  let q = supabase
    .from("recipes")
    .select(LIST_SELECT)
    .or("is_african.eq.true,continent.eq.Africa");
  q = applyFilters(q, filters);
  const { data, error } = await q
    .order("created_at", { ascending: false })
    .limit(BROWSE_LIMIT);
  if (error) {
    console.error("Browse pool fetch error:", error);
    throw error;
  }
  return (data || []) as RecipeRow[];
}

async function rankWithAi(
  query: string,
  recipes: RecipeRow[],
  lovableApiKey: string,
  aliasHint: string,
): Promise<string[] | null> {
  const recipesSummary = recipes.slice(0, AI_CANDIDATE_LIMIT).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country,
    summary: r.summary || r.brief_description,
    tags: r.tags,
    ingredients: Array.isArray(r.ingredients)
      ? r.ingredients
          .map((i) =>
            typeof i === "string"
              ? i
              : i && typeof i === "object"
                ? String(
                    (i as RecipeRow).name ||
                      (i as RecipeRow).item ||
                      "",
                  )
                : "",
          )
          .filter(Boolean)
          .slice(0, 12)
          .join(", ")
      : "",
    prep_time: r.prep_time,
    cook_time: r.cook_time,
    difficulty: r.difficulty,
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${lovableApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are a recipe search assistant for African cooking. Given a user's natural language query and a list of recipes, return ONLY the IDs of relevant recipes in relevance order as a JSON array. Prefer African dishes matching ingredients, cuisine, diet, time, and local names.${aliasHint}

Return ONLY a JSON array of recipe IDs. Example: ["id1","id2"]`,
            },
            {
              role: "user",
              content: `Query: "${query}"

Available recipes:
${JSON.stringify(recipesSummary)}

Return the most relevant recipe IDs as a JSON array (max 24).`,
            },
          ],
          max_completion_tokens: 400,
        }),
      },
    );

    if (!aiResponse.ok) {
      console.error("AI gateway status:", aiResponse.status);
      return null;
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "[]";
    const relevantIds = JSON.parse(
      content.replace(/```json\n?|\n?```/g, "").trim(),
    );
    if (!Array.isArray(relevantIds) || relevantIds.length === 0) return null;
    return relevantIds.map((id: unknown) => String(id));
  } catch (err) {
    console.error("AI ranking failed/timed out:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, filters, search_terms, suggestion } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    const supabase = createClient(supabaseUrl, supabaseKey);

    const terms: string[] =
      Array.isArray(search_terms) && search_terms.length > 0
        ? search_terms.map((t: string) => normalize(String(t))).filter(Boolean)
        : [normalize(String(query || ""))].filter(Boolean);

    const dbTerms = expandDbTerms(String(query || ""), search_terms);
    const hasQuery = Boolean(query) || terms.length > 0;

    let candidates: RecipeRow[] = [];

    if (hasQuery) {
      // Full-table Africa name/alias match — not limited to newest N rows.
      const nameHits = await fetchNameMatches(supabase, dbTerms, filters);
      candidates = nameHits
        .map((recipe) => ({
          recipe,
          score: scoreRecipe(recipe, terms.length ? terms : dbTerms),
        }))
        .filter(
          (row) =>
            row.score > 0 ||
            matchesAnyTerm(row.recipe, terms.length ? terms : dbTerms),
        )
        .sort((a, b) => b.score - a.score)
        .map((row) => row.recipe);

      // If ilike returned rows but client-side score filtered all out, keep DB hits scored loosely.
      if (!candidates.length && nameHits.length) {
        candidates = nameHits
          .map((recipe) => ({ recipe, score: scoreRecipe(recipe, dbTerms) }))
          .sort((a, b) => b.score - a.score)
          .map((row) => row.recipe);
      }
    } else {
      candidates = await fetchBrowsePool(supabase, filters);
    }

    // Ingredient chips — soft filter when present.
    if (Array.isArray(filters?.ingredients) && filters.ingredients.length > 0) {
      const ingTerms = filters.ingredients
        .map((t: string) => normalize(t))
        .filter(Boolean);
      const withIngredients = candidates.filter((recipe) =>
        matchesAnyTerm(recipe, ingTerms),
      );
      if (withIngredients.length > 0) candidates = withIngredients;
    }

    candidates = mergeById(candidates);

    const aliasHint =
      Array.isArray(search_terms) && search_terms.length > 0
        ? ` Also treat these African dish aliases / spellings as equivalent: ${search_terms
            .slice(0, 12)
            .join(", ")}.`
        : "";

    if (query && lovableApiKey && candidates.length > 0) {
      const relevantIds = await rankWithAi(
        String(query),
        candidates,
        lovableApiKey,
        aliasHint,
      );

      if (relevantIds?.length) {
        const byId = new Map(candidates.map((r) => [String(r.id), r]));
        const rankedRecipes = relevantIds
          .map((id) => byId.get(String(id)))
          .filter(Boolean);

        if (rankedRecipes.length > 0) {
          return new Response(
            JSON.stringify({
              recipes: rankedRecipes,
              ai_enhanced: true,
              query_interpretation: suggestion
                ? `Searched for: ${query} (including “${suggestion}”)`
                : `Searched for: ${query}`,
              suggestion: suggestion || null,
            }),
            {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            },
          );
        }
      }
    }

    // Text fallback: scored name matches only — never dump unrelated recent recipes.
    return new Response(
      JSON.stringify({
        recipes: candidates,
        ai_enhanced: false,
        suggestion: suggestion || null,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Search error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
