/**
 * Writes the nginx map of React routes that may be served by the app shell when no
 * prerendered file exists. Every other unknown path gets a real 404.
 * Usage: node scripts/write-spa-routes-nginx.mjs [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { listSeoPillarPaths } from "../src/lib/seoPillars.mjs";
import { listCanonicalRedirects } from "../src/lib/countryCanonical.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const START = "# BEGIN_AUTO_SPA_ROUTES";
const END = "# END_AUTO_SPA_ROUTES";

/** Dynamic routes whose pages all have prerendered shells, so an unknown slug is a 404. */
const SHELL_ONLY = ["/recipe/", "/country/", "/dish/", "/story/", "/blog/", "/academy/", "/collections/", "/guides/", "/best/"];
/** Routes that are personal or account-related without being wrapped in a guard. */
const PRIVATE = /^\/(auth|admin|shared-meal-plan|offline-recipes|download-my-data|passport|install|pantry)(\/|$)/;

export function listSpaRoutes(appSource) {
  const routes = new Map();
  for (const [, path, element] of appSource.matchAll(/<Route\s+path="(\/[^"]*)"\s+element=\{<(.*)$/gm)) {
    if (path === "/" || SHELL_ONLY.some((p) => path.startsWith(p))) continue;
    const guarded = /^(RequireAuth|AdminGate)>/.test(element);
    routes.set(path, guarded || PRIVATE.test(path) ? "private" : "public");
  }
  for (const path of listSeoPillarPaths()) routes.set(path, "public");
  // Country aliases the app already redirects in the browser.
  for (const { from } of listCanonicalRedirects()) if (from.startsWith("/country/")) routes.set(from, "private");
  return [...routes].sort(([a], [b]) => a.localeCompare(b));
}

const key = (path) => (path.includes(":") ? `"~*${"^" + path.replace(/:[^/]+/g, "[^/]+") + "$"}"` : path);

const routes = listSpaRoutes(readFileSync(resolve(root, "src/App.tsx"), "utf8"));
if (routes.length < 20) throw new Error("write-spa-routes-nginx: could not read routes from src/App.tsx");
const block = [
  START,
  "# Generated from src/App.tsx by scripts/write-spa-routes-nginx.mjs. Do not edit by hand.",
  "map $uri $lq_spa_route {",
  '    default "";',
  ...routes.filter(([p]) => !p.includes(":")).map(([p, kind]) => `    ${key(p)} ${kind};`),
  ...routes.filter(([p]) => p.includes(":")).map(([p, kind]) => `    ${key(p)} ${kind};`),
  "}",
  END,
].join("\n");

const file = resolve(root, "nginx.conf");
const conf = readFileSync(file, "utf8");
const i = conf.indexOf(START), j = conf.indexOf(END);
if (i < 0 || j < i) throw new Error("write-spa-routes-nginx: markers missing in nginx.conf");
const eol = conf.includes("\r\n") ? "\r\n" : "\n";
const next = conf.slice(0, i) + block.replace(/\n/g, eol) + conf.slice(j + END.length);
if (process.argv.includes("--check")) {
  if (next !== conf) { console.error("nginx.conf SPA routes are stale. Run: node scripts/write-spa-routes-nginx.mjs"); process.exit(1); }
} else if (next !== conf) writeFileSync(file, next);
console.log(`write-spa-routes-nginx: ${routes.length} routes`);
