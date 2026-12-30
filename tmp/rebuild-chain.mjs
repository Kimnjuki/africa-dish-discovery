import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const d = readFileSync("Dockerfile", "utf8");
if (!/2026-12-29-(dish-origins-v45)|2026-12-30-ahrefs-links-v46|2026-12-30-recipe-photos-v47/.test(d)) throw new Error("build id");
writeFileSync("Dockerfile", d.replace("2026-12-29-dish-origins-v45", "2026-12-30-ahrefs-links-v46"));
const steps = ["npm run seo:bing-redirects", "node scripts/generate-sitemaps.mjs", "npx vite build", "node scripts/prerender-seo.mjs",
  ...["write-legal-shells", "mirror-ascii-recipe-shells", "cleanup-alias-loser-shells", "cleanup-unpublished-recipe-shells", "canonicalize-dish-shells", "patch-recipe-schema-images", "patch-recipe-schema-step-names", "sync-shell-asset-hashes", "patch-shell-meta-from-overrides", "apply-bing-seo"].map((s) => `node scripts/${s}.mjs`)];
for (const cmd of steps) {
  let ok = false;
  for (let i = 1; i <= 8 && !ok; i++) {
    if (i > 1) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 6000);
    const t = Date.now();
    const r = spawnSync(cmd, { shell: true, encoding: "utf8", maxBuffer: 1 << 28 });
    ok = r.status === 0 && !/fetch failed|skipping recipe/.test(`${r.stdout}${r.stderr}`);
    const out = `${r.stdout}\n${r.stderr}`.trim().split(/\r?\n/);
    console.log(`\n## ${cmd} → ${r.status} (${Math.round((Date.now() - t) / 1000)}s, try ${i})\n${out.slice(ok ? -7 : -25).join("\n")}`);
  }
  if (!ok) process.exit(1);
}


