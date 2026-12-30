import { readFileSync, writeFileSync, existsSync } from "node:fs"; import { q } from "./cm.mjs";
const F = "tmp/africa-tree.json"; const T = existsSync(F) ? JSON.parse(readFileSync(F, "utf8")) : { done: {}, files: {}, queue: [] };
const countries = ["Cameroon", "Nigeria", "Mauritius", "South Africa", "Ghana", "Rwanda", "the Gambia", "Chad", "Uganda", "Cape Verde", "Guinea-Bissau", "Angola", "São Tomé and Príncipe", "Malawi", "Kenya", "Tunisia", "Sierra Leone", "Zimbabwe", "Eswatini", "Guinea", "Togo", "South Sudan", "the Democratic Republic of the Congo", "Niger", "Mozambique", "Ivory Coast", "Ethiopia", "Sudan", "Morocco", "Liberia", "the Central African Republic", "Namibia", "Burkina Faso", "Seychelles", "Madagascar", "Lesotho", "Botswana", "Somalia", "Mauritania", "Burundi", "Gabon", "Equatorial Guinea", "the Comoros", "Senegal", "Algeria", "Libya", "Eritrea", "Mali", "Tanzania", "Benin", "the Republic of the Congo", "Zambia"];
if (!T.queue.length && !Object.keys(T.done).length) T.queue = [...countries.map((c) => [`Cuisine of ${c}`, 0]), ...["Cuisine of Africa", "Street food in Africa", "Beverages of Africa", "Desserts of Africa", "Soups of Africa", "Stews of Africa", "Breads of Africa", "Maghrebi cuisine", "West African cuisine", "East African cuisine", "Swahili cuisine"].map((c) => [c, 0])];
const skip = /restaurant|chef|market|people|farm|agricultur|cook(s|ing in)|kitchen|utensil|wine|winer|vineyard|beer|brewer|brand|company|companies|shop|store|café|cafe|bar[s ]|hotel|museum|festival|event|by year|\b(19|20)\d\d\b|animal|livestock|fruit|vegetable market|coffee house|tea plantation|factories|fisher|hunting|butcher|images from|wiki|McDonald|KFC|Starbucks|supermarket|food packaging|menus/i;
let n = 0;
async function worker() {
  while (T.queue.length) {
    const [c, d] = T.queue.shift(); if (T.done[c]) continue; T.done[c] = 1; let cont = {}; let cnt = 0;
    do { const j = await q({ list: "categorymembers", cmtitle: "Category:" + c, cmlimit: "500", cmtype: "file|subcat", ...cont }); if (!j) { delete T.done[c]; console.log("fail", c); break; }
      for (const m of j.query.categorymembers) { if (m.ns === 6) { if (/\.(jpe?g|png)$/i.test(m.title)) (T.files[m.title.slice(5)] ||= c); cnt++; } else { const s = m.title.slice(9); if (d < 3 && !T.done[s] && !skip.test(s)) T.queue.push([s, d + 1]); } }
      cont = j.continue; } while (cont && cnt < 4000);
    if (++n % 100 === 0) { console.log(n, Object.keys(T.files).length, "queue", T.queue.length); writeFileSync(F, JSON.stringify(T)); }
  }
}
await Promise.all([worker(), worker(), worker()]); writeFileSync(F, JSON.stringify(T)); console.log("done", Object.keys(T.done).length, Object.keys(T.files).length);
