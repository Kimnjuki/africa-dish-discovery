/**
 * Resolve GSC "Not found (404)" URLs to African winners or hard-404 junk.
 *   node scripts/gsc-404-winners.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  recipeAliasRedirectTarget,
  asciiFoldSlug,
} from "../src/lib/recipeSlugAliases.mjs";
import {
  SOFT404_PATH_REDIRECTS,
  SOFT404_HARD_NOT_FOUND,
} from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";
const listPath = resolve(root, "tmp/gsc-404-urls.txt");
mkdirSync(resolve(root, "tmp"), { recursive: true });

const softMap = new Map(SOFT404_PATH_REDIRECTS);
const hardSet = new Set(SOFT404_HARD_NOT_FOUND);

const JUNK_RE =
  /thailand|thai-iced|garlic-butter|scallops|italy-nigeria|montana-stew|guacamole|baklava-tr|soup-soup|halloumi|caribbean-beef|\/dish\/bil$|\/dish\/am$|larb-/i;

/** Manual African loser → verified winner (slug or country path). */
const MANUAL = new Map([
  ["trida-handmade-pasta-with-chicken-algeria", "trida-algeria"],
  ["ginger-drink-equatorial-guinea", "country/equatorial-guinea"],
  ["grilled-capitaine-central-african-republic", "country/central-african-republic"],
  ["odontol-cameroon", "country/cameroon"],
  ["ditakh-senegal", "country/senegal"],
  ["banfora-burkina-faso", "country/burkina-faso"],
  ["gingembre-senegal", "ginger-juice-senegal"],
  ["tamarind-juice-mali", "country/mali"],
  ["dodo-niger", "country/niger"],
  ["fish-in-leaves-equatorial-guinea", "country/equatorial-guinea"],
  ["shieria-sudan", "country/sudan"],
  ["firire-senegal", "country/senegal"],
  ["bissap-mali", "bissap-senegal"],
  ["bissap-gabon", "bissap-senegal"],
  ["kwanga-central-african-republic", "kwanga-drc"],
  ["nasha-sudan", "country/sudan"],
  ["gapalo-burkina-faso", "country/burkina-faso"],
  ["karkanji-central-african-republic", "bissap-senegal"],
  ["makara-central-african-republic", "country/central-african-republic"],
  ["banana-wine-central-african-republic", "country/central-african-republic"],
  ["sanga-cameroon", "country/cameroon"],
  ["tea-chad", "country/chad"],
  ["marrara-chad", "country/chad"],
  ["ngalakh-senegal", "ngalakh"],
  ["spaghetti-au-soumbala-burkina-faso", "country/burkina-faso"],
  ["tabaldi-sudan", "country/sudan"],
  ["pastels-senegal", "pastels"],
  ["ishink-niger", "country/niger"],
  ["bissap-mauritania", "bissap-senegal"],
  ["baobab-juice-mauritania", "country/mauritania"],
  ["malamba-equatorial-guinea", "country/equatorial-guinea"],
  ["mullah-ahmar-sudan", "mullah-roab-sudan"],
  ["bengfalle-burkina-faso", "country/burkina-faso"],
  ["ataya-mali", "ataya"],
  ["sauce-d-arachide-central-african-republic", "groundnut-soup-nigeria"],
  ["bitoke-democratic-republic-of-the-congo", "country/democratic-republic-of-the-congo"],
  ["djablani-mali", "country/mali"],
  ["ful-medames-sudan", "ful-medames"],
  ["tope-equatorial-guinea", "country/equatorial-guinea"],
  ["wesla-burkina-faso", "country/burkina-faso"],
  ["couscous-mauritania", "couscous-morocco"],
  ["kunafa-sudan", "country/sudan"],
  ["arajira-niger", "country/niger"],
  ["miondo-cameroon", "miondo"],
  ["kunu-niger", "kunu-aya-nigeria"],
  ["bili-bili-central-african-republic", "country/central-african-republic"],
  ["ataya-senegal", "ataya"],
  ["gala-chad", "country/chad"],
  ["jabana-coffee-sudan", "country/sudan"],
  ["banana-sao-tome-and-principe", "country/sao-tome-and-principe"],
  ["brochettes-cameroon", "country/cameroon"],
  ["djerma-niger", "djerma-peanut-soup-niger"],
  ["palm-wine-central-african-republic", "palm-wine-central-africa"],
  ["manioc-gabon", "country/gabon"],
  ["peanut-stew-equatorial-guinea", "groundnut-soup-nigeria"],
  ["laakh-mali", "lakh-mauritania"],
  ["bili-bili-cameroon", "country/cameroon"],
  ["mint-tea-mauritania", "moroccan-mint-tea"],
  ["araz-bil-khodra-mauritania", "country/mauritania"],
  ["poisson-a-l-etouffee-gabon", "poisson-sale-aux-bananes-gabon"],
  ["palm-wine-sao-tome-and-principe", "palm-wine-central-africa"],
  ["degue-burkina-faso", "degue"],
  ["yamaccu-burkina-faso", "country/burkina-faso"],
  ["kossam-cameroon", "country/cameroon"],
  ["osang-tea-equatorial-guinea", "country/equatorial-guinea"],
  ["tuwo-shinkafa-niger", "tuwo-shinkafa-miyan-taushe-nigeria"],
  ["gonre-burkina-faso", "country/burkina-faso"],
  ["camel-with-dates-mauritania", "country/mauritania"],
  ["fataya-senegal", "fataya"],
  ["smoked-fish-republic-of-the-congo", "country/republic-of-the-congo"],
  ["ngoundja-central-african-republic", "country/central-african-republic"],
  ["lemoun-hari-niger", "country/niger"],
  ["riz-au-gras-mali", "riz-au-gras-niger"],
  ["grilled-fish-mauritania", "country/mauritania"],
  ["laban-niger", "country/niger"],
  ["tattabara-niger", "country/niger"],
  ["cacharamba-sao-tome-and-principe", "country/sao-tome-and-principe"],
  ["ginger-juice-cameroon", "ginger-juice-senegal"],
  ["koko-central-african-republic", "country/central-african-republic"],
  ["palm-wine-republic-of-the-congo", "palm-wine-central-africa"],
  ["ben-saalga-burkina-faso", "country/burkina-faso"],
  ["tamiya-sudan", "taameya"],
  ["gravana-rum-sao-tome-and-principe", "country/sao-tome-and-principe"],
  ["tea-republic-of-the-congo", "country/republic-of-the-congo"],
  ["tangawisi-democratic-republic-of-the-congo", "country/democratic-republic-of-the-congo"],
  ["ponche-sao-tome-and-principe", "country/sao-tome-and-principe"],
  ["ngbako-central-african-republic", "country/central-african-republic"],
  ["tedo-burkina-faso", "country/burkina-faso"],
  ["plantain-gabon", "country/gabon"],
  ["odika-chicken-gabon", "nyembwe-chicken-gabon"],
  ["jus-de-weda-burkina-faso", "country/burkina-faso"],
  ["zabi-burkina-faso", "country/burkina-faso"],
  ["ginger-beer-central-african-republic", "country/central-african-republic"],
  ["kanyanga-democratic-republic-of-the-congo", "country/democratic-republic-of-the-congo"],
  ["mbinga-equatorial-guinea", "country/equatorial-guinea"],
  ["palm-wine-cameroon", "palm-wine-central-africa"],
  ["palm-wine-gabon", "palm-wine-central-africa"],
  ["bissap-niger", "bissap-senegal"],
  ["karkanji-republic-of-the-congo", "bissap-senegal"],
  ["to-mali", "to-okra-sauce-mali"],
  ["samak-mutabal-mauritania", "country/mauritania"],
  ["mhancha-morocco", "mhancha"],
  ["bouillie-de-mais-guinée-guinea", "country/guinea"],
  ["bouillie-de-mais-guinee-guinea", "country/guinea"],
]);

