/**
 * T34: Fetch meal-plan candidates (hard allergy constraints in SQL).
 */
import { supabase } from "@/integrations/supabase/client";

export interface MealPlanCandidate {
  recipe_id: string;
  country_id: string | null;
  total_time_minutes: number | null;
  course: string | null;
  pantry_coverage: number;
  allergen_coverage: number;
}

export async function fetchMealPlanCandidates(
  userId: string,
  maxMinutes?: number | null
): Promise<MealPlanCandidate[]> {
  const rpc = supabase.rpc as (
    fn: string,
    args: Record<string, unknown>
  ) => ReturnType<typeof supabase.rpc>;
  const { data, error } = await rpc("meal_plan_candidates", {
    p_user: userId,
    p_max_minutes: maxMinutes ?? null,
  });
  if (error) {
    console.warn("[meal-planner] meal_plan_candidates", error.message);
    return [];
  }
  return (data ?? []) as MealPlanCandidate[];
}