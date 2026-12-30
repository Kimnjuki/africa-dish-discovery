import { readFileSync, writeFileSync } from "node:fs";
const edit = (file, pairs) => {
  let s = readFileSync(file, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${file}: ${n} matches for: ${a.slice(0, 80)}`); s = s.replace(a, () => b); }
  writeFileSync(file, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("edited", file);
};

edit("src/components/RecipeImagePlaceholder.tsx", [
  [`import { optimizeImageUrl } from "@/lib/imageUrl";`, `import { recipeImageUrl } from "@/lib/imageUrl";`],
  [`  const optimized = !failed
    ? optimizeImageUrl(imageUrl, { width: Math.min(width, 1200), quality: 72 })
    : null;`, `  const optimized = !failed ? recipeImageUrl(imageUrl, width) : null;`],
]);

edit("src/App.tsx", [
  [`import { OrganizationSchema } from "@/components/seo/OrganizationSchema";\n`, `import { OrganizationSchema } from "@/components/seo/OrganizationSchema";\nimport { preloadablePage } from "@/lib/preloadablePage";\n`],
  [`// Eager load only the most critical pages\nimport Index from "./pages/Index";\nimport NotFound`, `import NotFound`],
  [`// Lazy load all other pages for code-splitting\n`, `// Landing pages: loaded before the first render when they are the entry URL (see main.tsx),\n// so the prerendered HTML stays on screen instead of a spinner.\nconst { Page: Index, preload: preloadIndex } = preloadablePage(() => import("./pages/Index"));\nconst { Page: RecipeDetail, preload: preloadRecipeDetail } = preloadablePage(() => import("./pages/RecipeDetail"));\n\n/** Load the code for the page being opened. Never rejects; the route retries on its own. */\nexport async function preloadEntryPage(pathname: string): Promise<void> {\n  try {\n    if (pathname === "/") await preloadIndex();\n    else if (pathname.startsWith("/recipe/")) await preloadRecipeDetail();\n  } catch {\n    /* lazy() loads it again and ErrorBoundary reports a real failure */\n  }\n}\n\n// Lazy load all other pages for code-splitting\n`],
  [`const RecipeDetail = lazy(() => import("./pages/RecipeDetail"));\n`, ``],
]);

edit("src/main.tsx", [
  [`import App from './App.tsx'`, `import App, { preloadEntryPage } from './App.tsx'`],
  [`createRoot(document.getElementById("root")!).render(<App />);`, `// Keep the prerendered HTML on screen until the page that replaces it is ready.
void preloadEntryPage(window.location.pathname).then(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});`],
]);

edit("src/pages/RecipeDetail.tsx", [
  [`import { useEffect, useMemo, useState, useCallback } from "react";`, `import { useEffect, useMemo, useRef, useState, useCallback } from "react";`],
  [`import { recipePhotoCredit } from "@/lib/recipePhotoCredits.mjs";\n`, `import { recipePhotoCredit } from "@/lib/recipePhotoCredits.mjs";\nimport { readInitialRecipe } from "@/lib/initialRecipe.mjs";\n`],
  [`  const [loading, setLoading] = useState(true);
  const [recipe, setRecipe] = useState<RecipeRow | null>(null);`, `  // Recipe data embedded in the prerendered page: render it now, refresh it in the background.
  const [initial] = useState(() => {
    const found = readInitialRecipe(slug);
    return found
      ? {
          recipe: withParsedRecipeFields(found.recipe as unknown as RecipeRow) as RecipeRow,
          rating: found.rating as { average: number; count: number } | null,
        }
      : null;
  });
  /** Slug and default servings of the recipe on screen, so a refresh never blanks it or undoes scaling. */
  const shown = useRef<{ slug: string; servings: number } | null>(
    initial && slug ? { slug, servings: initial.recipe.servings || 4 } : null
  );
  const [loading, setLoading] = useState(!initial);
  const [recipe, setRecipe] = useState<RecipeRow | null>(initial?.recipe ?? null);`],
  [`  const [servings, setServings] = useState(4);`, `  const [servings, setServings] = useState(initial?.recipe.servings || 4);`],
  [`  const [ratingSummary, setRatingSummary] = useState<{ average: number; count: number } | null>(
    null
  );`, `  const [ratingSummary, setRatingSummary] = useState<{ average: number; count: number } | null>(
    initial?.rating ?? null
  );`],
  [`    (async () => {
      setLoading(true);
      setRecipeStepRows(null);

      if (isBrowserOffline()) {`, `    (async () => {
      const refreshing = shown.current?.slug === slug ? shown.current : null;
      if (!refreshing) {
        shown.current = null;
        setLoading(true);
        setRecipeStepRows(null);
      }

      if (isBrowserOffline()) {
        if (refreshing) return;`],
  [`      let rec: RecipeRow | null = null;
      {
        const lookupSlug = storageSlug || slug;
        const { data } = await supabase`, `      let rec: RecipeRow | null = null;
      {
        const lookupSlug = storageSlug || slug;
        const { data, error } = await supabase`],
  [`          .eq("slug", lookupSlug)
          .maybeSingle();
        rec = (data as unknown as RecipeRow | null) ?? null;
      }`, `          .eq("slug", lookupSlug)
          .maybeSingle();
        // A failed refresh must not replace a recipe that is already on screen with "not found".
        if (error && refreshing) return;
        rec = (data as unknown as RecipeRow | null) ?? null;
      }`],
  [`      setRecipe(parsed);
      setServings(rec?.servings || 4);`, `      const defaultServings = rec?.servings || 4;
      setRecipe(parsed);
      setServings((current) =>
        refreshing && current !== refreshing.servings ? current : defaultServings
      );
      shown.current = parsed ? { slug, servings: defaultServings } : null;`],
]);

