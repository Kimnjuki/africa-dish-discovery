/**
 * Find recipes whose image_url is missing or returns non-200.
 * Usage: node scripts/audit-broken-recipe-images.mjs [--limit=N]
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";

const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : 5000;

function loadEnv() {
  const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

async function probe(url) {
  if (!url) return { ok: false, status: 0, reason: "missing" };
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal });
    clearTimeout(t);
    if (res.ok) return { ok: true, status: res.status };
    // Some CDNs reject HEAD — try GET range
    const controller2 = new AbortController();
    const t2 = setTimeout(() => controller2.abort(), 8000);
    const res2 = await fetch(url, {
      method: "GET",
      headers: { Range: "bytes=0-0" },
      redirect: "follow",
      signal: controller2.signal,
    });
    clearTimeout(t2);
    return { ok: res2.ok || res2.status === 206, status: res2.status };
  } catch (e) {
    return { ok: false, status: 0, reason: String(e?.message || e) };
  }
}

const env = loadEnv();
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY);

const rows = [];
let from = 0;
const page = 1000;
while (rows.length < limit) {
  const to = Math.min(from + page - 1, limit - 1);
  const { data, error } = await supabase
    .from("recipes")
    .select("id,slug,name,country,image_url")
    .order("slug")
    .range(from, to);
  if (error) throw error;
  if (!data?.length) break;
  rows.push(...data);
  if (data.length < page) break;
  from += page;
}

console.log(`Loaded ${rows.length} recipes`);

const missing = rows.filter((r) => !r.image_url);
const withUrl = rows.filter((r) => r.image_url);

// Probe in batches
const broken = [...missing.map((r) => ({ ...r, status: 0, reason: "missing" }))];
const BATCH = 20;
for (let i = 0; i < withUrl.length; i += BATCH) {
  const chunk = withUrl.slice(i, i + BATCH);
  const results = await Promise.all(
    chunk.map(async (r) => {
      const probeRes = await probe(r.image_url);
      return { ...r, ...probeRes };
    })
  );
  for (const r of results) {
    if (!r.ok) broken.push(r);
  }
  process.stdout.write(`\rProbed ${Math.min(i + BATCH, withUrl.length)}/${withUrl.length}  broken=${broken.length}   `);
}
console.log("\n");

const byHost = {};
for (const r of broken) {
  let host = "none";
  try {
    host = r.image_url ? new URL(r.image_url).hostname : "none";
  } catch {
    host = "invalid";
  }
  byHost[host] = (byHost[host] || 0) + 1;
}

const out = {
  scanned: rows.length,
  brokenCount: broken.length,
  missingCount: missing.length,
  byHost,
  broken: broken.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    country: r.country,
    image_url: r.image_url,
    status: r.status,
    reason: r.reason || null,
  })),
};

const outPath = resolve(process.cwd(), "output/broken-recipe-images.json");
writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`Wrote ${outPath}`);
console.log(`Broken/missing: ${broken.length} / ${rows.length}`);
console.log("By host:", byHost);
console.log("Sample:", out.broken.slice(0, 15));
