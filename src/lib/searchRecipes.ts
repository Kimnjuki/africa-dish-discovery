/**
 * searchRecipes.ts
 * Client-side helper that calls the `search_recipes` Postgres RPC when it is
 * available, with an automatic fallback to a simple `ilike` on `recipes.name`.
 *
 * Usage:
 *   import { searchRecipes } from "@/lib/searchRecipes";
 *   const results = await searchRecipes({ query: "jollof", limit: 20 });
 */

import { supabase } from "@/integrations/supabase/client";
import { CULTURAL_NOTE_SLUG_FILTER } from "@/lib/culturalNotePages.mjs";

export interface SearchParams {
  query: string;
  /** Filter by country UUID (T10 countries table). */
  country?: string;
  /** Filter by diet slugs (all must match; e.g. ["vegan", "gluten-free"]). */
  diet?: string[];
  /** Upper bound on total_time_minutes. */
  maxMinutes?: number;
  limit?: number;
  offset?: number;
}

export interface SearchResultRow {
  recipe_id: string;
  rank: number;
  matched_via: "name_exact" | "fulltext" | "fuzzy" | "ilike_fallback";
}

export interface SearchRecipesResult {
  rows: SearchResultRow[];
  /** true when the full-text RPC was used; false when the ilike fallback ran */
  usedFullText: boolean;
  error?: string;
}

/**
 * Call `public.search_recipes` RPC.  Returns null if the function does not
 * exist yet (pre-T17 DB) so the caller can fall back gracefully.
 */
async function callSearchRpc(params: SearchParams): Promise<SearchResultRow[] | null> {
  const rpc = supabase.rpc as (
    fn: string,
    args: Record<string, unknown>
  ) => ReturnType<typeof supabase.rpc>;
  const { data, error } = await rpc("search_recipes", {
    p_query:       params.query,
    p_country:     params.country     ?? null,
    p_diet:        params.diet        ?? null,
    p_max_minutes: params.maxMinutes  ?? null,
    p_limit:       params.limit       ?? 24,
    p_offset:      params.offset      ?? 0,
  });

  if (error) {
    // "Could not find the function" → RPC not deployed yet
    if (
      error.code === "PGRST202" ||
      error.message?.includes("Could not find the function") ||
      error.message?.includes("does not exist")
    ) {
      return null; // trigger fallback
    }
    throw error;
  }

  return (data as unknown as Array<{ recipe_id: string; rank: number; matched_via: string }>).map(
    (row) => ({
      recipe_id:   row.recipe_id,
      rank:        row.rank,
      matched_via: row.matched_via as SearchResultRow["matched_via"],
    })
  );
}

/**
 * Fallback: simple case-insensitive name search using `ilike`.
 * Returns results ranked by name similarity (exact first, then prefix, then contains).
 */
async function ilikeFallback(params: SearchParams): Promise<SearchResultRow[]> {
  const q = params.query.trim();
  const { data, error } = await supabase
    .from("recipes")
    .select("id, name")
    .not("slug", "in", CULTURAL_NOTE_SLUG_FILTER)
    .eq("status", "published")
    .ilike("name", `%${q}%`)
    .order("name")
    .range(params.offset ?? 0, (params.offset ?? 0) + (params.limit ?? 24) - 1);

  if (error) throw error;

  const qLower = q.toLowerCase();
  return (data ?? []).map((row) => {
    const nameLower = (row.name ?? "").toLowerCase();
    const rank =
      nameLower === qLower           ? 2.0
      : nameLower.startsWith(qLower) ? 1.5
      :                                1.0;
    return { recipe_id: row.id, rank, matched_via: "ilike_fallback" as const };
  }).sort((a, b) => b.rank - a.rank);
}

/**
 * Search recipes using the best available strategy.
 *
 * 1. Tries `search_recipes` RPC (T17 full-text + trigram).
 * 2. Falls back to `ilike` on `recipes.name` if the RPC is not yet deployed.
 */
export async function searchRecipes(params: SearchParams): Promise<SearchRecipesResult> {
  if (!params.query?.trim()) {
    return { rows: [], usedFullText: false };
  }

  try {
    const rpcRows = await callSearchRpc(params);
    if (rpcRows !== null) {
      return { rows: rpcRows, usedFullText: true };
    }
    // RPC not available → fall back
    const fallbackRows = await ilikeFallback(params);
    return { rows: fallbackRows, usedFullText: false };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Last-resort: return empty with error info
    return { rows: [], usedFullText: false, error: message };
  }
}
