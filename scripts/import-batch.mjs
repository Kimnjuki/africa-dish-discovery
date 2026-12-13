/**
 * T24: Load a JSON/JSONL batch into import_rows (staging only).
 * Usage:
 *   node scripts/import-batch.mjs --name "Sahel pilot" --source file.json --license "CC-BY-4.0"
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

function loadEnv() {
  return Object.fromEntries(
    readFileSync(resolve(".env"), "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

function parseArgs(argv) {
  const out = { name: "import", source: "", license: null, dryRun: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--name") out.name = argv[++i];
    else if (a === "--source") out.source = argv[++i];
    else if (a === "--license") out.license = argv[++i];
    else if (a === "--dry-run") out.dryRun = true;
  }
  return out;
}

const args = parseArgs(process.argv);
if (!args.source) {
  console.error("Missing --source <file.json|jsonl>");
  process.exit(1);
}

const rawText = readFileSync(resolve(args.source), "utf8");
const rows = args.source.endsWith(".jsonl")
  ? rawText.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line))
  : JSON.parse(rawText);

if (!Array.isArray(rows)) {
  console.error("Source must be a JSON array or JSONL lines");
  process.exit(1);
}

const env = loadEnv();
const url = env.DIRECT_URL || env.DATABASE_URL;
if (!url) {
  console.error("Missing DIRECT_URL");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

try {
  await client.query("begin");
  const batch = await client.query(
    `insert into public.import_batches (name, source, source_license, status)
     values ($1, $2, $3, 'loaded') returning id`,
    [args.name, args.source, args.license]
  );
  const batchId = batch.rows[0].id;

  let n = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const hash = createHash("sha256").update(JSON.stringify(row)).digest("hex");
    if (args.dryRun) {
      n++;
      continue;
    }
    await client.query(
      `insert into public.import_rows (batch_id, row_number, content_hash, raw)
       values ($1, $2, $3, $4::jsonb)
       on conflict (batch_id, content_hash) do nothing`,
      [batchId, i + 1, hash, JSON.stringify(row)]
    );
    n++;
  }

  if (args.dryRun) {
    await client.query("rollback");
    console.log(`dry-run: would load ${n} rows into batch "${args.name}"`);
  } else {
    await client.query("commit");
    console.log(`loaded batch ${batchId} with ${n} rows`);
  }
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  await client.end();
}