const UA = "Mozilla/5.0 (compatible; LadhaQuestSEO/1.0)";

function pathOf(url) {
  try {
    const u = new URL(url.trim());
    return decodeURIComponent(u.pathname.replace(/\/$/, "") || "/");
  } catch {
    return null;
  }
}

function slugOf(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  return parts[1] || "";
}

function kindOf(pathname) {
  const k = pathname.split("/").filter(Boolean)[0];
  return k || "other";
}

async function probe(path) {
  try {
    const res = await fetch(`${site}${path}`, {
      redirect: "manual",
      headers: { "user-agent": UA },
      signal: AbortSignal.timeout(14000),
    });
    const loc = (res.headers.get("location") || "")
      .replace(site, "")
      .replace(/\/$/, "");
    return { status: res.status, loc };
  } catch {
    return { status: 0, loc: "" };
  }
}

async function mapPool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    })
  );
  return out;
}

function toTarget(dest) {
  if (!dest) return null;
  if (dest.startsWith("/")) return dest;
  if (dest.startsWith("country/")) return `/${dest}`;
  return `/recipe/${dest}`;
}

const paths = [
  ...new Set(
    readFileSync(listPath, "utf8")
      .split(/\r?\n/)
      .map((l) => pathOf(l))
      .filter(Boolean)
  ),
];

const soft = new Map();
const hard = new Set();
const winners = new Set();
const notes = [];