edit("vite.config.ts", [
  [`        // App shell only — recipe catalog stays out of the precache
        globPatterns: ['**/*.{js,css,html,ico,svg,webp}'],
        // This SEO shell is served from the separate nginx seo-root. Exclude it
        // from Workbox precaching so an edge/origin 404 cannot abort SW install.
        globIgnores: ['recipes/index.html'],`, `        // App shell only. Never glob HTML: public/ holds 4,000+ prerendered pages, and
        // precaching them made every first visit download about 22 MB in the background.
        globPatterns: ['index.html', '**/*.{js,css,ico,svg,webp}'],`],
  [`        navigateFallbackDenylist: [/^\\/api/, /^\\/auth/],
        runtimeCaching: [`, `        // Recipe pages carry their own data, so they are handled by the first rule below.
        navigateFallbackDenylist: [/^\\/api/, /^\\/auth/, /^\\/recipe\\//],
        runtimeCaching: [
          {
            // Real recipe page first; saved copy, then the app shell, when offline or very slow.
            urlPattern: ({ request, url }) =>
              request.mode === 'navigate' && url.pathname.startsWith('/recipe/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'recipe-pages-v1',
              networkTimeoutSeconds: 5,
              precacheFallback: { fallbackURL: '/index.html' },
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },`],
]);

edit("scripts/prerender-seo.mjs", [
  [`\`\${url}/rest/v1/recipes?select=id,slug,name,dish_id,summary,brief_description,history,difficulty,safety_notes,country,image_url,prep_time,prep_time_minutes,cook_time,cook_time_minutes,servings,ingredients,steps,cuisine_type,category,calories,protein,carbs,fats,tags,dietary_tags,occasion_tags,updated_at,created_at,is_african,continent,status,noindex,content_rights_status,dishes(original_name_native,phonetic_spelling,primary_tribe_ethnicity)&or=`, `\`\${url}/rest/v1/recipes?select=\${INITIAL_RECIPE_COLUMNS.join(",")},\${INITIAL_RECIPE_JOINS}&or=`],
  [`  // Always replace homepage hub <main> with the recipe article (visible to Googlebot).
  out = injectSeoMain(out, recipeMain);
`, `  const heroUrl = recipeImageUrl(recipe.image_url);
  if (heroUrl) {
    out = out.replace(
      "</title>",
      () => \`</title>\\n    <link rel="preload" as="image" href="\${escapeHtml(heroUrl)}" fetchpriority="high" />\`
    );
  }

  // Always replace homepage hub <main> with the recipe article (visible to Googlebot).
  out = injectSeoMain(out, recipeMain);
  // The app renders from this at once instead of re-fetching the recipe behind a skeleton.
  out = out.replace(/<\\/body>/i, () => \`\${initialRecipeScript(recipeRaw, rating)}\\n  </body>\`);
`],
]);

edit("scripts/sync-shell-asset-hashes.mjs", [
  [`const roots = [resolve(root, "public"), resolve(root, "dist")];`, `/**
 * Preload tags for the page chunk a shell opens with, plus the chunks it imports.
 * Without them the browser only discovers that code after running the main bundle.
 */
const assetsDir = resolve(root, "dist", "assets");
const assetNames = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const ROUTE_PRELOAD_RE = /\\s*<link rel="modulepreload" data-lq-route[^>]*>/g;

function routePreloads(page) {
  const alreadyLoaded = new Set([...scriptSrcs, ...modulePreloads].map((s) => s.split("/").pop()));
  const isPage = (name) => name.startsWith(\`\${page}-\`) && name.endsWith(".js");
  // Two chunks can share a prefix (index-*.js, Index-*.js on case-insensitive disks): take the one main imports.
  const main = primaryJs ? readFileSync(join(assetsDir, primaryJs.split("/").pop()), "utf8") : "";
  const entry = assetNames.find((name) => isPage(name) && main.includes(name));
  if (!entry) return "";
  const found = new Set([entry]);
  for (const name of found) {
    const code = readFileSync(join(assetsDir, name), "utf8");
    for (const [, dep] of code.matchAll(/(?:from|import)\\s*"\\.\\/([^"]+\\.js)"/g)) {
      if (!alreadyLoaded.has(dep)) found.add(dep);
    }
  }
  return [...found]
    .map((name) => \`\\n    <link rel="modulepreload" data-lq-route crossorigin href="/assets/\${name}">\`)
    .join("");
}
const recipePreloads = routePreloads("RecipeDetail");
const homePreloads = routePreloads("Index");
if (!recipePreloads || !homePreloads) {
  console.warn("sync-shell-asset-hashes: page chunk not found — shells ship without route preloads");
}

const roots = [resolve(root, "public"), resolve(root, "dist")];`],
  [`  if (html !== before) {`, `  const rel = relative(roots.find((r) => file.startsWith(r)), file).replace(/\\\\/g, "/");
  const preloads = rel === "index.html" ? homePreloads : rel.startsWith("recipe/") ? recipePreloads : "";
  html = html.replace(ROUTE_PRELOAD_RE, "");
  if (preloads) html = html.replace(/<\\/head>/i, () => \`\${preloads.trimStart()}\\n  </head>\`);

  if (html !== before) {`],
  [`import { join, resolve, dirname } from "node:path";`, `import { join, relative, resolve, dirname } from "node:path";`],
]);
