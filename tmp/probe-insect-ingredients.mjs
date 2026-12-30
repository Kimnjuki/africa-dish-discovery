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
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const like = await c.query(`
  SELECT id, name FROM ingredients
  WHERE name ILIKE '%nsenene%' OR name ILIKE '%grasshopper%' OR name ILIKE '%cricket%'
     OR name ILIKE '%locust%' OR name ILIKE '%termite%' OR name ILIKE '%insect%'
     OR name ILIKE '%caterpillar%' OR name ILIKE '%mopane%'
  ORDER BY name LIMIT 50
`);
const names = ["nsenene", "grasshopper", "grasshoppers", "cricket", "locust", "mopane worms", "caterpillar"];
const resolved = [];
for (const name of names) {
  const r = await c.query(`SELECT public.resolve_ingredient($1, $2)::text AS resolved`, [name, "UG"]);
  resolved.push({ name, resolved: r.rows[0]?.resolved });
}
const ngai = await c.query(`SELECT public.resolve_ingredient($1, $2)::text AS resolved`, ["Ngai Ngai leaves", "CG"]);
console.log(JSON.stringify({ like: like.rows, resolved, ngai: ngai.rows[0] }, null, 2));
await c.end();
