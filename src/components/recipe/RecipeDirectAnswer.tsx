import { useEffect } from "react";
import {
  ANSWER_FIRST_EXPERIMENT_ID,
  answerFirstArm,
  showAnswerFirstTreatment,
} from "@/lib/answerFirstExperiment.mjs";
import { track, EVENTS } from "@/lib/analytics";

interface RecipeDirectAnswerProps {
  name: string;
  country?: string | null;
  summary?: string | null;
  briefDescription?: string | null;
  category?: string | null;
  slug?: string | null;
}

/** Crawlable 40–60+ word direct-answer block for AI/PAA-style snippets (R1-4 A/B). */
export function RecipeDirectAnswer({
  name,
  country,
  summary,
  briefDescription,
  category,
  slug,
}: RecipeDirectAnswerProps) {
  const base = (summary || briefDescription || "").trim();
  const place = country ? ` from ${country}` : "";
  const kind = category ? ` ${category.toLowerCase()}` : " dish";
  const fallback = `${name} is an authentic African${kind}${place}. This LadhaQuest recipe walks through ingredients, step-by-step method, serving ideas, and practical substitutions so you can cook it at home — including diaspora-friendly swaps when specialty markets are far away.`;
  const text =
    base.length >= 40
      ? base
      : `${fallback}${base ? ` ${base}` : ""}`;

  const treatment = showAnswerFirstTreatment(String(slug || name));
  const arm = answerFirstArm(String(slug || name));

  useEffect(() => {
    if (!slug) return;
    track(EVENTS.ANSWER_FIRST_EXPERIMENT_EXPOSURE, {
      experiment_id: ANSWER_FIRST_EXPERIMENT_ID,
      slug,
      arm,
    });
  }, [slug, arm]);

  return (
    <section
      className="mb-6 rounded-md border border-primary/15 bg-muted/30 p-4 sm:p-5"
      aria-label="Quick answer"
      data-answer-first-arm={arm}
    >
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">
        How to make {name}
      </h2>
      <p className="text-sm leading-relaxed text-foreground sm:text-base">{text}</p>
      {treatment && (
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Jump to the ingredient checklist, scale servings, then open Cook Mode for timers, unit
          toggle, and diaspora ingredient swaps without leaving the page.
        </p>
      )}
    </section>
  );
}
