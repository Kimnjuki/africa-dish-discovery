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
const pack = JSON.parse(readFileSync("data/thin-hub-depth-pack.json", "utf8"));
const repairs = [
  "rolex-uganda","poulet-moambe-congo","saka-saka-congo","queen-cake-uganda","uji-tanzania",
  "malewa-smoked-bamboo-uganda","luwombo-nsenene-uganda","luwombo-uganda","nsenene-uganda",
  "bush-meat-stew-gabon","ugandan-milk-liver-uganda","flan-de-coco-gabon","coconut-bean-soup-tanzania",
];
const skip = [
  "ifisashi-peanut-greens-zambia","matooke-groundnut-sauce-uganda","cassava-leaf-stew-central-africa",
  "fish-curry-east-africa","maharage-ya-nazi-tanzania","pweza-wa-nazi-tanzania","dovi-zimbabwe",
  "laoka-madagascar","chere-gambia",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const depth = await c.query(
  `SELECT r.slug, r.status, r.noindex, r.content_rights_status, r.image_url, r.servings,
          jsonb_array_length(r.ingredients) AS ing_json, jsonb_array_length(r.steps) AS steps_json,
          pr.blockers,
          (SELECT count(*)::int FROM recipe_ingredients ri WHERE ri.recipe_id=r.id) AS ri,
          (SELECT count(*)::int FROM recipe_steps s WHERE s.recipe_id=r.id) AS steps
   FROM recipes r
   JOIN recipe_publish_readiness pr ON pr.slug=r.slug
   WHERE r.slug = ANY($1::text[])
   ORDER BY r.slug`,
  [pack.recipes.map((r) => r.slug)]
);
const repaired = await c.query(
  `SELECT slug, image_url FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [repairs]
);
const skipRows = await c.query(
  `SELECT slug, status, noindex FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [skip]
);
await c.end();

const imageChecks = [];
for (const row of [...depth.rows, ...repaired.rows]) {
  const res = await fetch(row.image_url, { method: "HEAD" });
  imageChecks.push({ slug: row.slug, status: res.status, type: res.headers.get("content-type"), url: row.image_url });
}

const out = {
  depthOk: depth.rows.every(
    (r) =>
      r.status === "published" &&
      r.noindex !== true &&
      r.content_rights_status === "original" &&
      (r.blockers || []).length === 0 &&
      r.ri >= 3 &&
      r.steps >= 2 &&
      String(r.image_url || "").includes("/recipe-images/relevance/")
  ),
  depth: depth.rows,
  repaired,
  skipRows: skipRows.rows,
  skipStillDraft: skipRows.rows.every((r) => r.status !== "published"),
  imageChecks,
  brokenImages: imageChecks.filter((r) => r.status !== 200),
};
writeFileSync("output/depth-apply-verify.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  depthOk: out.depthOk,
  depthCount: depth.rows.length,
  published: depth.rows.filter((r) => r.status === "published").length,
  minRi: Math.min(...depth.rows.map((r) => r.ri)),
  skipStillDraft: out.skipStillDraft,
  brokenImages: out.brokenImages,
  repairedHosts: repaired.rows.map((r) => r.image_url),
}, null, 2));
