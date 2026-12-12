-- T01: Content-rights quarantine for cookbook-derived recipes
-- Apply to STAGING first. Do not apply to production without backup + approval.

create type content_rights_status as enum
  ('original','licensed','public_domain','cc_licensed','legacy_unreviewed','needs_review','quarantined');

alter table public.recipes
  add column if not exists content_rights_status content_rights_status not null default 'needs_review',
  add column if not exists rights_notes text;

update public.recipes
set content_rights_status = 'quarantined',
    rights_notes = 'Labelled as derived from a commercial cookbook. Rewrite in own words with citation, or obtain licence, before publishing.'
where array_to_string(coalesce(tags, '{}'), ' ') ilike any
        (array['%everything soup cookbook%','%b.j. hanson%','%michael mina%','%my egypt%'])
   or coalesce(history, '') ilike any (array['%everything soup cookbook%','%michael mina%']);

update public.recipes
set rights_notes = coalesce(rights_notes, 'Cookbook-sourced; confirm permission or rewrite.')
where content_rights_status = 'needs_review'
  and (category = 'cookbook' or array_to_string(coalesce(tags,'{}'),' ') ilike '%cookbook%');

-- Everything else already live is grandfathered so the site does not go empty;
-- audit to zero within 90 days (source check + image rights in T22).
update public.recipes set content_rights_status = 'legacy_unreviewed'
where content_rights_status = 'needs_review' and rights_notes is null;

-- Verification (run after apply):
-- select content_rights_status, count(*) from public.recipes group by 1;
-- select name, rights_notes from public.recipes where content_rights_status='quarantined' order by name;
