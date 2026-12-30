import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

const BAD = new Set([
  "uji-tanzania",
  "nsenene-uganda",
  "delele-zambia",
  "koko-ya-setswana-botswana",
]);

const progressPath = resolve(root, "data/image-relevance-repair-progress.json");
const progress = JSON.parse(readFileSync(progressPath, "utf8"));
const reverted = [];
for (const row of progress.filled || []) {
  if (!BAD.has(row.slug)) continue;
  const res = await fetch(`${url}/rest/v1/recipes?id=eq.${row.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: row.from }),
  });
  if (!res.ok) throw new Error(`${row.slug} ${res.status} ${await res.text()}`);
  reverted.push({ slug: row.slug, restored: row.from, rejected: row.title });
}

const revertedIds = new Set((progress.filled || []).filter((r) => BAD.has(r.slug)).map((r) => r.id));
progress.filled = (progress.filled || []).filter((r) => !BAD.has(r.slug));
progress.doneIds = (progress.doneIds || []).filter((id) => !revertedIds.has(id));
writeFileSync(progressPath, JSON.stringify(progress, null, 2));
console.log(JSON.stringify({ reverted }, null, 2));
