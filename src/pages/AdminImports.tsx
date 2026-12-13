import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

interface ImportBatch {
  id: string;
  name: string;
  source: string;
  source_license: string | null;
  status: string;
  created_at: string;
}

export default function AdminImports() {
  const [rows, setRows] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    type LooseDb = {
      from: (table: string) => {
        select: (cols: string) => {
          order: (col: string, opts: { ascending: boolean }) => {
            limit: (n: number) => Promise<{ data: ImportBatch[] | null; error: { message: string } | null }>;
          };
        };
      };
    };
    const { data, error } = await (supabase as unknown as LooseDb)
      .from("import_batches")
      .select("id,name,source,source_license,status,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (!error && data) setRows(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta
        title="Import batches | Admin"
        description="Review staging import batches before publish."
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl flex-1 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Import batches (T24)</CardTitle>
            <p className="text-sm text-muted-foreground">
              Load data with{" "}
              <code className="text-xs">node scripts/import-batch.mjs --source file.json</code>.
              Rows stay in staging until a reviewer publishes.
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No batches yet (apply T24 migration first).</p>
            ) : (
              <ul className="space-y-3">
                {rows.map((b) => (
                  <li
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3"
                  >
                    <div>
                      <p className="font-medium">{b.name}</p>
                      <p className="text-xs text-muted-foreground">{b.source}</p>
                    </div>
                    <Badge variant="secondary">{b.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 text-sm">
              <Link to="/admin/data-quality" className="text-primary underline-offset-4 hover:underline">
                Data quality
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}