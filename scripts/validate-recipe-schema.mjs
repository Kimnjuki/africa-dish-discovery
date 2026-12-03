/**
 * validate-recipe-schema.mjs (S1-08)
 *
 * Checks that a schema.org/Recipe JSON-LD object contains the required fields
 * that Google's Rich Results Test and the blueprint mandate:
 *   name, image, author, recipeIngredient, recipeInstructions
 *
 * Run: npm run test:schema
 */

let failures = 0;
let passes = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passes++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failures++;
  }
}

function validateRecipeSchema(label, schema) {
  console.log(`\n[${label}]`);

  // @context
  assert(
    schema["@context"] === "https://schema.org/" || schema["@context"] === "https://schema.org",
    "@context is https://schema.org/"
  );

  // @type
  assert(schema["@type"] === "Recipe", '@type is "Recipe"');

  // name
  assert(typeof schema.name === "string" && schema.name.trim().length > 0, "name is non-empty string");

  // image
  const hasImage =
    (typeof schema.image === "string" && schema.image.trim().length > 0) ||
    (Array.isArray(schema.image) && schema.image.length > 0 && typeof schema.image[0] === "string");
  assert(hasImage, "image is present and non-empty");

  // author
  const hasAuthor =
    schema.author &&
    typeof schema.author === "object" &&
    typeof schema.author["@type"] === "string" &&
    typeof schema.author.name === "string" &&
    schema.author.name.trim().length > 0;
  assert(hasAuthor, "author has @type and name");

  // recipeIngredient
  assert(
    Array.isArray(schema.recipeIngredient) && schema.recipeIngredient.length > 0,
    "recipeIngredient is a non-empty array"
  );

  // recipeInstructions
  const hasInstructions =
    Array.isArray(schema.recipeInstructions) && schema.recipeInstructions.length > 0;
  assert(hasInstructions, "recipeInstructions is a non-empty array");

  // Google recommends url + image/video on each HowToStep (non-critical enrichment).
  if (hasInstructions) {
    for (const step of schema.recipeInstructions) {
      assert(
        typeof step.url === "string" &&
          /^https?:\/\//i.test(step.url) &&
          /#step\d+/i.test(step.url),
        "each HowToStep has absolute url with #stepN fragment (recommended)"
      );
      const hasMedia =
        (typeof step.image === "string" && step.image.trim().length > 0) ||
        (Array.isArray(step.image) && step.image.length > 0) ||
        (typeof step.video === "string" && step.video.trim().length > 0) ||
        (step.video && typeof step.video === "object");
      assert(hasMedia, "each HowToStep has image or video (recommended)");
    }
  }

  // recipeYield (recommended)
  assert(schema.recipeYield != null, "recipeYield is present (recommended)");

  // description (recommended)
  assert(
    typeof schema.description === "string" && schema.description.trim().length > 0,
    "description is present (recommended)"
  );

  // keywords (recommended enrichment)
  assert(
    typeof schema.keywords === "string" && schema.keywords.trim().length > 0,
    "keywords is present (recommended)"
  );

  // aggregateRating is optional — only validate shape when present (never invent ratings).
  if (schema.aggregateRating) {
    const ar = schema.aggregateRating;
    assert(ar["@type"] === "AggregateRating", 'aggregateRating.@type is "AggregateRating"');
    assert(typeof ar.ratingValue === "number" && ar.ratingValue > 0, "aggregateRating.ratingValue > 0");
    assert(
      (typeof ar.ratingCount === "number" && ar.ratingCount > 0) ||
        (typeof ar.reviewCount === "number" && ar.reviewCount > 0),
      "aggregateRating has ratingCount or reviewCount > 0"
    );
  }

  // nutrition is optional — validate shape when present (never invent macros).
  if (schema.nutrition) {
    const n = schema.nutrition;
    assert(n["@type"] === "NutritionInformation", 'nutrition.@type is "NutritionInformation"');
    assert(
      typeof n.calories === "string" ||
        typeof n.proteinContent === "string" ||
        typeof n.carbohydrateContent === "string" ||
        typeof n.fatContent === "string",
      "nutrition has at least one macro field"
    );
  }

  // video is optional — validate shape when present (never invent embeds).
  if (schema.video) {
    const v = schema.video;
    assert(v["@type"] === "VideoObject", 'video.@type is "VideoObject"');
    assert(typeof v.name === "string" && v.name.trim().length > 0, "video.name is present");
    assert(
      typeof v.contentUrl === "string" || typeof v.embedUrl === "string",
      "video has contentUrl or embedUrl"
    );
    assert(
      typeof v.thumbnailUrl === "string" ||
        (Array.isArray(v.thumbnailUrl) && v.thumbnailUrl.length > 0),
      "video.thumbnailUrl is present"
    );
  }
}

