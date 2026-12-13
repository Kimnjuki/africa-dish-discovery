/**
 * T14 app wiring — read structured steps from `recipe_steps` when migrated.
 * Soft-fails when the table is missing (pre-migration environments).
 */

import { supabase } from "@/integrations/supabase/client";
import { itemText, toList } from "@/lib/recipeText";
import type { StepValue } from "@/types/content";

export type RecipeStepRow = {
  id: string;
  recipe_id: string;
  step_number: number;
  instruction: string;
  duration_seconds?: number | null;
  temperature_c?: number | null;
  heat_note?: string | null;
  created_at?: string;
};

function isMissingRecipeStepsTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205" || error.code === "PGRST116") return true;
  return /recipe_steps/i.test(error.message || "");
}

/**
 * Load ordered step rows for a recipe. Returns `null` when the table is unavailable.
 */
export async function fetchRecipeSteps(recipeId: string): Promise<RecipeStepRow[] | null> {
  if (!recipeId) return null;
  try {
    const { data, error } = await supabase
      .from("recipe_steps")
      .select("*")
      .eq("recipe_id", recipeId)
      .order("step_number", { ascending: true });

    if (error) {
      if (isMissingRecipeStepsTable(error)) return null;
      console.warn("fetchRecipeSteps:", error.message);
      return null;
    }
    return (data as RecipeStepRow[]) ?? [];
  } catch {
    return null;
  }
}

/**
 * Normalise DB rows or legacy `recipes.steps` JSON into plain instruction strings
 * (cook-mode display, print, JSON-LD helpers).
 */
export function normalizeStepsForCookMode(
  source: RecipeStepRow[] | StepValue[] | unknown | null | undefined
): string[] {
  if (!source) return [];

  if (Array.isArray(source) && source.length > 0) {
    const head = source[0];
    if (
      typeof head === "object" &&
      head !== null &&
      "step_number" in head &&
      "instruction" in head
    ) {
      return (source as RecipeStepRow[])
        .slice()
        .sort((a, b) => a.step_number - b.step_number)
        .map((r) => r.instruction.trim())
        .filter(Boolean);
    }
  }

  return toList(source).map(itemText).filter(Boolean);
}

/** Map `recipe_steps` rows into the legacy StepValue shape consumed by cook mode. */
export function recipeStepsToStepValues(rows: RecipeStepRow[]): StepValue[] {
  return [...rows]
    .sort((a, b) => a.step_number - b.step_number)
    .map((r) => ({
      step: r.step_number,
      instruction: r.instruction,
      ...(r.duration_seconds != null ? { duration_seconds: r.duration_seconds } : {}),
    }));
}