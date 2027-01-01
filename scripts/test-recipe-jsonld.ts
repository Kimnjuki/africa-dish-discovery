/**
 * T20: Lightweight JSON-LD helper tests (no browser).
 */
import assert from "node:assert/strict";
import { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";
import { recipeBreadcrumbs } from "../src/lib/recipeBreadcrumbs.mjs";
import { toIsoDuration } from "../src/lib/recipeSchemaTimes.ts";
import { howToStepName, schemaAggregateRating } from "../src/lib/recipeSchemaPolicy.mjs";
import {
  recipeSchemaImageList,
  toAbsoluteImageUrl,
} from "../src/lib/recipeSchemaImages.mjs";

assert.equal(toIsoDuration(30), "PT30M");
assert.equal(toIsoDuration(90), "PT90M");
assert.equal(toIsoDuration(0, { allowZero: true }), "PT0M");
assert.equal(toIsoDuration(null), undefined);

assert.equal(
  howToStepName("Bring a wide pan of water to a boil with a good pinch of salt, a pinch of sugar, and a knob of butter."),
  "Bring a wide pan of water to a boil with a good pinch of salt, a pinch of sugar, and a knob of butter"
);
assert.equal(
  howToStepName("Add the asparagus and cook for 5-10 minutes, depending on thickness, until tender-crisp."),
  "Add the asparagus and cook for 5-10 minutes, depending on thickness, until tender-crisp"
);

assert.equal(schemaAggregateRating(null), null);
assert.equal(schemaAggregateRating({ average: 4.5, count: 0 }), null);
assert.equal(schemaAggregateRating({ average: 0, count: 5 }), null);

const ok = schemaAggregateRating({ average: 4.2, count: 12 });
assert.ok(ok && (ok as { "@type": string })["@type"] === "AggregateRating");

// A single real review is still a real review — emit aggregateRating for it.
const one = schemaAggregateRating({ average: 4.5, count: 1 });
assert.ok(one && (one as { "@type": string })["@type"] === "AggregateRating");

// Googlebot cannot fetch Wikimedia (403) and cannot index Supabase objects
// (`X-Robots-Tag: none`). Recipe.image must emit same-origin /media/ URLs
// or GSC reports "Missing field image".
assert.equal(
  toAbsoluteImageUrl("https://upload.wikimedia.org/wikipedia/commons/2/2d/Mahamri.JPG"),
  "https://www.ladhaquest.com/media/wm/upload/wikipedia/commons/2/2d/Mahamri.JPG"
);
assert.equal(
  toAbsoluteImageUrl(
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Example.jpg/1280px-Example.jpg"
  ),
  "https://www.ladhaquest.com/media/wm/thumb/wikipedia/commons/thumb/3/33/Example.jpg/1280px-Example.jpg"
);
assert.deepEqual(
  recipeSchemaImageList(
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Example.jpg/1280px-Example.jpg"
  ),
  [
    "https://www.ladhaquest.com/media/wm/thumb/wikipedia/commons/thumb/3/33/Example.jpg/1280px-Example.jpg",
  ]
);
assert.equal(
  toAbsoluteImageUrl("https://www.foodandwine.com/thmb/example.jpg"),
  "https://www.ladhaquest.com/og-image.jpg"
);
const fromRender = recipeSchemaImageList(
  "https://qfctezxqcomhrasrsvjg.supabase.co/storage/v1/render/image/public/recipe-uploads/x.jpg?width=1200"
);
assert.equal(
  fromRender[0],
  "https://www.ladhaquest.com/media/sb/qfctezxqcomhrasrsvjg/recipe-uploads/x.jpg"
);
assert.ok(!fromRender[0].includes("/render/image/"));
assert.equal(
  toAbsoluteImageUrl(
    "https://qfctezxqcomhrasrsvjg.supabase.co/storage/v1/object/public/recipe-uploads/recipe-images/relevance/delelele-botswana.jpg"
  ),
  "https://www.ladhaquest.com/media/sb/qfctezxqcomhrasrsvjg/recipe-uploads/recipe-images/relevance/delelele-botswana.jpg"
);
assert.equal(
  toAbsoluteImageUrl(
    "https://www.ladhaquest.com/media/sb/qfctezxqcomhrasrsvjg/recipe-uploads/x.jpg"
  ),
  "https://www.ladhaquest.com/media/sb/qfctezxqcomhrasrsvjg/recipe-uploads/x.jpg"
);
assert.deepEqual(recipeSchemaImageList(null), []);
assert.deepEqual(recipeSchemaImageList("https://www.foodandwine.com/thmb/example.jpg"), []);
assert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: "https://images.unsplash.com/photo-1?w=800" }), []);
assert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: fromRender[0].replace("/x.jpg", "/recipe-images/illustrations/x.jpg") }), []);
assert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: fromRender[0] }), fromRender);
assert.deepEqual(recipeBreadcrumbs("Kenya", "Chapati").map((c) => c.label), ["Home", "Kenya", "Chapati"]);
assert.equal(recipeBreadcrumbs("", "Chapati")[1].href, "/recipe-index");

console.log("recipe-jsonld helper tests passed");