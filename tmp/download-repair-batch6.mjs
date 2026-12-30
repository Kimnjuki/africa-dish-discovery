import { mkdirSync, writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

async function commonsInfo(title) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size|extmetadata");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  return {
    title: page?.title || title,
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 220),
    url: info?.thumburl || info?.url,
  };
}

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Muboora.jpg", "File:Muboora.jpg"],
  ["Beans_muboora.jpg", "File:Beans and muboora.jpg"],
  ["Pumpkin_Leaves_Muboora.jpg", "File:Pumpkin Leaves or Muboora.jpg"],
  ["Feijao_oleo_palma.jpg", "File:Feijão com óleo de palma.jpg"],
  ["Banga_Soup.jpg", "File:Banga Soup.jpg"],
  ["Banga_fish_clay.jpg", "File:Eba served with Fresh fish banga soup in a clay pot.jpg"],
  ["Assida_zgougou_tn.jpg", "File:Assida Zgougou Tunisienne.jpg"],
  ["Assida_zgougou_fam.jpg", "File:Assida Zgougou familiale.jpg"],
  ["Assida_zgougou_2024.jpg", "File:Assida Zgougou Tunisia 20240915 113756.jpg"],
  ["Assida_de_zgougou.jpg", "File:Assida de zgougou .jpg"],
  ["Mutton_Paya.jpg", "File:Mutton Paya from Goat Trotters.jpg"],
  ["Cow_heels.jpg", "File:Cow heels.jpg"],
  ["Southern_blackeyed.jpg", "File:Southern-style Black Eeyed Peas.jpg"],
  ["Ginataang_cassava_leaves.jpg", "File:Ginataang talbos kamoteng kahoy.jpg"],
  ["Asida_sudanese.jpg", "File:Sudanese Asida.jpg"],
  ["Eating_Asida.jpg", "File:Eating Asida.jpg"],
  ["Cooked_Pumpkin.jpg", "File:Cooked Pumpkin.jpg"],
  ["Pap_sheba.jpg", "File:Pap with sheba, wors and mutton chop.jpg"],
  ["Akamu_akara.jpg", "File:Akamu and Akara 01.jpg"],
  ["Mfumbwa_peanut.jpg", "File:Mfumbwa peanut.jpg"],
  ["Sombe_boiled.jpg", "File:Sombe - boiled pounded cassava leaves 03.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(150);
  if (!info.url) {
    downloaded.push({ name, title, error: "no url" });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name,
    title,
    bytes: buf.length,
    mime: info.mime,
    jpeg,
    license: info.license,
    desc: info.desc,
    saved: jpeg && buf.length >= 20 * 1024,
    http: res.status,
  });
}

const extraQueries = [
  "intitle:zgougou",
  "intitle:muboora",
  "intitle:matapa cassava",
  "intitle:cafreal",
  "intitle:koba ravina",
  "intitle:waterblommetjie",
  "intitle:sambusa",
  "intitle:samosa Somalia",
  "pumpkin leaves relish Zimbabwe",
  "blackjack Bidens cooked",
  "hearts of palm salad plate",
  "lerotse",
  "sweet sour lamb stew",
  "grilled peri peri chicken",
  "ogi porridge bowl",
  "maize porridge pumpkin",
  "steamed maize bread",
  "cassava leaf peanut cake",
  "stuffed plantain",
  "leaf soup bowl greens",
];
const search = {};
for (const q of extraQueries) {
  search[q] = await searchCommons(q);
  await sleep(200);
}

writeFileSync("output/unsplash-repair-batch6.json", JSON.stringify({ downloaded, search }, null, 2));
console.log(JSON.stringify({ downloaded, search }, null, 2));
