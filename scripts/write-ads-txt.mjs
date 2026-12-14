/**
 * Write public/ads.txt from VITE_ADSENSE_PUBLISHER_ID (or ADSENSE_PUBLISHER_ID).
 * Safe to run without the env var — keeps a comment-only placeholder so /ads.txt
 * never SPA-fallbacks to HTML (AdSense verification failure).
 *
 *   node scripts/write-ads-txt.mjs
 */
import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_PUB = "1213461321881454";
const pub =
  process.env.VITE_ADSENSE_PUBLISHER_ID ||
  process.env.ADSENSE_PUBLISHER_ID ||
  DEFAULT_PUB;
const normalized = String(pub).trim().replace(/^pub-/i, "") || DEFAULT_PUB;
const lines = [
  "# LadhaQuest ads.txt (IAB Authorized Digital Sellers)",
  "# https://www.ladhaquest.com/ads.txt",
  `google.com, pub-${normalized}, DIRECT, f08c47fec0942fa0`,
  "",
];

writeFileSync(resolve(root, "public/ads.txt"), lines.join("\n"), "utf8");
console.log(
  normalized
    ? `ads.txt written with pub-${normalized}`
    : "ads.txt placeholder written (no publisher ID yet)"
);
