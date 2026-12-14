/**
 * T32: Multi-recipe shopping list RPC wrappers.
 */
import { supabase } from "@/integrations/supabase/client";

const rpc = supabase.rpc as (
  fn: string,
  args: Record<string, unknown>
) => ReturnType<typeof supabase.rpc>;

export async function createShoppingListFromRecipes(
  recipeIds: string[],
  listName = "Shopping list"
): Promise<{ listId: string | null; error?: string }> {
  if (!recipeIds.length) return { listId: null, error: "No recipes selected" };
  const { data, error } = await rpc("create_shopping_list_from_recipes", {
    p_recipe_ids: recipeIds,
    p_list_name: listName,
  });
  if (error) return { listId: null, error: error.message };
  return { listId: (data as string) || null };
}

export async function markShoppingItemPurchased(itemId: string): Promise<string | null> {
  const { error } = await rpc("mark_shopping_item_purchased", { p_item: itemId });
  return error?.message ?? null;
}