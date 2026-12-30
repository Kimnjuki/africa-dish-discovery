const urls = `
https://www.ladhaquest.com/recipe/delelele-botswana
https://www.ladhaquest.com/recipe/chin-chin-nigeria
https://www.ladhaquest.com/recipe/suya-skewers-ng
https://www.ladhaquest.com/recipe/ladob-banann-seychelles
https://www.ladhaquest.com/recipe/guru-nemunyemba-zimbabwe
https://www.ladhaquest.com/recipe/pepper-soup-catfish-nigerian
https://www.ladhaquest.com/recipe/vindaye-poisson-mauritius
https://www.ladhaquest.com/recipe/ugali-kenya
https://www.ladhaquest.com/recipe/simsim-balls-uganda
https://www.ladhaquest.com/recipe/lahoh-djiboutien-djibouti
https://www.ladhaquest.com/recipe/rougaille-mauritius
https://www.ladhaquest.com/recipe/fufu-gh
https://www.ladhaquest.com/dish/bofrot-ghana
https://www.ladhaquest.com/recipe/sauce-gombo-burkina-faso
https://www.ladhaquest.com/recipe/zumita-libya
https://www.ladhaquest.com/recipe/groundnut-soup-ghana
https://www.ladhaquest.com/recipe/hamli-eritrea
https://www.ladhaquest.com/recipe/mofo-anana-madagascar
https://www.ladhaquest.com/recipe/daraba-car
https://www.ladhaquest.com/recipe/obe-ata-nigerian-red-stew
https://www.ladhaquest.com/recipe/morsik-kenya
https://www.ladhaquest.com/dish/millet-couscous-mali
https://www.ladhaquest.com/dish/matoke-uganda
https://www.ladhaquest.com/recipe/oodhingu-namibia
https://www.ladhaquest.com/dish/karantika
https://www.ladhaquest.com/dish/hssoua
https://www.ladhaquest.com/dish/saka-saka-drc
https://www.ladhaquest.com/recipe/buganu-eswatini
https://www.ladhaquest.com/dish/hawawshi-cairo-egypt
https://www.ladhaquest.com/dish/bobolo-cameroon
https://www.ladhaquest.com/recipe/ubugari-rwanda
https://www.ladhaquest.com/recipe/goat-offal-stew-zambia
https://www.ladhaquest.com/dish/mloukhia
https://www.ladhaquest.com/recipe/alexandrian-liver
https://www.ladhaquest.com/recipe/domoda-gambia
https://www.ladhaquest.com/dish/fufu-drc
https://www.ladhaquest.com/recipe/eembe-namibia
https://www.ladhaquest.com/dish/skilpadjies-south-africa
https://www.ladhaquest.com/recipe/skilpadjies-south-africa
https://www.ladhaquest.com/recipe/cachupa-cape-verdean-national
https://www.ladhaquest.com/dish/langouste-la-vanille-comoros
https://www.ladhaquest.com/recipe/banku-gh
https://www.ladhaquest.com/recipe/sabaayad-somalia
https://www.ladhaquest.com/recipe/matoke-ugandan-banana-stew
https://www.ladhaquest.com/dish/ktefa
https://www.ladhaquest.com/dish/atoupkou-c-te-d-ivoire
https://www.ladhaquest.com/recipe/dombolo-steamed-south-africa
https://www.ladhaquest.com/dish/zomi-stew-ghana
https://www.ladhaquest.com/dish/moroccan-tagine-morocco
https://www.ladhaquest.com/dish/kaak-warka
https://www.ladhaquest.com/dish/kontonmire-cocoyam-fufu-ghana
https://www.ladhaquest.com/dish/zrir
https://www.ladhaquest.com/dish/tsebhi-derho-eritrea
https://www.ladhaquest.com/recipe/tsebhi-derho-eritrea
https://www.ladhaquest.com/dish/koose-ghana
https://www.ladhaquest.com/dish/msemmen
https://www.ladhaquest.com/recipe/omaere-namibia
https://www.ladhaquest.com/dish/gboma-benin
https://www.ladhaquest.com/dish/kizaca-com-peixe-angola
https://www.ladhaquest.com/dish/muamba-de-galinha-angola
https://www.ladhaquest.com/dish/egusi-soup-cameroon
https://www.ladhaquest.com/dish/folere-cameroon
https://www.ladhaquest.com/dish/laxoox-djibouti
https://www.ladhaquest.com/dish/asida-libya
https://www.ladhaquest.com/dish/seffa
https://www.ladhaquest.com/dish/mechoui-mauritania
https://www.ladhaquest.com/recipe/soja-rwanda
https://www.ladhaquest.com/recipe/mchuzi-wa-samaki-fish-kenya-tanzania
https://www.ladhaquest.com/recipe/ladu-comoros
https://www.ladhaquest.com/dish/briouat-morocco
https://www.ladhaquest.com/recipe/ablo-togo
https://www.ladhaquest.com/recipe/matemba-malawi
https://www.ladhaquest.com/dish/mukeke-burundi
https://www.ladhaquest.com/dish/fakoye-mali
https://www.ladhaquest.com/dish/maraq-fahfah-somalia-coast
https://www.ladhaquest.com/recipe/prego-no-pão-mozambique
https://www.ladhaquest.com/recipe/hoenderpastei-south-africa
https://www.ladhaquest.com/recipe/chibwabwa-zambia
https://www.ladhaquest.com/recipe/ingoho-luhya-chicken-kenya
https://www.ladhaquest.com/dish/ful-medames-eritrea
https://www.ladhaquest.com/recipe/ful-medames-eritrea
https://www.ladhaquest.com/recipe/kajaik-south-sudan
https://www.ladhaquest.com/dish/kisra-with-mullah-okra-stew-sudan
https://www.ladhaquest.com/recipe/kisra-mullah-okra-sudan
https://www.ladhaquest.com/dish/halwa-b-law
https://www.ladhaquest.com/recipe/halwa-b-law
https://www.ladhaquest.com/recipe/koose-gh
https://www.ladhaquest.com/recipe/jarret-de-boeuf-chad
https://www.ladhaquest.com/recipe/sidvudvu-eswatini
https://www.ladhaquest.com/recipe/grilled-fish-djibouti
https://www.ladhaquest.com/dish/kwanga-dr-congo
https://www.ladhaquest.com/recipe/fish-curry-east-africa
https://www.ladhaquest.com/recipe/mutsine-zimbabwe
https://www.ladhaquest.com/recipe/dholl-puri-cari-gros-pois-mauritius
https://www.ladhaquest.com/recipe/bamboo-sauce-uganda
https://www.ladhaquest.com/dish/mukimo-kenya-kikuyu
https://www.ladhaquest.com/recipe/batbout
https://www.ladhaquest.com/dish/bouillie-chad
https://www.ladhaquest.com/dish/akpan-benin
https://www.ladhaquest.com/dish/koklo-meme-togo
https://www.ladhaquest.com/recipe/injera-pizza-ethiopian
https://www.ladhaquest.com/dish/capitaine-brais-mali
https://www.ladhaquest.com/recipe/cassava-leaf-stew-central-africa
https://www.ladhaquest.com/recipe/nshima-zambia
https://www.ladhaquest.com/dish/trid
https://www.ladhaquest.com/dish/kpem-cameroon
https://www.ladhaquest.com/recipe/pilaou-comorien
https://www.ladhaquest.com/recipe/groundnut-soup-uganda
https://www.ladhaquest.com/recipe/ondjuhwa-namibia
https://www.ladhaquest.com/dish/sambusa-somali-samosa-so
https://www.ladhaquest.com/recipe/sambusa-so
https://www.ladhaquest.com/recipe/mafe-senegalais-lamb-peanut
https://www.ladhaquest.com/recipe/mandasi-malawi
https://www.ladhaquest.com/recipe/botswana-seswaa
https://www.ladhaquest.com/recipe/muriwo-une-dovi-zimbabwe
`
  .trim()
  .split(/\s+/);

