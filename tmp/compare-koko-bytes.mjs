import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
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

function hash(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

const local = {
  Koko_cooked: readFileSync("tmp/repair-candidates/Koko_cooked.jpg"),
  Samosas_plate2: readFileSync("tmp/repair-candidates/Samosas_plate2.jpg"),
  Samosa_plate: readFileSync("tmp/repair-candidates/Samosa_plate.jpg"),
  Ethiopian_Sambusa: readFileSync("tmp/repair-candidates/Ethiopian_Sambusa.jpg"),
  Akamu: readFileSync("tmp/repair-candidates/Akamu.jpg"),
  Akamu_akara: readFileSync("tmp/repair-candidates/Akamu_akara.jpg"),
};

const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE slug IN ('koko-millet-porridge-ghana','sambos-madagascar','ogi-nigeria','koko-central-african-republic')`
);
await c.end();

const remote = [];
for (const row of r.rows) {
  const res = await fetch(row.image_url);
  const buf = Buffer.from(await res.arrayBuffer());
  remote.push({
    slug: row.slug,
    url: row.image_url,
    http: res.status,
    bytes: buf.length,
    sha256: hash(buf),
  });
}

const localHashes = Object.fromEntries(
  Object.entries(local).map(([k, buf]) => [k, { bytes: buf.length, sha256: hash(buf) }])
);

const collisions = [];
for (const [name, info] of Object.entries(localHashes)) {
  for (const rem of remote) {
    if (info.sha256 === rem.sha256) collisions.push({ local: name, remote: rem.slug });
  }
}

console.log(JSON.stringify({ localHashes, remote, collisions }, null, 2));
