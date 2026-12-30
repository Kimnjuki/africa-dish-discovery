/** node scripts/test-content-dates.mjs */
import assert from "node:assert/strict";
import { initialRecipeScript } from "../src/lib/initialRecipe.mjs";
import { contentHash, nextEntry } from "./lib-content-dates.mjs";

const page = (recipe = {}, { related = "a", asset = "abc123", extra = "" } = {}) =>
  `<html><head><title>Ugali</title><meta name="description" content="Maize porridge." /><script src="/assets/index-${asset}.js"></script></head><body><main>${extra}<article><h1>Ugali</h1><p>Maize porridge.</p><h2>Keep cooking</h2><ul><li><a href="/recipe/${related}">${related}</a></li></ul></article></main>${initialRecipeScript({ id: "1", slug: "ugali-test", name: "Ugali", ingredients: ["2 cups maize flour"], steps: ["Boil water."], updated_at: "2026-12-01", ...recipe })}</body></html>`;

const path = "/recipe/ugali-test";
const base = contentHash(path, page());
assert.equal(contentHash(path, page({ updated_at: "2026-12-20", image_url: "/x.jpg" }, { related: "b", asset: "zzz", extra: "<nav>Home</nav>" })), base, "links, assets and timestamps are ignored");
for (const edit of [{ steps: ["Boil salted water."] }, { ingredients: ["3 cups maize flour"] }, { history: "Eaten daily." }, { calories: 300 }, { name: "Ugali wa mahindi" }]) {
  assert.notEqual(contentHash(path, page(edit)), base, `content edit ${Object.keys(edit)} changes the hash`);
}

const guide = (body, link) => `<title>G</title><main><h1>G</h1><p>${body}</p><h2>Related reading</h2><ul><li><a href="/${link}">${link}</a></li></ul><p><a href="/${link}">More</a></p></main>`;
assert.equal(contentHash("/guides/g", guide("One", "a")), contentHash("/guides/g", guide("One", "b")));
assert.notEqual(contentHash("/guides/g", guide("One", "a")), contentHash("/guides/g", guide("Two", "a")));

const source = { published: "2026-01-01", modified: "2026-06-01", edited: "2026-06-01" };
const seeded = nextEntry(undefined, "h1", source, "2027-01-01");
assert.deepEqual(seeded, { hash: "h1", datePublished: "2026-01-01", dateModified: "2026-06-01" });
assert.deepEqual(nextEntry(seeded, "h1", { ...source, edited: "2026-12-31" }, "2027-01-01"), seeded, "same content keeps its date");
assert.equal(nextEntry(seeded, "h2", source, "2027-01-01").dateModified, "2027-01-01");
assert.equal(nextEntry(seeded, "h2", { ...source, edited: "2026-12-15" }, "2027-01-01").dateModified, "2026-12-15");
assert.equal(nextEntry(seeded, "h2", source, "2027-01-01").datePublished, "2026-01-01");
console.log("content dates: all checks passed");
