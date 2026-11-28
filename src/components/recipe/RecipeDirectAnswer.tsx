interface RecipeDirectAnswerProps {
  name: string;
  country?: string | null;
  summary?: string | null;
  briefDescription?: string | null;
  category?: string | null;
}

/** Crawlable 40–60+ word direct-answer block for AI/PAA-style snippets. */
export function RecipeDirectAnswer({
  name,
  country,
  summary,
  briefDescription,
  category,
}: RecipeDirectAnswerProps) {
  const base = (summary || briefDescription || "").trim();
  const place = country ? ` from ${country}` : "";
  const kind = category ? ` ${category.toLowerCase()}` : " dish";
  const fallback = `${name} is an authentic African${kind}${place}. This LadhaQuest recipe walks through ingredients, step-by-step method, serving ideas, and practical substitutions so you can cook it at home — including diaspora-friendly swaps when specialty markets are far away.`;
  const text =
    base.length >= 40
      ? base
      : `${fallback}${base ? ` ${base}` : ""}`;

  return (
    <section
      className="mb-6 rounded-md border border-primary/15 bg-muted/30 p-4 sm:p-5"
      aria-label="Quick answer"
    >
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">
        How to make {name}
      </h2>
      <p className="text-sm leading-relaxed text-foreground sm:text-base">{text}</p>
    </section>
  );
}
