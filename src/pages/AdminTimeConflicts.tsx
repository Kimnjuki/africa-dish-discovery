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

type ConflictRow = {
  id: string;
  slug: string;
  name: string;
  status: string | null;
  prep_time: number | null;
  prep_time_minutes: number | null;
  cook_time: number | null;
  cook_time_minutes: number | null;
  prep_conflict: boolean | null;
  cook_conflict: boolean | null;
};

export default function AdminTimeConflicts() {
  const { toast } = useToast();
  const [rows, setRows] = useState<ConflictRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("recipe_time_conflicts")
      .select(
        "id,slug,name,status,prep_time,prep_time_minutes,cook_time,cook_time_minutes,prep_conflict,cook_conflict"
      )
      .limit(200);
    if (error) {
      toast({
        title: "Failed to load time conflicts",
        description: error.message,
        variant: "destructive",
      });
      setRows([]);
    } else {
      setRows((data || []) as ConflictRow[]);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const resolve = async (
    row: ConflictRow,
    choice: "legacy" | "canonical"
  ) => {
    const note = (notes[row.id] || "").trim();
    if (!note) {
      toast({
        title: "Source note required",
        description: "Record where the chosen times came from.",
        variant: "destructive",
      });
      return;
    }
    setBusyId(row.id);
    try {
      const prep =
        choice === "legacy"
          ? row.prep_time
          : row.prep_time_minutes;
      const cook =
        choice === "legacy"
          ? row.cook_time
          : row.cook_time_minutes;

      const stamp = `[T12 time resolve ${choice}] ${note}`;
      const { data: existing } = await supabase
        .from("recipes")
        .select("rights_notes")
        .eq("id", row.id)
        .maybeSingle();
      const prior = (existing?.rights_notes || "").trim();
      const { error } = await supabase
        .from("recipes")
        .update({
          prep_time_minutes: prep,
          cook_time_minutes: cook,
          // Keep legacy in sync so the conflict view clears
          prep_time: prep,
          cook_time: cook,
          rights_notes: prior ? `${prior}\n${stamp}` : stamp,
        })
        .eq("id", row.id);
      if (error) throw error;
      toast({ title: "Times resolved", description: row.name });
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

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta title="Time conflicts | Admin" noIndex />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl tracking-tight">Time conflicts</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Legacy prep_time/cook_time disagree with *_minutes. Choose one side and cite a source (D3).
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
            {rows.map((row) => (
              <li key={row.id} className="rounded-md border p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Link to={`/recipe/${row.slug}`} className="font-medium hover:underline">
                    {row.name}
                  </Link>
                  <Badge variant="secondary">{row.status || "—"}</Badge>
                  {row.prep_conflict ? <Badge variant="destructive">prep</Badge> : null}
                  {row.cook_conflict ? <Badge variant="destructive">cook</Badge> : null}
                </div>
                <div className="mb-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div className="rounded border p-2">
                    <div className="text-xs text-muted-foreground">Legacy</div>
                    <div>Prep {row.prep_time ?? "—"} · Cook {row.cook_time ?? "—"}</div>
                  </div>
                  <div className="rounded border p-2">
                    <div className="text-xs text-muted-foreground">Canonical (*_minutes)</div>
                    <div>
                      Prep {row.prep_time_minutes ?? "—"} · Cook {row.cook_time_minutes ?? "—"}
                    </div>
                  </div>
                </div>
                <Input
                  placeholder="Source note (required) — e.g. TasteAtlas / editorial estimate"
                  value={notes[row.id] || ""}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [row.id]: e.target.value }))
                  }
                  className="mb-3"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === row.id}
                    onClick={() => void resolve(row, "canonical")}
                  >
                    Keep *_minutes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === row.id}
                    onClick={() => void resolve(row, "legacy")}
                  >
                    Keep legacy
                  </Button>
                </div>
              </li>
            ))}
            {rows.length === 0 ? (
              <li className="py-10 text-center text-sm text-muted-foreground">
                No time conflicts. Queue is clear.
              </li>
            ) : null}
          </ul>
        )}
      </main>
      <Footer />
    </div>
  );
}
