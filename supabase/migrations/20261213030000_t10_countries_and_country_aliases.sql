-- T10: Countries and country aliases (normalise country, continent, region)
-- Generated 2026-12-12T23:19:51.500Z — apply to STAGING first.
-- Rollback: see docs/world-class-plan-tracker.md / plan T10.rollback

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create or replace function public.f_unaccent(text) returns text
language sql immutable parallel safe
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

create or replace function public.norm_text(text) returns text
language sql immutable parallel safe
as $$ select regexp_replace(lower(public.f_unaccent(btrim($1))), '\s+', ' ', 'g') $$;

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
('DZ','DZA','Algeria','algeria','Africa','Northern Africa',true),
('EG','EGY','Egypt','egypt','Africa','Northern Africa',true),
('LY','LBY','Libya','libya','Africa','Northern Africa',true),
('MA','MAR','Morocco','morocco','Africa','Northern Africa',true),
('SD','SDN','Sudan','sudan','Africa','Northern Africa',true),
('TN','TUN','Tunisia','tunisia','Africa','Northern Africa',true),
('BJ','BEN','Benin','benin','Africa','Western Africa',true),
('BF','BFA','Burkina Faso','burkina-faso','Africa','Western Africa',true),
('CV','CPV','Cabo Verde','cabo-verde','Africa','Western Africa',true),
('CI','CIV','Cote d''Ivoire','cote-d-ivoire','Africa','Western Africa',true),
('GM','GMB','Gambia','gambia','Africa','Western Africa',true),
('GH','GHA','Ghana','ghana','Africa','Western Africa',true),
('GN','GIN','Guinea','guinea','Africa','Western Africa',true),
('GW','GNB','Guinea-Bissau','guinea-bissau','Africa','Western Africa',true),
('LR','LBR','Liberia','liberia','Africa','Western Africa',true),
('ML','MLI','Mali','mali','Africa','Western Africa',true),
('MR','MRT','Mauritania','mauritania','Africa','Western Africa',true),
('NE','NER','Niger','niger','Africa','Western Africa',true),
('NG','NGA','Nigeria','nigeria','Africa','Western Africa',true),
('SN','SEN','Senegal','senegal','Africa','Western Africa',true),
('SL','SLE','Sierra Leone','sierra-leone','Africa','Western Africa',true),
('TG','TGO','Togo','togo','Africa','Western Africa',true),
('AO','AGO','Angola','angola','Africa','Middle Africa',true),
('CM','CMR','Cameroon','cameroon','Africa','Middle Africa',true),
('CF','CAF','Central African Republic','central-african-republic','Africa','Middle Africa',true),
('TD','TCD','Chad','chad','Africa','Middle Africa',true),
('CG','COG','Republic of the Congo','republic-of-the-congo','Africa','Middle Africa',true),
('CD','COD','Democratic Republic of the Congo','democratic-republic-of-the-congo','Africa','Middle Africa',true),
('GQ','GNQ','Equatorial Guinea','equatorial-guinea','Africa','Middle Africa',true),
('GA','GAB','Gabon','gabon','Africa','Middle Africa',true),
('ST','STP','Sao Tome and Principe','sao-tome-and-principe','Africa','Middle Africa',true),
('BI','BDI','Burundi','burundi','Africa','Eastern Africa',true),
('KM','COM','Comoros','comoros','Africa','Eastern Africa',true),
('DJ','DJI','Djibouti','djibouti','Africa','Eastern Africa',true),
('ER','ERI','Eritrea','eritrea','Africa','Eastern Africa',true),
('ET','ETH','Ethiopia','ethiopia','Africa','Eastern Africa',true),
('KE','KEN','Kenya','kenya','Africa','Eastern Africa',true),
('MG','MDG','Madagascar','madagascar','Africa','Eastern Africa',true),
('MW','MWI','Malawi','malawi','Africa','Eastern Africa',true),
('MU','MUS','Mauritius','mauritius','Africa','Eastern Africa',true),
('MZ','MOZ','Mozambique','mozambique','Africa','Eastern Africa',true),
('RW','RWA','Rwanda','rwanda','Africa','Eastern Africa',true),
('SC','SYC','Seychelles','seychelles','Africa','Eastern Africa',true),
('SO','SOM','Somalia','somalia','Africa','Eastern Africa',true),
('SS','SSD','South Sudan','south-sudan','Africa','Eastern Africa',true),
('TZ','TZA','Tanzania','tanzania','Africa','Eastern Africa',true),
('UG','UGA','Uganda','uganda','Africa','Eastern Africa',true),
('ZM','ZMB','Zambia','zambia','Africa','Eastern Africa',true),
('ZW','ZWE','Zimbabwe','zimbabwe','Africa','Eastern Africa',true),
('BW','BWA','Botswana','botswana','Africa','Southern Africa',true),
('SZ','SWZ','Eswatini','eswatini','Africa','Southern Africa',true),
('LS','LSO','Lesotho','lesotho','Africa','Southern Africa',true),
('NA','NAM','Namibia','namibia','Africa','Southern Africa',true),
('ZA','ZAF','South Africa','south-africa','Africa','Southern Africa',true),
('US','USA','United States','united-states','North America','Northern America',false),
('MX','MEX','Mexico','mexico','North America','Central America',false),
('IT','ITA','Italy','italy','Europe','Southern Europe',false),
('FR','FRA','France','france','Europe','Western Europe',false),
('ES','ESP','Spain','spain','Europe','Southern Europe',false),
('GR','GRC','Greece','greece','Europe','Southern Europe',false),
('CY','CYP','Cyprus','cyprus','Asia','Western Asia',false),
('GB','GBR','United Kingdom','united-kingdom','Europe','Northern Europe',false),
('TR','TUR','Turkey','turkey','Asia','Western Asia',false),
('IR','IRN','Iran','iran','Asia','Southern Asia',false),
('IN','IND','India','india','Asia','Southern Asia',false),
('CN','CHN','China','china','Asia','Eastern Asia',false),
('TH','THA','Thailand','thailand','Asia','South-eastern Asia',false),
('JP','JPN','Japan','japan','Asia','Eastern Asia',false),
('BR','BRA','Brazil','brazil','South America','South America',false),
('KR','KOR','South Korea','south-korea','Asia','Eastern Asia',false),
('ID','IDN','Indonesia','indonesia','Asia','South-eastern Asia',false),
('LB','LBN','Lebanon','lebanon','Asia','Western Asia',false),
('VN','VNM','Vietnam','vietnam','Asia','South-eastern Asia',false),
('AR','ARG','Argentina','argentina','South America','South America',false),
('AU','AUS','Australia','australia','Oceania','Australia and New Zealand',false),
('NZ','NZL','New Zealand','new-zealand','Oceania','Australia and New Zealand',false),
('PE','PER','Peru','peru','South America','South America',false),
('VE','VEN','Venezuela','venezuela','South America','South America',false),
('AE','ARE','United Arab Emirates','united-arab-emirates','Asia','Western Asia',false),
('SE','SWE','Sweden','sweden','Europe','Northern Europe',false),
('DK','DNK','Denmark','denmark','Europe','Northern Europe',false),
('SY','SYR','Syria','syria','Asia','Western Asia',false)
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
('CD','DRC'),
('CD','DR Congo'),
('CD','Congo-Kinshasa'),
('CD','Congo, Democratic Republic of the'),
('CG','Congo-Brazzaville'),
('CG','Congo Republic'),
('CI','Ivory Coast'),
('CI','Côte d''Ivoire'),
('CV','Cape Verde'),
('SZ','Swaziland'),
('ST','São Tomé and Príncipe'),
('ST','Sao Tome'),
('US','USA'),
('US','U.S.'),
('US','United States of America'),
('GB','UK'),
('GB','Great Britain'),
('GB','England'),
('TZ','United Republic of Tanzania'),
('KR','Korea'),
('AE','UAE'),
('IT','Italia'),
('CV','CV'),
('CI','CI'),
('ST','STP'),
('US','US')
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
