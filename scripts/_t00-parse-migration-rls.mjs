/**
 * Extract ENABLE RLS / CREATE POLICY statements from supabase/migrations
 * into a structured baseline supplement for T00.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const migDir = resolve("supabase/migrations");
const files = readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort();

const enables = new Set();
const disables = new Set();
const policies = [];

for (const f of files) {
  const text = readFileSync(join(migDir, f), "utf8");
  for (const m of text.matchAll(
    /alter\s+table\s+(?:only\s+)?(?:public\.)?("?[a-z0-9_]+"?)\s+enable\s+row\s+level\s+security/gi
  )) {
    enables.add(m[1].replace(/"/g, "").toLowerCase());
  }
  for (const m of text.matchAll(
    /alter\s+table\s+(?:only\s+)?(?:public\.)?("?[a-z0-9_]+"?)\s+disable\s+row\s+level\s+security/gi
  )) {
    disables.add(m[1].replace(/"/g, "").toLowerCase());
  }
  for (const m of text.matchAll(
    /create\s+policy\s+"([^"]+)"\s+on\s+(?:public\.)?([a-z0-9_]+)([\s\S]*?)(?=;)/gi
  )) {
    const body = m[3].replace(/\s+/g, " ").trim();
    const cmd = (body.match(/\bfor\s+(all|select|insert|update|delete)\b/i) || [, "ALL"])[1].toUpperCase();
    policies.push({
      file: f,
      policy: m[1],
      table: m[2].toLowerCase(),
      cmd,
      body: body.slice(0, 500),
    });
  }
}

const byTable = {};
for (const t of enables) {
  byTable[t] ||= { rls_enabled_in_migrations: false, policies: [] };
  byTable[t].rls_enabled_in_migrations = true;
}
for (const t of disables) {
  byTable[t] ||= { rls_enabled_in_migrations: false, policies: [] };
  byTable[t].rls_enabled_in_migrations = false;
}
for (const p of policies) {
  byTable[p.table] ||= { rls_enabled_in_migrations: false, policies: [] };
  byTable[p.table].policies.push(p);
}

mkdirSync(resolve("backups"), { recursive: true });
const out = {
  generated_at: new Date().toISOString(),
  enable_count: enables.size,
  policy_count: policies.length,
  enables: [...enables].sort(),
  disables: [...disables].sort(),
  policies,
  byTable,
};
writeFileSync(resolve("backups/t00-migration-rls-parse.json"), JSON.stringify(out, null, 2));
console.log("ENABLE RLS tables:", enables.size);
console.log("CREATE POLICY count:", policies.length);
for (const t of Object.keys(byTable).sort()) {
  console.log(`- ${t}: rls=${byTable[t].rls_enabled_in_migrations} policies=${byTable[t].policies.length}`);
}
