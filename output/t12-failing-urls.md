# T12: FailingUrls export (12 URLs)

**Status: fixed before this audit. No further change made.**

## Cause

- Tool: Bing Webmaster Tools.
- Issue: "Meta descriptions on many of your pages are too short." Severity moderate, 12 pages, 12 errors. Bing recommends 150-160 characters.
- Evidence: the export `www.ladhaquest.com_FailingUrls_12_29_2026.csv` was supplied together with that Bing notice in an earlier work session. The filename follows the same `www.ladhaquest.com_<Report>_<date>.csv` pattern as the other Bing exports.

## Fix

Commit `e3ff98fe3` (2026-12-29) lengthened recipe meta descriptions to 150-160 characters in the prerendered shells and stopped the React app from replacing them with the raw summary. The affected URLs were submitted through IndexNow (`output/bing-dec29-indexnow.txt`).

## Live check on 2026-12-30

Per-URL results are in `output/t12-failing-urls.csv`.

- 11 URLs return 200. `/recipe/luwombo-steamed-uganda` returns a single 301 to `/recipe/luwombo-uganda`.
- All 12 final pages are indexable and self-canonical.
- Descriptions are now 151-159 characters. Before the fix, 10 of the 11 recorded descriptions were 99-142 characters. `/recipe/ingoho-luhya-chicken-kenya` already measured 151 in its shell. Before the fix the app replaced shell descriptions with the raw recipe summary, which may explain why Bing flagged it.
- All 12 images return 200. Two are large: chin-chin (3.9 MB) and luwombo (1.8 MB).
- Recipe JSON-LD parses and has name, image, ingredients and instructions on every page.

## Not checked

- validator.schema.org rate-limited requests, so structured data was checked locally only.
- URL Inspection in Google Search Console and Bing Webmaster Tools needs the owner's sign-in.
- The Bing notice clears only after Bing recrawls the pages.
