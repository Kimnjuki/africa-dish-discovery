import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type QueueRow = {
  id: string;
  recipe_id: string;
  line_no: number;
  raw_text: string;
  parsed: {
    name?: string;
    quantity_numeric?: number | null;
    unit_normalized?: string | null;
    preparation_note?: string | null;
  } | null;
  candidate_ingredient_ids: string[] | null;
  status: string;
  created_at: string;
  recipes?: { slug: string; name: string } | null;
};

type IngredientOpt = { id: string; name: string; slug: string | null };

export default function AdminIngredientParseQueue() {
  const { toast } = useToast();
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pickers, setPickers] = useState<Record<string, string>>({});
  const [search, setSearch] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<Record<string, IngredientOpt[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("recipe_ingredient_parse_queue")
      .select(
        "id,recipe_id,line_no,raw_text,parsed,candidate_ingredient_ids,status,created_at,recipes(slug,name)"
      )
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) {
      toast({
        title: "Failed to load parse queue",
        description: error.message,
        variant: "destructive",
      });
      setRows([]);
    } else {
      setRows((data || []) as unknown as QueueRow[]);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const searchIngredients = async (rowId: string, q: string) => {
    setSearch((prev) => ({ ...prev, [rowId]: q }));
    if (!q.trim()) {
      setOptions((prev) => ({ ...prev, [rowId]: [] }));
      return;
    }
    const { data } = await supabase
      .from("ingredients")
      .select("id,name,slug")
      .ilike("name", `%${q.trim()}%`)
      .limit(12);
    setOptions((prev) => ({ ...prev, [rowId]: (data || []) as IngredientOpt[] }));
  };

  const resolveRow = async (row: QueueRow, ingredientId: string) => {
    setBusyId(row.id);
    try {
      // The line is already in recipe_ingredients; this links it to the registry ingredient.
      const { error } = await supabase.rpc("resolve_recipe_ingredient_line", {
        p_queue_id: row.id,
        p_ingredient_id: ingredientId,
      });
      if (error) throw new Error(error.message);

      toast({ title: "Line resolved", description: row.raw_text });
      await load();
    } catch (e) {
      toast({
        title: "Resolve failed",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const rejectRow = async (row: QueueRow) => {
    setBusyId(row.id);
    try {
      // No ingredient: the line stays on the recipe, just without a registry match.
      const { error } = await supabase.rpc("resolve_recipe_ingredient_line", {
        p_queue_id: row.id,
        p_ingredient_id: null,
      });
      if (error) throw new Error(error.message);
      await load();
    } catch (e) {
      toast({
        title: "Reject failed",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta title="Ingredient parse queue | Admin" description="Review ingredient parse candidates." noIndex />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl tracking-tight">Ingredient parse queue</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Recipe lines with no matching ingredient yet. Pick a match, or reject to leave the line
              as written. Neither choice changes the recipe text.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ul className="space-y-4">
            {rows.map((row) => {
              const recipe = Array.isArray(row.recipes) ? row.recipes[0] : row.recipes;
              return (
                <li key={row.id} className="rounded-md border p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    {recipe ? (
                      <Link
                        to={`/recipe/${recipe.slug}`}
                        className="font-medium hover:underline"
                      >
                        {recipe.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{row.recipe_id}</span>
                    )}
                    <Badge variant="secondary">line {row.line_no}</Badge>
                    {row.parsed?.name ? (
                      <Badge variant="outline">{row.parsed.name}</Badge>
                    ) : null}
                  </div>
                  <p className="mb-3 text-sm">{row.raw_text}</p>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Input
                      placeholder="Search ingredients…"
                      value={search[row.id] || ""}
                      onChange={(e) => void searchIngredients(row.id, e.target.value)}
                      className="max-w-xs"
                    />
                    <Button
                      size="sm"
                      disabled={!pickers[row.id] || busyId === row.id}
                      onClick={() => void resolveRow(row, pickers[row.id])}
                    >
                      Attach selected
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === row.id}
                      onClick={() => void rejectRow(row)}
                    >
                      Reject
                    </Button>
                  </div>
                  {(options[row.id] || []).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {options[row.id].map((opt) => (
                        <Button
                          key={opt.id}
                          size="sm"
                          variant={pickers[row.id] === opt.id ? "default" : "secondary"}
                          onClick={() =>
                            setPickers((prev) => ({ ...prev, [row.id]: opt.id }))
                          }
                        >
                          {opt.name}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                  {(row.candidate_ingredient_ids || []).length > 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Candidates: {(row.candidate_ingredient_ids || []).length} from resolver
                    </p>
                  ) : null}
                </li>
              );
            })}
            {rows.length === 0 ? (
              <li className="py-10 text-center text-sm text-muted-foreground">
                Parse queue is empty.
              </li>
            ) : null}
          </ul>
        )}
      </main>
      <Footer />
    </div>
  );
}
