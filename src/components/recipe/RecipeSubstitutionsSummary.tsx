import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { lookupSubstitutions } from "@/lib/substitutionGraph";
import type { IngredientValue } from "@/types/content";

function ingredientName(ing: IngredientValue | string | unknown): string {
  if (!ing) return "";
  if (typeof ing === "string") return ing.replace(/^[\d./\s½¼¾]+/, "").trim();
  if (typeof ing === "object") {
    const o = ing as { name?: string; item?: string; ingredient?: string; text?: string };
    return String(o.name || o.item || o.ingredient || o.text || "").trim();
  }
  return "";
}

interface RecipeSubstitutionsSummaryProps {
  ingredients: IngredientValue[] | string[] | null | undefined;
  country?: string | null;
}

/** Visible substitution summary for diaspora SEO + cook utility. */
export function RecipeSubstitutionsSummary({
  ingredients,
  country,
}: RecipeSubstitutionsSummaryProps) {
  const list = Array.isArray(ingredients) ? ingredients : [];
  const rows: { original: string; swap: string; reason: string }[] = [];

  for (const ing of list) {
    const name = ingredientName(ing);
    if (!name || name.length < 3) continue;
    const hits = lookupSubstitutions(name, {
      limit: 1,
      regionHint: country || undefined,
    });
    const top = hits[0];
    if (!top) continue;
    rows.push({
      original: name.split(",")[0].trim(),
      swap: top.name,
      reason: top.reason || top.notes || "Practical cook swap",
    });
    if (rows.length >= 5) break;
  }

  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <RefreshCw className="h-5 w-5 text-primary" />
          Ingredient substitutions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Diaspora-friendly swaps when specialty ingredients are hard to find. Tap any ingredient in
          the checklist for more options.
        </p>
        <ul className="space-y-2 text-sm">
          {rows.map((r) => (
            <li key={r.original} className="rounded-md border p-3">
              <p className="font-medium">
                {r.original} → {r.swap}
              </p>
              <p className="text-muted-foreground">{r.reason}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <Link to="/african-ingredients" className="text-primary hover:underline">
            Full African ingredients & substitutes guide
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
