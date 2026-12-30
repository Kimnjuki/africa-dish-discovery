import { readFileSync, writeFileSync } from "node:fs";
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

function sha(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

const candidates = [
  ["chigumu", "tmp/repair-candidates/African_Cake_Malawi.jpg"],
  ["mutsine", "tmp/repair-candidates/Cooked_vegetables_zim.jpg"],
  ["moroho", "tmp/repair-candidates/Cooked_veg_zim.jpg"],
  ["moroho-alt", "tmp/repair-candidates/Rape_cooking.jpg"],
  ["papa-moroho", "tmp/repair-candidates/Bogobe_le_thelele.jpg"],
  ["motoho", "tmp/repair-candidates/Motoho.jpg"],
  ["mielie", "tmp/repair-candidates/Mealie_bread01.jpg"],
  ["bohobe", "tmp/repair-candidates/Mealie_bread02.jpg"],
  ["isijingi", "tmp/repair-candidates/Nhopi.jpg"],
  ["cassava-sl", "tmp/repair-candidates/Saka_saka.jpg"],
  ["saka-drc", "tmp/repair-candidates/Saka_saka_cooked.jpg"],
  ["nkhwani", "tmp/repair-candidates/Nkhwani.jpg"],
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const related = await c.query(
  `SELECT slug, name, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug IN (
         'nhopi-zimbabwe','umxhanxa-zimbabwe','saka-saka-congo','saka-saka-madagascar',
         'pondu-saka-saka-drc-congo','isidudu-south-africa','umfino-south-africa',
         'nsima-ndiwo-malawi','pap-south-africa','nkhwani-ya-nsomba-malawi',
         'saka-madesu-republic-of-the-congo','plasas-sierra-leone-cassava-leaf',
         'wild-spinach-and-peanut-botswana','motoho-lesotho','papa-le-moroho-lesotho'
       )
       OR image_url ILIKE '%African_Cake%'
       OR image_url ILIKE '%Mealie%bread%'
       OR image_url ILIKE '%Motoho%'
       OR image_url ILIKE '%Nhopi%'
       OR image_url ILIKE '%Saka%'
       OR image_url ILIKE '%Bogobe%'
       OR image_url ILIKE '%Cooked%vegetable%'
       OR image_url ILIKE '%rape%cooking%'
     )`
);
await c.end();

const remote = [];
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url, { headers: { "User-Agent": "LadhaQuestImageRelevance/1.0" } });
    if (!res.ok) {
      remote.push({ slug: row.slug, url: row.image_url, http: res.status });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    remote.push({ slug: row.slug, url: row.image_url, http: res.status, bytes: buf.length, sha: sha(buf) });
  } catch (e) {
    remote.push({ slug: row.slug, url: row.image_url, error: String(e) });
  }
}

const local = candidates.map(([id, file]) => {
  const buf = readFileSync(file);
  return { id, file, bytes: buf.length, sha: sha(buf), jpeg: buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff };
});

const collisions = [];
for (const cand of local) {
  for (const rem of remote) {
    if (rem.sha && rem.sha === cand.sha) collisions.push({ candidate: cand.id, file: cand.file, slug: rem.slug });
  }
}

const out = { local, remote, collisions };
writeFileSync("output/batch6-hash-check.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({ collisions, remote: remote.map((r) => ({ slug: r.slug, bytes: r.bytes, sha: r.sha?.slice(0, 12), http: r.http })), local }, null, 2));
