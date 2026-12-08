import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import type { DishCookingPage } from "@/content/dishCooking/types";
import { dishCookingIngredientRows } from "@/lib/dishCookingAdapter";

/** Rich cooking-page sections from the dish cooking content model. */
export function DishCookingGuideSections({ page }: { page: DishCookingPage }) {
  const groups = dishCookingIngredientRows(page);
  const [miseDone, setMiseDone] = useState<Set<number>>(() => new Set());
  const [ingDone, setIngDone] = useState<Set<string>>(() => new Set());

  return (
    <div className="space-y-6">
      {page.hero.tagline && (
        <p className="text-lg text-muted-foreground">{page.hero.tagline}</p>
      )}

      {page.story_and_culture && (
        <Card>
          <CardHeader>
            <CardTitle>Story & culture</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {page.story_and_culture.original_name_native && (
              <p>
                <span className="font-medium text-foreground">Also known as: </span>
                {page.story_and_culture.original_name_native}
                {page.story_and_culture.phonetic_spelling
                  ? ` · ${page.story_and_culture.phonetic_spelling}`
                  : ""}
              </p>
            )}
            {page.story_and_culture.primary_tribe_ethnicity && (
              <p>{page.story_and_culture.primary_tribe_ethnicity}</p>
            )}
            {page.story_and_culture.cultural_significance && (
              <p>{page.story_and_culture.cultural_significance}</p>
            )}
            {page.story_and_culture.history_short && <p>{page.story_and_culture.history_short}</p>}
            {page.story_and_culture.world_equivalent_dish && (
              <p>
                <span className="font-medium text-foreground">World cousin: </span>
                {page.story_and_culture.world_equivalent_dish}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {page.ingredients.scaling_rules?.liquid_ratio && (
            <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
              {page.ingredients.scaling_rules.liquid_ratio}
              {page.ingredients.scaling_rules.pot_size_warning
                ? ` ${page.ingredients.scaling_rules.pot_size_warning}`
                : ""}
            </p>
          )}
          {groups.map((g) => (
            <div key={g.group}>
              <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {g.group}
              </h4>
              <ul className="space-y-2">
                {g.items.map((item, i) => {
                  const key = `${g.group}-${i}`;
                  const checked = ingDone.has(key);
                  return (
                    <li key={key} className="rounded-lg border p-3">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          className="mt-0.5 h-5 w-5"
                          checked={checked}
                          onCheckedChange={() =>
                            setIngDone((prev) => {
                              const next = new Set(prev);
                              if (next.has(key)) next.delete(key);
                              else next.add(key);
                              return next;
                            })
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <p className={checked ? "line-through text-muted-foreground" : ""}>
                            {item.text}
                            {item.optional && (
                              <Badge variant="outline" className="ml-2 text-[10px]">
                                Optional
                              </Badge>
                            )}
                          </p>
                          {item.note && (
                            <p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
                          )}
                          {item.diy?.components && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              DIY: {item.diy.components.join(", ")}
                            </p>
                          )}
                          {item.substitutions.length > 0 && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Swap:{" "}
                              {item.substitutions
                                .map((s) => `${s.name}${s.impact ? ` (${s.impact})` : ""}`)
                                .join(" · ")}
                            </p>
                          )}
                          {item.link && (
                            <Link
                              to={`/recipe/${item.link}`}
                              className="mt-1 inline-block text-xs text-primary hover:underline"
                            >
                              See {item.link} recipe
                            </Link>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      {page.equipment && page.equipment.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Equipment</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {page.equipment.map((e) => (
                <li key={e.name} className="rounded-md border p-3">
                  <span className="font-medium">{e.name}</span>
                  {!e.required && (
                    <Badge variant="outline" className="ml-2 text-[10px]">
                      Nice to have
                    </Badge>
                  )}
                  {e.why && <p className="mt-1 text-muted-foreground">{e.why}</p>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {page.mise_en_place && (
        <Card>
          <CardHeader>
            <CardTitle>{page.mise_en_place.title || "Mise en place"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {page.mise_en_place.checklist.map((item, i) => (
                <li key={i} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                  <Checkbox
                    className="mt-0.5 h-5 w-5"
                    checked={miseDone.has(i)}
                    onCheckedChange={() =>
                      setMiseDone((prev) => {
                        const next = new Set(prev);
                        if (next.has(i)) next.delete(i);
                        else next.add(i);
                        return next;
                      })
                    }
                  />
                  <span className={miseDone.has(i) ? "line-through text-muted-foreground" : ""}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card id="method">
        <CardHeader>
          <CardTitle>Method preview</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {page.steps.items.map((s) => (
              <li key={s.step_number} className="rounded-lg border p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Step {s.step_number}</Badge>
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    {s.phase}
                  </span>
                  {s.timer && (
                    <Badge variant="secondary" className="text-[10px]">
                      Timer {Math.round(s.timer.seconds / 60)} min
                    </Badge>
                  )}
                </div>
                <p className="font-medium">{s.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.instruction}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {page.troubleshooting && page.troubleshooting.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Troubleshooting</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {page.troubleshooting.map((t, i) => (
                <AccordionItem key={i} value={`t-${i}`}>
                  <AccordionTrigger className="text-left text-sm">{t.problem}</AccordionTrigger>
                  <AccordionContent className="space-y-1 text-sm text-muted-foreground">
                    <p>
                      <span className="font-medium text-foreground">Cause: </span>
                      {t.cause}
                    </p>
                    <p>
                      <span className="font-medium text-foreground">Fix: </span>
                      {t.fix}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {page.variations && page.variations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Variations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {page.variations.map((v) => (
              <div key={v.name} className="rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{v.name}</p>
                  {v.variant_type && <Badge variant="outline">{v.variant_type}</Badge>}
                </div>
                {v.note && <p className="mt-1 text-muted-foreground">{v.note}</p>}
                {v.changes && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                    {v.changes.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {page.serving_and_storage && (
        <Card>
          <CardHeader>
            <CardTitle>Serving & storage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {page.serving_and_storage.serving_suggestions && (
              <p>
                <span className="font-medium text-foreground">Serve with: </span>
                {page.serving_and_storage.serving_suggestions.join(" · ")}
              </p>
            )}
            {page.serving_and_storage.make_ahead && (
              <p>
                <span className="font-medium text-foreground">Make ahead: </span>
                {page.serving_and_storage.make_ahead}
              </p>
            )}
            {page.serving_and_storage.storage && (
              <ul className="list-disc space-y-1 pl-5">
                {page.serving_and_storage.storage.cooling && (
                  <li>{page.serving_and_storage.storage.cooling}</li>
                )}
                {page.serving_and_storage.storage.fridge && (
                  <li>{page.serving_and_storage.storage.fridge}</li>
                )}
                {page.serving_and_storage.storage.freezer && (
                  <li>{page.serving_and_storage.storage.freezer}</li>
                )}
                {page.serving_and_storage.storage.reheating && (
                  <li>{page.serving_and_storage.storage.reheating}</li>
                )}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
