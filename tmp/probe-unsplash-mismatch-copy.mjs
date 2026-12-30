import { readFileSync, writeFileSync } from "node:fs";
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
const slugs = [
  "bouyon-bred-seychelles",
  "nkwobi-nigeria",
  "chigumu-malawi",
  "delelele-botswana",
  "caril-de-mandioca-mozambique",
  "mupunga-unedovi-zimbabwe",
  "atoupkou-c-te-d-ivoire",
  "millet-beer-burkina-faso",
  "tihlo-eritrea",
  "arroz-com-feijão-de-oleo-de-palma-angola",
  "umfino-south-africa",
  "abele-sierra-leone",
  "fufu-drc",
  "koba-akondro-madagascar",
  "likhobe-lesotho",
  "nthochi-bread-zimbabwe",
  "cabidela-de-galinha-angola",
  "isijingi-south-africa",
  "koko-porridge-nigeria-nigeria",
  "muboora-zimbabwe",
  "ngoana-lesotho",
  "ugali-na-samaki",
  "mofo-anana-madagascar",
  "denningvleis-south-africa",
  "mhandire-zimbabwe",
  "koko-millet-porridge-ghana",
  "garri-nigeria",
  "likahare-lesotho",
  "sambos-madagascar",
  "mazondo-zimbabwe",
  "salad-palmis-seychelles",
  "caril-de-caracois-mozambique",
  "kachumbari-yaku-malawi-malawi",
  "lengangale-botswana",
  "oha-seed-sauce-nigeria",
  "bohobe-ba-poone-lesotho",
  "doce-de-ginguba-angola",
  "matapa-guinea-bissau",
  "moambe-chicken-drc",
  "mutsine-zimbabwe",
  "waterblommetjiebredie-south-africa",
  "assidat-zgougou",
  "delele-zambia",
  "hoenderpastei-south-africa",
  "feijão-com-oleo-de-palma-angola",
  "moroho-oa-lesotho-lesotho",
  "saka-saka-madagascar",
  "frikkadel-south-africa",
  "khobwe-malawi",
  "mtsolola-mwana-comoros",
  "frango-a-cafreal-mozambique",
  "sambusa",
  "zambezi-bream-namibia",
];
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, country, summary FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
await c.end();
writeFileSync("output/unsplash-mismatch-copy.json", JSON.stringify(rows, null, 2));
console.log(JSON.stringify(rows.map((r) => ({ slug: r.slug, name: r.name, summary: String(r.summary || "").slice(0, 140) })), null, 2));
