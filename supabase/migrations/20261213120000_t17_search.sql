-- T17: Full-text + trigram recipe search infrastructure.
-- Idempotent: IF NOT EXISTS, CREATE OR REPLACE, ON CONFLICT DO NOTHING/UPDATE.
-- Depends on: T10 (countries), T13 (recipe_ingredients + ingredient_aliases),
--             T15 (taxonomy_terms + recipe_terms), norm_text() + f_unaccent() helpers.

-- ── dish_aliases table ────────────────────────────────────────────────────────
-- Stores every known alias for a dish (name, native name, regional variants).
create table if not exists public.dish_aliases (
  id               uuid    primary key default gen_random_uuid(),
  dish_id          uuid    not null references public.dishes(id) on delete cascade,
  alias            text    not null,
  alias_normalized text    not null,
  language         text    not null default 'und',
  country_id       uuid    references public.countries(id),
  is_primary       boolean not null default false,
  source           text,
  created_at       timestamptz not null default now(),
  unique (dish_id, alias_normalized)
);

create index if not exists dish_aliases_trgm
  on public.dish_aliases using gin (alias_normalized gin_trgm_ops);

-- Seed from dishes.name
insert into public.dish_aliases (dish_id, alias, alias_normalized, is_primary, source)
select id, name, public.norm_text(name), true, 'dishes.name'
from   public.dishes
on conflict do nothing;

-- Seed from dishes.original_name_native
insert into public.dish_aliases (dish_id, alias, alias_normalized, source)
select id,
       original_name_native,
       public.norm_text(original_name_native),
       'dishes.original_name_native'
from   public.dishes
where  original_name_native is not null
  and  btrim(original_name_native) <> ''
on conflict do nothing;

-- ── recipe_search table ───────────────────────────────────────────────────────
-- Pre-computed tsvector + trigram columns for fast ranked search.
create table if not exists public.recipe_search (
  recipe_id   uuid    primary key references public.recipes(id) on delete cascade,
  document    tsvector not null,
  name_norm   text     not null,
  aliases_norm text    not null default '',
  updated_at  timestamptz not null default now()
);

create index if not exists recipe_search_doc_gin
  on public.recipe_search using gin (document);
create index if not exists recipe_search_name_trgm
  on public.recipe_search using gin (name_norm   gin_trgm_ops);
create index if not exists recipe_search_alias_trgm
  on public.recipe_search using gin (aliases_norm gin_trgm_ops);

-- ── refresh_recipe_search() ───────────────────────────────────────────────────
create or replace function public.refresh_recipe_search(p_recipe uuid)
returns void
language plpgsql
as $$
declare
  v_name       text;
  v_summary    text;
  v_aliases    text;
  v_native     text;
  v_ingr       text;
  v_ingr_alias text;
  v_geo        text;
  v_terms      text;
begin
  select
    r.name,
    concat_ws(' ', r.summary, r.brief_description),
    (select string_agg(a.alias, ' ')
     from   public.dish_aliases a
     where  a.dish_id = r.dish_id),
    (select d.original_name_native
     from   public.dishes d
     where  d.id = r.dish_id),
    (select c.name
     from   public.countries c
     where  c.id = r.country_id)
  into v_name, v_summary, v_aliases, v_native, v_geo
  from public.recipes r
  where r.id = p_recipe;

  if v_name is null then return; end if;

  select string_agg(i.name, ' ') into v_ingr
  from   public.recipe_ingredients ri
  join   public.ingredients i on i.id = ri.ingredient_id
  where  ri.recipe_id = p_recipe;

  select string_agg(a.alias, ' ') into v_ingr_alias
  from   public.recipe_ingredients ri
  join   public.ingredient_aliases a
         on a.ingredient_id = ri.ingredient_id
        and a.review_status = 'approved'
  where  ri.recipe_id = p_recipe;

  select string_agg(t.label || ' ' || array_to_string(t.aliases, ' '), ' ') into v_terms
  from   public.recipe_terms  rt
  join   public.taxonomy_terms t on t.id = rt.term_id
  where  rt.recipe_id = p_recipe;

  insert into public.recipe_search (recipe_id, document, name_norm, aliases_norm, updated_at)
  values (
    p_recipe,
    setweight(to_tsvector('simple',
      public.f_unaccent(concat_ws(' ', v_name, v_aliases, v_native))), 'A') ||
    setweight(to_tsvector('simple',
      public.f_unaccent(coalesce(v_summary, ''))), 'B') ||
    setweight(to_tsvector('simple',
      public.f_unaccent(concat_ws(' ', v_ingr, v_ingr_alias))), 'C') ||
    setweight(to_tsvector('simple',
      public.f_unaccent(concat_ws(' ', v_geo, v_terms))), 'D'),
    public.norm_text(v_name),
    public.norm_text(concat_ws(' ', v_aliases, v_native)),
    now()
  )
  on conflict (recipe_id) do update
    set document     = excluded.document,
        name_norm    = excluded.name_norm,
        aliases_norm = excluded.aliases_norm,
        updated_at   = now();
