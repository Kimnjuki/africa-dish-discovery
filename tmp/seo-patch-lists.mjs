import { readFileSync, writeFileSync } from "node:fs";
const files = ["src/components/SmartRecommendations.tsx", "src/components/pantry/PantryDashboard.tsx", "src/components/WorldMapRecipes.tsx", "src/lib/searchRecipes.ts", "src/pages/CollectionPage.tsx", "src/pages/DishEncyclopedia.tsx", "src/pages/Ingredients.tsx", "src/pages/MealPlanner.tsx", "src/pages/MealPlannerCalendar.tsx", "src/pages/RecipeComparison.tsx"];
for (const f of files) {
  let s = readFileSync(f, "utf8");
  const nl = s.includes("\r\n") ? "\r\n" : "\n";
  let n = 0;
  s = s.replace(/(from\((["'])recipes\2\)(\r?\n)(\s*)\.select\(([\s\S]*?)\))/g, (m, all, q, eol, ind, sel) => {
    if (f.includes("DishEncyclopedia") && !sel.includes("category")) return m;
    n++;
    return `${all}${eol}${ind}.not(${q}slug${q}, ${q}in${q}, CULTURAL_NOTE_SLUG_FILTER)`;
  });
  const imp = s.match(/^import .*supabase\/client["'];?\r?\n/m);
  if (!n || !imp) { console.log("FAIL", f, n); continue; }
  s = s.replace(imp[0], `${imp[0]}import { CULTURAL_NOTE_SLUG_FILTER } from "@/lib/culturalNotePages.mjs";${nl}`);
  writeFileSync(f, s);
  console.log(f, n);
}
