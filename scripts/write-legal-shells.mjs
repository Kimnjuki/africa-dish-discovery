/**
 * Patch public legal/hub shells with full crawlable copy from hubSeoContent.
 * Ensures AdSense / non-JS reviewers see real policy text (not thin placeholders).
 *
 *   node scripts/write-legal-shells.mjs
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getHubSeoContent } from "../src/lib/hubSeoContent.mjs";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";

const PAGES = [
  {
    path: "privacy-policy",
    title: "Privacy Policy | How LadhaQuest Uses Data",
    description:
      "How LadhaQuest collects, uses, and protects personal information, cookies, analytics, and advertising.",
  },
  {
    path: "cookies",
    title: "Cookie Policy | LadhaQuest",
    description:
      "How LadhaQuest uses cookies for essential features, analytics, and advertising including Google AdSense.",
  },
  {
    path: "terms-of-service",
    title: "Terms of Service | Using LadhaQuest",
    description:
      "The terms that apply when you browse recipes, create accounts, or use LadhaQuest tools.",
  },
  {
    path: "about",
    title: "About LadhaQuest | Our Mission",
    description:
      "LadhaQuest shares authentic African recipes, local ingredient names, and culinary heritage so home cooks and diaspora kitchens can cook with context.",
  },
  {
    path: "contact",
    title: "Contact LadhaQuest | Partnerships & Support",
    description:
      "Contact LadhaQuest about recipes, partnerships, press, or product questions. We read messages about African food accuracy and platform support.",
  },
];

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeHtmlWithEmailOff(s) {
  return escapeHtml(s).replace(
    /([a-z0-9._%+-]+@ladhaquest\.com)/gi,
    "<!--email_off-->$1<!--/email_off-->"
  );
}

function mainHtml(pathKey, h1) {
  const hub = getHubSeoContent(`/${pathKey}`);
  if (!hub) throw new Error(`No hub content for /${pathKey}`);
  const sections = (hub.sections || [])
    .map((section) => {
      const h2 = section.heading
        ? `<h2>${escapeHtml(section.heading)}</h2>`
        : "";
      const paras = (section.paragraphs || [])
        .map((p) => `<p>${escapeHtmlWithEmailOff(p)}</p>`)
        .join("\n");
      const links =
        section.links && section.links.length
          ? `<ul>${section.links
              .map(
                (l) =>
                  `<li><a href="${escapeHtml(canonicalizeInternalHref(l.href) || l.href)}">${escapeHtml(l.label)}</a></li>`
              )
              .join("")}</ul>`
          : "";
      return `${h2}\n${paras}\n${links}`;
    })
    .join("\n");
  return `<main>
          <h1>${escapeHtml(h1 || hub.h1)}</h1>
          <p>${escapeHtmlWithEmailOff(hub.intro)}</p>
          ${sections}
          <h2>Explore LadhaQuest</h2>
          <ul>
            <li><a href="/recipe-index">Recipe index</a></li>
            <li><a href="/recipes">Browse recipes</a></li>
            <li><a href="/countries">Recipes by country</a></li>
            <li><a href="/collections">Seasonal collections</a></li>
            <li><a href="/fuel-saving-cooking">Fuel-saving cooking</a></li>
            <li><a href="/blog">Food blog</a></li>
            <li><a href="/guides">Cooking guides</a></li>
            <li><a href="/about">About</a></li>
            <li><a href="/contact">Contact</a></li>
            <li><a href="/privacy-policy">Privacy Policy</a></li>
            <li><a href="/cookies">Cookie Policy</a></li>
            <li><a href="/terms-of-service">Terms of Service</a></li>
          </ul>
        </main>`;
}

function patchShell(html, { path, title, description }) {
  const canonical = `${site}/${path}`;
  const hub = getHubSeoContent(`/${path}`);
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  const main = mainHtml(path, hub?.h1);
  if (/<main>[\s\S]*?<\/main>/i.test(out)) {
    out = out.replace(/<main>[\s\S]*?<\/main>/i, main);
  }
  // Ensure footer legal links include cookies
  if (!/href="\/cookies"/.test(out)) {
    out = out.replace(
      /<a href="\/privacy-policy">Privacy Policy<\/a>/i,
      `<a href="/privacy-policy">Privacy Policy</a> ·\n            <a href="/cookies">Cookie Policy</a>`
    );
  }
  return out;
}

const templatePath = resolve(root, "public/privacy-policy/index.html");
if (!existsSync(templatePath)) {
  throw new Error("Missing public/privacy-policy/index.html template");
}
const template = readFileSync(templatePath, "utf8");

let patched = 0;
for (const page of PAGES) {
  const dir = resolve(root, "public", page.path);
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, "index.html");
  const base = existsSync(file) ? readFileSync(file, "utf8") : template;
  const next = patchShell(base, page);
  let lastErr;
  for (let i = 0; i < 8; i++) {
    try {
      writeFileSync(file, next);
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 80 * (i + 1));
    }
  }
  if (lastErr) throw lastErr;
  const words = next
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;
  console.log(`wrote /${page.path} (~${words} visible words)`);
  patched++;
}
console.log(`write-legal-shells: ${patched} pages`);
