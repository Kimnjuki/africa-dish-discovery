/**
 * Repeatable admin backfill: recipes.ingredients JSON → recipe_ingredients.
 * The database function sync_recipe_ingredients_from_json() does the parsing and matching, the same
 * one that runs whenever a recipe is saved.
 *
 * Auth: Authorization Bearer must equal BACKFILL_SECRET or service role key.
 *
 * POST JSON: { "dry_run"?: boolean, "limit"?: number, "offset"?: number }
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-backfill-secret",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const backfillSecret = Deno.env.get("BACKFILL_SECRET") || serviceKey;
    if (!serviceKey || !supabaseUrl) return json({ error: "Missing service role env" }, 500);

    const auth = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ||
      req.headers.get("x-backfill-secret") || "";
    if (!auth || auth !== backfillSecret) return json({ error: "Unauthorized" }, 401);

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const limit = Math.min(Math.max(Number(body?.limit) || 500, 1), 1000);
    const offset = Math.max(Number(body?.offset) || 0, 0);

    const sb = createClient(supabaseUrl, serviceKey);
    const { data: recipes, error } = await sb
      .from("recipes").select("id").order("id").range(offset, offset + limit - 1);
    if (error) throw error;

    let lines = 0;
    if (!body?.dry_run) {
      for (const recipe of recipes || []) {
        const { data, error: syncError } = await sb.rpc("sync_recipe_ingredients_from_json", { p_recipe: recipe.id });
        if (syncError) throw syncError;
        lines += Number(data) || 0;
      }
    }
    const { count: unmatched } = await sb
      .from("recipe_ingredients").select("id", { count: "exact", head: true }).is("ingredient_id", null);

    return json({
      dry_run: Boolean(body?.dry_run),
      recipes: (recipes || []).length,
      lines,
      unmatched_total: unmatched,
      next_offset: (recipes || []).length === limit ? offset + limit : null,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
