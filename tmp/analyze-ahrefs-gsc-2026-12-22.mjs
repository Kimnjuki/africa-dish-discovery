import fs from "node:fs";
import path from "node:path";

const dir = "C:/Users/Administrator/Downloads";
const files = [
  "ladhaquest_22-dec-2026_date-modified-missing_2026-12-22_17-20-42.csv",
  "ladhaquest_22-dec-2026_changed-pages-not-subm_2026-12-22_17-20-11.csv",
  "ladhaquest_22-dec-2026_article-page-missing-a_2026-12-22_17-19-53.csv",
  "ladhaquest_22-dec-2026_indexable-page-blocked_2026-12-22_17-19-32.csv",
  "ladhaquest_22-dec-2026_meta-description-chang_2026-12-22_17-19-04.csv",
  "ladhaquest_22-dec-2026_orphan-page-(has-no-in_2026-12-22_17-18-23.csv",
  "ladhaquest_22-dec-2026_404-page_2026-12-22_17-18-01.csv",
  "ladhaquest_22-dec-2026_404-page_2026-12-22_17-17-54.csv",
];

function readText(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString("utf16le");
  if (buf[0] === 0xfe && buf[1] === 0xff) {
    const swapped = Buffer.alloc(buf.length);
    for (let i = 0; i + 1 < buf.length; i += 2) {
      swapped[i] = buf[i + 1];
      swapped[i + 1] = buf[i];
    }
    return swapped.toString("utf16le");
  }
  return buf.toString("utf8");
}

