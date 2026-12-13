-- T26: Enable publish gate — block status = published unless recipe_publish_readiness has no blockers.
-- Uses assert_recipe_publishable() from T11 when present; otherwise installs a no-op stub.

do $$
begin
  if to_regprocedure('public.assert_recipe_publishable()') is null then
    create or replace function public.assert_recipe_publishable()
    returns trigger
    language plpgsql
    as $fn$
    begin
      -- T26 stub: T11 recipe_publish_readiness not applied yet; publish gate is a no-op.
      return new;
    end;
    $fn$;

    comment on function public.assert_recipe_publishable() is
      'T26 no-op stub. Replace by applying T11 (recipe_publish_readiness + real assert_recipe_publishable).';
  end if;
end $$;

drop trigger if exists trg_assert_publishable on public.recipes;

create trigger trg_assert_publishable
  before insert or update of status on public.recipes
  for each row
  execute function public.assert_recipe_publishable();

comment on trigger trg_assert_publishable on public.recipes is
  'T26: enforces recipe_publish_readiness blockers when transitioning to published.';

-- Verification helpers:
-- update public.recipes set status = 'published' where slug = '...' and status = 'draft';
-- select slug, blockers from public.recipe_publish_readiness where array_length(blockers, 1) > 0 limit 10;