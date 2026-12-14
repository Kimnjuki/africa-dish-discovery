import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const probe = JSON.parse(readFileSync(resolve("backups/t00-rls-rest-probe.json"), "utf8"));
const mig = JSON.parse(readFileSync(resolve("backups/t00-migration-rls-parse.json"), "utf8"));
const openapi = [...new Set(probe.tables_from_openapi)].sort();

const lines = [];
lines.push("# RLS baseline (T00)");
lines.push("");
lines.push(`Generated: ${new Date().toISOString()}`);
lines.push(`Project: ${probe.project} (\`qfctezxqcomhrasrsvjg\`)`);
lines.push("");
lines.push("## Method");
lines.push("");
lines.push(
  "- **Live catalog SQL** (`pg_tables` / `pg_policies`): blocked — no `DATABASE_URL` / DB password in env; MCP `user-supabase` points at a different project (fuel/sales tools)."
);
lines.push("- **PostgREST probe** (anon vs service_role): `backups/t00-rls-rest-probe.json`");
lines.push(
  "- **Migration inventory**: `backups/t00-migration-rls-parse.json` (ENABLE RLS + CREATE POLICY from `supabase/migrations`)"
);
lines.push("- **Enums**: from `src/integrations/supabase/types.ts` (generated types)");
lines.push("");
lines.push("## Staging / backup status");
lines.push("");
lines.push("| Step | Status | Notes |");
lines.push("| --- | --- | --- |");
lines.push(
  "| Full `pg_dump` backup | **blocked** | Need Postgres connection string (Dashboard → Database → URI) |"
);
lines.push(
  "| Local staging (`supabase start`) | **blocked** | Docker Desktop engine not running (`dockerDesktopLinuxEngine` pipe missing) |"
);
lines.push("| Policy mutations | not started | Deferred to T38 |");
lines.push("");
lines.push("## Enums");
lines.push("");
lines.push("| Type | Labels |");
lines.push("| --- | --- |");
lines.push("| `app_role` (user_roles.role) | `admin`, `moderator`, `user` |");
lines.push(
  "| `recipe_variant_type` | `Traditional_Village`, `Modern_City`, `Diaspora_Quick`, `Fusion`, `Health_Conscious` |"
);
lines.push("");
lines.push("## Public tables (OpenAPI) — RLS posture");
lines.push("");
lines.push(
  "Legend: **mig RLS** = ENABLE found in migrations; **mig policies** = CREATE POLICY count in migrations; **anon/svc** = PostgREST `Content-Range` (total rows visible)."
);
lines.push("");
lines.push("| Table | Mig RLS | Mig policies | Anon range | Service range | Notes |");
lines.push("| --- | --- | ---: | --- | --- | --- |");

const ownerish = [
  "pantry_items",
  "shopping_list_items",
  "shopping_lists",
  "favorites",
  "user_taste_profiles",
  "user_recipe_interactions",
  "meal_plans",
  "planned_meals",
  "profiles",
  "saved_items",
];
const adminish = [
  "contact_submissions",
  "newsletter_subscribers",
  "ai_audit_log",
  "user_roles",
  "uploads",
];

for (const t of openapi) {
  const a = probe.probes.find((p) => p.table === t && p.role === "anon");
  const s = probe.probes.find((p) => p.table === t && p.role === "service_role");
  const m = mig.byTable[t] || { rls_enabled_in_migrations: false, policies: [] };
  let note = "";
  const anonTotal = (a?.contentRange || "").match(/\/(\d+|\*)/)?.[1] ?? "?";
  const svcTotal = (s?.contentRange || "").match(/\/(\d+|\*)/)?.[1] ?? "?";
  if (ownerish.includes(t)) {
    if (String(anonTotal) === "0" && String(svcTotal) !== "0" && svcTotal !== "*") {
      note = "Owner data filtered for anon (good)";
    } else if (String(anonTotal) === "0") {
      note = "Empty or filtered; confirm with pg_policies";
    }
  }
  if (adminish.includes(t)) {
    note = "Admin-sensitive: anon sees 0 rows; confirm INSERT-only / no SELECT in T38";
  }
  if (t === "recipes" || t === "dishes") note = "Public catalog readable (expected)";
  if (!m.rls_enabled_in_migrations && (m.policies || []).length) {
    note = (note ? note + "; " : "") + "Policies in migrations but no ENABLE found — verify live rowsecurity";
  }
  lines.push(
    `| \`${t}\` | ${m.rls_enabled_in_migrations ? "yes" : "**no/unknown**"} | ${(m.policies || []).length} | ${a?.contentRange || a?.status} | ${s?.contentRange || s?.status} | ${note} |`
  );
}

lines.push("");
lines.push(`## Migration ENABLE RLS inventory (${mig.enable_count} tables)`);
lines.push("");
for (const t of mig.enables) lines.push(`- \`${t}\``);
lines.push("");
lines.push(`## Migration policies (${mig.policy_count})`);
lines.push("");
lines.push("Full bodies: `backups/t00-migration-rls-parse.json`.");
lines.push("");

const by = {};
for (const p of mig.policies) {
  (by[p.table] = by[p.table] || []).push(`${p.policy} [${p.cmd}]`);
}
for (const t of Object.keys(by).sort()) {
  lines.push(`### \`${t}\``);
  for (const p of by[t]) lines.push(`- ${p}`);
  lines.push("");
}

lines.push("## Findings for T38");
lines.push("");
lines.push(
  "1. Anon cannot read other users' pantry/profiles/shopping data in the REST probe (0 rows vs non-zero service counts)."
);
lines.push("2. `recipes` / `dishes` are fully readable by anon (expected for encyclopedia).");
lines.push(
  "3. Several tables have policies in migrations without a matching ENABLE in-repo (`recipes`, `profiles`, `user_challenges`) — live `rowsecurity` must be confirmed via SQL before changing policies."
);
lines.push(
  "4. `ai_audit_log` has ENABLE in migrations but **0 policies** parsed — default-deny if RLS is on; confirm."
);
lines.push("5. Do **not** change policies in T00; T38 owns hardening + pgTAP.");
lines.push("");
lines.push("## Acceptance checklist");
lines.push("");
lines.push("- [x] `docs/rls-baseline.md` written (this file)");
lines.push("- [x] Enum labels for `recipe_variant_type` and `app_role` recorded");
lines.push("- [ ] Backup file exists and test restore into staging succeeded — **needs DATABASE_URL + Docker**");
lines.push("- [ ] Live `pg_tables`/`pg_policies` output attached — **needs DATABASE_URL**");
lines.push("");

writeFileSync(resolve("docs/rls-baseline.md"), lines.join("\n"));
console.log("wrote docs/rls-baseline.md", lines.length, "lines");
