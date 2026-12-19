import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  buildUserDataExport,
  downloadBlob,
  exportRecipeBoxCsv,
  exportToJsonBlob,
} from "@/lib/userDataExport";
import { Download, FileJson, FileSpreadsheet, Shield } from "lucide-react";
import { toast } from "sonner";

const DataExport = () => {
  const handleJson = () => {
    const data = buildUserDataExport();
    downloadBlob(exportToJsonBlob(data), `ladhaquest-export-${data.exportedAt.slice(0, 10)}.json`);
    toast.success("JSON export downloaded");
  };

  const handleCsv = () => {
    const data = buildUserDataExport();
    downloadBlob(exportRecipeBoxCsv(data), `ladhaquest-recipe-box-${data.exportedAt.slice(0, 10)}.csv`);
    toast.success("CSV export downloaded");
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Download My Data | LadhaQuest"
        description="Export your LadhaQuest recipe box, pantry snapshot, meal plans, and cook packs. No lock-in."
        canonical="https://www.ladhaquest.com/download-my-data"
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-2xl px-4 pb-16 pt-24 sm:px-6">
        <h1 className="mb-3 flex items-center gap-2 text-3xl font-bold">
          <Shield className="h-8 w-8 text-primary" />
          Download my data
        </h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          Unlike platforms that lock your recipes away, LadhaQuest lets you export what you have saved
          on this device — recipe box folders, recently viewed dishes, pantry and meal-plan
          snapshots, and schema.org Recipe JSON you can take elsewhere. This file is a personal
          offline snapshot, not a census of the public 54-country catalog.
        </p>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Choose a format</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={handleJson} className="gap-2">
              <FileJson className="h-4 w-4" />
              Download JSON
            </Button>
            <Button onClick={handleCsv} variant="outline" className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Recipe box CSV
            </Button>
          </CardContent>
        </Card>

        <ul className="mb-8 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>JSON includes recipe box, recent views, pantry, grocery, meal plan, cook packs, and recipes cached for offline cooking.</li>
          <li>
            Offline caches reflect dishes opened on this device. Catalog coverage lives on{" "}
            <Link to="/coverage" className="text-primary hover:underline">
              /coverage
            </Link>
            .
          </li>
          <li>CSV is a simple spreadsheet of your recipe box entries with URLs.</li>
          <li>
            Cloud-saved items in your account remain available in{" "}
            <Link to="/my-list" className="text-primary hover:underline">
              My list
            </Link>
            .
          </li>
        </ul>

        <Button asChild variant="ghost" className="gap-2">
          <Link to="/my-list">
            <Download className="h-4 w-4" />
            Back to My list
          </Link>
        </Button>
      </main>
      <Footer />
    </div>
  );
};

export default DataExport;
