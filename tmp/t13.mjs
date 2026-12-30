import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { patch } from "./patch.mjs";
copyFileSync("tmp/lib-build-supabase.mjs", "scripts/lib-build-supabase.mjs");
copyFileSync("tmp/write-version.mjs", "scripts/write-version.mjs");
copyFileSync("tmp/check-dups.mjs", "scripts/_check-nginx-map-dups.mjs");
const imp = 'import { fileURLToPath } from "node:url";\n';
const use = (names) => [imp, `${imp}import { ${names} } from "./lib-build-supabase.mjs";\n`];
const retry = (f) => writeFileSync(f, readFileSync(f, "utf8").replace(/await fetch\(/g, "await fetchRetry("));

patch("package.json", [
  ["node scripts/generate-sitemaps.mjs || true", "node scripts/generate-sitemaps.mjs"],
  ["(node scripts/prerender-seo.mjs || true)", "node scripts/prerender-seo.mjs"],
]);

patch("scripts/prerender-seo.mjs", [
  use("buildSupabase, failBuild, fetchRetry"),
  ["Skips gracefully if env/API missing.", "Skips if no Supabase variables are set; fails on any error."],
  [/function loadEnv\(\) \{[\s\S]*?\n\}\n\n/, ""],
  [/function publicSupabase\(\) \{[\s\S]*?\n\}\n\n/, ""],
  [/function firstHttpUrl[\s\S]*?  pub\.key\n\);\n/, 'const { url, key } = buildSupabase("prerender-seo") || {};\n'],
  ['console.warn("prerender-seo: dist/ missing — run vite build first");\n  process.exit(0);', 'failBuild("prerender-seo", "dist/ missing, run vite build first");'],
  ['console.warn("prerender-seo: dist/index.html missing");\n  process.exit(0);\n}', 'failBuild("prerender-seo", "dist/index.html missing");\n}\n\n// Hub shells are completed from Supabase data, so a partial run would strip their links.\nif (!url || !key) process.exit(0);'],
  [/if \(!res\.ok\) \{\n\s*console\.warn\(`prerender-seo: ratings fetch[^\n]*\n\s*return map;\n\s*\}/, "if (!res.ok) throw new Error(`ratings fetch ${res.status}`);"],
  [/if \(!res\.ok\) \{\n\s*console\.warn\(`prerender-seo: blog fetch[^\n]*\n\s*return \[\];\n\s*\}/, "if (!res.ok) throw new Error(`blog fetch ${res.status}`);"],
  ['console.warn("prerender-seo: dish→recipe redirect markers missing in nginx.conf");\n    return;', 'throw new Error("dish→recipe redirect markers missing in nginx.conf");'],
  [/if \(!url \|\| !key\) \{\n.*\n\} else \{\n/, "{\n"],
  ["    const gateBlocked = new Set();", '    if (!recipes.length) throw new Error("Supabase returned no published recipes");\n    const gateBlocked = new Set();'],
  ["    try {\n      const colRes", "    {\n      const colRes"],
  ["      if (colRes.ok) {", "      if (!colRes.ok) throw new Error(`collections fetch ${colRes.status}`);\n      {"],
  ["          const idRows = idsRes.ok ? await idsRes.json() : [];", "          if (!idsRes.ok) throw new Error(`collection_recipes ${col.slug} fetch ${idsRes.status}`);\n          const idRows = await idsRes.json();"],
  ["              if (recRes.ok) recs.push(...(await recRes.json()));", "              if (!recRes.ok) throw new Error(`collection ${col.slug} recipes fetch ${recRes.status}`);\n              recs.push(...(await recRes.json()));"],
  [/    \} catch \(err\) \{\n.*collection shells skipped.*\n    \}\n/, "    }\n"],
  [/    console\.warn\("prerender-seo: Supabase fetch failed[^\n]*\n[^\n]*\n/, '    failBuild("prerender-seo", "could not generate recipe pages", err);\n'],
]);
retry("scripts/prerender-seo.mjs");

patch("scripts/generate-sitemaps.mjs", [
  use("buildSupabase, failBuild, fetchRetry"),
  [/function loadEnv\(\) \{[\s\S]*?v\.length > 20\) \|\|\n\s*"";\n/, 'const { url, key } = buildSupabase("generate-sitemaps") || {};\n'],
  [/  \/\/ Do not fail Coolify[\s\S]*?\);\n/, ""],
  ["  if (!res.ok) return [];", "  if (!res.ok) throw new Error(`Failed rpc ${fn}: ${res.status}`);"],
  [/  let cols = \[\];\n  try \{\n    cols = ([\s\S]*?)\n  \} catch \{\n    return \[\];\n  \}\n/, (_, b) => `  const cols = ${b.replace(/\n  /g, "\n")}\n`],
  ["    }).catch(() => []),\n    loadIndexableCollectionPages().catch(() => []),", "    }),\n    loadIndexableCollectionPages(),"],
  [/  console\.warn\(\n    "generate-sitemaps: Supabase fetch failed[\s\S]*?process\.exit\(0\);\n\}/, '  failBuild("generate-sitemaps", "Supabase fetch failed", err);\n}\nif (!recipes.length) failBuild("generate-sitemaps", "Supabase returned no published recipes");'],
]);
retry("scripts/generate-sitemaps.mjs");

patch("scripts/cleanup-unpublished-recipe-shells.mjs", [
  use("buildSupabase, failBuild, fetchRetry"),
  ["readdirSync, readFileSync, rmSync", "readdirSync, rmSync"],
  [/function loadEnv\(\)[\s\S]*?process\.exit\(0\);\n\}/, 'const config = buildSupabase("cleanup-unpublished-recipe-shells");\nif (!config) process.exit(0);\nconst { url, key } = config;'],
  [/  if \(!res\.ok\) \{[\s\S]*?\n  \}/, '  if (!res.ok) failBuild("cleanup-unpublished-recipe-shells", `recipes fetch ${res.status}`);'],
  [/if \(!existsSync\(recipeRoot\)\) \{[\s\S]*?\n\}/, 'if (!published.size) failBuild("cleanup-unpublished-recipe-shells", "Supabase returned no published recipes");\nif (!existsSync(recipeRoot)) failBuild("cleanup-unpublished-recipe-shells", "public/recipe missing");'],
]);
retry("scripts/cleanup-unpublished-recipe-shells.mjs");

patch("scripts/apply-bing-seo.mjs", [
  use("buildSupabase, fetchRetry"),
  [/function loadDotEnv\(\)[\s\S]*?return \{ url, key \};\n\}/, 'const supabaseConfig = () => buildSupabase("apply-bing-seo collections");'],
  ["  const idRows = idsRes.ok ? await idsRes.json() : [];", "  if (!idsRes.ok) throw new Error(`collection_recipes ${slug} fetch ${idsRes.status}`);\n  const idRows = await idsRes.json();"],
  ["    if (recRes.ok) recs.push(...(await recRes.json()));", "    if (!recRes.ok) throw new Error(`collection ${slug} recipes fetch ${recRes.status}`);\n    recs.push(...(await recRes.json()));"],
  [/    let recs = \[\];\n    try \{\n      recs = (.*)\n    \} catch \{\n      continue;\n    \}/, "    const recs = $1"],
]);
retry("scripts/apply-bing-seo.mjs");

patch("scripts/sync-shell-asset-hashes.mjs", [
  use("failBuild"),
  [/console\.warn\("sync-shell-asset-hashes: dist\/index\.html missing[^\n]*\n\s*process\.exit\(0\);/, 'failBuild("sync-shell-asset-hashes", "dist/index.html missing");'],
  [/console\.warn\("sync-shell-asset-hashes: no \/assets script tags in dist\/index\.html"\);\n\s*process\.exit\(0\);/, 'failBuild("sync-shell-asset-hashes", "no /assets script tags in dist/index.html");'],
]);

patch("scripts/patch-recipe-schema-images.mjs", [
  ["import { readdirSync,", "import { existsSync, readdirSync,"],
  ["try {\n  const xml", "if (existsSync(sitemapPath)) {\n  const xml"],
  [/\} catch \{\n\s*\/\* sitemap may be generated later \*\/\n\}/, "}"],
]);

patch("scripts/write-spa-routes-nginx.mjs", [["|install|pantry)", "|install)"]]);

patch("Dockerfile", [
  ["# Optional: pass these as Coolify build-time args to refresh sitemaps/prerender.\n# Build succeeds without them (committed public/sitemap*.xml + skip prerender).",
   "# Optional: pass these as Coolify build-time args to refresh sitemaps/prerender.\n# Without them the build ships the committed sitemaps and shells. With them, any error fails the build."],
  ["RUN npm run build\n", `RUN npm run build

# Coolify passes SOURCE_COMMIT; other builds can pass GIT_SHA or rely on the checkout.
ARG GIT_SHA
ARG SOURCE_COMMIT
RUN node scripts/write-version.mjs /app/version.txt
`],
  [/RUN printf[^\n]*\n[^\n]*\n/, "COPY --from=builder /app/version.txt /usr/share/nginx/html/version.txt\nCOPY --from=builder /app/version.txt /usr/share/nginx/seo-root/version.txt\n"],
]);
patch(".dockerignore", [["\n.git\n", "\n.git/*\n# Only what scripts/write-version.mjs needs to read the commit.\n!.git/HEAD\n!.git/refs\n!.git/packed-refs\n"]]);

patch(".github/workflows/ci.yml", [
  ["      - run: npm run build\n", `      - run: npm run build

  # Separate job so an unrelated lint or type failure cannot hide SEO and deploy problems.
  seo:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: node scripts/_check-nginx-map-dups.mjs
      - run: npm run test:content-dates
      - name: Build image (fails on any sitemap or prerender error)
        run: >
          docker build -t ladhaquest-ci
          --build-arg GIT_SHA=\${{ github.sha }}
          --build-arg SUPABASE_URL=\${{ vars.SUPABASE_URL }}
          --build-arg SUPABASE_PUBLISHABLE_KEY=\${{ vars.SUPABASE_PUBLISHABLE_KEY }}
          .
      - run: docker run --rm ladhaquest-ci nginx -t
      - name: Audit the generated pages
        run: |
          docker create --name lq-files ladhaquest-ci
          rm -rf public
          docker cp lq-files:/usr/share/nginx/seo-root public
          docker cp lq-files:/etc/nginx/conf.d/default.conf nginx.conf
          npm run seo:audit:strict
      - name: Check routes and version
        run: |
          docker run -d --name lq-web -p 8080:80 ladhaquest-ci
          for i in $(seq 1 20); do curl -fs http://127.0.0.1:8080/health && break; sleep 1; done
          curl -fs http://127.0.0.1:8080/version.txt | grep -F "git-sha=\${{ github.sha }}"
          node scripts/check-http-routes.mjs http://127.0.0.1:8080 --sample=300
`],
]);
