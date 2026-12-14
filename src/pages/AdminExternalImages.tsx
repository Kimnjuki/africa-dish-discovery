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

type AuditRow = {
  host: string | null;
  recipes: number;
  sample_slugs: string[] | null;
};

type LooseDb = {
  from: (table: string) => {
    select: (cols: string) => Promise<{
      data: AuditRow[] | null;
      error: { message: string } | null;
    }>;
  };
};

function formatSlugs(slugs: unknown): string {
  if (Array.isArray(slugs)) return slugs.filter(Boolean).join(", ");
  if (typeof slugs === "string") return slugs;
  return "—";
}

export default function AdminExternalImages() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase as unknown as LooseDb)
      .from("external_image_audit")
      .select("host,recipes,sample_slugs");
    if (!error && data) {
      const sorted = [...data].sort((a, b) => (b.recipes ?? 0) - (a.recipes ?? 0));
      setRows(sorted);
    } else {
      setRows([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalExternal = rows.reduce((sum, r) => sum + (r.recipes ?? 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PageMeta
        title="External image audit — LadhaQuest admin"
        description="Recipe hero images hosted outside LadhaQuest storage, for T22 migration planning."
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 pt-24 pb-16">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold tracking-tight">External images (T22)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Published recipes should use Supabase storage. This view lists non-storage{" "}
            <code className="text-xs">image_url</code> hosts.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Host audit</CardTitle>
            <p className="text-sm text-muted-foreground">
              {loading ? "Loading…" : `${rows.length} hosts · ${totalExternal} recipes with external URLs`}
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No external hosts (apply T22 migration or all images on storage).
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Host</TableHead>
                    <TableHead className="text-right">Recipes</TableHead>
                    <TableHead>Sample slugs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.host ?? "unknown"}>
                      <TableCell className="font-mono text-sm">{row.host ?? "—"}</TableCell>
                      <TableCell className="text-right">{row.recipes}</TableCell>
                      <TableCell className="max-w-xl text-xs text-muted-foreground">
                        {formatSlugs(row.sample_slugs)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            <div className="mt-6 rounded-md border border-border/60 bg-muted/30 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">T22 migrate-images dry-run</p>
              <p className="mt-1">
                Export CSV to review licence verdicts before migrating:{" "}
                <code className="text-xs">node scripts/migrate-images.mjs</code>
              </p>
            </div>

            <p className="mt-4 text-sm">
              <Link to="/admin/data-quality" className="text-primary underline-offset-4 hover:underline">
                Data quality scorecard
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}