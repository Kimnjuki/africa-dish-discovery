import { readFileSync } from "node:fs";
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

const slugs = [
  "molokhia-bouillabaisse",
  "molokhia-bouillabaisse-egypt-mina",
  "baharat-egypt-mina",
  "alexandria-fish-fry-egypt-mina",
  "alexandria-steak-sandwiches-egypt-mina",
  "baharat-chicken-in-grape-leaves-with-tangerine-labne-egypt-mina",
  "baklava-napoleon-egypt-mina",
  "black-harissa-lamb-chops-with-fava-beans-peas-mint-and-dried-lime-yogurt-egypt-mina",
  "blistered-cherry-tomatoes-egypt-mina",
  "cardamom-candied-pistachios-egypt-mina",
  "fruta-pão-assada-sao-tome-and-principe",
  "fruta-pao-assada-sao-tome-and-principe",
  "ishink-niger",
  "banana-sao-tome-and-principe",
  "classic-chicken-molokhia",
  "molokhia-egyptian-green-soup",
];

const { rows } = await client.query(
  `select slug, name, status, noindex, country,
          length(coalesce(summary,'')) as summary_len,
          image_url is not null as has_image
   from recipes where slug = any($1::text[]) order by slug`,
  [slugs]
);
console.log(JSON.stringify(rows, null, 2));

const { rows: egyptMina } = await client.query(
  `select status, coalesce(noindex,false) as noindex, count(*)::int as n
   from recipes where slug like '%-egypt-mina'
   group by 1,2 order by 1,2`
);
console.log("egypt-mina status", egyptMina);

const { rows: unpublishedHub } = await client.query(
  `select country, count(*)::int as n
   from recipes
   where slug is not null
     and (is_african is true or continent='Africa')
     and (status <> 'published' or coalesce(noindex,false)=true)
   group by 1 order by n desc limit 15`
);
console.log("unpublished african by country", unpublishedHub);

const { rows: counts } = await client.query(
  `select
     count(*) filter (where status='published' and coalesce(noindex,false)=false and (is_african is true or continent='Africa'))::int as published_african,
     count(*) filter (where status='published' and coalesce(noindex,false)=false)::int as published_all
   from recipes`
);
console.log(counts[0]);

await client.end();
