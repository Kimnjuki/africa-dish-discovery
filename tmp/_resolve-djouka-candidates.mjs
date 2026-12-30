const UA = "LadhaQuestDjoukaImage/1.0 (www.ladhaquest.com; image research)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const titles = [
  "File:Fonio couscous served at the Restaurant du Fonio in Natitingou, Benin - 55015102555.jpg",
  "File:Fonio royal au poulet doré.jpg",
  "File:Acha (Fonio).jpg",
  "File:Acha soup.jpg",
  "File:Les spécialités culinaires du peuple Dogon.jpg",
  "File:Fonio Grains (Digitaria Exilis).jpg",
  "File:Tuwon kus-kus da miyan attarugu.jpg",
  "File:Dambun kus-kus Mai kwai.jpg",
];

async function info(title) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|mime|size&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are")) return { title, error: "rate-limit" };
  const data = JSON.parse(text);
  const page = Object.values(data.query?.pages || {})[0];
  if (!page?.imageinfo?.[0]) return { title, missing: true };
  const ii = page.imageinfo[0];
  return {
    title: page.title,
    url: ii.url,
    w: ii.width,
    h: ii.height,
    mime: ii.mime,
    license: ii.extmetadata?.LicenseShortName?.value,
    artist: String(ii.extmetadata?.Artist?.value || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80),
    desc: String(ii.extmetadata?.ImageDescription?.value || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220),
  };
}

for (const t of titles) {
  const i = await info(t);
  console.log(JSON.stringify(i, null, 0));
  await sleep(1500);
}
