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
const res = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,image_url&slug=eq.daraba-car`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
console.log(await res.json());
const img = (
  await fetch(
    `${url}/storage/v1/object/public/recipe-uploads/recipe-images/central-africa/daraba-car.jpg`,
    { method: "HEAD" }
  )
).headers.get("content-length");
console.log("storage bytes", img);
