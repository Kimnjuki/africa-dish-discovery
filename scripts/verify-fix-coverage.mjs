import { readFileSync } from "node:fs";

const audit = JSON.parse(readFileSync("output/broken-recipe-images.json", "utf8"));
const progress = JSON.parse(readFileSync("data/broken-image-fix-progress.json", "utf8"));
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

const targets = (audit.broken || []).filter((r) => !r.image_url || r.status === 404);
const sample = targets.filter((_, i) => i % 20 === 0).slice(0, 20);

let stillUnsplash = 0;
let ok = 0;
let bad = 0;
const problems = [];

for (const t of sample) {
  const r = await fetch(`${url}/rest/v1/recipes?id=eq.${t.id}&select=slug,image_url`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const row = (await r.json())[0];
  if (!row?.image_url) {
    bad += 1;
    problems.push({ slug: t.slug, reason: "missing" });
    continue;
  }
  if (/images\.unsplash\.com/i.test(row.image_url)) {
    stillUnsplash += 1;
    problems.push({ slug: t.slug, reason: "still_unsplash", img: row.image_url.slice(0, 80) });
    continue;
  }
  try {
    const h = await fetch(row.image_url, { method: "HEAD", redirect: "follow" });
    if (h.status >= 400) {
      bad += 1;
      problems.push({ slug: t.slug, reason: `http_${h.status}` });
    } else ok += 1;
  } catch (e) {
    bad += 1;
    problems.push({ slug: t.slug, reason: e.message });
  }
}

console.log(
  JSON.stringify(
    {
      auditTargets404: targets.length,
      progressFilled: (progress.filled || []).length,
      weakRemaining: (progress.filled || []).filter((f) => (f.score ?? 0) < 3).length,
      sampleChecked: sample.length,
      ok,
      bad,
      stillUnsplash,
      problems,
    },
    null,
    2
  )
);
