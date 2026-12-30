// Candidate photos from Commons categories, Wikipedia articles, then Commons search (slow retries).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const UA = "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)";
const FILE = "tmp/egypt-img/candidates.json";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?\d|cc-by|attribution)/i;
const queries = Object.fromEntries([...readFileSync("tmp/egypt-search.mjs", "utf8").matchAll(/^  "([^"]+)": (\[.*\]),$/gm)].map((m) => [m[1], JSON.parse(m[2])]));
delete queries["salep-skip"];
// slug: { c: Commons categories, w: English Wikipedia articles }
const S = {
  "areesh-cheese-with-nigella": { c: ["Areesh cheese", "Cottage cheese"], w: ["Areesh"] },
  "besara": { c: ["Bissara"], w: ["Bissara"] },
  "hawawshi-cairo-meat-pita": { c: ["Hawawshi", "Arayes"], w: ["Hawawshi", "Arayes"] },
  "classic-chicken-molokhia": { c: ["Mulukhiyah", "Molokhia"], w: ["Mulukhiyah"] },
  "crab-sayadeya": { c: ["Crab dishes"], w: ["Sayadieh"] },
  "crispy-chickpeas": { c: ["Leblebi", "Roasted chickpeas"], w: ["Leblebi (roasted chickpeas)"] },
  "dukkah-flatbread": { c: ["Dukkah", "Manakish"], w: ["Duqqa", "Manakish"] },
  "egga-egyptian-frittata": { c: ["Eggah", "Kuku (food)"], w: ["Eggah", "Kuku (food)"] },
  "egyptian-ahwa-coffee": { c: ["Turkish coffee in Egypt", "Coffee in Egypt", "Turkish coffee"], w: ["Turkish coffee"] },
  "egyptian-fattah": { c: ["Fatteh"], w: ["Fatteh"] },
  "egyptian-goulash-sweet": { c: ["Galaktoboureko", "Phyllo"], w: ["Galaktoboureko", "Filo"] },
  "egyptian-lentil-rice": { c: ["Mujaddara", "Khichdi"], w: ["Mujaddara"] },
  "egyptian-meat-bread": { c: ["Lahmacun", "Sfiha"], w: ["Sfiha", "Lahmacun"] },
  "egyptian-roasted-duck": { c: ["Roast duck"], w: ["Roast duck"] },
  "egyptian-roasted-potatoes": { c: ["Roasted potatoes", "Potato gratins"], w: ["Roast potato"] },
  "falafel-bites-eg": { c: ["Falafel in Egypt", "Falafel"], w: ["Falafel"] },
  "feteer-with-ishta": { c: ["Feteer meshaltet"], w: ["Feteer meshaltet"] },
  "freekeh-tabbouli": { c: ["Freekeh", "Tabbouleh"], w: ["Freekeh", "Tabbouleh"] },
  "fresh-fava-bean-bessara": { c: ["Bissara", "Fava bean dishes"], w: ["Bissara"] },
  "ful-bil-sujuk": { c: ["Ful medames", "Sujuk"], w: ["Ful medames"] },
  "ful-medames": { c: ["Ful medames"], w: ["Ful medames"] },
  "grilled-octopus-with-ful-medames": { c: ["Grilled octopus", "Octopus dishes"], w: ["Octopus as food"] },
  "halloumi-and-watermelon-salad": { c: ["Watermelon salads", "Halloumi"], w: ["Halloumi"] },
  "kafteji-alexandrian-style": { c: ["Kafteji"], w: ["Kafteji"] },
  "kataifi-wrapped-shrimp": { c: ["Kadaif", "Fried shrimp"], w: ["Kadayif"] },
  "kofta-dawood-pasha": { c: ["Dawood basha", "Kofta in tomato sauce", "Meatballs in tomato sauce"], w: ["Kofta"] },
  "kofta-seneya": { c: ["Kofta", "Kofta in Egypt"], w: ["Kofta"] },
  "koshari": { c: ["Kushari", "Koshary"], w: ["Kushari", "Koshary"] },
  "koshari-sauce-daqqa": { c: ["Kushari", "Koshary"], w: ["Kushari"] },
  "lamb-shank-fatteh": { c: ["Fatteh", "Lamb shanks"], w: ["Fatteh", "Lamb shank"] },
  "lobster-mango-salad": { c: ["Lobster salads", "Lobster dishes"], w: ["Lobster salad"] },
  "mahshi-cromb-cairo-egypt": { c: ["Stuffed cabbage", "Cabbage rolls", "Sarma"], w: ["Cabbage roll", "Dolma"] },
  "mahshi-potato": { c: ["Stuffed potatoes"], w: ["Dolma"] },
  "mesh-al-areesh": { c: ["Mish", "Egyptian cheeses", "Cheeses of Egypt"], w: ["Mish"] },
  "mesh-al-old": { c: ["Mish", "Cheeses of Egypt"], w: ["Mish"] },
  "middle-eastern-waldorf": { c: ["Waldorf salad"], w: ["Waldorf salad"] },
  "nile-perch-singari": { c: ["Grilled fish in Egypt", "Fish dishes of Egypt", "Seafood of Egypt"], w: ["Egyptian cuisine"] },
  "samak-singari": { c: ["Grilled fish", "Baked fish"], w: [] },
  "pickled-eggplant": { c: ["Makdous", "Pickled eggplants"], w: ["Makdous"] },
  "pumpkin-red-lentil-soup": { c: ["Pumpkin soups", "Lentil soups"], w: ["Pumpkin soup", "Lentil soup"] },
  "pumpkin-seed-tahina": { c: ["Tahini", "Pepitas"], w: ["Tahini"] },
  "roz-bel-laban": { c: ["Rice pudding"], w: ["Rice pudding"] },
  "sayadeya-rice": { c: ["Sayadieh"], w: ["Sayadieh"] },
  "smoked-beet-cream": { c: ["Beetroot dips", "Beetroot dishes"], w: [] },
  "smoky-baba-ghanoush": { c: ["Baba ghanoush"], w: ["Baba ghanoush"] },
  "sobia-drink": { c: ["Sobia", "Coconut milk drinks"], w: ["Sobia (drink)", "Sobia"] },
  "steak-fries-with-trio-of-dips": { c: ["Potato wedges", "Steak fries"], w: ["Potato wedges"] },
  "stuffed-artichokes": { c: ["Stuffed artichokes"], w: ["Stuffed artichoke"] },
  "stuffed-pigeon-hamam-mahshi": { c: ["Stuffed pigeon", "Pigeon dishes", "Squab dishes"], w: ["Squab", "Hamam mahshi"] },
  "stuffed-squid-alexandrian": { c: ["Stuffed squid"], w: ["Squid as food"] },
  "stuffed-zucchini-with-milk": { c: ["Stuffed zucchini", "Kousa mahshi"], w: ["Kousa mahshi"] },
  "taameya": { c: ["Ta'amiya", "Falafel in Egypt"], w: ["Falafel"] },
  "torly-vegetables-with-beef": { c: ["Türlü", "Beef stews"], w: ["Türlü"] },
  "white-bean-and-tomato-salad": { c: ["Piyaz", "Bean salads"], w: ["Piyaz", "Bean salad"] },
  "zaatar-cured-salmon": { c: ["Gravlax"], w: ["Gravlax"] },
  "zalabia": { c: ["Luqaimat", "Lokma", "Loukoumades"], w: ["Luqaimat", "Lokma"] },
  "spiced-tomato-braised-lamb-shanks": { c: ["Lamb shanks"], w: ["Lamb shank"] },
  "braised-oxtails-with-potatoes-and-shaved-carrots": { c: ["Oxtail dishes", "Oxtail stew"], w: ["Oxtail"] },
  "lemon-saffron-couscous": { c: ["Couscous"], w: ["Couscous"] },
  "mashed-dukkah-cauliflower": { c: ["Cauliflower dishes"], w: [] },
  "carob-ice-cream": { c: ["Chocolate ice cream"], w: ["Chocolate ice cream"] },
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce": { c: ["Shish kebab"], w: ["Shish kebab"] },
  "harissa-ratatouille": { c: ["Ratatouille"], w: ["Ratatouille"] },
  "date-chutney": { c: ["Chutney"], w: ["Chutney"] },
  "mango-ketchup": { c: ["Mango chutney"], w: ["Mango chutney"] },
  "vanilla-roasted-figs": { c: ["Fig dishes", "Fig-based food"], w: [] },
  "feta-brined-spatchcock-chicken-with-mint-and-green-onions": { c: ["Spatchcock", "Roast chicken"], w: ["Roast chicken"] },
  "mixed-pickles": { c: ["Torshi"], w: ["Torshi"] },
};
let busy = 0;
async function api(host, params) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ action: "query", format: "json", maxlag: "5", ...params }), { headers: { "User-Agent": UA } });
      const d = r.ok ? await r.json() : null;
      if (d && !d.error) return d;
      busy++;
    } catch { busy++; }
    await wait(3000 * (i + 1));
  }
  return null;
}
const INFO = { prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "400" };
const read = (d) => Object.values(d?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => {
  const i = p.imageinfo?.[0], m = i?.extmetadata || {};
  return i && /jpeg|png|webp/.test(i.mime) && { src: "commons", title: p.title.replace(/^File:/, ""), thumb: i.thumburl, full: i.url, w: i.width, h: i.height, license: strip(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value || "", artist: strip(m.Artist?.value).slice(0, 90), page: i.descriptionurl, desc: strip(m.ImageDescription?.value).slice(0, 160) };
}).filter((x) => x && x.w >= 640 && FREE.test(x.license));
const category = async (c) => read(await api("commons.wikimedia.org", { generator: "categorymembers", gcmtitle: `Category:${c}`, gcmtype: "file", gcmlimit: "12", ...INFO }));
const article = async (t) => read(await api("en.wikipedia.org", { generator: "images", titles: t, redirects: "1", gimlimit: "20", ...INFO }));
const search = async (q) => read(await api("commons.wikimedia.org", { generator: "search", gsrsearch: `filetype:bitmap ${q}`, gsrlimit: "7", gsrnamespace: "6", ...INFO }));

const out = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
for (const [slug, qs] of Object.entries(queries)) {
  if (out[slug]?.length) continue;
  const seen = new Set(), list = [];
  const add = (xs) => { for (const x of xs) if (!seen.has(x.full)) { seen.add(x.full); list.push(x); } };
  for (const c of S[slug]?.c || []) { add((await category(c)).slice(0, 8)); await wait(400); }
  for (const w of S[slug]?.w || []) { add((await article(w)).slice(0, 8)); await wait(400); }
  if (list.length < 8) for (const q of new Set(qs)) { add(await search(q)); await wait(1200); if (list.length >= 14) break; }
  const pick = list.slice(0, 14);
  for (const [i, c] of pick.entries()) {
    const r = await fetch(c.thumb, { headers: { "User-Agent": UA } }).catch(() => null);
    if (r?.ok) { c.file = `tmp/egypt-img/cand/${slug}-${i + 1}.img`; writeFileSync(c.file, Buffer.from(await r.arrayBuffer())); }
    await wait(150);
  }
  out[slug] = pick; writeFileSync(FILE, JSON.stringify(out, null, 1));
  console.log(slug, pick.length, "saved", pick.filter((x) => x.file).length, "retries", busy);
}
console.log("DONE empty:", Object.entries(out).filter(([, v]) => !v.length).map(([k]) => k).join(", "));