// ── Fixture 1: Minimal valid recipe (Organization author) ──────────────────
validateRecipeSchema("Minimal — Organization author", {
  "@context": "https://schema.org/",
  "@type": "Recipe",
  name: "Jollof Rice",
  image: ["https://www.ladhaquest.com/images/jollof.jpg"],
  author: {
    "@type": "Organization",
    name: "LadhaQuest",
    url: "https://www.ladhaquest.com",
  },
  description: "Classic West African Jollof Rice cooked with tomatoes and spices.",
  keywords: "jollof rice, nigeria cuisine, african recipes",
  recipeYield: "4 servings",
  recipeIngredient: ["2 cups long-grain rice", "1 cup tomato purée", "1 onion"],
  recipeInstructions: [
    { "@type": "HowToStep", position: 1, text: "Fry onion until softened.", url: "https://www.ladhaquest.com/recipe/jollof-rice#step1", image: "https://www.ladhaquest.com/images/jollof.jpg" },
    { "@type": "HowToStep", position: 2, text: "Add tomato purée and simmer.", url: "https://www.ladhaquest.com/recipe/jollof-rice#step2", image: "https://www.ladhaquest.com/images/jollof.jpg" },
    { "@type": "HowToStep", position: 3, text: "Add rice and stock, cook covered.", url: "https://www.ladhaquest.com/recipe/jollof-rice#step3", image: "https://www.ladhaquest.com/images/jollof.jpg" },
  ],
});

// ── Fixture 2: Recipe with Person author ──────────────────────────────────
validateRecipeSchema("Person author", {
  "@context": "https://schema.org/",
  "@type": "Recipe",
  name: "Injera",
  image: "https://www.ladhaquest.com/images/injera.jpg",
  author: {
    "@type": "Person",
    name: "Amara Tesfaye",
    url: "https://www.ladhaquest.com/creators/amara-tesfaye",
  },
  description: "Traditional Ethiopian sourdough flatbread made from teff flour.",
  keywords: "injera, ethiopia cuisine, african recipes",
  recipeYield: "8 pieces",
  recipeIngredient: ["2 cups teff flour", "2 cups water", "1/2 tsp salt"],
  recipeInstructions: [
    { "@type": "HowToStep", position: 1, text: "Mix teff flour with water and ferment for 2–3 days.", url: "https://www.ladhaquest.com/recipe/injera#step1", image: "https://www.ladhaquest.com/images/injera.jpg" },
    { "@type": "HowToStep", position: 2, text: "Cook on a large flat pan.", url: "https://www.ladhaquest.com/recipe/injera#step2", image: "https://www.ladhaquest.com/images/injera.jpg" },
  ],
});

// ── Fixture 2b: Recipe with real aggregateRating ───────────────────────────
validateRecipeSchema("With aggregateRating", {
  "@context": "https://schema.org/",
  "@type": "Recipe",
  name: "Egusi Soup",
  image: ["https://www.ladhaquest.com/images/egusi.jpg"],
  author: { "@type": "Organization", name: "LadhaQuest", url: "https://www.ladhaquest.com" },
  description: "West African melon-seed soup.",
  keywords: "egusi soup, nigeria cuisine, african recipes",
  recipeYield: "6 servings",
  recipeIngredient: ["egusi", "palm oil", "spinach"],
  recipeInstructions: [{ "@type": "HowToStep", position: 1, text: "Fry egusi until it forms a paste.", url: "https://www.ladhaquest.com/recipe/egusi-soup#step1", image: "https://www.ladhaquest.com/images/egusi.jpg" }],
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: 4.6,
    ratingCount: 12,
    reviewCount: 12,
    bestRating: 5,
    worstRating: 1,
  },
  video: {
    "@type": "VideoObject",
    name: "Egusi Soup — how to cook",
    description: "Watch how to cook Egusi Soup on LadhaQuest.",
    contentUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    uploadDate: "2026-01-15",
  },
  nutrition: {
    "@type": "NutritionInformation",
    calories: "450 calories",
    proteinContent: "28 g",
    carbohydrateContent: "12 g",
    fatContent: "32 g",
  },
});

// ── Fixture 3: Intentionally invalid — missing recipeIngredient ───────────
let expectedFailures = 0;
try {
  const badSchema = {
    "@context": "https://schema.org/",
    "@type": "Recipe",
    name: "Egusi Soup",
    image: ["https://www.ladhaquest.com/images/egusi.jpg"],
    author: { "@type": "Organization", name: "LadhaQuest" },
    description: "Rich Nigerian soup.",
    keywords: "egusi soup, african recipes",
    recipeYield: "6 servings",
    // recipeIngredient intentionally missing
    recipeInstructions: [{ "@type": "HowToStep", position: 1, text: "Fry egusi seeds.", url: "https://www.ladhaquest.com/recipe/egusi-soup#step1", image: "https://www.ladhaquest.com/images/egusi.jpg" }],
  };

  // Count how many fields would fail
  const tempFails = failures;
  validateRecipeSchema("Invalid — missing recipeIngredient (expect 1 failure)", badSchema);
  const newFails = failures - tempFails;
  if (newFails === 1) {
    console.log("  → Expected exactly 1 failure — PASS");
    // Undo the extra failure count so the exit code reflects real failures only
    failures -= 1;
    expectedFailures = 1;
  } else {
    console.error(`  → Expected 1 failure, got ${newFails} — schema test accounting is off`);
  }
} catch (e) {
  console.error("Unexpected error in invalid-fixture test:", e);
  failures++;
}

// ── Summary ────────────────────────────────────────────────────────────────
console.log(
  `\nResult: ${passes - expectedFailures} passed, ${failures} failed` +
    (expectedFailures > 0 ? ` (${expectedFailures} expected failure excluded from count)` : "")
);

if (failures > 0) {
  process.exit(1);
} else {
  console.log("All schema checks passed ✓");
}
