import { readFileSync, existsSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(`
  select slug, name, status, noindex, country
  from recipes
  where slug ilike any($1) or name ilike any($2)
  order by slug
`, [
  ["%harira%", "%puff-puff%", "%fufu-and-egusi%", "%urojo%", "%pweza%", "%fritter-de-n%", "%kokonte%", "%kokont%", "%platano%", "%tahina%", "%taameya%", "%ahi-crudo%", "%mandazi%", "%morsik%", "%mursik%", "%ugali%"],
  ["%harira%", "%puff puff%", "%egusi%", "%urojo%", "%pweza%", "%nere%", "%kokonte%", "%platano%", "%tahina%", "%mandazi%", "%mursik%", "%ugali%"],
]);
await client.end();
for (const r of rows) {
  if (r.status !== "published" && !["draft"].includes(r.status)) continue;
  console.log(`${r.status}\tnoindex=${r.noindex}\t${r.country}\t${r.slug}\tshell=${existsSync(`public/recipe/${r.slug}/index.html`)}\t${r.name}`);
}
