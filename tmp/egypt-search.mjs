import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const UA = "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)";
// slug: [commons queries..., last one also goes to Openverse]
const Q = {
  "alexandrian-seafood-rice": ["seafood rice Egypt", "sayadieh rice shrimp", "seafood rice"],
  "areesh-cheese-with-nigella": ["areesh cheese", "gebna areesh", "cottage cheese nigella seeds"],
  "baladi-bread": ["aish baladi", "eish baladi bread Egypt", "baladi bread"],
  "besara": ["bissara Egypt", "besara fava", "bessara"],
  "bissara-with-dried-mint": ["bissara soup", "bissara", "fava bean puree olive oil"],
  "black-tahina": ["black tahini", "black sesame paste", "black sesame paste"],
  "classic-beef-hawawshi": ["hawawshi", "hawawshi Egyptian", "hawawshi"],
  "hawawshi-cairo-meat-pita": ["hawawshi meat bread", "arayes meat pita", "arayes pita meat"],
  "turkey-hawawshi": ["arayes", "meat stuffed pita grilled", "stuffed pita minced meat"],
  "classic-chicken-molokhia": ["molokhia chicken", "molokhia with chicken rice", "mulukhiyah chicken"],
  "crab-sayadeya": ["crab stew onions", "blue crab cooked dish", "crab rice dish"],
  "crispy-chickpeas": ["roasted chickpeas snack", "leblebi roasted chickpeas", "roasted chickpeas"],
  "dukkah-flatbread": ["flatbread spices za'atar", "dukkah bread", "dukkah flatbread"],
  "dukkah-nuts-eg": ["dukkah", "duqqa spice", "dukkah nuts"],
  "egga-egyptian-frittata": ["eggah", "ejjeh herb omelette", "kuku herb frittata"],
  "egyptian-ahwa-coffee": ["Turkish coffee Egypt", "ahwa coffee cup Cairo", "Egyptian coffee cup"],
  "egyptian-fattah": ["fatta Egyptian", "fattah lamb rice bread", "fattah egypt rice meat"],
  "egyptian-goulash-sweet": ["goulash phyllo dessert", "gollash Egyptian phyllo", "phyllo cream pastry syrup"],
  "egyptian-lentil-dip": ["lentil dip", "red lentil puree", "lentil hummus dip"],
  "egyptian-lentil-rice": ["mujaddara", "koshari asfar", "khichdi yellow lentil rice"],
  "egyptian-meat-bread": ["lahm bi ajeen", "sfiha meat bread", "meat stuffed bread"],
  "egyptian-okra-soup-weka": ["okra soup", "okra stew bowl", "okra soup bowl"],
  "egyptian-roasted-duck": ["roast duck", "roasted duck whole platter", "roast duck"],
  "egyptian-roasted-potatoes": ["roasted potatoes tomato tray", "potatoes baked tomato sauce", "baked potatoes tomato onion tray"],
  "egyptian-tarb": ["tarb kofta caul fat", "kofta grilled Egyptian", "sheftalia grilled"],
  "everyday-egyptian-rice": ["rice with vermicelli", "Egyptian rice vermicelli", "rice vermicelli pilaf"],
  "falafel-bites-eg": ["falafel tahini", "falafel Egypt plate", "falafel tahini sauce"],
  "feteer-with-ishta": ["feteer meshaltet", "fiteer", "feteer meshaltet"],
  "freekeh-tabbouli": ["freekeh salad", "tabbouleh", "freekeh salad"],
  "fresh-fava-bean-bessara": ["fava bean dip", "broad bean puree", "fresh broad bean dip"],
  "ful-bil-sujuk": ["ful sujuk", "beans sausage pan fava", "beans and sausage skillet"],
  "ful-medames": ["ful medames", "foul medames Egypt", "ful medames"],
  "grilled-chicken-shish-taouk": ["shish taouk", "chicken skewers shish tawook", "shish tawook"],
  "grilled-octopus-with-ful-medames": ["grilled octopus", "grilled octopus dish beans", "grilled octopus plate"],
  "halloumi-and-watermelon-salad": ["halloumi watermelon", "watermelon feta salad", "watermelon halloumi salad"],
  "kafteji-alexandrian-style": ["kafteji", "kafteji Tunisian", "kafteji"],
  "karkade-egypt": ["karkade", "karkadeh hibiscus drink", "hibiscus tea glass"],
  "kataifi-wrapped-shrimp": ["kataifi shrimp", "kadaif prawns", "kataifi prawn"],
  "kofta-dawood-pasha": ["dawood basha", "daoud basha meatballs", "meatballs tomato sauce rice"],
  "kofta-kebab": ["kofta kebab Egypt", "kofta kebab grilled skewers", "kofta kebab"],
  "kofta-seneya": ["kofta tray potatoes", "kofta bil sanieh", "kofta baked tray tomato potato"],
  "koshari": ["koshary", "koshari Egypt", "koshari"],
  "koshari-sauce-daqqa": ["koshari sauce", "garlic vinegar dressing jar", "garlic vinegar sauce"],
  "lamb-shank-fatteh": ["fatteh", "lamb shank rice yogurt", "lamb shank rice"],
  "lobster-mango-salad": ["lobster salad", "lobster mango", "lobster mango salad"],
  "mahshi-cromb-cairo-egypt": ["mahshi cabbage rolls", "malfouf stuffed cabbage", "stuffed cabbage rolls rice"],
  "mahshi-potato": ["stuffed potatoes meat", "batata mahshi", "stuffed potatoes minced meat"],
  "mesh-al-areesh": ["mish cheese", "mish Egyptian cheese", "white cheese tomato dip"],
  "mesh-al-old": ["mish cheese Egypt", "aged cheese spread chili", "cheese spread chili"],
  "middle-eastern-waldorf": ["waldorf salad", "waldorf salad", "waldorf salad"],
  "nile-perch-singari": ["singari fish", "samak singari", "butterflied grilled fish tomato onion"],
  "samak-singari": ["grilled fish Egypt Alexandria", "baked fish peppers tomatoes onion", "baked whole fish tomato pepper"],
  "pickled-eggplant": ["makdous", "pickled eggplant", "pickled stuffed eggplant garlic"],
  "pumpkin-red-lentil-soup": ["pumpkin lentil soup", "pumpkin soup bowl", "pumpkin red lentil soup"],
  "pumpkin-seed-tahina": ["pumpkin seed pesto", "pumpkin seed dip", "pumpkin seed dip"],
  "roz-bel-laban": ["roz bel laban", "rice pudding cinnamon", "rice pudding bowl cinnamon"],
  "salep-skip": [],
  "sayadeya-rice": ["sayadieh", "sayadeya fish rice", "sayadieh rice"],
  "smoked-beet-cream": ["beetroot dip", "beetroot hummus", "beet dip yogurt"],
  "smoky-baba-ghanoush": ["baba ghanoush", "baba ganoush", "baba ganoush"],
  "sobia-drink": ["sobia drink", "coconut milk drink glass", "coconut milk drink"],
  "steak-fries-with-trio-of-dips": ["steak fries dip", "potato wedges dips", "potato wedges dip"],
  "stuffed-artichokes": ["stuffed artichokes", "stuffed artichoke bottoms", "stuffed artichoke hearts meat"],
  "stuffed-pigeon-hamam-mahshi": ["hamam mahshi", "stuffed pigeon Egypt", "stuffed pigeon"],
  "stuffed-squid-alexandrian": ["stuffed squid", "stuffed calamari", "stuffed squid tomato"],
  "stuffed-zucchini-with-milk": ["stuffed zucchini yogurt", "kousa mahshi laban", "stuffed zucchini yogurt sauce"],
  "taameya": ["ta'ameya", "taamiya Egypt falafel", "taameya falafel"],
  "torly-vegetables-with-beef": ["turlu vegetable stew", "vegetable beef stew casserole", "turlu guvec"],
  "white-bean-and-tomato-salad": ["white bean salad tomato", "piyaz white bean salad", "white bean tomato salad"],
  "zaatar-cured-salmon": ["cured salmon gravlax", "gravlax slices", "gravlax"],
  "zalabia": ["luqmat al qadi", "loukoumades", "lokma dessert balls"],
  "spiced-tomato-braised-lamb-shanks": ["braised lamb shank", "lamb shank tomato", "braised lamb shank tomato"],
  "braised-oxtails-with-potatoes-and-shaved-carrots": ["oxtail stew", "braised oxtail", "oxtail stew potatoes carrots"],
  "lemon-saffron-couscous": ["couscous plain bowl", "saffron couscous", "lemon couscous"],
  "mashed-dukkah-cauliflower": ["mashed cauliflower", "cauliflower puree", "mashed cauliflower"],
  "carob-ice-cream": ["carob ice cream", "chocolate ice cream bowl", "carob ice cream"],
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce": ["beef kebab skewers grill", "shish kebab beef", "beef shish kebab"],
  "harissa-ratatouille": ["ratatouille", "ratatouille dish", "ratatouille pot"],
  "date-chutney": ["date chutney", "chutney bowl tamarind date", "date chutney"],
  "mango-ketchup": ["mango chutney", "mango sauce bowl", "mango sauce"],
  "vanilla-roasted-figs": ["roasted figs", "baked figs honey", "roasted figs"],
  "feta-brined-spatchcock-chicken-with-mint-and-green-onions": ["spatchcock chicken", "butterflied roast chicken", "spatchcock chicken"],
  "mixed-pickles": ["torshi Egypt", "torshi pickles", "mixed pickles torshi"],
};
delete Q["salep-skip"];
const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u) { for (let i = 0; i < 5; i++) { try { const r = await fetch(u, { headers: { "User-Agent": UA } }); if (r.ok) return r; if (r.status === 404) return null; } catch { /* retry */ } await wait(3000 * (i + 1)); } return null; }
const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?\d|cc-by|attribution)/i;
let busy = 0;
async function commons(q, n = 0) {
  const r = await get("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", generator: "search", gsrsearch: `filetype:bitmap ${q}`, gsrlimit: "7", gsrnamespace: "6", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "400" }));
  if (!r) return []; const d = await r.json().catch(() => null); if (d?.error) { busy++; if (n < 2) { await wait(4000); return commons(q, n + 1); } return []; }
  return Object.values(d?.query?.pages || {}).sort((a, b) => a.index - b.index).map((p) => { const i = p.imageinfo?.[0], m = i?.extmetadata || {}; return i && { src: "commons", title: p.title.replace(/^File:/, ""), thumb: i.thumburl, full: i.url, w: i.width, h: i.height, license: strip(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value || "", artist: strip(m.Artist?.value).slice(0, 90), page: i.descriptionurl, desc: strip(m.ImageDescription?.value).slice(0, 160) }; }).filter((x) => x && x.w >= 640 && FREE.test(x.license));
}
async function openverse(q) {
  const r = await get("https://api.openverse.org/v1/images/?" + new URLSearchParams({ q, license: "by,by-sa,cc0,pdm", page_size: "6", mature: "false" }));
  if (!r) return []; const d = await r.json().catch(() => null);
  return (d?.results || []).filter((x) => !x.width || x.width >= 640).map((x) => ({ src: "openverse", title: x.title || "", thumb: x.thumbnail, full: x.url, w: x.width, h: x.height, license: `CC ${x.license.toUpperCase()} ${x.license_version || ""}`.trim(), licenseUrl: x.license_url, artist: x.creator || "", page: x.foreign_landing_url, desc: (x.tags || []).slice(0, 8).map((t) => t.name).join(", ") }));
}
mkdirSync("tmp/egypt-img/cand", { recursive: true });
const file = "tmp/egypt-img/candidates.json"; const out = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const extra = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : null;
for (const [slug, qs] of Object.entries(extra || Q)) {
  if (out[slug] && !extra) continue; const seen = new Set(), list = extra ? [] : [];
  for (const q of [...new Set(qs)]) { for (const c of await commons(q)) if (!seen.has(c.full)) { seen.add(c.full); list.push(c); } await wait(250); }
  for (const q of [...new Set([qs[0], qs[qs.length - 1]])]) { for (const c of await openverse(q)) if (!seen.has(c.full)) { seen.add(c.full); list.push(c); } await wait(3200); }
  const pick = list.slice(0, 14);
  await Promise.all(pick.map(async (c, i) => { const r = await get(c.thumb); if (r) { c.file = `tmp/egypt-img/cand/${slug}${extra ? "-x" : ""}-${i + 1}.img`; writeFileSync(c.file, Buffer.from(await r.arrayBuffer())); } }));
  out[slug] = pick; writeFileSync(file, JSON.stringify(out, null, 1)); console.log(slug, pick.length, 'busy', busy);
}
console.log("done", Object.keys(out).length);
