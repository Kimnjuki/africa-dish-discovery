import { supabase } from "@/integrations/supabase/client";
import { isUniqueViolation, uniqueViolationMessage } from "@/lib/api/uniqueConstraint";

export type FavoriteResult =
  | { ok: true; already: boolean }
  | { ok: false; message: string };

/** Upsert-style favorite add; treats 23505 as success (already favorited). */
export async function addFavorite(opts: {
  userId: string;
  recipeId: string;
  collectionName?: string | null;
}): Promise<FavoriteResult> {
  const collection_name = opts.collectionName ?? "";
  const { error } = await supabase.from("favorites").insert({
    user_id: opts.userId,
    recipe_id: opts.recipeId,
    collection_name,
  });

  if (!error) return { ok: true, already: false };
  if (isUniqueViolation(error)) return { ok: true, already: true };
  return {
    ok: false,
    message: uniqueViolationMessage(error, "Failed to add to favorites"),
  };
}
