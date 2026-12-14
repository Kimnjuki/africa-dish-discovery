import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [
        l.slice(0, i).trim(),
        l.slice(i + 1).trim().replace(/^["']|["']$/g, ""),
      ];
    })
);

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const status = await c.query(
  `SELECT status::text, count(*)::int AS n FROM recipes GROUP BY 1 ORDER BY 1`
);
const noindex = await c.query(
  `SELECT count(*) FILTER (WHERE noindex)::int AS noindex,
          count(*) FILTER (WHERE status = 'published' AND NOT noindex)::int AS public_listable
   FROM recipes`
);
const drafts = await c.query(
  `SELECT slug, blockers
   FROM recipe_publish_readiness
   WHERE status = 'draft'
   ORDER BY coalesce(array_length(blockers, 1), 0), slug
   LIMIT 15`
);
const publishedSample = await c.query(
  `SELECT count(*)::int AS n FROM recipe_publish_readiness WHERE status = 'published'`
);

console.log(
  JSON.stringify(
    {
      status: status.rows,
      noindex: noindex.rows[0],
      draft_sample: drafts.rows,
      published_in_view: publishedSample.rows[0].n,
    },
    null,
    2
  )
);
await c.end();
