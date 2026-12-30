import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function get(path) {
  const res = await fetch(`${api}/rest/v1/${path}`, { headers });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} ${res.status} ${text}`);
  return JSON.parse(text);
}

const sample = await get(
  "recipes?select=*&slug=eq.tahina&limit=1"
);
console.log("tahina keys", Object.keys(sample[0] || {}));
console.log(
  "tahina subset",
  JSON.stringify(
    {
      slug: sample[0]?.slug,
      status: sample[0]?.status,
      country_id: sample[0]?.country_id,
      geo_scope: sample[0]?.geo_scope,
      image_url: sample[0]?.image_url,
      prep_time_minutes: sample[0]?.prep_time_minutes,
      cook_time_minutes: sample[0]?.cook_time_minutes,
      servings: sample[0]?.servings,
      summary: sample[0]?.summary,
      ingredients: sample[0]?.ingredients,
      steps: sample[0]?.steps,
      content_rights_status: sample[0]?.content_rights_status,
      is_african: sample[0]?.is_african,
      continent: sample[0]?.continent,
    },
    null,
    2
  )
);

const zaatar = await get(
  "recipes?select=slug,status,noindex,content_rights_status&slug=in.(zaatar-cured-salmon,hummus-egypt,hummus,labne,labneh,black-tahina)"
);
console.log("zaatar/hummus", zaatar);

const remainingSlugs = [
  "banana-sao-tome-and-principe",
  "bitoke-democratic-republic-of-the-congo",
  "black-tahina",
  "fufu-nigeria",
  "palm-wine-cameroon",
  "tahina",
  "ugali-kenya",
  "date-chutney-egypt-mina",
  "hummus-egypt-mina",
  "ahi-crudo-on-taameya",
];
const rem = await get(
  `recipes?select=slug,country_id,geo_scope,image_url,prep_time_minutes,cook_time_minutes,servings,summary,is_african,continent,ingredients,steps&slug=in.(${remainingSlugs.join(",")})`
);
for (const r of rem) {
  console.log(
    r.slug,
    "country_id",
    r.country_id,
    "geo",
    r.geo_scope,
    "img",
    Boolean(r.image_url),
    "times",
    r.prep_time_minutes,
    r.cook_time_minutes,
    "serv",
    r.servings,
    "sum",
    Boolean(r.summary),
    "ing",
    Array.isArray(r.ingredients) ? r.ingredients.length : r.ingredients,
    "steps",
    Array.isArray(r.steps) ? r.steps.length : r.steps
  );
}

const ingSample = await get("ingredients?select=id,name,slug&limit=3");
console.log("ingredient sample", ingSample);
