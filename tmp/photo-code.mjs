import { readFileSync, writeFileSync } from "node:fs";
const edit = (p, pairs) => { let s = readFileSync(p, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n"); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${p}: ${s.split(a).length - 1}x ${a.slice(0, 60)}`); s = s.replace(a, () => b); } writeFileSync(p, crlf ? s.replace(/\n/g, "\r\n") : s); };
edit("src/lib/recipeSlugAliases.mjs", [['  ["cachupa-rica-cape-verde", "cachupa"],\n];', '  ["cachupa-rica-cape-verde", "cachupa"],\n  ["mahjouba", "mhadjeb"],\n];']]);
edit("src/pages/RecipeDetail.tsx", [
  ['import { canonicalizeInternalHref } from "@/lib/publicInternalHref.mjs";\n', 'import { canonicalizeInternalHref } from "@/lib/publicInternalHref.mjs";\nimport { recipePhotoCredit } from "@/lib/recipePhotoCredits.mjs";\n'],
  [`                <div className="lg:col-span-3 rounded-lg overflow-hidden h-64 lg:h-96">
                  <RecipeImagePlaceholder
                    name={title}
                    country={country}
                    imageUrl={recipe.image_url}
                    className="h-full min-h-64 w-full !aspect-auto"
                    width={1200}
                    height={900}
                    priority
                  />
                </div>
`, `                <div className="lg:col-span-3">
                  <div className="rounded-lg overflow-hidden h-64 lg:h-96">
                    <RecipeImagePlaceholder
                      name={title}
                      country={country}
                      imageUrl={recipe.image_url}
                      className="h-full min-h-64 w-full !aspect-auto"
                      width={1200}
                      height={900}
                      priority
                    />
                  </div>
                  {photoCredit && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Photo:{" "}
                      <a href={photoCredit.source} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.author}</a>,{" "}
                      <a href={photoCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.license}</a>, via Wikimedia Commons (resized)
                    </p>
                  )}
                </div>
`],
]);
edit("scripts/prerender-seo.mjs", [
  ['import { resolveRecipeTimes, toIsoDuration } from "../src/lib/recipeSchemaTimes.mjs";\n', 'import { resolveRecipeTimes, toIsoDuration } from "../src/lib/recipeSchemaTimes.mjs";\nimport { recipePhotoCredit } from "../src/lib/recipePhotoCredits.mjs";\n'],
  ['  const alternateName = collectAlternateNames(recipe);\n\n  const schema = {', '  const alternateName = collectAlternateNames(recipe);\n  const photoCredit = recipePhotoCredit(recipe);\n\n  const schema = {'],
  ['    ${faqBlock}\n    ${linkBlock}\n    <h2>Keep cooking</h2>', '    ${\n      photoCredit\n        ? `<p>Photo: <a href="${escapeHtml(photoCredit.source)}">${escapeHtml(photoCredit.author)}</a>, <a href="${escapeHtml(photoCredit.licenseUrl)}">${escapeHtml(photoCredit.license)}</a>, via Wikimedia Commons (resized)</p>`\n        : ""\n    }\n    ${faqBlock}\n    ${linkBlock}\n    <h2>Keep cooking</h2>'],
]);
console.log("edited");
