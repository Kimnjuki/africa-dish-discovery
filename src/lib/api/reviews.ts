import { supabase } from "@/integrations/supabase/client";
import { isUniqueViolation, uniqueViolationMessage } from "@/lib/api/uniqueConstraint";

export type ReviewPayload = {
  rating: number;
  review_text?: string | null;
  made_it?: boolean;
  cooked_photo_url?: string | null;
  moderation_status?: string;
};

export type ReviewResult =
  | { ok: true; updated: boolean }
  | { ok: false; message: string };

/** Insert or update the caller's single review for a recipe (T16 unique key). */
export async function upsertRecipeReview(opts: {
  userId: string;
  recipeId: string;
  payload: ReviewPayload;
}): Promise<ReviewResult> {
  const row = {
    recipe_id: opts.recipeId,
    user_id: opts.userId,
    rating: opts.payload.rating,
    review_text: opts.payload.review_text ?? null,
    made_it: opts.payload.made_it ?? true,
    cooked_photo_url: opts.payload.cooked_photo_url ?? null,
    moderation_status: opts.payload.moderation_status ?? "approved",
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("recipe_reviews").upsert(row, {
    onConflict: "recipe_id,user_id",
  });

  if (!error) return { ok: true, updated: true };

  // Pre-migration fallback: try insert then update on unique clash
  if (isUniqueViolation(error) || /onConflict|unique/i.test(error.message || "")) {
    const { data: existing } = await supabase
      .from("recipe_reviews")
      .select("id")
      .eq("recipe_id", opts.recipeId)
      .eq("user_id", opts.userId)
      .maybeSingle();

    if (existing?.id) {
      const { error: upErr } = await supabase
        .from("recipe_reviews")
        .update({
          rating: row.rating,
          review_text: row.review_text,
          made_it: row.made_it,
          cooked_photo_url: row.cooked_photo_url,
          moderation_status: row.moderation_status,
          updated_at: row.updated_at,
        })
        .eq("id", existing.id);
      if (upErr) {
        return {
          ok: false,
          message: uniqueViolationMessage(upErr, "Failed to update review"),
        };
      }
      return { ok: true, updated: true };
    }

    const { error: insErr } = await supabase.from("recipe_reviews").insert(row);
    if (!insErr) return { ok: true, updated: false };
    if (isUniqueViolation(insErr)) {
      return {
        ok: false,
        message: uniqueViolationMessage(
          insErr,
          "You already reviewed this recipe"
        ),
      };
    }
    return { ok: false, message: insErr.message || "Failed to save review" };
  }

  return {
    ok: false,
    message: uniqueViolationMessage(error, "Failed to save review"),
  };
}