end $$;

-- Initial population of search index (safe to re-run; uses ON CONFLICT DO UPDATE)
select public.refresh_recipe_search(id) from public.recipes;

-- ── expand_search_terms() ─────────────────────────────────────────────────────
-- Expands a raw query string with ingredient synonym expansion.
create or replace function public.expand_search_terms(p_query text)
returns text[]
language sql
stable
as $$
  with toks as (
    select distinct t
    from   unnest(string_to_array(public.norm_text(p_query), ' ')) t
    where  length(t) > 2
  ),
  syn as (
    select distinct a2.alias_normalized as t
    from   toks
    join   public.ingredient_aliases a1
           on a1.alias_normalized = toks.t
          and a1.review_status = 'approved'
          and not a1.is_ambiguous
    join   public.ingredient_aliases a2
           on a2.ingredient_id = a1.ingredient_id
          and a2.review_status = 'approved'
  )
  select coalesce(array_agg(distinct t), '{}')
  from   (select t from toks union select t from syn) s
$$;

-- ── search_log table ──────────────────────────────────────────────────────────
create table if not exists public.search_log (
  id                bigint generated always as identity primary key,
  query             text    not null,
  query_normalized  text    not null,
  result_count      integer not null,
  user_id           uuid,
  session_id        uuid,
  clicked_recipe_id uuid    references public.recipes(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index if not exists search_log_zero_idx
  on public.search_log(created_at desc)
  where result_count = 0;

-- ── search_recipes() – main RPC used by the client ───────────────────────────
create or replace function public.search_recipes(
  p_query       text,
  p_country     uuid     default null,
  p_diet        text[]   default null,
  p_max_minutes integer  default null,
  p_limit       integer  default 24,
  p_offset      integer  default 0
)
returns table (recipe_id uuid, rank real, matched_via text)
language plpgsql
stable
as $$
declare
  v_qn    text     := public.norm_text(p_query);
  v_terms text[]   := public.expand_search_terms(p_query);
  v_ts    tsquery;
begin
  select to_tsquery(
    'simple',
    string_agg(quote_literal(t) || ':*', ' | ')
  )
  into v_ts
  from unnest(v_terms) t;

  return query
  select
    s.recipe_id,
    (
      coalesce(ts_rank_cd(s.document, v_ts, 32), 0) * 1.0
      + greatest(
          similarity(s.name_norm,    v_qn),
          similarity(s.aliases_norm, v_qn)
        ) * 0.8
    )::real as rank,
    case
      when s.name_norm = v_qn               then 'name_exact'
      when v_ts is not null
       and s.document @@ v_ts               then 'fulltext'
      else                                       'fuzzy'
    end as matched_via
  from  public.recipe_search s
  join  public.recipes r on r.id = s.recipe_id
  where r.status = 'published'
    and not r.noindex
    and (
      v_ts is null
      or s.document    @@ v_ts
      or s.name_norm    % v_qn
      or s.aliases_norm % v_qn
    )
    and (p_country     is null or r.country_id          = p_country)
    and (p_max_minutes is null or r.total_time_minutes <= p_max_minutes)
    -- require ALL requested diet terms to be verified on the recipe
    and (p_diet is null or not exists (
      select 1
      from   unnest(p_diet) d(slug)
      where  not exists (
        select 1
        from   public.recipe_terms  rt
        join   public.taxonomy_terms t  on t.id = rt.term_id
        where  rt.recipe_id    = r.id
          and  t.type          = 'diet'
          and  t.slug          = d.slug
          and  rt.verification in ('derived', 'verified')
      )
    ))
  order by 2 desc, r.published_at desc nulls last
  limit  least(p_limit, 100)
  offset greatest(p_offset, 0);
end $$;

-- ── Nightly refresh via pg_cron (uncomment once cron extension is enabled) ────
-- select cron.schedule(
--   'refresh-recipe-search',
--   '0 3 * * *',
--   $$select public.refresh_recipe_search(id)
--     from   public.recipes
--     where  status = 'published'$$
-- );
