/**
 * Remove cookbook acknowledgments / bios / publisher promos from recipes.steps.
 * Usage: node scripts/sanitize-cookbook-steps.mjs [--dry-run]
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const dryRun = process.argv.includes("--dry-run");

function loadEnv() {
  const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

const COOK_ACTION_RE =
  /\b(add|heat|pour|stir|mix|cook|simmer|boil|fry|roast|bake|grill|drain|line|spoon|transfer|season|pat|fold|bring|blend|whisk|serve|remove|refrigerate|cover|warm|chop|dice|slice|mince|put|place|combine|toast|infuse)\b/i;

function stepText(step) {
  if (typeof step === "string") return step;
  if (!step || typeof step !== "object") return "";
  return String(step.instruction || step.text || step.description || step.step || "");
}

function isNonCooking(text) {
  const raw = String(text || "").trim();
  if (!raw) return true;
  const t = raw.toLowerCase();
  if (
    /\b(thank you|thanks to|special thanks|big thanks|i would like to thank|acknowledg|this book would never|writing this book|mina group|photo shoot|liaising the project|words alone|born in cairo|james beard|television personality|culinary and business vision|who.?s who of food|opened egypt up to me|support and expertise of the|discover your next great read|sneak peeks|book recommendations|favorite authors|little,? brown|agenting the book|copyediting|proofreading|food styling|prop styling|based writer who has collaborated|life of a chef)\b/i.test(
      raw
    )
  ) {
    return true;
  }
  if (raw.length < 80 && !COOK_ACTION_RE.test(raw) && /\b(read|author|book|discover|newsletter|follow)\b/i.test(t)) {
    return true;
  }
  if (
    raw.length > 160 &&
    !COOK_ACTION_RE.test(raw) &&
    /\b(chef|restaurant|colleague|mentor|cookbook|team|award|parents|wife|sons)\b/i.test(t)
  ) {
    return true;
  }
  return false;
}

function sanitizeSteps(steps) {
  if (!Array.isArray(steps)) return { next: steps, removed: 0 };
  const kept = [];
  let removed = 0;
  for (const step of steps) {
    const text = stepText(step);
    if (isNonCooking(text)) {
      removed += 1;
      continue;
    }
    if (typeof step === "string") kept.push(step);
    else kept.push({ ...step, instruction: text, text });
  }
  return { next: kept, removed };
}

const env = loadEnv();
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / secret key");
  process.exit(1);
}

const supabase = createClient(url, key);

const { data, error } = await supabase
  .from("recipes")
  .select("id, slug, name, steps")
  .or("slug.ilike.%egypt-mina%,category.eq.cookbook,history.ilike.%My Egypt%");

if (error) {
  console.error(error);
  process.exit(1);
}

let updated = 0;
let scanned = 0;
for (const row of data || []) {
  scanned += 1;
  const { next, removed } = sanitizeSteps(row.steps);
  if (!removed) continue;
  console.log(`${row.slug || row.name}: remove ${removed} junk step(s), keep ${next.length}`);
  if (dryRun) continue;
  const { error: upErr } = await supabase.from("recipes").update({ steps: next }).eq("id", row.id);
  if (upErr) {
    console.error("Failed", row.slug, upErr.message);
    continue;
  }
  updated += 1;
}

console.log(dryRun ? `Dry run done. Scanned ${scanned}.` : `Updated ${updated} recipes (scanned ${scanned}).`);
