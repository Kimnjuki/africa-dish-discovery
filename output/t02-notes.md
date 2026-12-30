# T02 recipe quality gate: dry run

Nothing has been noindexed or rewritten. `PUBLISH_GATE_ENFORCED` in `src/lib/publishGate.mjs` is `false`.

## Files
- `output/t02-recipe-quality-worklist.csv`: one row per indexable recipe, with the proposed action and rewrite batch.
- `output/t02-recipe-quality-summary.json`: totals.
- `output/t02-cultural-context-audit.csv`: cultural-context claims that the cited Wikipedia articles do not mention.

Regenerate with `node scripts/recipe-quality-worklist.mjs` and `node scripts/cultural-context-audit.mjs`.

## Proposed rules
- At least 4 steps and 4 ingredients, unless an editor records a reason in `SIMPLE_RECIPE_EXCEPTIONS`.
- At least 60% of ingredient lines state an amount. "Salt to taste" lines are ignored.
- The method is unique, averages at least 7 words per step, and mentions at least a quarter of the ingredients.
- The image is genuine or absent. Stock photos and photos listed as not showing the dish fail.
- At least one named source. Internal research sheets and photo credits do not count.
- A recipe with search clicks stays indexed and goes to the front of the rewrite queue.

## Choosing a scope
The full gate would noindex most of the catalogue, mainly because 829 recipes have no named source. Applying only the content rules (`content_only_result`) affects 165 recipes, 60 of which look like genuinely simple preparations.

## Traffic data
Google Search Console covers 25 November to 1 December 2026 (12 clicks). Bing covers 11 to 25 December 2026 (5 clicks). Supply a longer export as `output/search-traffic.json` before enforcing anything.

## To enforce after approval
1. Record simple-recipe exceptions in `SIMPLE_RECIPE_EXCEPTIONS`.
2. Put the approved slugs in `APPROVED_GATE_EXCLUSIONS` and set `PUBLISH_GATE_ENFORCED = true`. The prerendered page, the sitemap and the app all read that list.

## Rewrites
Batches hold at most 25 recipes. Each batch needs cited sources and a reviewer who knows the dish, recorded in the `reviewer` and `approved` columns before publishing.

## aseeda-sudan: "Omek Ongo"
The page says aseeda is accompanied by "Omek Ongo (okra stew)". That name does not appear in the cited source (https://en.wikipedia.org/wiki/Sudanese_cuisine), and a web search found no source using it. The cited source calls these stews mullah and names mullah ahmar, waika (dried okra) and mullah sharmout. The Embassy of Sudan (https://www.embassyofsudan.ng/en/discover-sudan/asida) also calls the accompaniment mulah. A reviewer should confirm or replace the name.
