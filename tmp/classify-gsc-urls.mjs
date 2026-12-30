import fs from "node:fs";

const jsonl = fs.readFileSync(
  "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-transcripts/02219325-7ef1-4085-b1d7-654e459990dd/02219325-7ef1-4085-b1d7-654e459990dd.jsonl",
  "utf8",
);
const lines = jsonl.split("\n").filter(Boolean);
let query = "";
for (const line of lines) {
  try {
    const obj = JSON.parse(line);
    const text = obj?.message?.content?.[0]?.text || "";
    if (text.includes("Crawled - currently not indexed") && text.includes("ladhaquest_22-dec-2026_date-modified-missing")) {
      query = text;
    }
  } catch {
    // skip
  }
}
if (!query) throw new Error("GSC query not found");

const markers = [
  ["crawled_currently_not_indexed", "Crawled - currently not indexed"],
  ["not_found_404", "Not found (404)"],
  ["excluded_noindex", "Excluded by ‘noindex’ tag"],
  ["alternate_canonical", "Alternate page with proper canonical tag"],
  ["page_with_redirect", "Page with redirect"],
  ["redirect_failed_or_other", "failed:"],
];

function classify(url) {
  const u = url.toLowerCase();
  if (u.includes("/sitemap")) return "sitemap";
  if (u.includes("/contact")) return "contact_query";
  if (u.includes("/recipes?") || u.includes("/recipes/?")) return "recipes_query";
  if (u.includes("/recipe-index")) return "recipe_index_query";
  if (u.includes("/cuisine-map")) return "cuisine_map_query";
  if (u.includes("/story/")) return "story";
  if (u.includes("/dish/")) return "dish";
  if (u.includes("/recipe/")) return "recipe";
  if (u.includes("/country/")) return "country";
  if (u.includes("/passport") || u.includes("/download-my-data")) return "app_noindex";
  if (u.includes("ladhaquest.com/") && !u.includes("/recipe") && u.replace(/https?:\/\/(www\.)?ladhaquest\.com\/?/, "") === "") return "homepage_variant";
  return "other";
}

function flags(url) {
  return {
    http: url.startsWith("http://"),
    trailingSlash: /\/$/.test(url.split("?")[0]) && !url.endsWith(".com/") && !url.endsWith(".xml"),
    truncatedSlug: /\/(story|dish|recipe)\/[a-z0-9-]*-$/i.test(url) || /\/(dish|story)\/[a-z]{1,3}$/i.test(url),
    accent: /[^\u0000-\u007f]/.test(url),
  };
}

const sections = {};
for (let i = 0; i < markers.length; i++) {
  const [key, marker] = markers[i];
  const start = query.indexOf(marker);
  if (start < 0) {
    sections[key] = { found: false };
    continue;
  }
  let end = query.length;
  for (let j = i + 1; j < markers.length; j++) {
    const next = query.indexOf(markers[j][1], start + marker.length);
    if (next > start) {
      end = next;
      break;
    }
  }
  const chunk = query.slice(start, end);
  const urls = [...chunk.matchAll(/https?:\/\/[^\s]+/g)].map((m) => m[0].replace(/[.,;]+$/, ""));
  const kinds = {};
  const flagCounts = { http: 0, trailingSlash: 0, truncatedSlug: 0, accent: 0 };
  for (const url of urls) {
    const k = classify(url);
    kinds[k] = (kinds[k] || 0) + 1;
    const f = flags(url);
    for (const [fk, fv] of Object.entries(f)) if (fv) flagCounts[fk]++;
  }
  sections[key] = {
    found: true,
    exampleUrlCount: urls.length,
    kinds,
    flagCounts,
    sample: urls.slice(0, 12),
  };
}

fs.writeFileSync(
  "C:/Users/Administrator/Downloads/africa-dish-discovery-main/tmp/gsc-example-classification.json",
  JSON.stringify({ queryChars: query.length, sections }, null, 2),
);
console.log(JSON.stringify({ queryChars: query.length, sections }, null, 2));
