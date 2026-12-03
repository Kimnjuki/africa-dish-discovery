/**
 * Flag Morocco recipe image_urls whose Wikimedia/source filenames look non-food.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const BAD = [
  /karan_dejan/i,
  /\bplayer\b/i,
  /\bfootball\b/i,
  /\bsoccer\b/i,
  /\bportrait\b/i,
  /\bmosque\b/i,
  /head.?office/i,
  /delegation/i,
  /\bflag\b/i,
  /\bmap\b/i,
  /\blogo\b/i,
  /\bstadium\b/i,
  /\bactress\b/i,
  /\bpolitician\b/i,
];

const FOODISH = [
  /tagine|tajine|couscous|soup|salad|bread|pastry|cookie|chicken|lamb|fish|olive|tea|juice|milk|yogurt|merguez|sfenj|msemen|zaalouk|bissara|rfissa|kefta|pastilla|harira|amlou|briouat|makrout|sandwich|kebab|skewer|pepper|avocado|cafe|menthe|mint|lentil|chorba|ghriba|ghoriba|mhancha|sardine|food|cuisine|dish|plat|meal|cook/i,
];

const res = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,image_url&country=eq.Morocco&order=slug.asc&limit=500`,
  { headers }
);
const rows = await res.json();
const suspects = [];
for (const r of rows) {
  if (!r.image_url) {
    suspects.push({ ...r, reason: "null" });
    continue;
  }
  const path = decodeURIComponent(r.image_url);
  const badHit = BAD.find((re) => re.test(path));
  if (badHit) {
    suspects.push({ slug: r.slug, name: r.name, image_url: r.image_url, reason: `bad:${badHit}` });
    continue;
  }
  // Wikimedia hosts without foodish filename tokens → soft flag
  try {
    const host = new URL(r.image_url).hostname;
    if (
      (host.includes("wikimedia") || host.includes("wikipedia")) &&
      !FOODISH.some((re) => re.test(path))
    ) {
      suspects.push({
        slug: r.slug,
        name: r.name,
        image_url: r.image_url,
        reason: "wikimedia-nonfoodish-name",
      });
    }
  } catch {
    suspects.push({ slug: r.slug, name: r.name, image_url: r.image_url, reason: "bad-url" });
  }
}

mkdirSync("output", { recursive: true });
writeFileSync(
  "output/morocco-bad-image-audit.json",
  JSON.stringify({ at: new Date().toISOString(), count: suspects.length, suspects }, null, 2)
);
console.log(JSON.stringify({ total: rows.length, suspects: suspects.length, suspects }, null, 2));
