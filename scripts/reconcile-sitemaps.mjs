/**
 * Final sitemap pass, after the shells and the content ledger are written:
 * drops duplicates and URLs that redirect, are noindex, blocked or missing, and applies ledger dates.
 */
import { reconcileSitemaps } from "./lib-sitemap.mjs";

const { total, dropped } = reconcileSitemaps({ shells: true, dirs: ["public", "dist"] });
console.log(`reconcile-sitemaps: ${total} URLs, ${dropped.length} dropped`);
for (const d of dropped.slice(0, 30)) console.log(`  dropped ${d}`);
