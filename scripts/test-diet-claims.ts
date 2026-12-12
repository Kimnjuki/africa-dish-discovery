/**
 * Conservative diet-claim rules (T02).
 * Run: npx --yes tsx scripts/test-diet-claims.ts
 *   or: node --experimental-strip-types scripts/test-diet-claims.ts
 */
import {
  getDisplayableDietClaims,
  getDisplayableAllergens,
  isClaimSafeFor,
  suitableForDietUrls,
  assertUnknownNeverSafe,
} from "../src/lib/diet-claims.ts";
import {
  isPubliclyListable,
  isCookbookDerived,
  inferContentRightsStatus,
} from "../src/lib/content-rights.ts";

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

console.log("diet-claims — unknown never safe");
{
  const legacy = {
    dietary_tags: ["vegan", "nut-free"],
    allergen_tags: [],
  };
  assert(getDisplayableDietClaims(legacy).length === 0, "legacy diet tags hidden");
  assert(getDisplayableAllergens(legacy) === null, "legacy allergens hidden");
  assert(!isClaimSafeFor(legacy, "vegan"), "legacy vegan not safe");
  assert(suitableForDietUrls(legacy) === undefined, "no schema.org diet from legacy");
  assert(assertUnknownNeverSafe(legacy), "assertUnknownNeverSafe(legacy)");
}

console.log("diet-claims — incomplete coverage never safe");
{
  const partial = {
    dietary_tags: ["vegan"],
    derived: { coverage: 0.5, is_vegan: true, allergens: [] },
  };
  assert(getDisplayableDietClaims(partial).length === 0, "partial coverage hides badges");
  assert(!isClaimSafeFor(partial, "vegan"), "partial coverage not safe for vegan");
  assert(assertUnknownNeverSafe(partial), "assertUnknownNeverSafe(partial)");
}

console.log("diet-claims — full coverage derived ok");
{
  const full = {
    derived: {
      coverage: 1,
      is_vegan: true,
      is_vegetarian: true,
      is_nut_free: false,
      allergens: ["peanuts"],
    },
  };
  const claims = getDisplayableDietClaims(full);
  assert(claims.some((c) => c.claim === "vegan" && c.status === "derived"), "vegan derived");
  assert(isClaimSafeFor(full, "vegan"), "vegan safe when coverage=1");
  assert(!isClaimSafeFor(full, "nut-free"), "nut-free not claimed");
  const allergens = getDisplayableAllergens(full);
  assert(Array.isArray(allergens) && allergens.includes("peanuts"), "peanuts listed");
}

console.log("content-rights — cookbook quarantine");
{
  const soup = {
    tags: ["Source: The Everything Soup Cookbook by B.J. Hanson"],
    history: "Source: The Everything Soup Cookbook",
  };
  assert(isCookbookDerived(soup), "detect Everything Soup Cookbook");
  assert(!isPubliclyListable(soup), "cookbook not listable");
  assert(inferContentRightsStatus(soup) === "quarantined", "status quarantined");

  const ok = { tags: ["Mali", "fonio"], history: "Community recipe" };
  assert(isPubliclyListable(ok), "normal recipe listable");
  assert(inferContentRightsStatus(ok) === "legacy_unreviewed", "legacy_unreviewed default");

  const dbQ = { content_rights_status: "quarantined", tags: [] };
  assert(!isPubliclyListable(dbQ), "DB quarantined not listable");
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
