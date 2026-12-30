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

const skipPeers = {
  "cassava-leaf-stew-central-africa": "saka-saka-congo",
  "saka-saka-ya-congo": "saka-saka-congo",
  "smoked-fish-saka-saka-congo": "saka-saka-congo",
  "fish-curry-east-africa": "mchuzi-wa-samaki-tanzania",
  "maharage-ya-nazi-tanzania": "coconut-bean-soup-tanzania",
  "pweza-wa-nazi-tanzania": "pweza-wa-nazi-octopus-zanzibar",
  "urojo-zanzibar-mix-tanzania": "urojo-tanzania",
  "wali-na-maharage-ya-nazi": "wali-wa-nazi-tanzania",
  "obushera-uganda": "bushera-uganda",
  "luwombo-steamed-uganda": "luwombo-uganda",
  "malewa-uganda": "malewa-smoked-bamboo-uganda",
  "matooke-groundnut-sauce-uganda": "matoke-uganda",
  "achu-soup-cameroon": "achu-yellow-soup-cameroon",
  "koki-cameroon": "koki-black-eyed-pea-pudding-cameroon",
  "bitterleaf-soup-cameroon": "ndole-cameroon",
  "tibs-ethiopia": "tibs-sizzling-ethiopian",
  "firfir-chechebsa-ethiopia-eritrea": "firfir-ethiopia",
  "millet-porridge-horn-africa": "genfo-ethiopia",
  "kaimati-mahamri-breakfast-kenya-tanzania": "mahamri-kenya",
  "laoka-madagascar": null,
  "matapa-mozambique": "matata-mozambique",
  "xima-mozambique-staple": "xima-mozambique",
  "chimodho-zimbabwe": "chimodzi-zimbabwe",
  "muriwo-unedovi-zimbabwe": "muriwo-une-dovi-zimbabwe",
  "mopane-worms-zimbabwe": "madora-zimbabwe",
  "dovi-zimbabwe": "dovi-zimbabwe-peanut-stew",
  "ifisashi-peanut-greens-zambia": "ifisashi-zambia",
  "chambo-ya-kuuka-malawi": "chambo-malawi",
  "ndiwo-ya-khwanya-malawi": "ntedza-ndi-khwanya-malawi",
  "t-burkina-faso": "to-burkina-faso",
  "banku-gh": "banku-ghana",
  "isombe-rwanda-drc": "isombe-rwanda",
  "masa-waina-nigeria-north": "masa-nigeria",
  "miyan-kuka-nigeria": "miyan-kuka-baobab-soup-nigeria",
  "ofe-oha-nigeria": "ofe-oha-leaf-soup-nigeria",
  "eru-afang-soup-nigeria-cameroon": "afang-soup-nigeria",
  "moimoi-pap-ng": "moi-moi-nigeria",
  "mahshi-cromb-egypt": "mahshi-cromb-cairo-egypt",
  "rfalfouza-morocco": "rfalfouza-almond-orange-cake-morocco",
  "thiakry-degue-senegal": "thiakry-senegal",
  "vetkoek-mince-south-africa": "vetkoek-south-africa",
  "pepesup-equatorial-guinea": "pepesoup-carne-eq-guinea",
  "zrig-bidhan-mauritania": "zrig-mauritania",
  "dholl-puri-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "ladob-sweet-seychelles": "ladob-seychelles",
  "chere-gambia": "chereh-gambia",
  "spinach-stew-car": "ngunza-car-central-african-republic",
};

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const slugs = [...new Set([...Object.keys(skipPeers), ...Object.values(skipPeers).filter(Boolean)])];
const { rows } = await c.query(
  `SELECT slug, name, country, status, noindex FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);
const bySlug = new Map(rows.map((r) => [r.slug, r]));

const remaining = Object.entries(skipPeers).map(([draft, peer]) => {
  const d = bySlug.get(draft);
  const p = peer ? bySlug.get(peer) : null;
  return {
    draft,
    draftStatus: d ? `${d.status}${d.noindex ? "/noindex" : ""}` : "missing",
    peer,
    peerStatus: peer ? (p ? `${p.status}${p.noindex ? "/noindex" : ""}` : "missing") : "generic-skip",
    peerPublished: peer ? Boolean(p && p.status === "published" && p.noindex !== true) : true,
    draftStillHidden: Boolean(d && (d.status !== "published" || d.noindex === true)),
  };
});

const bad = remaining.filter((r) => !r.draftStillHidden || !r.peerPublished);
writeFileSync(
  "output/remaining-skip-peer-check.json",
  JSON.stringify({ generatedAt: new Date().toISOString(), remaining: remaining.length, bad, remaining }, null, 2)
);
console.log(JSON.stringify({ remaining: remaining.length, bad }, null, 2));
await c.end();
