import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const LIST_SELECT =
  "id,name,slug,country,summary,brief_description,category,prep_time,cook_time,servings,difficulty,tags,dietary_tags,image_url,calories,protein,carbs,fats,ingredients,steps,created_at,is_african,continent";
const DB_LIMIT = 250;
const AI_CANDIDATE_LIMIT = 40;
const AI_TIMEOUT_MS = 8000;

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

function haystackContainsTerm(haystack: string, term: string): boolean {
  if (!term || term.length < 2) return false;
  if (term.length >= 5) return haystack.includes(term);
  if (haystack === term) return true;
  const padded = ` ${haystack} `;
  if (padded.includes(` ${term} `)) return true;
  if (term.length >= 4) {
    return padded.split(/\s+/).some((w) => w === term || w.startsWith(term));
  }
  return false;
}

function recipeHaystack(recipe: Record<string, unknown>): string {
  const ingredients = recipe.ingredients;
  let ingText = "";
  if (Array.isArray(ingredients)) {
    ingText = ingredients
      .map((ing) => {
        if (typeof ing === "string") return ing;
        if (ing && typeof ing === "object") {
          const o = ing as Record<string, unknown>;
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
      recipe.country,
      recipe.summary,
      recipe.brief_description,
      recipe.category,
      tags,
      dietary,
      ingText,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

function matchesAnyTerm(recipe: Record<string, unknown>, terms: string[]): boolean {
  const haystack = recipeHaystack(recipe);
  return terms.some((term) => haystackContainsTerm(haystack, normalize(term)));
}

function scoreRecipe(recipe: Record<string, unknown>, terms: string[]): number {
  const haystack = recipeHaystack(recipe);
  let score = 0;
  for (const raw of terms) {
    const term = normalize(raw);
    if (!term) continue;
    const name = normalize(String(recipe.name || ""));
    if (name === term) score += 12;
    else if (name.includes(term)) score += 8;
    if (haystackContainsTerm(haystack, term)) score += 3;
  }
  return score;
}

async function rankWithAi(
  query: string,
  recipes: Record<string, unknown>[],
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
              : (i && typeof i === "object"
                  ? String(
                      (i as Record<string, unknown>).name ||
                        (i as Record<string, unknown>).item ||
                        "",
                    )
                  : "")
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

    let dbQuery = supabase
      .from("recipes")
      .select(LIST_SELECT)
      .or("is_african.eq.true,continent.eq.Africa");

    if (filters?.country) {
      dbQuery = dbQuery.eq("country", filters.country);
    }
    if (filters?.difficulty) {
      dbQuery = dbQuery.eq("difficulty", filters.difficulty);
    }
    if (filters?.maxTime) {
      // Total time proxy: cook_time alone was too strict / incomplete.
      dbQuery = dbQuery.lte("cook_time", filters.maxTime);
    }
    if (filters?.dietary && filters.dietary.length > 0) {
      dbQuery = dbQuery.overlaps("tags", filters.dietary);
    }

    const { data: recipes, error: dbError } = await dbQuery
      .order("created_at", { ascending: false })
      .limit(DB_LIMIT);

    if (dbError) {
      console.error("Database error:", dbError);
      throw dbError;
    }

    const pool = recipes || [];
    const terms: string[] =
      Array.isArray(search_terms) && search_terms.length > 0
        ? search_terms.map((t: string) => normalize(String(t))).filter(Boolean)
        : [normalize(String(query || ""))].filter(Boolean);

    const hasQuery = Boolean(query) || terms.length > 0;
    let candidates = pool;

    if (hasQuery) {
      const matched = pool
        .map((recipe) => ({
          recipe,
          score: scoreRecipe(recipe as Record<string, unknown>, terms),
        }))
        .filter(
          (row) =>
            row.score > 0 ||
            matchesAnyTerm(row.recipe as Record<string, unknown>, terms),
        )
        .sort((a, b) => b.score - a.score)
        .map((row) => row.recipe);

      // Prefer text matches for AI ranking; if none, still allow AI over recent pool.
      candidates = matched.length > 0 ? matched : pool.slice(0, AI_CANDIDATE_LIMIT);
    }

    // Ingredient chips from the client — soft filter when present.
    if (Array.isArray(filters?.ingredients) && filters.ingredients.length > 0) {
      const ingTerms = filters.ingredients.map((t: string) => normalize(t)).filter(Boolean);
      const withIngredients = candidates.filter((recipe) =>
        matchesAnyTerm(recipe as Record<string, unknown>, ingTerms),
      );
      if (withIngredients.length > 0) candidates = withIngredients;
    }

    const aliasHint =
      Array.isArray(search_terms) && search_terms.length > 0
        ? ` Also treat these African dish aliases / spellings as equivalent: ${search_terms
            .slice(0, 12)
            .join(", ")}.`
        : "";

    if (query && lovableApiKey && candidates.length > 0) {
      const relevantIds = await rankWithAi(
        String(query),
        candidates as Record<string, unknown>[],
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

    // Fast synonym/typo fallback — already scored candidates, or full pool.
    let filteredRecipes = hasQuery ? candidates : pool;
    if (hasQuery && filteredRecipes === pool) {
      filteredRecipes = pool.filter((recipe) =>
        matchesAnyTerm(recipe as Record<string, unknown>, terms),
      );
    }

    return new Response(
      JSON.stringify({
        recipes: filteredRecipes,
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
