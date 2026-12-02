import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
  if (m) env[m[1]] = m[2];
}

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY);
const img =
  "https://upload.wikimedia.org/wikipedia/commons/c/cd/A_plate_of_homemade_%C3%A0b%C3%A0ch%C3%A0.jpg";

const { data, error } = await supabase
  .from("recipes")
  .update({ image_url: img })
  .eq("slug", "abacha-nigeria")
  .select("slug,name,image_url");

console.log(JSON.stringify({ data, error }, null, 2));
