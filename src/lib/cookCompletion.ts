import { supabase } from "@/integrations/supabase/client";
import { track, EVENTS } from "@/lib/analytics";

const FIRST_COOK_KEY = "lq_activation_first_cook";

/** Best-effort passport stamp after finishing a dish in cook mode. */
export async function awardPassportStamp(opts: {
  dishId?: string | null;
  regionId?: string | null;
}): Promise<{ ok: boolean; reason?: string }> {
  if (!opts.dishId) return { ok: false, reason: "no_dish" };
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, reason: "auth" };

    const { data: existing } = await supabase
      .from("user_passport_stamps")
      .select("id")
      .eq("user_id", user.id)
      .eq("dish_id", opts.dishId)
      .maybeSingle();
    if (existing?.id) return { ok: true };

    const { error } = await supabase.from("user_passport_stamps").insert({
      user_id: user.id,
      dish_id: opts.dishId,
      region_id: opts.regionId || null,
    });
    if (error) return { ok: false, reason: error.message };

    try {
      if (!localStorage.getItem(FIRST_COOK_KEY)) {
        localStorage.setItem(FIRST_COOK_KEY, new Date().toISOString());
        track(EVENTS.ACTIVATION_FIRST_COOK, {
          dish_id: opts.dishId,
          region_id: opts.regionId || null,
        });
      }
    } catch {
      /* ignore storage */
    }

    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "unknown" };
  }
}

/** Quick 1–5 star “I made this” review from cook completion. */
export async function submitQuickCookRating(opts: {
  recipeId: string;
  rating: number;
}): Promise<{ ok: boolean; reason?: string }> {
  if (!opts.recipeId || opts.rating < 1 || opts.rating > 5) {
    return { ok: false, reason: "invalid" };
  }
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, reason: "auth" };

    const { data: existing } = await supabase
      .from("recipe_reviews")
      .select("id")
      .eq("recipe_id", opts.recipeId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await supabase
        .from("recipe_reviews")
        .update({
          rating: opts.rating,
          made_it: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (error) return { ok: false, reason: error.message };
      return { ok: true };
    }

    const { error } = await supabase.from("recipe_reviews").insert({
      recipe_id: opts.recipeId,
      user_id: user.id,
      rating: opts.rating,
      made_it: true,
      moderation_status: "approved",
    });
    if (error) return { ok: false, reason: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "unknown" };
  }
}