for (const p of paths) {
  if (softMap.has(p) || hardSet.has(p)) {
    notes.push({ path: p, action: "already-mapped" });
    continue;
  }
  const kind = kindOf(p);
  const slug = slugOf(p);
  const folded = asciiFoldSlug(slug);
  const existing = recipeAliasRedirectTarget(slug) || recipeAliasRedirectTarget(folded);

  if (JUNK_RE.test(p) || JUNK_RE.test(slug)) {
    hard.add(p);
    notes.push({ path: p, action: "hard404-junk" });
    continue;
  }

  const manual = MANUAL.get(slug) || MANUAL.get(folded);
  if (existing) {
    const to = `/recipe/${existing}`;
    soft.set(p, to);
    if (kind === "recipe") soft.set(`/dish/${slug}`, to);
    winners.add(`${site}${to}`);
    notes.push({ path: p, action: "alias", to });
    continue;
  }
  if (manual) {
    const to = toTarget(manual);
    soft.set(p, to);
    if (kind === "recipe") {
      soft.set(`/dish/${slug}`, to);
      soft.set(`/story/${slug}`, to);
    }
    winners.add(`${site}${to}`);
    notes.push({ path: p, action: "manual", to });
    continue;
  }

  // Truncations / unknown African-looking → country if suffix matches, else hard404
  const countryMatch = slug.match(
    /-(algeria|angola|benin|botswana|burkina-faso|burundi|cameroon|cape-verde|central-african-republic|chad|comoros|democratic-republic-of-the-congo|republic-of-the-congo|djibouti|egypt|eritrea|eswatini|ethiopia|gabon|gambia|ghana|guinea|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|niger|nigeria|rwanda|sao-tome-and-principe|senegal|seychelles|sierra-leone|somalia|south-africa|south-sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe)$/
  );
  if (countryMatch) {
    const to = `/country/${countryMatch[1]}`;
    soft.set(p, to);
    winners.add(`${site}${to}`);
    notes.push({ path: p, action: "country-fallback", to });
  } else {
    hard.add(p);
    notes.push({ path: p, action: "hard404-unknown" });
  }
}

// Probe soft targets; demote broken recipe targets to country hubs when possible
const targets = [...new Set([...soft.values()])];
const probed = await mapPool(targets, 8, async (t) => ({ t, ...(await probe(t)) }));
const targetOk = new Map(probed.map((r) => [r.t, r]));

for (const [from, to] of [...soft.entries()]) {
  const info = targetOk.get(to);
  if (!info) continue;
  if (info.status === 200) continue;
  if (info.status === 301 && info.loc) {
    soft.set(from, info.loc.startsWith("/") ? info.loc : to);
    winners.add(`${site}${soft.get(from)}`);
    continue;
  }
  // broken recipe target → try country from slug
  const slug = slugOf(from);
  const countryMatch = slug.match(
    /-(algeria|angola|benin|botswana|burkina-faso|burundi|cameroon|cape-verde|central-african-republic|chad|comoros|democratic-republic-of-the-congo|republic-of-the-congo|djibouti|egypt|eritrea|eswatini|ethiopia|gabon|gambia|ghana|guinea|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|niger|nigeria|rwanda|sao-tome-and-principe|senegal|seychelles|sierra-leone|somalia|south-africa|south-sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe)$/
  );
  if (countryMatch) {
    soft.set(from, `/country/${countryMatch[1]}`);
    winners.add(`${site}/country/${countryMatch[1]}`);
  } else {
    soft.delete(from);
    hard.add(from);
  }
}

// Prefer recipe aliases for recipe→recipe soft maps (exclude country)
const aliasPairs = [];
for (const [from, to] of soft) {
  if (from.startsWith("/recipe/") && to.startsWith("/recipe/")) {
    aliasPairs.push([from.slice("/recipe/".length), to.slice("/recipe/".length)]);
  }
}

const report = {
  input: paths.length,
  soft: soft.size,
  hard: hard.size,
  aliasPairs: aliasPairs.length,
  softEntries: [...soft.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  hardEntries: [...hard].sort(),
  aliasPairsList: aliasPairs,
  winners: [...winners].sort(),
  notes,
  targetProbe: probed,
};

writeFileSync(resolve(root, "tmp/gsc-404-report.json"), JSON.stringify(report, null, 2));
writeFileSync(
  resolve(root, "tmp/gsc-404-soft.json"),
  JSON.stringify(report.softEntries, null, 2)
);
writeFileSync(
  resolve(root, "tmp/gsc-404-hard.json"),
  JSON.stringify(report.hardEntries, null, 2)
);
writeFileSync(
  resolve(root, "tmp/gsc-404-aliases.json"),
  JSON.stringify(aliasPairs, null, 2)
);
writeFileSync(
  resolve(root, "tmp/gsc-404-winners-indexnow.txt"),
  report.winners.join("\n") + (report.winners.length ? "\n" : "")
);
console.log(
  JSON.stringify(
    {
      input: report.input,
      soft: report.soft,
      hard: report.hard,
      aliases: aliasPairs.length,
      winners: report.winners.length,
      brokenTargets: probed.filter((p) => p.status !== 200 && p.status !== 301).length,
    },
    null,
    2
  )
);
