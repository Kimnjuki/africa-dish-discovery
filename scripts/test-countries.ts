/**
 * T10 country resolver smoke tests.
 * Run: npm run test:countries
 */
import {
  AFRICAN_COUNTRY_COUNT,
  resolveCountryLabel,
  isGlobalLabel,
} from "../src/lib/countries.ts";

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${msg}`);
  } else {
    failed++;
    console.error(`  ✗ ${msg}`);
  }
}

console.log("countries registry");
assert(AFRICAN_COUNTRY_COUNT === 54, "54 African countries");
assert(resolveCountryLabel("DRC")?.slug === "democratic-republic-of-the-congo", "DRC → DRC");
assert(resolveCountryLabel("DR Congo")?.slug === "democratic-republic-of-the-congo", "DR Congo");
assert(resolveCountryLabel("Ivory Coast")?.slug === "cote-d-ivoire", "Ivory Coast");
assert(resolveCountryLabel("Cape Verde")?.slug === "cabo-verde", "Cape Verde");
assert(resolveCountryLabel("USA")?.iso2 === "US", "USA");
assert(resolveCountryLabel("US")?.iso2 === "US", "US");
assert(resolveCountryLabel("IT")?.name === "Italy", "IT");
assert(resolveCountryLabel("JP")?.name === "Japan", "JP");
assert(isGlobalLabel("Global"), "Global label");
assert(resolveCountryLabel("Global") === null, "Global has no country_id");
assert(resolveCountryLabel("Mexico/USA") === null, "fusion → review");
assert(resolveCountryLabel("Turkey / Middle East") === null, "ambiguous → review");
assert(resolveCountryLabel("Congo") === null, "bare Congo ambiguous");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
