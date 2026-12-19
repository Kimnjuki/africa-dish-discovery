/**
 * Country canonical redirects must match nginx.conf.
 * Run: node scripts/test-country-canonical.mjs
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  canonicalCountrySlug,
  countryDisplayName,
  countryPath,
  countryQueryNames,
  facetCountryLabel,
  listCanonicalRedirects,
  sameCountry,
} from "../src/lib/countryCanonical.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");

function assert(cond, message) {
  if (!cond) {
    console.error("FAIL", message);
    process.exitCode = 1;
  }
}

assert(canonicalCountrySlug("it") === null, "it is non-African → not indexable");
assert(canonicalCountrySlug("usa") === null, "usa is non-African → not indexable");
assert(canonicalCountrySlug("cyprus") === null, "cyprus is non-African → not indexable");
assert(canonicalCountrySlug("cy") === null, "cy collapses with cyprus → not indexable");
assert(canonicalCountrySlug("italy") === null, "italy is non-African → not indexable");
assert(canonicalCountrySlug("greece-usa") === null, "fusion labels are not indexable");
assert(canonicalCountrySlug("nigeria") === "nigeria", "African countries stay indexable");
assert(canonicalCountrySlug("cape-verde") === "cape-verde", "African island hubs stay indexable");
assert(canonicalCountrySlug("cote-d-ivoire") === "ivory-coast", "Cote d'Ivoire collapses to ivory-coast");
assert(canonicalCountrySlug("c-te-d-ivoire") === "ivory-coast", "legacy accent slug collapses to ivory-coast");
assert(countryDisplayName("ivory-coast") === "Ivory Coast", "Ivory Coast display name");
assert(countryQueryNames("ivory-coast").includes("Ivory Coast"), "Ivory Coast query includes stored label");
assert(countryQueryNames("guinea-bissau").includes("Guinea-Bissau"), "Guinea-Bissau query keeps hyphenated label");
assert(countryPath("Côte d'Ivoire") === "/country/ivory-coast", "accented Ivorian labels use the ivory-coast hub");
assert(countryPath("Ivory Coast") === "/country/ivory-coast", "Ivory Coast path stays on hub");
assert(canonicalCountrySlug("el-salvador") === "el-salvador", "unknown place-like slugs pass through");
assert(countryDisplayName("it") === "Italy", "display name for alias slug");
assert(countryPath("USA") === "/countries", "non-African country path collapses to index");
assert(countryPath("Cyprus") === "/countries", "cyprus path collapses to index");
assert(countryPath("Nigeria") === "/country/nigeria", "African country path stays on hub");
assert(countryPath("Greece USA") === "/countries", "fusion labels link to the country index");
assert(countryQueryNames("italy").includes("Italy"), "Italy query includes Italy");
assert(countryQueryNames("italy").includes("IT"), "Italy query includes IT");
assert(sameCountry("IT", "Italy"), "IT and Italy are the same country");
assert(!sameCountry("Italy", "France"), "Italy and France stay distinct");
assert(facetCountryLabel("USA") === "USA", "non-indexable facet keeps raw label");
assert(
  redirectsHave(listCanonicalRedirects(), "/country/cyprus", "/countries"),
  "cyprus redirects to /countries"
);
assert(
  redirectsHave(listCanonicalRedirects(), "/country/cy", "/countries"),
  "cy redirects to /countries"
);

const redirects = listCanonicalRedirects();
assert(redirects.some((r) => r.from === "/index.html" && r.to === "/"), "index.html redirect");
for (const redirect of redirects) {
  const from = redirect.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const to = redirect.to.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`${from}\\s+${to}\\s*;`);
  assert(re.test(nginx), `nginx missing ${redirect.from} → ${redirect.to}`);
}

function redirectsHave(list, from, to) {
  return list.some((r) => r.from === from && r.to === to);
}

assert(nginx.includes("location @spa"), "SPA fallback is a named location");
assert(nginx.includes("rewrite ^ /index.html break;"), "fallback does not re-enter /index.html");
assert(!/try_files[^;]*\/index\.html;/.test(nginx), "try_files must not internal-redirect to /index.html");

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log(`ok (${redirects.length} redirects checked against nginx.conf)`);
