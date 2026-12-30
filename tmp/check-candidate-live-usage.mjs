import { readFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const needles = [
  "fufu",
  "moambe",
  "kachumbari",
  "garri",
  "banana%20bread",
  "banana-bread",
  "nasi%20uduk",
  "Nasi_uduk",
  "sombe",
  "koko",
  "millet",
  "ugali",
  "omena",
  "poulet%20braise",
  "poulet_braise",
  "spinach",
  "gombo",
  "okra",
  "okro",
  "cowpea",
  "samosa",
  "sambusa",
  "chicken%20pie",
  "sorghum",
  "porridge",
  "cassava%20boiled",
  "tri pe",
  "offal",
  "liver",
];

const slugs = [
  "fufu-drc","garri-nigeria","kachumbari-yaku-malawi-malawi","nthochi-bread-zimbabwe",
  "zambezi-bream-namibia","saka-saka-madagascar","koko-millet-porridge-ghana",
  "moambe-chicken-drc","ugali-na-samaki","sambos-madagascar","sambusa",
  "delele-zambia","delelele-botswana","muboora-zimbabwe","umfino-south-africa",
  "moroho-oa-lesotho-lesotho","khobwe-malawi","frango-a-cafreal-mozambique",
  "koko-porridge-nigeria-nigeria","matapa-guinea-bissau","cabidela-de-galinha-angola",
  "isijingi-south-africa","ngoana-lesotho","mofo-anana-madagascar","nkwobi-nigeria",
  "chigumu-malawi","frikkadel-south-africa","mtsolola-mwana-comoros","likahare-lesotho",
  "hoenderpastei-south-africa","bouyon-bred-seychelles","caril-de-mandioca-mozambique",
  "mupunga-unedovi-zimbabwe","atoupkou-c-te-d-ivoire","millet-beer-burkina-faso",
  "tihlo-eritrea","arroz-com-feijão-de-oleo-de-palma-angola","abele-sierra-leone",
  "koba-akondro-madagascar","likhobe-lesotho","denningvleis-south-africa","mhandire-zimbabwe",
  "mazondo-zimbabwe","salad-palmis-seychelles","caril-de-caracois-mozambique",
  "lengangale-botswana","oha-seed-sauce-nigeria","bohobe-ba-poone-lesotho",
  "doce-de-ginguba-angola","mutsine-zimbabwe","waterblommetjiebredie-south-africa",
  "assidat-zgougou","feijão-com-oleo-de-palma-angola",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows: current } = await c.query(
  `SELECT slug, name, image_url FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
const { rows: live } = await c.query(
  `SELECT slug, image_url FROM recipes WHERE status = 'published' AND COALESCE(noindex,false) = false`
);
const hits = [];
for (const n of needles) {
  const like = `%${n}%`;
  const matched = live.filter((r) => (r.image_url || "").toLowerCase().includes(n.replace(/%20/g, " ").toLowerCase()) || (r.image_url || "").toLowerCase().includes(n.toLowerCase()));
  if (matched.length) hits.push({ needle: n, recipes: matched });
}
await c.end();
console.log(JSON.stringify({ current, hits }, null, 2));
