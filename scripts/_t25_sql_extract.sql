-- Step 1 (run first, observe a release): block direct writes to deprecated columns
create or replace function public.block_legacy_writes() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.prep_time is distinct from old.prep_time or new.cook_time is distinct from old.cook_time) then
    raise exception 'prep_time/cook_time are deprecated; use prep_time_minutes/cook_time_minutes';
  end if;
  return new;
end $$;
drop trigger if exists trg_block_legacy_writes on public.recipes;
create trigger trg_block_legacy_writes before update on public.recipes for each row execute function public.block_legacy_writes();

-- Step 2 (a later migration, after one clean release):
-- alter table public.recipes drop column prep_time, drop column cook_time;
-- (decide per column) drop column umami_level, carbon_footprint_score, world_equivalent_dish, global_rank_taste_atlas, heat_profile;
