/**
 * Writes version.txt so a deploy can be matched to its build id and commit.
 * Usage: node scripts/write-version.mjs [file]
 * Commit comes from GIT_SHA, SOURCE_COMMIT (set by Coolify) or the local git checkout.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function gitSha() {
  const git = resolve(root, ".git");
  if (!existsSync(git)) return "";
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    // The Docker builder has the refs but no git binary.
  }
  const read = (f) => (existsSync(resolve(git, f)) ? readFileSync(resolve(git, f), "utf8").trim() : "");
  const head = read("HEAD");
  const ref = head.match(/^ref: (.+)$/)?.[1];
  if (!ref) return head;
  return read(ref) || read("packed-refs").split(/\r?\n/).map((l) => l.split(" ")).find(([, r]) => r === ref)?.[0] || "";
}

const given = [process.env.GIT_SHA, process.env.SOURCE_COMMIT].map((v) => String(v || "").trim()).find((v) => /^[0-9a-f]{7,40}$/i.test(v));
const buildId = process.env.LQ_SEO_BUILD_ID || "local";
const text = `lq-seo-build=${buildId}\ngit-sha=${given || gitSha() || "unknown"}\n`;
writeFileSync(resolve(process.argv[2] || "dist/version.txt"), text);
process.stdout.write(text);
