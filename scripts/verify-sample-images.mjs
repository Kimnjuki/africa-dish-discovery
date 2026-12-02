import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["abacha-nigeria", "afang-soup-nigeria", "bobotie", "suya", "agatogo-rwanda", "bokke-togo"];

for (const slug of slugs) {
  const r = await fetch(`${url}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}&select=slug,name,image_url`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const rows = await r.json();
  const row = rows[0];
  if (!row) {
    console.log(JSON.stringify({ slug, error: "NOT_FOUND" }));
    continue;
  }
  const img = row.image_url || "";
  let status = "n/a";
  try {
    const h = await fetch(img, { method: "HEAD", redirect: "follow" });
    status = h.status;
  } catch (e) {
    status = e.message;
  }
  console.log(JSON.stringify({ slug, name: row.name, status, img: img.slice(0, 120) }));
}
