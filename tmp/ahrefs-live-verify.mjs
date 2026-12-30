const headers = { "user-agent": "LadhaQuestAhrefsVerify/1.0" };

async function probe(url, { follow = false } = {}) {
  const res = await fetch(url, { redirect: follow ? "follow" : "manual", headers });
  const loc = res.headers.get("location");
  return { url, status: res.status, loc, final: follow ? res.url : url };
}

async function html(url) {
  const res = await fetch(url, { headers });
  return { status: res.status, text: await res.text(), final: res.url };
}

const checks = [];
function add(name, ok, detail) {
  checks.push({ name, ok, detail });
}

const molokhia = await html("https://www.ladhaquest.com/recipe/molokhia-bouillabaisse");
add("molokhia 200", molokhia.status === 200 && /Molokhia Bouillabaisse/.test(molokhia.text), molokhia.status);

const sitemap = await html("https://www.ladhaquest.com/sitemap-recipes.xml");
add("sitemap lists molokhia", sitemap.text.includes("https://www.ladhaquest.com/recipe/molokhia-bouillabaisse</loc>"), sitemap.status);

const mina = await probe("https://www.ladhaquest.com/recipe/cardamom-candied-pistachios-egypt-mina");
add("egypt-mina 301 egypt", mina.status === 301 && /\/country\/egypt/.test(mina.loc || ""), mina);

const fruta = await probe("https://www.ladhaquest.com/recipe/fruta-p%C3%A3o-assada-sao-tome-and-principe");
add("fruta organic 301 STP", fruta.status === 301 && /sao-tome-and-principe/.test(fruta.loc || ""), fruta);

const alias = await probe("https://www.ladhaquest.com/recipe/suya-nigeria");
add("suya-nigeria 301 suya", alias.status === 301 && /\/recipe\/suya$/.test((alias.loc || "").replace(/\/$/, "")), alias);

const egypt = await html("https://www.ladhaquest.com/country/egypt");
add("egypt hub no mina", egypt.status === 200 && !egypt.text.includes("egypt-mina"), egypt.status);
add("egypt hub links molokhia", egypt.text.includes("/recipe/molokhia-bouillabaisse"), "molokhia link");
add("egypt hub links koshari", egypt.text.includes("/recipe/koshari"), "koshari link");

const kenya = await html("https://www.ladhaquest.com/country/kenya");
add("kenya no recipe-index?country", !kenya.text.includes("recipe-index?country="), kenya.status);
add("kenya no ugali-kenya alias", !kenya.text.includes("/recipe/ugali-kenya") && !kenya.text.includes("/recipe/ugali-ke"), "aliases");

const atlas = await html("https://www.ladhaquest.com/atlas");
add("atlas no alias ugali-kenya", !atlas.text.includes("/recipe/ugali-kenya"), atlas.status);

const home = await html("https://www.ladhaquest.com/");
add("home jsonld suya", home.text.includes("/recipe/suya") && !home.text.includes("suya-nigeria"), home.status);
add("home links guides", home.text.includes('href="/guides"'), "guides");
add("home links collections", home.text.includes('href="/collections"'), "collections");

const about = await html("https://www.ladhaquest.com/about");
add("about email_off", about.text.includes("<!--email_off-->") && !about.text.includes("email-protection"), about.status);

const guides = await html("https://www.ladhaquest.com/guides");
add("guides unique title", /African Cooking Guides/.test(guides.text), guides.status);

const guide = await html("https://www.ladhaquest.com/guides/nyama-choma-vs-suya");
add("guide inlinked", guide.status === 200 && guide.text.includes("/recipe/suya"), guide.status);

const collections = await html("https://www.ladhaquest.com/collections/ramadan-iftar");
add("ramadan collection", collections.status === 200 && collections.text.includes("/recipe/koshari"), collections.status);

const millet = await html("https://www.ladhaquest.com/collections/cook-with-millet-fonio-sorghum");
add("millet collection recipe links", millet.status === 200 && millet.text.includes("/recipe/"), millet.status);

const ishink = await html("https://www.ladhaquest.com/recipe/ishink-niger");
add("ishink 200", ishink.status === 200 && /Ishink/.test(ishink.text), ishink.status);

const robots = await html("https://www.ladhaquest.com/robots.txt");
add("robots Deepseek Disallow", /User-agent:\s*DeepseekBot[\s\S]*?Disallow:\s*\//.test(robots.text), "deepseek");
add("robots xAI Disallow", /User-agent:\s*xAI-Bot[\s\S]*?Disallow:\s*\//.test(robots.text), "xai");

const recipeIndex = await html("https://www.ladhaquest.com/recipe-index");
add("recipe-index 200", recipeIndex.status === 200, recipeIndex.status);

const fuel = await html("https://www.ladhaquest.com/fuel-saving-cooking");
add("fuel-saving 200", fuel.status === 200, fuel.status);

const tz = await html("https://www.ladhaquest.com/tanzanian-recipes");
add("tanzanian-recipes 200", tz.status === 200, tz.status);
const zm = await html("https://www.ladhaquest.com/zambian-recipes");
add("zambian-recipes 200", zm.status === 200, zm.status);

const unpublished = await probe("https://www.ladhaquest.com/recipe/fufu-nigeria");
add("unpublished fufu-nigeria 301 nigeria", unpublished.status === 301 && /\/country\/nigeria/.test(unpublished.loc || ""), unpublished);

const palm = await probe("https://www.ladhaquest.com/recipe/palm-wine-gabon");
add("palm-wine-gabon 301 gabon", palm.status === 301 && /\/country\/gabon/.test(palm.loc || ""), palm);

const httpApex = await probe("http://ladhaquest.com/");
const httpsApex = await probe("https://ladhaquest.com/");
add("http apex hop", true, httpApex);
add("https apex hop", true, httpsApex);

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ failed: failed.length, checks }, null, 2));
if (failed.length) process.exit(1);
