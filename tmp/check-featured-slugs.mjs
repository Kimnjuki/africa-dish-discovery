import { existsSync, readFileSync } from "node:fs";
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
  select slug, status, noindex, country, name
  from recipes
  where slug ilike '%kokonte%'
     or slug ilike '%platano%'
     or slug ilike '%chakalaka%'
     or slug ilike '%sukuma-wiki%'
     or slug = 'shiro'
     or slug ilike 'shiro%'
     or slug ilike '%misir%'
     or slug ilike '%moi-moi%'
     or slug ilike '%moimoi%'
     or slug ilike '%fritter-de-n%'
  order by slug
`);
await client.end();
for (const r of rows) {
  console.log(
    `${r.status}\tnoindex=${r.noindex}\t${r.country}\t${r.slug}\tshell=${existsSync(`public/recipe/${r.slug}/index.html`)}\t${r.name}`
  );
}
