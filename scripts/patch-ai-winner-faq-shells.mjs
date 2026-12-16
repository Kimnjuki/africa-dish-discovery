/**
 * Inject visible FAQs + FAQPage JSON-LD into prerender shells for AI citation winners.
 *   node scripts/patch-ai-winner-faq-shells.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_SEO_ENRICHMENT } from "../src/lib/recipeSeoEnrichment.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const SLUGS = [
  "chakery-senegal",
  "fufu-drc",
  "mielie-bread-south-africa",
  "to-burkina-faso",
  "braai-south-africa",
  "prego-no-pao-mozambique",
  "hoenderpastei-south-africa",
  "bananes-au-four-gabon",
  "ziri-zouna",
  "dombolo-steamed-south-africa",
  "mahamri-kenya",
  "katapa-zambia",
  "boulou",
];

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let patched = 0;
for (const slug of SLUGS) {
  const enr = RECIPE_SEO_ENRICHMENT[slug];
  if (!enr?.faqs?.length) {
    console.log("skip (no faqs)", slug);
    continue;
  }
  const path = join(root, "public", "recipe", slug, "index.html");
  if (!existsSync(path)) {
    console.log("no shell", slug);
    continue;
  }
  let html = readFileSync(path, "utf8");
  const faqId = `faq-schema-${slug}`;
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: enr.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const faqScript = `<script type="application/ld+json" id="${faqId}">${JSON.stringify(faqSchema)}</script>`;
  const re = new RegExp(
    `<script type="application/ld\\+json" id="${faqId}"[\\s\\S]*?<\\/script>\\s*`,
    "i"
  );
  if (re.test(html)) html = html.replace(re, `${faqScript}\n`);
  else html = html.replace("</head>", `${faqScript}\n</head>`);

  const sectionId = `seo-faq-${slug}`;
  if (!html.includes(`id="${sectionId}"`)) {
    const dl = enr.faqs
      .map((f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`)
      .join("");
    const links = (enr.internalLinks || [])
      .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
      .join("");
    const block = `<section id="${sectionId}"><h2>Frequently asked questions</h2><dl>${dl}</dl>${
      links ? `<h2>Related on LadhaQuest</h2><ul>${links}</ul>` : ""
    }</section>`;
    if (html.includes("</article>")) html = html.replace("</article>", `${block}\n          </article>`);
    else if (html.includes("</main>")) html = html.replace("</main>", `${block}\n        </main>`);
  }

  writeFileSync(path, html);
  patched++;
  console.log("patched", slug);
}
console.log(`Done: ${patched}/${SLUGS.length}`);
