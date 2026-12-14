/**
 * Auto-resolve parse-queue rows with exactly one candidate ingredient_id.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const dryRun = process.argv.includes("--dry-run");
const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const { rows } = await client.query(`
  select id, recipe_id, line_no, raw_text, parsed, candidate_ingredient_ids
  from public.recipe_ingredient_parse_queue
  where status = 'pending'
    and candidate_ingredient_ids is not null
    and cardinality(candidate_ingredient_ids) = 1
  order by created_at
  limit 2000
`);

let resolved = 0;
for (const row of rows) {
  const ingId = row.candidate_ingredient_ids[0];
  const parsed = row.parsed || {};
  const qty = parsed.quantity_numeric ?? null;
  if (dryRun) {
    resolved++;
    continue;
  }
  await client.query("begin");
  try {
    await client.query(
      `insert into public.recipe_ingredients (
        recipe_id, ingredient_id, quantity, unit,
        quantity_numeric, unit_normalized, raw_text, display_text,
        preparation_note, sort_order, parse_confidence,
        resolution_status, source, review_status
      ) values ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,1,'resolved','t13-queue-auto','approved')`,
      [
        row.recipe_id,
        ingId,
        qty != null ? String(qty) : null,
        parsed.unit_normalized || null,
        qty,
        parsed.unit_normalized || null,
        row.raw_text,
        parsed.preparation_note || null,
        row.line_no,
      ]
    );
    await client.query(
      `update public.recipe_ingredient_parse_queue set status = 'resolved' where id = $1`,
      [row.id]
    );
    await client.query("commit");
    resolved++;
  } catch (e) {
    await client.query("rollback");
    if (!String(e.message).includes("duplicate")) {
      console.warn("skip", row.id, e.message);
    }
  }
}

console.log(
  dryRun
    ? `dry-run: would resolve ${resolved} of ${rows.length} single-candidate rows`
    : `resolved ${resolved} of ${rows.length} single-candidate rows`
);
await client.end();