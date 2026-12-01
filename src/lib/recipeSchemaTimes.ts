import {
  estimateCookMinutesFromSteps as estimateCookMinutesFromStepsJs,
  isLikelyNoCook as isLikelyNoCookJs,
  resolveRecipeTimes as resolveRecipeTimesJs,
  toIsoDuration as toIsoDurationJs,
} from "./recipeSchemaTimes.mjs";

export function estimateCookMinutesFromSteps(texts: string[]): number {
  return estimateCookMinutesFromStepsJs(texts);
}

export function isLikelyNoCook(texts: string[]): boolean {
  return isLikelyNoCookJs(texts);
}

export function resolveRecipeTimes(recipe: {
  prep_time?: number | null;
  prep_time_minutes?: number | null;
  cook_time?: number | null;
  cook_time_minutes?: number | null;
  steps?: unknown;
}): {
  prep: number | null;
  cook: number | null;
  total: number | null;
  cookIsZero: boolean;
} {
  return resolveRecipeTimesJs(recipe);
}

export function toIsoDuration(
  minutes?: number | null,
  opts: { allowZero?: boolean } = {}
): string | undefined {
  return toIsoDurationJs(minutes, opts);
}