function recipesFromHtml(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const nodes = Array.isArray(data) ? data : data["@graph"] || [data];
      for (const node of nodes) {
        const t = node?.["@type"];
        if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) out.push(node);
      }
    } catch {
      /* ignore */
    }
  }
  return out;
}

const imageCache = new Map();
async function imageStatus(url) {
  if (!url) return { status: 0 };
  if (imageCache.has(url)) return imageCache.get(url);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    });
    const info = {
      status: res.status,
      type: res.headers.get("content-type") || "",
      final: res.url,
    };
    imageCache.set(url, info);
    return info;
  } catch (err) {
    const info = { status: 0, error: String(err?.message || err) };
    imageCache.set(url, info);
    return info;
  }
}

const summary = { ok: 0, redirect: 0, missing: 0, notFound: 0, badImage: 0 };
for (const url of urls) {
  const res = await fetch(url, { redirect: "manual" });
  const loc = res.headers.get("location") || "";
  let html = "";
  let finalUrl = url;
  let status = res.status;
  if (status >= 300 && status < 400 && loc) {
    summary.redirect++;
    finalUrl = loc;
    const followed = await fetch(loc, { redirect: "follow" });
    status = followed.status;
    html = await followed.text();
  } else {
    html = await res.text();
  }
  const recipe = recipesFromHtml(html)[0];
  const images = recipe
    ? Array.isArray(recipe.image)
      ? recipe.image
      : recipe.image
        ? [recipe.image]
        : []
    : [];
  const first = images[0] || "";
  const img = first ? await imageStatus(first) : { status: 0 };
  const imageOk = img.status === 200 && /^image\//i.test(img.type || "");
  if (res.status === 404 || status === 404) summary.notFound++;
  else if (!recipe) summary.missing++;
  else if (!images.length) summary.missing++;
  else if (!imageOk) summary.badImage++;
  else summary.ok++;

  if (!recipe || !images.length || !imageOk || res.status !== 200) {
    console.log(
      JSON.stringify({
        url,
        status: res.status,
        loc,
        finalStatus: status,
        recipe: Boolean(recipe),
        image: first,
        imageStatus: img.status,
        imageType: img.type || "",
      })
    );
  }
}
console.log(JSON.stringify({ total: urls.length, ...summary, uniqueImagesChecked: imageCache.size }));
