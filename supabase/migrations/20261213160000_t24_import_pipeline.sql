-- T24: Staging import pipeline + unified data_quality_issues

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source text not null,
  source_license text,
  notes text,
  status text not null default 'loaded'
    check (status in ('loaded','normalising','in_review','approved','published','abandoned')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete cascade,
  row_number integer not null,
  content_hash text not null,
  raw jsonb not null,
  normalized jsonb,
  status text not null default 'pending'
    check (status in ('pending','normalized','matched_existing','needs_review','approved','rejected','published')),
  country_id uuid references public.countries(id),
  matched_dish_id uuid references public.dishes(id),
  matched_recipe_id uuid references public.recipes(id),
  match_score numeric,
  issues text[] not null default '{}',
  reviewer_id uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (batch_id, row_number),
  unique (batch_id, content_hash)
);
create index if not exists import_rows_status_idx on public.import_rows(batch_id, status);

create table if not exists public.data_quality_issues (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid,
  record_name text,
  country_id uuid references public.countries(id),
  issue_code text not null,
  severity text not null default 'medium' check (severity in ('low','medium','high','critical')),
  details jsonb not null default '{}'::jsonb,
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id)
);
create index if not exists data_quality_open_idx
  on public.data_quality_issues(issue_code) where resolved_at is null;

do $$
begin
  if to_regclass('public.missing_recipes_report') is not null then
    insert into public.data_quality_issues (entity_type, record_name, issue_code, severity, details, detected_at)
    select record_type, name, left(issue, 80), 'medium',
           jsonb_build_object('country', country, 'continent', continent, 'source', 'missing_recipes_report'),
           detected_at
    from public.missing_recipes_report;
  end if;

  if to_regclass('public.missing_items_report') is not null then
    insert into public.data_quality_issues (entity_type, record_name, issue_code, severity, details, detected_at)
    select record_type, name, left(issue, 80), 'medium',
           jsonb_build_object('country', country, 'continent', continent, 'source', 'missing_items_report'),
           detected_at
    from public.missing_items_report;
  end if;

  if to_regclass('public.missing_recipes_staging') is not null then
    insert into public.data_quality_issues (entity_type, record_name, issue_code, severity, details, detected_at)
    select 'recipe', recipe_name, left(coalesce(issue,'missing'), 80), 'medium',
           jsonb_build_object('country', country, 'continent', continent, 'source', 'missing_recipes_staging'),
           created_at
    from public.missing_recipes_staging;
  end if;
end $$;

create or replace function public.match_dish_candidates(p_name text, p_country uuid)
returns table (dish_id uuid, score numeric, via text)
language sql stable
as $$
  select a.dish_id,
         similarity(a.alias_normalized, public.norm_text(p_name))::numeric,
         case when a.alias_normalized = public.norm_text(p_name) then 'alias_exact' else 'alias_trgm' end
  from public.dish_aliases a
  join public.dishes d on d.id = a.dish_id
  where (a.alias_normalized = public.norm_text(p_name) or a.alias_normalized % public.norm_text(p_name))
    and (p_country is null or d.country_id = p_country)
  order by 2 desc
  limit 5
$$;

alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.data_quality_issues enable row level security;

drop policy if exists import_batches_staff on public.import_batches;
create policy import_batches_staff on public.import_batches for all
  using (public.has_role('admin') or public.has_role('moderator'))
  with check (public.has_role('admin') or public.has_role('moderator'));

drop policy if exists import_rows_staff on public.import_rows;
create policy import_rows_staff on public.import_rows for all
  using (public.has_role('admin') or public.has_role('moderator'))
  with check (public.has_role('admin') or public.has_role('moderator'));

drop policy if exists dq_issues_staff_read on public.data_quality_issues;
create policy dq_issues_staff_read on public.data_quality_issues for select
  using (public.has_role('admin') or public.has_role('moderator'));