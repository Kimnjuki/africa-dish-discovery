-- T00: Backup, staging environment and RLS audit
-- READ-ONLY audit queries. No schema changes.
-- Run against staging after restore (or production only with explicit approval + fresh backup).
-- Evidence should be pasted into the PR / docs/rls-baseline.md.

-- 1) Tables with RLS disabled
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public' and not rowsecurity
order by tablename;

-- 2) All public policies
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3) Enum labels (incl. recipe_variant_type and app_role used by user_roles)
select typname, array_agg(enumlabel order by enumsortorder) as labels
from pg_type t
join pg_enum e on e.enumtypid = t.oid
group by typname
order by typname;