function parseCsv(text) {
  const rows = [];
  let i = 0;
  let field = "";
  let row = [];
  let inQ = false;
  const src = text.replace(/^\uFEFF/, "");
  while (i < src.length) {
    const c = src[i];
    if (inQ) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQ = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQ = true;
      i++;
      continue;
    }
    if (c === "," || c === "\t") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    field += c;
    i++;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function kindOf(url) {
  if (!url) return "other";
  if (url.includes("/recipe/")) return "recipe";
  if (url.includes("/dish/")) return "dish";
  if (url.includes("/story/")) return "story";
  if (url.includes("/country/")) return "country";
  if (url.includes("/blog/")) return "blog";
  if (url.includes("/academy/")) return "academy";
  if (url.includes("/collections")) return "collections";
  return "hub_or_other";
}

function headerIndex(header, name) {
  return header.findIndex((h) => h.replace(/^\uFEFF/, "").trim() === name);
}

const out = {};
for (const f of files) {
  const rows = parseCsv(readText(path.join(dir, f)));
  const header = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim());
  const data = rows.slice(1).filter((r) => r.some(Boolean));
  const urlIdx =
    headerIndex(header, "URL") >= 0 ? headerIndex(header, "URL") : headerIndex(header, "Target URL");
  const urls = data.map((r) => r[urlIdx]).filter(Boolean);
  const kinds = {};
  for (const u of urls) kinds[kindOf(u)] = (kinds[kindOf(u)] || 0) + 1;
  const rec = { file: f, headerSample: header.slice(0, 8), rows: data.length, kinds };
  rec.renderedFalse = data.filter((r) => r[headerIndex(header, "Is rendered page")] === "false").length;
  rec.indexableTrue = data.filter((r) => r[headerIndex(header, "Is indexable page")] === "true").length;

  if (f.includes("date-modified")) {
    const dm = headerIndex(header, "Date modified");
    const wordsIdx = headerIndex(header, "No. of content words");
    rec.emptyDateModified = data.filter((r) => !String(r[dm] || "").trim()).length;
    rec.populatedDateModified = data.filter((r) => String(r[dm] || "").trim()).length;
    rec.thinUnder200 = data.filter((r) => Number(r[wordsIdx] || 0) < 200).length;
    rec.thinUnder150 = data.filter((r) => Number(r[wordsIdx] || 0) < 150).length;
    rec.wordsMin = Math.min(...data.map((r) => Number(r[wordsIdx] || 0)));
    rec.wordsMax = Math.max(...data.map((r) => Number(r[wordsIdx] || 0)));
    rec.wordsMedian = data
      .map((r) => Number(r[wordsIdx] || 0))
      .sort((a, b) => a - b)[Math.floor(data.length / 2)];
    rec.emptyDateSample = data
      .filter((r) => !String(r[dm] || "").trim())
      .slice(0, 15)
      .map((r) => r[urlIdx]);
    rec.countryEmpty = data.filter(
      (r) => kindOf(r[urlIdx]) === "country" && !String(r[dm] || "").trim(),
    ).length;
    rec.recipePopulatedSample = data
      .filter((r) => kindOf(r[urlIdx]) === "recipe" && String(r[dm] || "").trim())
      .slice(0, 5)
      .map((r) => ({ url: r[urlIdx], dateModified: r[dm], words: r[wordsIdx] }));
  }

  if (f.includes("article-page-missing")) {
    const schemaIdx = headerIndex(header, "Schema items");
    const pageTypeIdx = headerIndex(header, "Page type");
    const combos = {};
    rec.missingAuthor = 0;
    rec.missingAggregateRating = 0;
    rec.hasRecipe = 0;
    rec.hasArticle = 0;
    rec.pageTypes = {};
    for (const r of data) {
      const s = r[schemaIdx] || "";
      const key = s.replace(/\n/g, "|");
      combos[key] = (combos[key] || 0) + 1;
      if (!/author/i.test(s)) rec.missingAuthor++;
      if (!/AggregateRating/i.test(s)) rec.missingAggregateRating++;
      if (/Recipe/.test(s)) rec.hasRecipe++;
      if (/\bArticle\b/.test(s)) rec.hasArticle++;
      const pt = r[pageTypeIdx] || "";
      rec.pageTypes[pt] = (rec.pageTypes[pt] || 0) + 1;
    }
    rec.schemaCombos = Object.entries(combos)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([combo, count]) => ({ count, combo }));
  }

  if (f.includes("indexable-page-blocked")) {
    rec.googlebotAllowed = data.filter((r) =>
      String(r[headerIndex(header, "Allowed AI search bots")] || "").includes("Googlebot"),
    ).length;
    rec.blockedGoogleExtended = data.filter((r) =>
      String(r[headerIndex(header, "Blocked AI training bots")] || "").includes("Google-Extended"),
    ).length;
    rec.sampleBlockedSearch = String(data[0]?.[headerIndex(header, "Blocked AI search bots")] || "")
      .split("\n")
      .filter(Boolean);
    rec.sampleBlockedTraining = String(data[0]?.[headerIndex(header, "Blocked AI training bots")] || "")
      .split("\n")
      .filter(Boolean);
    rec.sampleAllowedSearch = String(data[0]?.[headerIndex(header, "Allowed AI search bots")] || "")
      .split("\n")
      .filter(Boolean);
  }

  if (f.includes("orphan")) rec.urls = urls;

  if (f.includes("404-page_2026-12-22_17-18-01")) {
    rec.brokenLinks = data.map((r) => ({
      source: r[headerIndex(header, "Source URL")],
      target: r[headerIndex(header, "Target URL")],
      status: r[headerIndex(header, "Target HTTP status code")],
      anchor: r[headerIndex(header, "Anchor")],
    }));
  }

  if (f.includes("changed-pages")) {
    const wordsIdx = headerIndex(header, "No. of content words");
    rec.thinUnder200 = data.filter((r) => Number(r[wordsIdx] || 0) < 200).length;
    rec.wordsMedian = data
      .map((r) => Number(r[wordsIdx] || 0))
      .sort((a, b) => a - b)[Math.floor(data.length / 2)];
  }

  if (f.includes("meta-description")) {
    const md = headerIndex(header, "Meta description");
    rec.appendedCookBoilerplate = data.filter((r) =>
      /^Cook .+, a .+ dish/i.test(String(r[md] || "")),
    ).length;
    rec.truncatedEllipsis = data.filter((r) => String(r[md] || "").includes("…")).length;
    rec.longOver160 = data.filter((r) => String(r[md] || "").length > 160).length;
    rec.sampleDesc = data.slice(0, 6).map((r) => ({
      url: r[urlIdx],
      desc: r[md],
      len: String(r[md] || "").length,
    }));
  }

  rec.sampleUrls = urls.slice(0, 6);
  out[f] = rec;
}

fs.writeFileSync(
  "C:/Users/Administrator/Downloads/africa-dish-discovery-main/tmp/ahrefs-csv-summary.json",
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out, null, 2));
