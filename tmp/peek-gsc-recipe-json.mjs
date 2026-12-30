import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const slugs = ["dumboy-liberia","okpeye-nigeria","moul-south-sudan","kontonmire-cocoyam-fufu-ghana","fruta-pão-assada-sao-tome-and-principe","swazi-emasi-etinkhobe","chapati-with-kidney-bean-stew"];
const res = await fetch(
  `${api}/rest/v1/recipes?select=slug,name,ingredients,steps,summary,prep_time_minutes,cook_time_minutes,servings,image_url,is_african,country&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
console.log(JSON.stringify(await res.json(), null, 2));
