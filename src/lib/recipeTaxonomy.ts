/**
 * T15: Read safe taxonomy terms (derived/verified diets only for filters).
 */
import { supabase } from "@/integrations/supabase/client";

export interface RecipeDietTerm {
  slug: string;
  label: string;
}

const db = supabase as unknown as {
  from: (table: string) => ReturnType<typeof supabase.from>;
};

/** Diet slugs on a recipe that are safe to show or filter (not legacy_claim). */
export async function fetchRecipeDietTerms(recipeId: string): Promise<RecipeDietTerm[]> {
  const { data, error } = await db
    .from("recipe_terms")
    .select("verification, taxonomy_terms!inner(slug,label,type)")
    .eq("recipe_id", recipeId);

  if (error || !data) return [];

  return (data as Array<{
    verification: string;
    taxonomy_terms: { slug: string; label: string; type: string };
  }>)
    .filter(
      (row) =>
        row.taxonomy_terms?.type === "diet" &&
        ["derived", "verified"].includes(row.verification)
    )
    .map((row) => ({
      slug: row.taxonomy_terms.slug,
      label: row.taxonomy_terms.label,
    }));
}

/** Batch load diet slugs for many recipes (for index filters). */
export async function fetchDietTermsByRecipeIds(
  recipeIds: string[]
): Promise<Map<string, RecipeDietTerm[]>> {
  const out = new Map<string, RecipeDietTerm[]>();
  if (!recipeIds.length) return out;

  const { data, error } = await db
    .from("recipe_terms")
    .select("recipe_id, verification, taxonomy_terms!inner(slug,label,type)")
    .in("recipe_id", recipeIds);

  if (error || !data) return out;

  for (const row of data as Array<{
    recipe_id: string;
    verification: string;
    taxonomy_terms: { slug: string; label: string; type: string };
  }>) {
    if (
      row.taxonomy_terms?.type !== "diet" ||
      !["derived", "verified"].includes(row.verification)
    ) {
      continue;
    }
    const list = out.get(row.recipe_id) ?? [];
    list.push({ slug: row.taxonomy_terms.slug, label: row.taxonomy_terms.label });
    out.set(row.recipe_id, list);
  }
  return out;
}