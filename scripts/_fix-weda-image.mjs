/**
 * Retry jus-de-weda image with alternate Saba senegalensis Commons files.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const key = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").replace(
  /^["']|["']$/g,
  ""
);
const UA = "LadhaQuestWedaImage/1.0 (www.ladhaquest.com)";
const alts = [
  "File:Saba senegalensis - ripe fruit pulp halves.jpg",
  "File:Saba senegalensis - ripe fruit pulp whole.jpg",
  "File:Saba senegalensis - fruit pulp.jpg",
  "File:Saba senegalensis - fruit pulp sections.jpg",
  "File:Saba senegalensis - fruit, madd.jpg",
  "File:MadFruitSenegal.jpg",
  "File:Saba senegalensis - fruits.jpg",
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolveFile(title) {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|mime&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are")) return null;
  const data = JSON.parse(text);
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || page.missing != null || !page.imageinfo?.[0]) return null;
  const ii = page.imageinfo[0];
  return { title: page.title, url: ii.url, mime: ii.mime, meta: ii.extmetadata || {} };
}

let candidate = null;
for (const t of alts) {
  console.log("try", t);
  candidate = await resolveFile(t);
  await sleep(1200);
  if (candidate) {
    console.log("resolved", candidate.title);
    break;
  }
}
if (!candidate) {
  console.error("No Commons file resolved");
  process.exit(1);
}

const img = await fetch(candidate.url, { headers: { "User-Agent": UA } });
const buf = Buffer.from(await img.arrayBuffer());
const mime = (img.headers.get("content-type") || "image/jpeg").split(";")[0];
const ext = mime.includes("png") ? "png" : "jpg";
const path = `recipe-images/sahel-gap/jus-de-weda-burkina-faso.${ext}`;
const put = await fetch(`${url}/storage/v1/object/recipe-uploads/${path}`, {
  method: "POST",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": mime,
    "x-upsert": "true",
  },
  body: buf,
});
if (!put.ok) throw new Error(await put.text());
const publicUrl = `${url}/storage/v1/object/public/recipe-uploads/${path}`;

const live = await (
  await fetch(
    `${url}/rest/v1/recipes?select=id,slug&slug=eq.jus-de-weda-burkina-faso`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  )
).json();
const id = live[0].id;
await fetch(`${url}/rest/v1/recipes?id=eq.${id}`, {
  method: "PATCH",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  },
  body: JSON.stringify({ image_url: publicUrl }),
});
console.log("OK", publicUrl);
