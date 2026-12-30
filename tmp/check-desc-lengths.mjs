import { BEST_LISTS, BEST_SEO } from "../src/lib/bestRankings.mjs";
import { CITE_SEO } from "../src/lib/citeKit.mjs";
import { HUB_META, HOME_DESCRIPTION } from "../src/lib/hubMeta.mjs";
import { COLLECTION_SEO } from "../src/lib/collectionSeo.mjs";

const rows = [
  ["home", HOME_DESCRIPTION],
  ["best hub", BEST_SEO.hub.description],
  ["cite", CITE_SEO.description],
  ...BEST_LISTS.map((l) => [l.path, l.description]),
  ...Object.entries(HUB_META).map(([k, v]) => [k, v.description]),
  ...Object.entries(COLLECTION_SEO).map(([k, v]) => [k, v.description]),
];

for (const [name, desc] of rows) {
  console.log(`${String(desc.length).padStart(3)} ${name}`);
}
