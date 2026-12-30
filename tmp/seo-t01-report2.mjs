import { readFileSync, writeFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("tmp/seo-recipes.json", "utf8"));
const listed = ["cacharamba-sao-tome-and-principe","gravana-rum-sao-tome-and-principe","grogue-cape-verde","kachasu-malawi","kanyanga-democratic-republic-of-the-congo","ngbako-central-african-republic","odontol-cameroon","ponche-sao-tome-and-principe","waragi-uganda"];
const ing = (r) => (Array.isArray(r.ingredients) ? r.ingredients.map((i) => typeof i === "string" ? i : i.display || i.name || JSON.stringify(i)) : [String(r.ingredients)]).join("; ");
const st = (r) => (Array.isArray(r.steps) ? r.steps.map((s) => typeof s === "string" ? s : s.instruction || s.text || JSON.stringify(s)) : [String(r.steps)]).join(" | ");
const clean = (t) => String(t || "").replace(/distilled (white |malt |rice )?(vinegar|water)|(white|malt) distilled vinegar|evaporat\w*/gi, "");
const strong = /distil|moonshine|\b(a|the|copper|pot|home|makeshift|traditional|homemade|improvised|clay|local) stills?\b|\bstills\b|alembic|condensate|condenser|condensed vap|methanol|chang'?aa|ogogoro|akpeteshie|koutoukou|sodabi|waragi|\bareki\b|\baraki\b|\baraqi\b|katikala|cacha[cç]a|aguardente|\bmahia\b|boukha|lotoko|kachasu|kanyanga|grogue|odontol|ngbako|cacharamba|gravana|\bvapou?r|\bvapori|mampoer|witblits|kumi kumi|nipa|enguli|lira lira|kai-?kai|sapele water|eau de vie|eau-de-vie/i;
const mid = /brandy|\bspirits?\b|\brum\b|liquor|liqueur|\bgin\b|vodka|whisk(e)?y|alcohol/i;
let out = "";
for (const r of rows) {
  if (listed.includes(r.slug)) continue;
  const core = clean(`${r.name} ${ing(r)} ${st(r)}`);
  const all = clean(`${core} ${r.summary} ${r.brief_description} ${r.history} ${r.safety_notes} ${JSON.stringify(r.tags)}`);
  const m = all.match(strong);
  if (m) out += `\n[STRONG ${m[0]}${strong.test(core) ? " IN-CORE" : ""}] ${r.slug} | ${r.name} | ${r.status} noindex=${r.noindex}\nSUM: ${r.summary}\nING: ${ing(r)}\nSTEPS: ${st(r)}\nHIST: ${r.history}\nSAFE: ${r.safety_notes}\n`;
  else if (mid.test(core)) out += `\n[MID ${core.match(mid)[0]}] ${r.slug} (${r.status},${r.noindex}) :: ${ing(r)} :: ${st(r)}\n`;
}
writeFileSync("tmp/seo-t01-report2.txt", out);
console.log(out.length);
