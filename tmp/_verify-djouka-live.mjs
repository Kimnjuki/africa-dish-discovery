import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const html = await (await fetch("https://www.ladhaquest.com/recipe/djouka-mali")).text();
const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
const tw = html.match(/name="twitter:image" content="([^"]+)"/)?.[1];
console.log("og:image", og);
console.log("twitter:image", tw);
console.log("has sahel path", /sahel\/djouka-mali/.test(html));
console.log("has fixed path", /fixed\/djouka-mali/.test(html));

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const u = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const k = env.SUPABASE_SECRET_KEY;
const rows = await (
  await fetch(`${u}/rest/v1/recipes?select=slug,image_url&slug=eq.djouka-mali`, {
    headers: { apikey: k, Authorization: `Bearer ${k}` },
  })
).json();
console.log("db", rows);

const imgUrl = rows?.[0]?.image_url;
if (imgUrl) {
  const head = await fetch(imgUrl, { method: "HEAD" });
  console.log("image status", head.status, "len", head.headers.get("content-length"));
}
