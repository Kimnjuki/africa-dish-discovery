/**
 * Fails the build when an indexable shell links to a URL that nginx redirects.
 * Uses the link_to_redirect finding from seo-audit.mjs so both agree.
 * Usage: node scripts/check-redirect-links.mjs [root]
 */
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] || "public");
const out = execFileSync(process.execPath, [resolve(here, "seo-audit.mjs"), root, "--json"], {
  cwd: resolve(here, ".."),
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
const start = out.indexOf("\n{");
const found = start < 0 ? [] : JSON.parse(out.slice(start + 1)).link_to_redirect || [];

if (found.length) {
  console.error(`check-redirect-links: ${found.length} internal link(s) point at a redirect. Link to the destination instead.`);
  for (const f of found.slice(0, 50)) console.error(`  ${f}`);
  process.exit(1);
}
console.log("check-redirect-links: no internal links to redirects");
