/**
 * Canonical country registry (T10).
 * App-side mirror of supabase countries seed — use for dropdowns / validation.
 * Runtime filters still use recipes.country text until country_id is backfilled
 * and queries are switched (contract step).
 */

export type CountryDef = {
  iso2: string;
  iso3: string;
  name: string;
  slug: string;
  continent: string;
  subregion?: string;
  is_african: boolean;
  aliases?: string[];
};

/** 54 African UN members + non-African countries present in LadhaQuest data. */
export const COUNTRY_DEFS: CountryDef[] = [
  // Northern Africa
  { iso2: "DZ", iso3: "DZA", name: "Algeria", slug: "algeria", continent: "Africa", subregion: "Northern Africa", is_african: true },
  { iso2: "EG", iso3: "EGY", name: "Egypt", slug: "egypt", continent: "Africa", subregion: "Northern Africa", is_african: true },
  { iso2: "LY", iso3: "LBY", name: "Libya", slug: "libya", continent: "Africa", subregion: "Northern Africa", is_african: true },
  { iso2: "MA", iso3: "MAR", name: "Morocco", slug: "morocco", continent: "Africa", subregion: "Northern Africa", is_african: true },
  { iso2: "SD", iso3: "SDN", name: "Sudan", slug: "sudan", continent: "Africa", subregion: "Northern Africa", is_african: true },
  { iso2: "TN", iso3: "TUN", name: "Tunisia", slug: "tunisia", continent: "Africa", subregion: "Northern Africa", is_african: true },
  // Western Africa
  { iso2: "BJ", iso3: "BEN", name: "Benin", slug: "benin", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "BF", iso3: "BFA", name: "Burkina Faso", slug: "burkina-faso", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "CV", iso3: "CPV", name: "Cabo Verde", slug: "cabo-verde", continent: "Africa", subregion: "Western Africa", is_african: true, aliases: ["Cape Verde", "CV"] },
  { iso2: "CI", iso3: "CIV", name: "Cote d'Ivoire", slug: "cote-d-ivoire", continent: "Africa", subregion: "Western Africa", is_african: true, aliases: ["Ivory Coast", "Côte d'Ivoire", "CI"] },
  { iso2: "GM", iso3: "GMB", name: "Gambia", slug: "gambia", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "GH", iso3: "GHA", name: "Ghana", slug: "ghana", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "GN", iso3: "GIN", name: "Guinea", slug: "guinea", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "GW", iso3: "GNB", name: "Guinea-Bissau", slug: "guinea-bissau", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "LR", iso3: "LBR", name: "Liberia", slug: "liberia", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "ML", iso3: "MLI", name: "Mali", slug: "mali", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "MR", iso3: "MRT", name: "Mauritania", slug: "mauritania", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "NE", iso3: "NER", name: "Niger", slug: "niger", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "NG", iso3: "NGA", name: "Nigeria", slug: "nigeria", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "SN", iso3: "SEN", name: "Senegal", slug: "senegal", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "SL", iso3: "SLE", name: "Sierra Leone", slug: "sierra-leone", continent: "Africa", subregion: "Western Africa", is_african: true },
  { iso2: "TG", iso3: "TGO", name: "Togo", slug: "togo", continent: "Africa", subregion: "Western Africa", is_african: true },
  // Middle Africa
  { iso2: "AO", iso3: "AGO", name: "Angola", slug: "angola", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "CM", iso3: "CMR", name: "Cameroon", slug: "cameroon", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "CF", iso3: "CAF", name: "Central African Republic", slug: "central-african-republic", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "TD", iso3: "TCD", name: "Chad", slug: "chad", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "CG", iso3: "COG", name: "Republic of the Congo", slug: "republic-of-the-congo", continent: "Africa", subregion: "Middle Africa", is_african: true, aliases: ["Congo-Brazzaville", "Congo Republic"] },
  { iso2: "CD", iso3: "COD", name: "Democratic Republic of the Congo", slug: "democratic-republic-of-the-congo", continent: "Africa", subregion: "Middle Africa", is_african: true, aliases: ["DRC", "DR Congo", "Congo-Kinshasa"] },
  { iso2: "GQ", iso3: "GNQ", name: "Equatorial Guinea", slug: "equatorial-guinea", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "GA", iso3: "GAB", name: "Gabon", slug: "gabon", continent: "Africa", subregion: "Middle Africa", is_african: true },
  { iso2: "ST", iso3: "STP", name: "Sao Tome and Principe", slug: "sao-tome-and-principe", continent: "Africa", subregion: "Middle Africa", is_african: true, aliases: ["São Tomé and Príncipe", "Sao Tome", "STP"] },
  // Eastern Africa
  { iso2: "BI", iso3: "BDI", name: "Burundi", slug: "burundi", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "KM", iso3: "COM", name: "Comoros", slug: "comoros", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "DJ", iso3: "DJI", name: "Djibouti", slug: "djibouti", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "ER", iso3: "ERI", name: "Eritrea", slug: "eritrea", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "ET", iso3: "ETH", name: "Ethiopia", slug: "ethiopia", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "KE", iso3: "KEN", name: "Kenya", slug: "kenya", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "MG", iso3: "MDG", name: "Madagascar", slug: "madagascar", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "MW", iso3: "MWI", name: "Malawi", slug: "malawi", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "MU", iso3: "MUS", name: "Mauritius", slug: "mauritius", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "MZ", iso3: "MOZ", name: "Mozambique", slug: "mozambique", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "RW", iso3: "RWA", name: "Rwanda", slug: "rwanda", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "SC", iso3: "SYC", name: "Seychelles", slug: "seychelles", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "SO", iso3: "SOM", name: "Somalia", slug: "somalia", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "SS", iso3: "SSD", name: "South Sudan", slug: "south-sudan", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "TZ", iso3: "TZA", name: "Tanzania", slug: "tanzania", continent: "Africa", subregion: "Eastern Africa", is_african: true, aliases: ["United Republic of Tanzania"] },
  { iso2: "UG", iso3: "UGA", name: "Uganda", slug: "uganda", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "ZM", iso3: "ZMB", name: "Zambia", slug: "zambia", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  { iso2: "ZW", iso3: "ZWE", name: "Zimbabwe", slug: "zimbabwe", continent: "Africa", subregion: "Eastern Africa", is_african: true },
  // Southern Africa
  { iso2: "BW", iso3: "BWA", name: "Botswana", slug: "botswana", continent: "Africa", subregion: "Southern Africa", is_african: true },
  { iso2: "SZ", iso3: "SWZ", name: "Eswatini", slug: "eswatini", continent: "Africa", subregion: "Southern Africa", is_african: true, aliases: ["Swaziland"] },
  { iso2: "LS", iso3: "LSO", name: "Lesotho", slug: "lesotho", continent: "Africa", subregion: "Southern Africa", is_african: true },
  { iso2: "NA", iso3: "NAM", name: "Namibia", slug: "namibia", continent: "Africa", subregion: "Southern Africa", is_african: true },
  { iso2: "ZA", iso3: "ZAF", name: "South Africa", slug: "south-africa", continent: "Africa", subregion: "Southern Africa", is_african: true },
  // Non-African (present in data)
  { iso2: "US", iso3: "USA", name: "United States", slug: "united-states", continent: "North America", subregion: "Northern America", is_african: false, aliases: ["USA", "US", "U.S.", "United States of America"] },
  { iso2: "MX", iso3: "MEX", name: "Mexico", slug: "mexico", continent: "North America", subregion: "Central America", is_african: false },
  { iso2: "IT", iso3: "ITA", name: "Italy", slug: "italy", continent: "Europe", subregion: "Southern Europe", is_african: false, aliases: ["Italia"] },
  { iso2: "FR", iso3: "FRA", name: "France", slug: "france", continent: "Europe", subregion: "Western Europe", is_african: false },
  { iso2: "ES", iso3: "ESP", name: "Spain", slug: "spain", continent: "Europe", subregion: "Southern Europe", is_african: false },
  { iso2: "GR", iso3: "GRC", name: "Greece", slug: "greece", continent: "Europe", subregion: "Southern Europe", is_african: false },
  { iso2: "CY", iso3: "CYP", name: "Cyprus", slug: "cyprus", continent: "Asia", subregion: "Western Asia", is_african: false },
  { iso2: "GB", iso3: "GBR", name: "United Kingdom", slug: "united-kingdom", continent: "Europe", subregion: "Northern Europe", is_african: false, aliases: ["UK", "Great Britain", "England"] },
  { iso2: "TR", iso3: "TUR", name: "Turkey", slug: "turkey", continent: "Asia", subregion: "Western Asia", is_african: false },
  { iso2: "IR", iso3: "IRN", name: "Iran", slug: "iran", continent: "Asia", subregion: "Southern Asia", is_african: false },
  { iso2: "IN", iso3: "IND", name: "India", slug: "india", continent: "Asia", subregion: "Southern Asia", is_african: false },
  { iso2: "CN", iso3: "CHN", name: "China", slug: "china", continent: "Asia", subregion: "Eastern Asia", is_african: false },
  { iso2: "TH", iso3: "THA", name: "Thailand", slug: "thailand", continent: "Asia", subregion: "South-eastern Asia", is_african: false },
  { iso2: "JP", iso3: "JPN", name: "Japan", slug: "japan", continent: "Asia", subregion: "Eastern Asia", is_african: false },
  { iso2: "BR", iso3: "BRA", name: "Brazil", slug: "brazil", continent: "South America", subregion: "South America", is_african: false },
  { iso2: "KR", iso3: "KOR", name: "South Korea", slug: "south-korea", continent: "Asia", subregion: "Eastern Asia", is_african: false, aliases: ["Korea"] },
  { iso2: "ID", iso3: "IDN", name: "Indonesia", slug: "indonesia", continent: "Asia", subregion: "South-eastern Asia", is_african: false },
  { iso2: "LB", iso3: "LBN", name: "Lebanon", slug: "lebanon", continent: "Asia", subregion: "Western Asia", is_african: false },
  { iso2: "VN", iso3: "VNM", name: "Vietnam", slug: "vietnam", continent: "Asia", subregion: "South-eastern Asia", is_african: false },
  { iso2: "AR", iso3: "ARG", name: "Argentina", slug: "argentina", continent: "South America", subregion: "South America", is_african: false },
  { iso2: "AU", iso3: "AUS", name: "Australia", slug: "australia", continent: "Oceania", subregion: "Australia and New Zealand", is_african: false },
  { iso2: "NZ", iso3: "NZL", name: "New Zealand", slug: "new-zealand", continent: "Oceania", subregion: "Australia and New Zealand", is_african: false },
  { iso2: "PE", iso3: "PER", name: "Peru", slug: "peru", continent: "South America", subregion: "South America", is_african: false },
  { iso2: "VE", iso3: "VEN", name: "Venezuela", slug: "venezuela", continent: "South America", subregion: "South America", is_african: false },
  { iso2: "AE", iso3: "ARE", name: "United Arab Emirates", slug: "united-arab-emirates", continent: "Asia", subregion: "Western Asia", is_african: false, aliases: ["UAE"] },
  { iso2: "SE", iso3: "SWE", name: "Sweden", slug: "sweden", continent: "Europe", subregion: "Northern Europe", is_african: false },
  { iso2: "DK", iso3: "DNK", name: "Denmark", slug: "denmark", continent: "Europe", subregion: "Northern Europe", is_african: false },
  { iso2: "SY", iso3: "SYR", name: "Syria", slug: "syria", continent: "Asia", subregion: "Western Asia", is_african: false },
];

function norm(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const byNorm = new Map<string, CountryDef>();
for (const c of COUNTRY_DEFS) {
  byNorm.set(norm(c.name), c);
  byNorm.set(norm(c.iso2), c);
  byNorm.set(norm(c.iso3), c);
  byNorm.set(norm(c.slug.replace(/-/g, " ")), c);
  for (const a of c.aliases || []) byNorm.set(norm(a), c);
}

/** Resolve a free-text country label to a CountryDef, or null if ambiguous/unknown. */
export function resolveCountryLabel(raw: string | null | undefined): CountryDef | null {
  if (!raw) return null;
  const n = norm(raw);
  if (n === "global") return null;
  // Ambiguous / multi-country — leave for needs_country_review
  if (n.includes("/") || n.includes("(") || n.includes(" and ") || n.includes("fusion")) {
    // Allow exact alias hits first
    if (byNorm.has(n)) return byNorm.get(n)!;
    return null;
  }
  return byNorm.get(n) || null;
}

export function isGlobalLabel(raw: string | null | undefined): boolean {
  return norm(raw || "") === "global";
}

export const AFRICAN_COUNTRY_COUNT = COUNTRY_DEFS.filter((c) => c.is_african).length;
