import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2 } from "lucide-react";

type DuplicateRow = {
  name_key: string;
  country_id: string | null;
  dish_ids: string[];
  n: number;
};

type RecipeNoDish = {
  id: string;
  slug: string;
  name: string;
  country_id: string | null;
};

type LooseDb = {
  from: (table: string) => {
    select: (cols: string) => {
      limit: (n: number) => Promise<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
      order: (
        col: string,
        opts: { ascending: boolean }
      ) => {
        limit: (n: number) => Promise<{
          data: unknown[] | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
};

function formatDishIds(ids: unknown): string {
  if (Array.isArray(ids)) return ids.join(", ");
  if (typeof ids === "string") return ids;
  return "—";
}

export default function AdminDishDedup() {
  const [dupes, setDupes] = useState<DuplicateRow[]>([]);
  const [orphans, setOrphans] = useState<RecipeNoDish[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const db = supabase as unknown as LooseDb;
    const [dupRes, orphanRes] = await Promise.all([
      db.from("duplicate_dishes").select("name_key,country_id,dish_ids,n").limit(50),
      db
        .from("recipes_without_dish")
        .select("id,slug,name,country_id")
        .order("slug", { ascending: true })
        .limit(50),
    ]);
    if (!dupRes.error && dupRes.data) setDupes(dupRes.data as DuplicateRow[]);
    else setDupes([]);
    if (!orphanRes.error && orphanRes.data) setOrphans(orphanRes.data as RecipeNoDish[]);
    else setOrphans([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PageMeta
        title="Dish deduplication — LadhaQuest admin"
        description="Review duplicate dishes and recipes missing dish links before merge scripts run."
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 pt-24 pb-16">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold tracking-tight">Dish dedup (T23)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Empty <code className="text-xs">duplicate_dishes</code> and clear{" "}
            <code className="text-xs">recipes_without_dish</code> for published recipes.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Duplicate dishes (top 50)</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Same <code className="text-xs">lower(name)</code> + <code className="text-xs">country_id</code>.
                </p>
              </CardHeader>
              <CardContent>
                {dupes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No duplicate groups (apply T23 migration first).</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name key</TableHead>
                        <TableHead>Country</TableHead>
                        <TableHead className="text-right">N</TableHead>
                        <TableHead>Dish IDs</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dupes.map((row) => (
                        <TableRow key={`${row.name_key}-${row.country_id ?? "null"}`}>
                          <TableCell className="font-medium">{row.name_key}</TableCell>
                          <TableCell className="text-muted-foreground text-xs">
                            {row.country_id ?? "—"}
                          </TableCell>
                          <TableCell className="text-right">{row.n}</TableCell>
                          <TableCell className="max-w-md truncate text-xs font-mono">
                            {formatDishIds(row.dish_ids)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recipes without dish (top 50)</CardTitle>
              </CardHeader>
              <CardContent>
                {orphans.length === 0 ? (
                  <p className="text-sm text-muted-foreground">All recipes have a dish_id.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Slug</TableHead>
                        <TableHead>Country</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orphans.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell>
                            <Link to={`/recipe/${row.slug}`} className="hover:underline">
                              {row.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{row.slug}</TableCell>
                          <TableCell className="text-xs">{row.country_id ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Merge script</CardTitle>
              </CardHeader>
              <CardContent className="prose prose-sm dark:prose-invert max-w-none">
                <p>
                  Keeps the oldest dish per group and re-points <code>recipes.dish_id</code>, then deletes
                  duplicates.
                </p>
                <ul>
                  <li>
                    Dry run:{" "}
                    <code>node scripts/merge-duplicate-dishes.mjs --dry-run</code>
                  </li>
                  <li>
                    Apply: <code>node scripts/merge-duplicate-dishes.mjs</code>
                  </li>
                </ul>
                <p className="not-prose text-sm">
                  <Link to="/admin/data-quality" className="text-primary underline-offset-4 hover:underline">
                    Data quality scorecard
                  </Link>
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}