/**
 * Canonical recipe time helpers (T12).
 * Prefer *_minutes columns; fall back to legacy prep_time / cook_time during expand.
 */

export type RecipeTimeFields = {
  prep_time?: number | null;
  cook_time?: number | null;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  passive_time_minutes?: number | null;
  total_time_minutes?: number | null;
};

function asMinutes(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(Number(value))) return null;
  const n = Math.round(Number(value));
  return n < 0 ? null : n;
}

export function prepMinutes(r: RecipeTimeFields | null | undefined): number | null {
  if (!r) return null;
  return asMinutes(r.prep_time_minutes ?? r.prep_time);
}

export function cookMinutes(r: RecipeTimeFields | null | undefined): number | null {
  if (!r) return null;
  return asMinutes(r.cook_time_minutes ?? r.cook_time);
}

export function passiveMinutes(r: RecipeTimeFields | null | undefined): number | null {
  if (!r) return null;
  return asMinutes(r.passive_time_minutes);
}

/** Active total (prep + cook). Prefer generated total_time_minutes when present. */
export function totalMinutes(r: RecipeTimeFields | null | undefined): number {
  if (!r) return 0;
  if (r.total_time_minutes != null && !Number.isNaN(Number(r.total_time_minutes))) {
    return Math.max(0, Math.round(Number(r.total_time_minutes)));
  }
  return (prepMinutes(r) || 0) + (cookMinutes(r) || 0);
}

export function formatMinutes(mins: number | null | undefined): string {
  if (mins == null || mins <= 0) return "—";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
