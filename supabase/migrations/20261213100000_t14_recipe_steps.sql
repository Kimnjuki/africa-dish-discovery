-- T14: Structured recipe_steps table extracted from recipes.steps JSON blob.
-- Idempotent: safe to run multiple times; uses IF NOT EXISTS, CREATE OR REPLACE,
-- and ON CONFLICT DO NOTHING throughout.

-- ── Helper: decode \uXXXX escapes in legacy text ─────────────────────────────
create or replace function public.fix_unicode_escapes(t text)
returns text
language plpgsql
immutable
as $$
declare
  m text[];
begin
  if t is null then return null; end if;
  while t ~ '\\u[0-9a-fA-F]{4}' loop
    m := regexp_match(t, '\\u([0-9a-fA-F]{4})');
    t := replace(t, '\u' || m[1], chr(('x' || m[1])::bit(16)::int));
  end loop;
  return t;
end $$;

-- ── Structured steps table ────────────────────────────────────────────────────
create table if not exists public.recipe_steps (
  id               uuid        primary key default gen_random_uuid(),
  recipe_id        uuid        not null references public.recipes(id) on delete cascade,
  step_number      integer     not null check (step_number > 0),
  instruction      text        not null check (length(btrim(instruction)) > 0),
  -- parsed from free-text; null for open-ended phrases ("overnight")
  duration_seconds integer     check (duration_seconds is null or duration_seconds between 1 and 604800),
  temperature_c    integer,
  heat_note        text,
  created_at       timestamptz not null default now(),
  unique (recipe_id, step_number)
);

create index if not exists recipe_steps_recipe_idx
  on public.recipe_steps(recipe_id, step_number);

-- ── Back-fill from recipes.steps JSON blob ────────────────────────────────────
-- Handles both string elements and object elements (instruction / text / description keys).
insert into public.recipe_steps (recipe_id, step_number, instruction)
select
  r.id,
  e.ord::int,
  public.fix_unicode_escapes(btrim(
    case jsonb_typeof(e.elem)
      when 'string' then e.elem #>> '{}'
      when 'object' then coalesce(
        e.elem->>'instruction',
        e.elem->>'text',
        e.elem->>'description'
      )
    end
  ))
from public.recipes r
cross join lateral jsonb_array_elements(r.steps) with ordinality as e(elem, ord)
where jsonb_typeof(r.steps) = 'array'
  and btrim(coalesce(
    case jsonb_typeof(e.elem)
      when 'string' then e.elem #>> '{}'
      when 'object' then coalesce(
        e.elem->>'instruction',
        e.elem->>'text',
        e.elem->>'description'
      )
    end,
    ''
  )) <> ''
on conflict (recipe_id, step_number) do nothing;

-- ── Snapshot trigger: keep recipes.steps in sync after edits ─────────────────
create or replace function public.rebuild_recipe_steps_snapshot(p_recipe uuid)
returns void
language plpgsql
as $$
begin
  update public.recipes r
  set steps = coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'step',             s.step_number,
        'instruction',      s.instruction,
        'duration_seconds', s.duration_seconds
      )
      order by s.step_number
    )
    from public.recipe_steps s
    where s.recipe_id = p_recipe
  ), '[]'::jsonb)
  where r.id = p_recipe;
end $$;

create or replace function public.trg_recipe_steps_snapshot()
returns trigger
language plpgsql
as $$
begin
  -- skip during bulk imports to avoid per-row overhead
  if current_setting('app.bulk_import', true) = 'on' then return null; end if;
  perform public.rebuild_recipe_steps_snapshot(coalesce(new.recipe_id, old.recipe_id));
  return null;
end $$;

drop trigger if exists recipe_steps_snapshot on public.recipe_steps;
create trigger recipe_steps_snapshot
  after insert or update or delete on public.recipe_steps
  for each row execute function public.trg_recipe_steps_snapshot();

-- ── Repair escaped unicode in ingredient display text ─────────────────────────
-- (safe to repeat; only touches rows that still contain literal \uXXXX)
update public.recipe_ingredients
set display_text = public.fix_unicode_escapes(display_text)
where display_text ~ '\\u[0-9a-fA-F]{4}';
