import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageCheck/1.0 (www.ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/sahel-vis");
mkdirSync(dir, { recursive: true });

const items = [
  "File:Gapal.jpg",
  "File:Thiakry.jpg",
  "File:Maafé.jpg",
  "File:Gonré melangé à du Faro en vert.jpg",
  "File:Met local Burkina Faso gonré choc.jpg",
  "File:Préparation du Ngalax de Pâques au Sénégal 49.jpg",
  "File:Préparation du Ngalax de Pâques au Sénégal 46.jpg",
  "File:Urwagwa.jpg",
  "File:Kwete.jpg",
  "File:Makemba.jpg",
  "File:Stoney tangawizi.jpg",
  "File:Ponche crema.jpg",
  "File:Liboké.jpg",
  "File:Thieboudienne Mauritanienne.jpg",
  "File:Poisson grillé.jpg",
  "File:Tô de sorgho avec sauce sésame.jpg",
  "File:Domoda.jpg",
  "File:Moambe chicken.jpg",
  "File:Mbamba na koko ( les huîtres avec le gnetum).jpg",
  "File:Mfumbwa - Gnetum africanum with peanut butter.jpg",
  "File:Palm nut soup.jpg",
  "File:Sauce gombo.jpg",
  "File:Pastels.jpg",
  "File:Makara.jpg",
  "File:Fataya.jpg",
  "File:Riz au gras.jpg",
  "File:CouscousDromadaire.jpg",
  "File:Tô de petit mil.jpg",
  "File:Lakh - araw millet porridge 4. platter.jpg",
  "File:Fried plantain (dodo).jpg",
  "File:فول مدمس سوداني.jpg",
  "File:Falafel.jpg",
  "File:Kunafa.jpg",
  "File:Sheer khurma.jpg",
  "File:Brochettes braise5.jpg",
  "File:Poisson plantain miondo.JPG",
  "File:Ngoundja na gnama( feuilles de manioc avec la viande).jpg",
  "File:Kuanga.jpg",
  "File:Peanut stew.jpg",
  "File:Ditakh.JPG",
  "File:Jus de gingembre-2025.jpg",
  "File:Tasses de Ataya avec mousse 01.jpg",
  "File:Baobab juice with peanut butter - neteri.jpg",
  "File:Sorbet bissap 01.jpg",
  "File:Jus de bissap.jpg",
  "File:Fresh Tamarind Juice.jpg",
  "File:Malian Tea1.JPG",
  "File:Dolo de mil 3.jpg",
  "File:Kunu in Northern Nigeria.jpg",
  "File:Jabana,Wadi Halfa.jpg",
  "File:Kossam.jpg",
  "File:Fresh Palm Wine.jpg",
  "File:Vin de palme Cameroun.jpg",
  "File:Transformation de l'alcool de traite ( Ngbako).jpg",
  "File:Lira-Lira (Kasese) waragi 02.jpg",
  "File:CachacaDivininha.jpg",
  "File:Artisanal le rhum blanc severin square home news.jpg",
  "File:Récolteur de vin de palme à Ribeira Peixe (São Tomé) (2).jpg",
  "File:Nsafu - softened scraped fruit of Dacryodes edulis - safoutier, African plum or pear, butterfruit.jpg",
  "File:Smoked catfish on sale.jpg",
  "File:A Grilled pigeon at Ristorante.jpg",
  "File:Guinea Hen.jpg",
  "File:Lkercha.jpg",
  "File:Groundnut Stew( Abom ).jpg",
  "File:Grilled fish banana leaves.jpg",
  "File:Bean and Fried plantains.jpg",
  "File:Feuilles de manioc transformées.jpg",
  "File:Assorted rice with fried fish and stew.jpg",
  "File:Poison et pommes de terre cuit le firire.png",
  "File:Moroccan mint tea-01.jpg",
  "File:Tea service of a Tuareg.jpg",
  "File:A Tuareg in northern Mali prepares a fire for making tea.jpg",
  "File:Thé vert du Tchad.png",
  "File:Boiled tea West African chai.jpg",
  "File:Zobo (hibiscus drink or hibiscus tea).jpg",
  "File:Hibiscus tea.jpg",
  "File:عصير التبلدي جاهز.jpg",
  "File:التبلدى (القنقليز)من الفواكه البرية ويستخدم فى العصاير البلدية السودانية.jpg",
  "File:Kefir glass london feb 10.jpg",
  "File:Fabrication traditionnelle du fourra (mil) au Niger.jpg",
  "File:Lait caillé 01.jpg",
  "File:Glass of lemonade.jpg",
  "File:Jus de citron.jpg",
  "File:Lemongrass tea.jpg",
  "File:Puff puff.jpg",
  "File:Chikwangue.jpg",
  "File:Tchikwange.jpg",
  "File:Tuwo Shinkafa with Mia Kuka and Beef.jpg",
  "File:Tuwon Shinkafa Miyan Aleyaho.jpg",
  "File:Miondo.jpg",
  "File:Batons de Manioc et Miondo.jpg",
  "File:Bâton de manioc.jpg",
  "File:Umqombothi.jpg",
  "File:Au palais du dolo africain.jpg",
  "File:Chez la dolotière 01.jpg",
  "File:Gambia Chakery 0002.jpg",
  "File:Petit vendeur de jus.jpg",
  "File:Cup for palm wine - Kuba - Royal Museum for Central Africa - DSC06186.JPG",
  "File:Palm wine.jpg",
  "File:Eierpunsch (3185186964).jpg",
  "File:Viande de chameau.jpg",
  "File:Makemba-Banana fry with Mayonnaise-Traditional Congolese Food.jpg",
  "File:Safou.jpg",
  "File:Dacryodes edulis - Nsafu, safoutier - showing fruit, pulp, and kernel.jpg",
  "File:Heckel-1893-odika-fig.10-fragment pain odika.jpg",
  "File:Moambe chicken.jpg",
  "File:Sauce de goubo.jpg",
  "File:Bouillie sèche.jpg",
  "File:Couscous Senegalese thièré with chicken and sauce.jpg",
];

for (let i = 0; i < items.length; i += 20) {
  const batch = items.slice(i, i + 20);
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      titles: batch.join("|"),
      prop: "imageinfo",
      iiprop: "url|size|extmetadata",
      iiurlwidth: "640",
    });
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are")) {
    console.log("rate limit, waiting");
    await sleep(8000);
    i -= 20;
    continue;
  }
  const data = JSON.parse(text);
  for (const p of Object.values(data.query?.pages || {})) {
    if (p.missing != null) {
      console.log("MISS", p.title);
      continue;
    }
    const info = p.imageinfo[0];
    const url = info.thumburl || info.url;
    const ext = (info.mime || "").includes("png") ? "png" : "jpg";
    const safe = p.title
      .replace(/^File:/i, "")
      .replace(/[<>:"/\\|?*]+/g, "_")
      .slice(0, 90);
    const out = resolve(dir, `${safe}.${ext}`);
    const img = await fetch(url, { headers: { "User-Agent": UA } });
    if (!img.ok) {
      console.log("DLFAIL", p.title, img.status);
      continue;
    }
    writeFileSync(out, Buffer.from(await img.arrayBuffer()));
    console.log("OK", safe);
    await sleep(200);
  }
  await sleep(500);
}
console.log("done →", dir);
