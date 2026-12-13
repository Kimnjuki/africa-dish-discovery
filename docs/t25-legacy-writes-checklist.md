# T25 — legacy column write removal (step 1)

Migration `20261213250000_t25_block_legacy_writes.sql` blocks **updates** to `recipes.prep_time` / `recipes.cook_time`.

## Replaced in app

- `AdminTimeConflicts` — writes `prep_time_minutes` / `cook_time_minutes` only.

## Still read (OK until step 2)

- List/detail selects may still **read** legacy columns as fallback alongside `*_minutes` (JSON-LD, cards).

## Before step 2 (column drop)

1. Confirm `trg_block_legacy_writes` idle 7+ days (no exceptions in logs).
2. Grep repo for `.update(` / `.insert(` including `prep_time` or `cook_time` on `recipes`.
3. Human sign-off on expand/contract drop migration.