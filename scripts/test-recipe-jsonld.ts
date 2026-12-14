/**
 * T20: Lightweight JSON-LD helper tests (no browser).
 */
import assert from "node:assert/strict";
import { toIsoDuration } from "../src/lib/recipeSchemaTimes.ts";
import { schemaAggregateRating } from "../src/lib/recipeSchemaPolicy.mjs";
import {
  recipeSchemaImageList,
  toAbsoluteImageUrl,
} from "../src/lib/recipeSchemaImages.mjs";

assert.equal(toIsoDuration(30), "PT30M");
assert.equal(toIsoDuration(90), "PT90M");
assert.equal(toIsoDuration(0, { allowZero: true }), "PT0M");
assert.equal(toIsoDuration(null), undefined);

assert.equal(schemaAggregateRating(null), null);
assert.equal(schemaAggregateRating({ average: 4.5, count: 0 }), null);
assert.equal(schemaAggregateRating({ average: 0, count: 5 }), null);

const ok = schemaAggregateRating({ average: 4.2, count: 12 });
assert.ok(ok && (ok as { "@type": string })["@type"] === "AggregateRating");

// Googlebot cannot fetch Wikimedia / Supabase render transforms (403) —
// Recipe.image must never emit those hosts or GSC reports "Missing field image".
assert.equal(
  toAbsoluteImageUrl("https://upload.wikimedia.org/wikipedia/commons/2/2d/Mahamri.JPG"),
  "https://www.ladhaquest.com/og-image.jpg"
);
const fromRender = recipeSchemaImageList(
  "https://qfctezxqcomhrasrsvjg.supabase.co/storage/v1/render/image/public/recipe-uploads/x.jpg?width=1200"
);
assert.ok(fromRender[0].includes("/storage/v1/object/public/"));
assert.ok(!fromRender[0].includes("/render/image/"));
assert.deepEqual(recipeSchemaImageList(null), ["https://www.ladhaquest.com/og-image.jpg"]);

console.log("recipe-jsonld helper tests passed");