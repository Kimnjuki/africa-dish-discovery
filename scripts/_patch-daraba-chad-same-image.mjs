/**
 * Point daraba-chad at the same authentic sauce-gombo image as daraba-car.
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
const publicUrl =
  `${url}/storage/v1/object/public/recipe-uploads/recipe-images/central-africa/daraba-car.jpg`;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

const before = await (
  await fetch(`${url}/rest/v1/recipes?select=id,slug,image_url&slug=eq.daraba-chad`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  })
).json();
console.log("before", before);
if (!before[0]) process.exit(1);

const after = await (
  await fetch(`${url}/rest/v1/recipes?id=eq.${before[0].id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: publicUrl }),
  })
).json();
console.log("after", after);
