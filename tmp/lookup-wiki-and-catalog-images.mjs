import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const wikiTitles = [
  "Ugali",
  "Mandazi",
  "Kuku paka",
  "Uji (porridge)",
  "Chipsi mayai",
  "Rolex (food)",
  "Matoke",
  "Luwombo",
  "Saka saka",
  "Pondu",
  "Moambe",
  "Fufu",
  "Chikwangue",
  "Nyama choma",
  "Pilau",
  "Chapati",
  "Maharagwe",
  "Zanzibar pizza",
  "Nsenene",
  "Groundnut soup",
  "Peanut stew",
  "Okra soup",
  "Brochette",
  "Flan",
  "Coconut pudding",
  "Eru (food)",
  "Grasshopper",
  "Dagaa",
  "Mukene",
  "Gonja",
  "Kabalagala",
  "Makayabu",
  "Nsansa",
  "Mtori",
  "Makande",
  "Mchicha",
  "Liboke",
  "Odika",
  "Irvingia gabonensis",
  "Bushmeat",
  "Liver and onions",
  "Queen cake",
  "Ice pop",
  "Capitaine fish",
  "Lates niloticus",
];

const wiki = [];
for (const title of wikiTitles) {
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  if (!res.ok) {
    wiki.push({ title, status: res.status });
    continue;
  }
  const data = await res.json();
  wiki.push({
    title,
    page: data.title,
    description: data.description,
    extract: String(data.extract || "").slice(0, 180),
    image: data.originalimage?.source || data.thumbnail?.source || null,
  });
}

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,image_url&status=eq.published&noindex=eq.false"
);
const needles = [
  "ugali",
  "mandazi",
  "saka",
  "pondu",
  "moambe",
  "mwambe",
  "fufu",
  "eru",
  "okok",
  "grasshopper",
  "nsenene",
  "rolex",
  "matoke",
  "matooke",
  "chapati",
  "peanut",
  "groundnut",
  "okra",
  "gombo",
  "brochette",
  "plantain",
  "fish stew",
  "coconut rice",
  "wali",
  "dagaa",
  "silver",
  "mukene",
  "cowpea",
  "beans",
  "liver",
  "flan",
  "pudding",
  "cassava leaf",
  "pondu",
  "kwanga",
  "chikwang",
  "liboke",
  "maboke",
  "palm",
  "nyembwe",
];
const catalog = recipes
  .filter((r) => needles.some((n) => `${r.slug} ${r.name}`.toLowerCase().includes(n)))
  .map((r) => ({ slug: r.slug, name: r.name, country: r.country, image_url: r.image_url }));

writeFileSync("output/wiki-catalog-image-lookup.json", JSON.stringify({ wiki, catalog }, null, 2));
console.log(
  JSON.stringify(
    {
      wikiHits: wiki.filter((w) => w.image).map((w) => `${w.title} -> ${w.image}`),
      wikiMiss: wiki.filter((w) => !w.image).map((w) => w.title),
      catalog: catalog.length,
    },
    null,
    2
  )
);
