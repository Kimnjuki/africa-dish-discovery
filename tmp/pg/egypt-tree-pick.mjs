// From the category tree, collect likely photos for dishes that still need one → tree-cand.json + sheets.
import sharp from "sharp"; import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const tree = JSON.parse(readFileSync("tmp/egypt-img/tree.json", "utf8")); const UA = "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)";
const R = {
  "areesh-cheese-with-nigella": /areesh|arish|qareesh|karish|قريش|domiati|جبن/i,
  "besara": /b[ei]s+ara|bosara|بصار/i,
  "crab-sayadeya": /\bcrab|كابوريا|kaboria/i,
  "crispy-chickpeas": /roasted chickpea|leblebi|hummus? ?el ?sham|حمص/i,
  "egyptian-goulash-sweet": /goulash|gollash|gullash|جلاش/i,
  "egyptian-lentil-dip": /lentil|عدس/i,
  "egyptian-lentil-rice": /khichdi|kichdi|koshari asfar|كشري أصفر|كشري اصفر|yellow lentil/i,
  "egyptian-okra-soup-weka": /weika|ويكا|okra|bamia|bamya|بامية/i,
  "egyptian-roasted-potatoes": /batates|بطاطس|potato/i,
  "egyptian-tarb": /tarb|طرب/i,
  "freekeh-tabbouli": /freekeh|farik|فريك/i,
  "ful-bil-sujuk": /sujuk|sogok|sausage|سجق|soudjouk/i,
  "kofta-dawood-pasha": /dawood|daoud|داود/i,
  "kofta-seneya": /kofta|كفتة/i,
  "mahshi-cromb-cairo-egypt": /cromb|kromb|كرنب|mahshi|محشي/i,
  "mahshi-potato": /stuffed potato/i,
  "nile-perch-singari": /singari|سنجاري|سنجارى|samak|سمك|fish/i,
  "roz-bel-laban": /roz ?bel|roz b|أرز ?ب|رز ب|ارز ب|rice pudding/i,
  "stuffed-artichokes": /stuffed.*articho|articho.*stuffed|خرشوف/i,
  "stuffed-pigeon-hamam-mahshi": /pigeon|hamam|حمام|squab/i,
  "stuffed-squid-alexandrian": /stuffed.*(squid|calamar)|calamar.*(ripien|rellen|farc)|كاليماري|lulas? recheada/i,
  "stuffed-zucchini-with-milk": /zucchini|kousa|كوسة|courgette/i,
  "alexandrian-seafood-rice": /seafood rice|rice.*(shrimp|seafood)|روبيان|جمبري|shrimp/i,
  "baladi-bread": /baladi|بلدي|aish|eish|عيش/i,
  "egyptian-meat-bread": /meat.*bread|bread.*meat|لحم/i,
  "halloumi-and-watermelon-salad": /watermelon|بطيخ/i,
  "taameya": /ta'?am[ie]y|طعمية/i,
  "zalabia": /zalab|لقمة|زلابي|luqm|loqm|lokma/i,
  "mixed-pickles": /torshi|tursh|مخلل|طرشي|pickle/i,
  "torly-vegetables-with-beef": /torly|تورلي|türlü|turlu|güveç/i,
};
mkdirSync("tmp/egypt-img/tree", { recursive: true }); const out = []; let id = 0;
for (const [slug, re] of Object.entries(R)) { const hit = tree.filter((x) => re.test(`${x.title} ${x.cat} ${x.desc}`)); hit.sort((a, b) => re.test(b.title) - re.test(a.title)); for (const x of hit.slice(0, 14)) out.push({ slug, id: ++id, ...x }); console.log(slug, hit.length); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const q = [...out];
await Promise.all([1, 2, 3].map(async () => { for (let x = q.shift(); x; x = q.shift()) { x.file = `tmp/egypt-img/tree/${x.id}.img`; for (let i = 0; i < 4; i++) { const r = await fetch(x.thumb, { headers: { "User-Agent": UA } }).catch(() => null); if (r?.ok) { writeFileSync(x.file, Buffer.from(await r.arrayBuffer())); break; } await wait(3000 * (i + 1)); } } }));
writeFileSync("tmp/egypt-img/tree-cand.json", JSON.stringify(out, null, 1));
const W = 192, H = 140, COLS = 8, PER = 48, esc = (s) => s.replace(/[&<>"]/g, " "); let p = 0;
for (let s = 0; s < out.length; s += PER) { const part = out.slice(s, s + PER), L = []; p++; for (const [i, x] of part.entries()) { const left = (i % COLS) * W, top = Math.floor(i / COLS) * (H + 30); if (!existsSync(x.file)) continue; try { L.push({ input: await sharp(x.file).rotate().resize(W - 4, H, { fit: "cover" }).toBuffer(), left, top }); } catch { continue; } L.push({ input: Buffer.from(`<svg width="${W}" height="30"><text x="2" y="12" font-family="Arial" font-size="12" font-weight="bold">${x.id} ${esc(x.slug.slice(0, 24))}</text><text x="2" y="25" font-family="Arial" font-size="10">${esc(x.title.slice(0, 34))}</text></svg>`), left, top: top + H }); } await sharp({ create: { width: W * COLS, height: Math.ceil(part.length / COLS) * (H + 30), channels: 3, background: "#fff" } }).composite(L).jpeg({ quality: 82 }).toFile(`tmp/egypt-img/tr-${p}.jpg`); console.log(`tr-${p}.jpg`, part[0].id, part[0].slug, "→", part.at(-1).id, part.at(-1).slug); }
