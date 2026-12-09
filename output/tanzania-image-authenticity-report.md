# Tanzania image authenticity repair

**Date:** 2026-12-09  
**Trigger:** https://www.ladhaquest.com/recipe/mchuzi-biringani-tanzania showed a B&W portrait instead of eggplant stew.

## Root cause

Swahili **dafu** (young coconut) collided with Chinese writer **Yu Dafu** during automated Commons/search backfill. That portrait was then **donor-cloned** onto:

- `mchuzi-biringani-tanzania`
- `mchemsho-tanzania`

Other Tanzania pages had unrelated Commons thumbs (boats, disaster-exercise photos, Anchorman cast, cookware, Bambara groundnut shelling, wrong dish platters).

## Fixes applied (DB + Supabase storage + prerender shells + sitemap)

| Slug | Was | Now (Commons) |
|------|-----|----------------|
| mchuzi-biringani-tanzania | Yu Dafu portrait | Aubergine curry with chapati |
| mchemsho-tanzania | Yu Dafu portrait | Cooked bananas with meat and vegetables |
| dafu-tanzania | Yu Dafu portrait | Coconut water – Maji ya nazi in Zanzibar |
| mchuzi-wa-samaki-tanzania | Bambara groundnut deshelling | Ugali with tilapia |
| pilau-tanzania | Pandemic disaster exercise photo | Traditional Tanzanian food (pilau kuku…) |
| pweza-wa-nazi-tanzania | Traditional cookware | Grilled octopus |
| tangawizi-tanzania | Ugali & mlenda | Ginger chai (TZ) |
| urojo-mix-zanzibar-stonetown | Boat docking Bagamoyo | Urojo Zanzibar 112018 |
| urojo-zanzibar-mix-tanzania | Anchorman cast | Urojo Zanzibar 112018 |
| vitumbua-tanzania | Mishkaki/chipsi platter | Vitumbua.JPG |

## Also fixed (drink-donor clones outside Tanzania)

| Slug | Was | Now |
|------|-----|-----|
| djagacida-cape-verde | grogue spirit donor | Rice and beans |
| dundu-da-yaji-niger | fura drink donor | Fried yam |
| hura-da-gurasa-niger | fura drink donor | Gurasa |

## Scripts

- `scripts/_fix-tanzania-inauthentic-images.mjs`
- `scripts/_fix-dafu-tangawizi-v2.mjs`
- `scripts/_fix-drink-donor-mismatches.mjs`

## Note

SPA pages read `recipes.image_url` live from Supabase (verified live for mchuzi). Static `public/recipe/*/index.html` OG/schema tags and `public/sitemap-recipes.xml` were patched for the 10 Tanzania slugs. Redeploy/prerender to publish those static shells to production CDN.
