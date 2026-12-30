import { patch } from "./patch.mjs";
const sec = `        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header Content-Security-Policy "upgrade-insecure-requests" always;
        add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;`;
patch("nginx.conf", [
  ["map $lq_canon_path $lq_redirect {", "# BEGIN_AUTO_SPA_ROUTES\n# END_AUTO_SPA_ROUTES\n\nmap $lq_canon_path $lq_redirect {"],
  [`    location = /health {`, `    # Unknown URLs: real 404 with the prerendered not-found page.
    error_page 404 /404.html;
    location = /404.html {
        internal;
        root /usr/share/nginx/seo-root;
        add_header X-Robots-Tag "noindex, follow" always;
        add_header Cache-Control "no-cache";
${sec}
    }

    location = /health {`],
  [`        sub_filter 'https://www.ladhaquest.com__LQ_PATH__' $lq_canonical;
        try_files $uri $uri/index.html @spa;
        add_header Cache-Control "no-cache";
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header Content-Security-Policy "upgrade-insecure-requests" always;
        add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
        add_header X-LQ-SEO`, `        sub_filter 'https://www.ladhaquest.com__LQ_PATH__' $lq_canonical;
        # Only known aliases reach the app; unknown countries are a 404.
        try_files $uri $uri/index.html @route_fallback;
        add_header Cache-Control "no-cache";
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header Content-Security-Policy "upgrade-insecure-requests" always;
        add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
        add_header X-LQ-SEO`],
  ["    location ^~ /recipe-index {", "    location = /recipe-index {"],
  ["        try_files $uri $uri/index.html @spa;\n        add_header Cache-Control \"no-cache\";\n        add_header X-Content-Type-Options \"nosniff\" always;\n        add_header Referrer-Policy \"strict-origin-when-cross-origin\" always;\n        add_header X-Frame-Options \"SAMEORIGIN\" always;\n        add_header Strict-Transport-Security \"max-age=31536000; includeSubDomains; preload\" always;\n        add_header Content-Security-Policy \"upgrade-insecure-requests\" always;\n        add_header Permissions-Policy \"camera=(), microphone=(), geolocation=()\" always;\n    }\n\n    location / {",
   "        try_files $uri $uri/index.html @route_fallback;\n        add_header Cache-Control \"no-cache\";\n" + sec + "\n    }\n\n    # No prerendered file: only routes declared in src/App.tsx get the app shell.\n    location @route_fallback {\n        error_page 418 = @spa;\n        error_page 419 = @spa_noindex;\n        error_page 404 /404.html;\n        if ($lq_spa_route = public) {\n            return 418;\n        }\n        if ($lq_spa_route = private) {\n            return 419;\n        }\n        return 404;\n    }\n\n    location / {"],
  ["        # Prefer exact file, then prerendered /path/index.html, then dist html, then SPA.", "        # Prefer exact file, then prerendered /path/index.html, then dist html, then SPA for known routes only."],
]);
patch("Dockerfile", [["COPY nginx.conf /etc/nginx/conf.d/default.conf", "# From the builder, so the route map generated during the build is the one served.\nCOPY --from=builder /app/nginx.conf /etc/nginx/conf.d/default.conf"]]);
patch("package.json", [["node scripts/apply-bing-seo.mjs\"", "node scripts/apply-bing-seo.mjs && node scripts/write-spa-routes-nginx.mjs\""]]);
patch("scripts/sync-shell-asset-hashes.mjs", [[`else if (name === "index.html") out.push(p);`, `else if (name === "index.html" || name === "404.html") out.push(p);`]]);
patch("scripts/apply-bing-seo.mjs", [[/if \(path === "\/pantry"\) continue;/g, `if (path === "/pantry" || path === "/404.html") continue;`]]);
patch("scripts/prerender-seo.mjs", [
  [`import { publishGateBlocks }`, `import { NOT_FOUND_DESCRIPTION, NOT_FOUND_LINKS, NOT_FOUND_TITLE } from "../src/lib/notFoundLinks.mjs";\nimport { publishGateBlocks }`],
  [`  publishHtml("passport", passport);\n}`, `  publishHtml("passport", passport);

  // Served by nginx with status 404 for every unknown URL.
  let notFound = shellPage(baseHtml, {
    title: NOT_FOUND_TITLE,
    description: NOT_FOUND_DESCRIPTION,
    canonical: \`\${site}/404.html\`,
    h1: "Page not found",
    path: "/404.html",
  });
  notFound = notFound
    .replace(/<meta\\s+name="robots"\\s+content="[^"]*"\\s*\\/?>/i, \`<meta name="robots" content="noindex, follow" />\`)
    .replace(/\\s*<link\\s+rel="canonical"[^>]*>/i, "")
    .replace(/\\s*<meta\\s+property="og:url"[^>]*>/i, "")
    .replace(/<script type="application\\/ld\\+json">[\\s\\S]*?<\\/script>/gi, "");
  notFound = injectSeoMain(
    notFound,
    \`<main>
          <h1>Page not found</h1>
          <p>That page does not exist. Try browsing recipes or return home.</p>
          <ul>\${NOT_FOUND_LINKS.map((l) => \`<li><a href="\${l.href}">\${escapeHtml(l.label)}</a></li>\`).join("")}</ul>
        </main>\`
  );
  for (const rootDir of [distDir, publicDir]) writeFileRetry(resolve(rootDir, "404.html"), notFound);
}`],
]);
patch("src/pages/NotFound.tsx", [
  [`import { PageMeta } from "@/components/seo/PageMeta";`, `import { PageMeta } from "@/components/seo/PageMeta";\nimport { NOT_FOUND_DESCRIPTION, NOT_FOUND_LINKS, NOT_FOUND_TITLE } from "@/lib/notFoundLinks.mjs";`],
  [`        title="Page Not Found | LadhaQuest"
        description="The page you requested could not be found on LadhaQuest."
        canonical="https://www.ladhaquest.com/"`, `        title={NOT_FOUND_TITLE}
        description={NOT_FOUND_DESCRIPTION}`],
  [/          <div className="flex items-center justify-center gap-3">[\s\S]*?<\/div>/, `          <ul className="flex flex-wrap items-center justify-center gap-3">
            {NOT_FOUND_LINKS.map((link, i) => (
              <li key={link.href}>
                <Link
                  to={link.href}
                  className={\`inline-block px-4 py-2 rounded-md \${i === 0 ? "bg-primary text-primary-foreground" : "border border-border"}\`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>`],
]);
