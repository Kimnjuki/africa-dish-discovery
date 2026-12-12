import { useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";
import { prepareIngredientLine, stepToText } from "@/lib/recipeUnits";
import type { IngredientValue, StepValue } from "@/types/content";
import { NutritionBadge } from "@/components/NutritionBadge";
import { IngredientSubstitutionPopover } from "@/components/IngredientSubstitutionPopover";
import { ingredientToText } from "@/lib/recipeUnits";

type TabId = "ingredients" | "steps" | "heritage";

/**
 * Phase-1 segmented tabs (Ingredients / Steps / Heritage) for mobile overview.
 * Keeps prep readable before launching fullscreen cook mode.
 */
export function RecipeMobilePrepTabs({
  ingredients,
  steps,
  baseServings = 4,
  multiplier,
  onMultiplierChange,
  history,
  ethnicGroup,
  worldEquivalent,
  calories,
  protein,
  carbs,
  fats,
  safetyNotes,
  allergenTags: _allergenTags,
  country,
  dishName,
}: {
  ingredients?: IngredientValue[] | null;
  steps?: StepValue[] | null;
  baseServings?: number;
  multiplier: number;
  onMultiplierChange: (m: number) => void;
  history?: string | null;
  ethnicGroup?: string | null;
  worldEquivalent?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
  safetyNotes?: string | null;
  /** @deprecated T02 — legacy tags are not displayed */
  allergenTags?: string[] | null;
  country?: string | null;
  dishName?: string | null;
}) {
  void _allergenTags;
  const [tab, setTab] = useState<TabId>("ingredients");
  const [checked, setChecked] = useState<Set<number>>(() => new Set());

  const lines = useMemo(
    () =>
      (Array.isArray(ingredients) ? ingredients : []).map((ing) => ({
        display: prepareIngredientLine(ing, multiplier, "original"),
        raw: ingredientToText(ing),
      })),
    [ingredients, multiplier]
  );
  const stepLines = useMemo(
    () => (Array.isArray(steps) ? steps.map(stepToText).filter(Boolean) : []),
    [steps]
  );
  const servings = Math.max(1, Math.round(baseServings * multiplier));

  const tabs: { id: TabId; label: string }[] = [
    { id: "ingredients", label: "Ingredients" },
    { id: "steps", label: "Steps" },
    { id: "heritage", label: "Heritage" },
  ];

  return (
    <section className="md:hidden">
      {/* T02: hide unverified allergen_tags; always show conservative notice */}
      <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
        <p className="mb-1 font-medium">Allergen information is being verified</p>
        <p className="text-muted-foreground">
          Always check labels; ingredient substitutions change allergen information.
          {safetyNotes ? ` ${safetyNotes}` : ""}
        </p>
      </div>

      <div className="sticky top-16 z-20 -mx-4 border-b bg-background/95 px-4 backdrop-blur">
        <div className="flex gap-1 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-11 flex-1 rounded-md text-sm font-medium transition-colors ${
                tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "ingredients" && (
        <div className="space-y-3 pt-4">
          <div className="flex items-center justify-between rounded-lg border p-2">
            <span className="text-sm text-muted-foreground">Servings</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-11 w-11"
                onClick={() => onMultiplierChange(Math.max(0.25, Math.round((multiplier - 0.25) * 100) / 100))}
                aria-label="Fewer servings"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="min-w-[2rem] text-center font-semibold tabular-nums">{servings}</span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-11 w-11"
                onClick={() => onMultiplierChange(Math.min(6, Math.round((multiplier + 0.25) * 100) / 100))}
                aria-label="More servings"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <ul className="space-y-2">
            {lines.map((line, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border p-3">
                <Checkbox
                  checked={checked.has(i)}
                  className="mt-0.5 h-5 w-5"
                  onCheckedChange={() =>
                    setChecked((prev) => {
                      const next = new Set(prev);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                />
                <span
                  className={`flex-1 ${checked.has(i) ? "text-muted-foreground line-through" : ""}`}
                >
                  {line.display}
                </span>
                <IngredientSubstitutionPopover
                  ingredient={line.raw}
                  country={country || undefined}
                  dishName={dishName || undefined}
                />
              </li>
            ))}
            {lines.length === 0 && (
              <li className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                Ingredients will appear here when listed on the recipe.
              </li>
            )}
          </ul>
        </div>
      )}

      {tab === "steps" && (
        <ol className="space-y-3 pt-4">
          {stepLines.map((s, i) => (
            <li key={i} className="rounded-lg border p-3">
              <Badge variant="outline" className="mb-2">
                Step {i + 1}
              </Badge>
              <p className="text-sm leading-relaxed">{s}</p>
            </li>
          ))}
          {stepLines.length === 0 && (
            <li className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Method steps are not available yet.
            </li>
          )}
        </ol>
      )}

      {tab === "heritage" && (
        <div className="space-y-4 pt-4 text-sm">
          {ethnicGroup && (
            <div>
              <p className="font-medium">Cultural roots</p>
              <p className="text-muted-foreground">{ethnicGroup}</p>
            </div>
          )}
          {worldEquivalent && (
            <div>
              <p className="font-medium">World cousin</p>
              <p className="text-muted-foreground">{worldEquivalent}</p>
            </div>
          )}
          {history ? (
            <div>
              <p className="mb-1 font-medium">Story</p>
              <p className="whitespace-pre-line text-muted-foreground">{history}</p>
            </div>
          ) : (
            <p className="text-muted-foreground">Heritage notes will show when documented for this dish.</p>
          )}
          <NutritionBadge calories={calories} protein={protein} carbs={carbs} fats={fats} />
        </div>
      )}
    </section>
  );
}
