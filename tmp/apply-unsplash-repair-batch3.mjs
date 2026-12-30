import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = "recipe-uploads";

const repairs = [
  ["nkwobi-nigeria", "tmp/repair-candidates/Nkwobi_01.jpg", "File:Nkwobi 01.jpg"],
  ["ugali-na-samaki", "tmp/repair-candidates/Ugali_Samaki.jpg", "File:Ugali & Samaki.jpg"],
  ["cabidela-de-galinha-angola", "tmp/repair-candidates/Cabidela.jpg", "File:Cabidela de galinha.JPG"],
  ["tihlo-eritrea", "tmp/repair-candidates/Tihlo.jpg", "File:Eating Traditional Tihlo, Ethiopia.jpg"],
  ["muboora-zimbabwe", "tmp/repair-candidates/Beans_muboora.jpg", "File:Beans and muboora.jpg"],
  ["mupunga-unedovi-zimbabwe", "tmp/repair-candidates/Rice_peanut_soup.jpg", "File:Rice with Peanut Butter Soup.jpg"],
  ["feijão-com-oleo-de-palma-angola", "tmp/repair-candidates/Feijao_oleo_palma.jpg", "File:Feijão com óleo de palma.jpg"],
  ["arroz-com-feijão-de-oleo-de-palma-angola", "tmp/repair-candidates/Rice_stew_beans.jpg", "File:Rice and stew and beans.jpg"],
  ["assidat-zgougou", "tmp/repair-candidates/Assidat_Zgougou_plain.jpg", "File:Assidat Zgougou.jpg"],
  ["mazondo-zimbabwe", "tmp/repair-candidates/Mutton_Paya.jpg", "File:Mutton Paya from Goat Trotters.jpg"],
  ["frango-a-cafreal-mozambique", "tmp/repair-candidates/Chicken_Cafreal_Goa.jpg", "File:Chicken Cafreal-panji-goa-003.jpg"],
  ["khobwe-malawi", "tmp/repair-candidates/Cowpea_porridge.jpg", "File:Nigeria Porridge Cowpea(Beans).jpg"],
  ["mhandire-zimbabwe", "tmp/repair-candidates/Roasted_peanuts_shelled.jpg", "File:Roasted peanuts.jpg"],
  ["mofo-anana-madagascar", "tmp/repair-candidates/Palak_pakora.jpg", "File:Palak Pakora.JPG"],
  ["lengangale-botswana", "tmp/repair-candidates/Watermelon_muraba.jpg", "File:Watermelon muraba in jar.jpg"],
  ["matapa-guinea-bissau", "tmp/repair-candidates/Matapa_close.jpg", "File:Matapa.jpg"],
  ["salad-palmis-seychelles", "tmp/repair-candidates/Palm_heart_mustard.jpg", "File:Palm heart mustatd salad - Ensalada de palmitos (4806564450).jpg"],
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function safeSlug(slug) {
  return String(slug || "recipe")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const report = [];
for (const [slug, file, source] of repairs) {
  const buf = readFileSync(resolve(file));
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${file} failed jpeg check ${buf.length}`);
  const current = await c.query(
    `SELECT slug, image_url FROM recipes WHERE slug = $1 AND status = 'published' AND COALESCE(noindex, false) = false`,
    [slug]
  );
  if (!current.rows[0]) throw new Error(`missing published recipe ${slug}`);
  if (!String(current.rows[0].image_url || "").includes("images.unsplash.com")) {
    throw new Error(`${slug} is no longer an unsplash hero: ${current.rows[0].image_url}`);
  }
  const clash = await c.query(
    `SELECT slug FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND slug <> $1
       AND (
         image_url ILIKE $2
         OR image_url ILIKE $3
       )`,
    [slug, `%${source.replace(/^File:/, "").replace(/ /g, "_")}%`, `%${source.replace(/^File:/, "")}%`]
  );
  if (clash.rows.length) throw new Error(`${source} already used by ${clash.rows.map((r) => r.slug).join(",")}`);
  const path = `recipe-images/relevance/${safeSlug(slug)}.jpg`;
  const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "image/jpeg",
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!put.ok) throw new Error(`upload ${slug} -> ${put.status} ${(await put.text()).slice(0, 180)}`);
  const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
  const reused = await c.query(
    `SELECT slug FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND slug <> $1 AND image_url = $2`,
    [slug, url]
  );
  if (reused.rows.length) throw new Error(`${url} already assigned to ${reused.rows.map((r) => r.slug).join(",")}`);
  await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
  const head = await fetch(url, { method: "HEAD" });
  if (head.status !== 200) throw new Error(`HEAD ${slug} -> ${head.status}`);
  const verify = await c.query(`SELECT image_url FROM recipes WHERE slug = $1`, [slug]);
  report.push({
    slug,
    source,
    url,
    http: head.status,
    type: head.headers.get("content-type"),
    bytes: buf.length,
    db: verify.rows[0]?.image_url,
  });
}
await c.end();
writeFileSync("output/unsplash-repair-batch3-apply.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
