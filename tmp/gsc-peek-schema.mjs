const urls = [
  "https://www.ladhaquest.com/recipe/injera",
  "https://www.ladhaquest.com/recipe/domoda-gambia",
  "https://www.ladhaquest.com/recipe/mataba-comoros",
  "https://www.ladhaquest.com/recipe/umm-ali-sudani-sudan",
  "https://www.ladhaquest.com/recipe/kari-zourit-seychelles",
  "https://www.ladhaquest.com/recipe/wal-wal-south-sudan",
  "https://www.ladhaquest.com/recipe/luderitz-oysters-namibia",
  "https://www.ladhaquest.com/recipe/banku-ghana",
  "https://www.ladhaquest.com/recipe/delelele-botswana",
];
const ua = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
for (const url of urls) {
  const res = await fetch(url, { headers: { "User-Agent": ua }, redirect: "follow" });
  const html = await res.text();
  const m = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*id=["']recipe-schema-[^"']+["'][^>]*>([\s\S]*?)<\/script>/i)
    || html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?"@type"\s*:\s*"Recipe"[\s\S]*?)<\/script>/i);
  let recipe = null;
  if (m) {
    try { recipe = JSON.parse(m[1]); } catch { recipe = { parseError: true }; }
  }
  const images = recipe?.image ? (Array.isArray(recipe.image) ? recipe.image : [recipe.image]) : [];
  console.log(JSON.stringify({
    url,
    status: res.status,
    final: res.url,
    name: recipe?.name || null,
    images,
    hasSupabaseOrWiki: images.some((i) => /supabase\.co|wikimedia\.org/i.test(String(i))),
  }));
}
