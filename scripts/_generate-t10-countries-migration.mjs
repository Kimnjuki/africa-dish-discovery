/**
 * Generate T10 countries migration SQL from the TypeScript registry.
 * Run: node --experimental-strip-types scripts/_generate-t10-countries-migration.mjs
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { COUNTRY_DEFS } from "../src/lib/countries.ts";

function esc(s) {
  return String(s).replace(/'/g, "''");
}

const inserts = COUNTRY_DEFS.map(
  (c) =>
    `('${c.iso2}','${c.iso3}','${esc(c.name)}','${c.slug}','${esc(c.continent)}',${
      c.subregion ? `'${esc(c.subregion)}'` : "null"
    },${c.is_african})`
).join(",\n");

const extraAliases = [
  ["CD", "DRC"],
  ["CD", "DR Congo"],
  ["CD", "Congo-Kinshasa"],
  ["CD", "Congo, Democratic Republic of the"],
  ["CG", "Congo-Brazzaville"],
  ["CG", "Congo Republic"],
  ["CI", "Ivory Coast"],
  ["CI", "Côte d'Ivoire"],
  ["CV", "Cape Verde"],
  ["SZ", "Swaziland"],
  ["ST", "São Tomé and Príncipe"],
  ["ST", "Sao Tome"],
  ["US", "USA"],
  ["US", "U.S."],
  ["US", "United States of America"],
  ["GB", "UK"],
  ["GB", "Great Britain"],
  ["GB", "England"],
  ["TZ", "United Republic of Tanzania"],
  ["KR", "Korea"],
  ["AE", "UAE"],
  ["IT", "Italia"],
];

for (const c of COUNTRY_DEFS) {
  for (const a of c.aliases || []) {
    if (!extraAliases.some(([iso, al]) => iso === c.iso2 && al === a)) {
      extraAliases.push([c.iso2, a]);
    }
  }
}

const aliasValues = extraAliases
  .map(([iso, alias]) => `('${iso}','${esc(alias)}')`)
  .join(",\n");

const sql = `-- T10: Countries and country aliases (normalise country, continent, region)
-- Generated ${new Date().toISOString()} — apply to STAGING first.
-- Rollback: see docs/world-class-plan-tracker.md / plan T10.rollback

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create or replace function public.f_unaccent(text) returns text
language sql immutable parallel safe
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

create or replace function public.norm_text(text) returns text
language sql immutable parallel safe
as $$ select regexp_replace(lower(public.f_unaccent(btrim($1))), '\\s+', ' ', 'g') $$;

create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  iso2 char(2) not null unique,
  iso3 char(3) not null unique,
  name text not null,
  slug text not null unique,
  continent text not null,
  subregion text,
  is_african boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.country_aliases (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  alias text not null,
  alias_normalized text not null,
  unique (alias_normalized)
);

-- regions table already exists (id, name). Link countries to cross-cutting regions.
create table if not exists public.country_regions (
  country_id uuid not null references public.countries(id) on delete cascade,
  region_id uuid not null references public.regions(id) on delete cascade,
  primary key (country_id, region_id)
);

insert into public.countries (iso2, iso3, name, slug, continent, subregion, is_african) values
${inserts}
on conflict (iso2) do update set
  iso3 = excluded.iso3,
  name = excluded.name,
  slug = excluded.slug,
  continent = excluded.continent,
  subregion = excluded.subregion,
  is_african = excluded.is_african;

-- name / iso2 / iso3 as aliases
insert into public.country_aliases (country_id, alias, alias_normalized)
select id, name, public.norm_text(name) from public.countries
on conflict (alias_normalized) do nothing;

insert into public.country_aliases (country_id, alias, alias_normalized)
select id, iso2, public.norm_text(iso2) from public.countries
on conflict (alias_normalized) do nothing;

insert into public.country_aliases (country_id, alias, alias_normalized)
select id, iso3, public.norm_text(iso3) from public.countries
on conflict (alias_normalized) do nothing;

insert into public.country_aliases (country_id, alias, alias_normalized)
select c.id, v.alias, public.norm_text(v.alias)
from (values
${aliasValues}
) as v(iso2, alias)
join public.countries c on c.iso2 = v.iso2
on conflict (alias_normalized) do nothing;
-- NOTE: plain 'Congo' is intentionally NOT aliased (ambiguous).

alter table public.recipes
  add column if not exists country_id uuid references public.countries(id),
  add column if not exists geo_scope text not null default 'country'
    check (geo_scope in ('country','multi_country','global'));

alter table public.dishes
  add column if not exists country_id uuid references public.countries(id);

alter table public.discover_filters
  add column if not exists country_id uuid references public.countries(id);

update public.recipes r set country_id = a.country_id
from public.country_aliases a
where r.country_id is null and a.alias_normalized = public.norm_text(r.country);

update public.recipes set geo_scope = 'global'
where country_id is null and public.norm_text(country) = 'global';

-- Multi-country / fusion labels
update public.recipes set geo_scope = 'multi_country'
where country_id is null
  and geo_scope = 'country'
  and (
    country ~ '[/()]'
    or country ilike '%fusion%'
    or country ilike '%middle east%'
    or country ilike '%southeast asia%'
    or country ilike '%mediterranean%'
    or country ilike '%caribbean%'
  );

update public.dishes d set country_id = a.country_id
from public.country_aliases a
where d.country_id is null and a.alias_normalized = public.norm_text(d.country);

update public.discover_filters f set country_id = a.country_id
from public.country_aliases a
where f.country_id is null and f.country is not null and a.alias_normalized = public.norm_text(f.country);

create or replace view public.needs_country_review as
select 'recipe'::text as entity, id, name, country as raw_country
from public.recipes
where country_id is null and geo_scope = 'country'
union all
select 'dish', id, name, country
from public.dishes
where country_id is null;

create index if not exists recipes_country_id_idx on public.recipes(country_id);
create index if not exists dishes_country_id_idx on public.dishes(country_id);

-- Compatibility: keep legacy text columns in sync when country_id changes
create or replace function public.sync_recipe_country_text() returns trigger
language plpgsql as $$
begin
  if new.country_id is not null then
    select c.name, c.continent into new.country, new.continent
    from public.countries c where c.id = new.country_id;
  elsif new.geo_scope = 'global' then
    new.country := 'Global';
    new.continent := 'Global';
  end if;
  return new;
end $$;

drop trigger if exists trg_sync_recipe_country_text on public.recipes;
create trigger trg_sync_recipe_country_text
before insert or update of country_id, geo_scope on public.recipes
for each row execute function public.sync_recipe_country_text();

-- Public read for countries / aliases
alter table public.countries enable row level security;
alter table public.country_aliases enable row level security;
alter table public.country_regions enable row level security;

drop policy if exists countries_public_read on public.countries;
create policy countries_public_read on public.countries for select using (true);
drop policy if exists country_aliases_public_read on public.country_aliases;
create policy country_aliases_public_read on public.country_aliases for select using (true);
drop policy if exists country_regions_public_read on public.country_regions;
create policy country_regions_public_read on public.country_regions for select using (true);

-- Verification helpers (run after apply):
-- select count(*) from public.countries where is_african;  -- expect 54
-- select count(*) filter (where country_id is null and geo_scope='country') as unresolved from public.recipes;
-- select * from public.needs_country_review limit 50;
`;

const out = resolve("supabase/migrations/20261213030000_t10_countries_and_country_aliases.sql");
writeFileSync(out, sql);
console.log("wrote", out);
console.log("countries", COUNTRY_DEFS.length, "african", COUNTRY_DEFS.filter((c) => c.is_african).length);
