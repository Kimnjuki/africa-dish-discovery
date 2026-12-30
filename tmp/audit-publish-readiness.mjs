import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

const env = { ...loadEnv(), ...process.env };
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key =
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_SECRET_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const slugs = [
  "injera","ethiopian-injera","injera-et","suya","bobotie","bobotie-south-africa","thieboudienne",
  "egusi-soup-nigeria","egusi-soup-ng","abacha-ng","abacha-african-salad-nigeria",
  "nyama-choma","nyama-choma-kenya","jollof-rice","jollof-rice-ng","jollof-rice-nigeria",
  "cachupa","cachupa-cape-verde",
];

const readiness = await fetchAll(
  `recipe_publish_readiness?select=id,slug,name,status,noindex,content_rights_status,country,is_african,blockers&slug=in.(${slugs.join(",")})`
);

const odd = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african&or=(country.eq.SY,country.eq.Nigeria/Japan)"
);

const thinCountries = ["Rwanda","Eritrea","Somalia","Djibouti","South Sudan","Burundi","Chad","Democratic Republic of the Congo"];
const thinReadiness = await fetchAll(
  `recipe_publish_readiness?select=slug,name,status,noindex,country,is_african,blockers,content_rights_status&country=in.(${thinCountries.map(encodeURIComponent).join(",")})&status=eq.draft`
);

const thinReady = thinReadiness.filter((r) => !r.blockers || r.blockers.length === 0);
const thinBlocked = thinReadiness.filter((r) => r.blockers && r.blockers.length > 0);

const allDraftReady = await fetchAll(
  "recipe_publish_readiness?select=slug,country,blockers,status,is_african&status=eq.draft"
);
const zeroBlockerDrafts = allDraftReady.filter((r) => (!r.blockers || r.blockers.length === 0) && r.is_african !== false);

const out = {
  flagshipReadiness: readiness,
  oddCountryRecipes: odd,
  thinDrafts: thinReadiness.length,
  thinReady: thinReady.length,
  thinReadySlugs: thinReady.map((r) => ({ slug: r.slug, name: r.name, country: r.country, noindex: r.noindex })),
  thinBlockedSample: thinBlocked.slice(0, 20).map((r) => ({ slug: r.slug, country: r.country, blockers: r.blockers })),
  zeroBlockerAfricanDrafts: zeroBlockerDrafts.length,
};

writeFileSync(resolve(root, "output/ladhaquest-publish-readiness-gap.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
