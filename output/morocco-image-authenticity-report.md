# Morocco image authenticity report

**Date:** 2026-12-03  
**Scope:** Recipes with `country=Morocco` (including Morocco content pack imports)

## Coverage

| Metric | Value |
|--------|-------|
| Morocco recipes | 96 |
| With `image_url` | **96 (100%)** |
| Previously null (pack / gaps) | 38 |
| Filled via curated Commons backfill | 35 first pass + 3 gaps |
| Authenticity QA repairs | 12 |

Host mix after backfill: **42** on Supabase `recipe-uploads` (new CC uploads), remainder prior sources (Wikimedia thumbs, Flickr, Unsplash legacy, etc.).

## Method

1. Inventory null `image_url` for Morocco.
2. Research Wikimedia Commons categories: Zaalouk, Sfenj, Msemmen, Bissara, Briwats, Makrouds, Merguez, Mhancha, Moroccan tajines, Cuisine of Morocco, Wiki Loves Food Morocco 2026.
3. Curated `File:` map + Maghrebi-aware Commons/Openverse search (not generic soup-biased backfill).
4. Download → upload `recipe-uploads/recipe-images/backfill/{slug}.*` → PATCH `recipes.image_url` → `media_assets` credit + `license_source`.
5. Manual authenticity QA: replace wrong matches (mosque, office building, military delegation, etc.).

## Strong Maghrebi matches (examples)

| Slug | Commons source |
|------|----------------|
| zaalouk-morocco | File:Zaalouk 01.jpg |
| sfenj-morocco | File:Sfenj in Marrakesh Morocco.jpg |
| bissara-morocco | File:Bissara Moroccan split pea and fava bean soup.jpg |
| rfissa-morocco | File:Rfissa de poulet marocaine.jpg |
| mhancha-morocco | File:Mhancha.jpg |
| makrout-morocco | File:Makroudes - Maroc.jpeg |
| kaab-el-ghzal-morocco | File:Kaab El Ghazal the famous traditional moroccan cookies.jpg |
| chicken-preserved-lemon-olives-tagine-morocco | File:Tajine de poulet aux olives (Maroc).jpg |
| kefta-mkaouara-morocco | File:Tajine kefta (8348397161).jpg |
| briouat-aux-amandes-morocco | Wiki Loves Food sweet briouats |
| amlou-morocco | File:Argan paste making in Morocco.jpg |
| bakoula-morocco | File:Ary beqqola.JPG |
| adas-lentil-stew-morocco | File:Moroccan Lentil Soup.jpg *(repaired)* |
| ghriba-morocco | File:Ghoriba ghraïba Moroccan cookie.jpg *(repaired)* |
| marinated-olives-morocco | Moroccan Meslala olives + preserved lemons *(repaired)* |

## Acceptable Maghrebi / regional cousins (documented)

These are food-correct but not always Morocco-specific photography:

- **chorba-morocco** → Algerian chorba frik (same Maghrebi dish family)
- **tchoutchouka-morocco** → shakshuka / pepper-tomato stew
- **makrout / merguez / ghriba** → Maghrebi shared pastry/sausage/cookie tradition
- **taktouka-morocco** → roasted peppers plate (no dedicated Commons “taktouka” file found)
- **lben / raib** → cultured dairy analogues (dhallë / yogurt) — no clear Moroccan-labeled Commons stills
- **Drinks** (almond milk, avocado juice, orange juice, nous-nous) → generic beverage stills; Moroccan café context scarce on Commons

## Scripts

- `scripts/_inventory-morocco-images.mjs`
- `scripts/_research-morocco-commons.mjs`
- `scripts/backfill-morocco-images.mjs`
- `scripts/_repair-morocco-images.mjs`
- Progress: `data/morocco-image-backfill-progress.json`

## Gate note

Images are present for all Morocco rows; pack items should still keep `is_verified_authentic=false` until editorial photo review signs off (especially drinks, taktouka, and Maghrebi-cousin substitutes).
