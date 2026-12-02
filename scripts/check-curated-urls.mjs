const urls = [
  "https://upload.wikimedia.org/wikipedia/commons/4/4d/Feijoada_completa.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/8/8a/Draw_soup.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/3/3a/Yassa_au_poulet.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/6/6e/Thieboudienne.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/9/9c/Mafe.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/a/a8/Bobotie_with_yellow_rice_and_chutney.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/2/2e/Suya_%28Nigerian_kebab%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/c/c9/Jollof_rice.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/7/7e/Asaro_%28Yam_Porridge%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/5/5d/Aish_Baladi.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/4/45/Bissap.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/9/9a/Alloco.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/2/28/Couscous_1.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/5/50/Moambe_chicken.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/0/0a/Uqwu_Afang_soup_03.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/0/01/Gambia_Chakery_0001.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/0/05/Bidon_de_Zoom_Koom.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/a/a3/Nigerian-puff-puff-recipe_cropped.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/f/f7/Liboke_entrouvert_04.JPG",
  "https://upload.wikimedia.org/wikipedia/commons/e/eb/Mfumbwa_-_ingredients_from_market.jpg",
];

const UA = "LadhaQuestUrlCheck/1.0";
for (const u of urls) {
  try {
    const r = await fetch(u, { method: "GET", headers: { "User-Agent": UA }, redirect: "follow" });
    const buf = Buffer.from(await r.arrayBuffer());
    console.log(r.status, buf.length, u.split("/").pop());
  } catch (e) {
    console.log("ERR", u.split("/").pop(), e.message);
  }
}
