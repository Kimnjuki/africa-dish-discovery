/**
 * Emergency: pull live homepage asset hashes and rewrite public SEO shells.
 * node scripts/_sync-shells-from-live.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = await (await fetch("https://www.ladhaquest.com/")).text();
mkdirSync(resolve(root, "dist"), { recursive: true });
writeFileSync(resolve(root, "dist", "index.html"), html);
console.log("Wrote dist/index.html from live homepage");
const r = spawnSync(process.execPath, [resolve(root, "scripts/sync-shell-asset-hashes.mjs")], {
  cwd: root,
  stdio: "inherit",
});
process.exit(r.status ?? 1);
