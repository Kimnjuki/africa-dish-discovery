import pg from "pg"; import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } }); await c.connect(); await c.query("set default_transaction_read_only = on");
const s = ["kittelly-liberia", "torbojee-liberia", "benachin-fish-senegal", "owo-soup-nigeria", "chura-gerte-gambia", "egbo-nigeria", "ebiripo-nigeria", "tzatziki", "kafteji-alexandrian-style", "conkies-ghana", "matapa-guinea-bissau", "kanya-chad"];
for (const r of (await c.query("select slug,name,country,status,noindex,category,summary,brief_description,ingredients,steps from recipes where slug = any($1) or slug ilike '%torb%' or slug ilike '%kitt%' order by slug", [s])).rows)
  console.log(`\n### ${r.slug} | ${r.name} | ${r.country} | ${r.status} noindex=${r.noindex}\n${r.summary}\n${r.brief_description || ""}\nI: ${r.ingredients.map((i) => i.display || i.name || i).join("; ")}\nS: ${r.steps.map((x) => x.instruction || x).join(" ")}`);
await c.end();
