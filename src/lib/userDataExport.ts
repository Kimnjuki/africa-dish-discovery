/**
 * F19 — Full local data export (anti-lock-in / Yummly lesson).
 * Exports recipe box, saved items, recent views, and pantry cache as JSON + CSV.
 */

import { getRecipeBox } from "@/lib/recipeBox";
import { getRecentlyViewed } from "@/lib/recentlyViewed";
import {
  getCachedRecipes,
  getCookPacks,
  getGrocerySnapshot,
  getMealPlanSnapshot,
  getPantrySnapshot,
} from "@/lib/offlineStore";

export type UserDataExport = {
  exportedAt: string;
  schemaVersion: 1;
  source: "ladhaquest.com";
  recipeBox: ReturnType<typeof getRecipeBox>;
  recentlyViewed: ReturnType<typeof getRecentlyViewed>;
  pantrySnapshot: unknown;
  mealPlanSnapshot: unknown;
  grocerySnapshot: unknown;
  cookPacks: unknown;
  offlineRecipes: unknown;
  schemaOrgRecipes: Array<{
    "@context": "https://schema.org";
    "@type": "Recipe";
    name: string;
    url: string;
    recipeCuisine?: string;
  }>;
};

export function buildUserDataExport(): UserDataExport {
  const box = getRecipeBox();
  const recent = getRecentlyViewed();
  const offline = getCachedRecipes();

  const schemaOrgRecipes = box.entries.map((e) => ({
    "@context": "https://schema.org" as const,
    "@type": "Recipe" as const,
    name: e.name,
    url: `https://www.ladhaquest.com/recipe/${e.slug}`,
    recipeCuisine: e.country || undefined,
  }));

  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    source: "ladhaquest.com",
    recipeBox: box,
    recentlyViewed: recent,
    pantrySnapshot: getPantrySnapshot(),
    mealPlanSnapshot: getMealPlanSnapshot(),
    grocerySnapshot: getGrocerySnapshot(),
    cookPacks: getCookPacks(),
    offlineRecipes: offline.map((r) => ({
      slug: r.slug,
      name: r.name,
      country: r.country,
      servings: r.servings,
    })),
    schemaOrgRecipes,
  };
}

export function exportToJsonBlob(data: UserDataExport): Blob {
  return new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
}

export function exportRecipeBoxCsv(data: UserDataExport): Blob {
  const header = "folder,name,slug,country,savedAt,cookedAt,url\n";
  const folderName = (id: string) =>
    data.recipeBox.folders.find((f) => f.id === id)?.name || id;
  const rows = data.recipeBox.entries.map((e) => {
    const cols = [
      folderName(e.folderId),
      e.name,
      e.slug,
      e.country || "",
      e.savedAt,
      e.cookedAt || "",
      `https://www.ladhaquest.com/recipe/${e.slug}`,
    ].map((c) => `"${String(c).replace(/"/g, '""')}"`);
    return cols.join(",");
  });
  return new Blob([header + rows.join("\n")], { type: "text/csv;charset=utf-8" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
