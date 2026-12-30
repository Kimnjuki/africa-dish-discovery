import { readFileSync, writeFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("tmp/seo-recipes.json", "utf8"));
const listed = ["cacharamba-sao-tome-and-principe","gravana-rum-sao-tome-and-principe","grogue-cape-verde","kachasu-malawi","kanyanga-democratic-republic-of-the-congo","ngbako-central-african-republic","odontol-cameroon","ponche-sao-tome-and-principe","waragi-uganda"];
const ing = (r) => (Array.isArray(r.ingredients) ? r.ingredients.map((i) => typeof i === "string" ? i : i.display || i.name || JSON.stringify(i)) : [String(r.ingredients)]).join("; ");
const st = (r) => (Array.isArray(r.steps) ? r.steps.map((s) => typeof s === "string" ? s : s.instruction || s.text || JSON.stringify(s)) : [String(r.steps)]).join(" | ");
const show = (r) => `\n=== ${r.slug} | ${r.name} | ${r.country} | status=${r.status} noindex=${r.noindex} cat=${r.category} upd=${r.updated_at} diff=${r.difficulty} prep=${r.prep_time}/${r.prep_time_minutes} cook=${r.cook_time}/${r.cook_time_minutes}\nSUM: ${r.summary}\nBRIEF: ${r.brief_description === r.summary ? "(same)" : r.brief_description}\nING: ${ing(r)}\nSTEPS: ${st(r)}\nHIST: ${r.history}\nSAFE: ${r.safety_notes}\nSRC: ${JSON.stringify(r.history_sources)} tags=${JSON.stringify(r.tags)}`;
let out = "";
for (const s of listed) { const r = rows.find((x) => x.slug === s); out += r ? show(r) : `\nMISSING ${s}`; }
out += "\n\n######## OTHER MATCHES\n";
const re = /distil|moonshine|\b(a|the|copper|pot|home|makeshift|traditional|alembic|homemade|improvised|clay) stills?\b|\bstills\b|alembic|condensate|condens(e|er|ation)|methanol|chang'?aa|ogogoro|akpeteshie|koutoukou|sodabi|waragi|areki|araki|araqi|katikala|cachaça|cachaca|aguardente|brandy|mahia|boukha|lotoko|lotoko|kachasu|kanyanga|grogue|odontol|ngbako|cacharamba|gravana|spirits?\b|\brum\b|liquor|liqueur|gin\b|vodka|whisk/i;
const re2 = /distil|moonshine|\b(a|the|copper|pot|home|makeshift|traditional|homemade|improvised|clay|local) stills?\b|\bstills\b|alembic|condensate|condenser|methanol|chang'?aa|ogogoro|akpeteshie|koutoukou|sodabi|waragi|areki|araki|araqi|katikala|cacha[cç]a|aguardente|brandy|mahia|boukha|lotoko|kachasu|kanyanga|grogue|odontol|ngbako|cacharamba|gravana|\bspirits?\b|\brum\b|liquor|liqueur|\bgin\b|vodka|whisk(e)?y|vapou?r|alcohol|ferment/i;
const other = [];
for (const r of rows) {
  if (listed.includes(r.slug)) continue;
  const core = `${r.name} ${ing(r)} ${st(r)}`;
  const all = `${core} ${r.summary} ${r.brief_description} ${r.history} ${r.safety_notes}`;
  const strong = /distil|moonshine|\b(a|the|copper|pot|home|makeshift|traditional|homemade|improvised|clay|local) stills?\b|\bstills\b|alembic|condensate|condenser|methanol|chang'?aa|ogogoro|akpeteshie|koutoukou|sodabi|waragi|areki|araki|araqi|katikala|cacha[cç]a|aguardente|mahia|boukha|lotoko|kachasu|kanyanga|grogue|odontol|ngbako|cacharamba|gravana|vapou?r/i;
  const mid = /brandy|\bspirits?\b|\brum\b|liquor|liqueur|\bgin\b|vodka|whisk(e)?y/i;
  if (strong.test(all)) out += "\n[STRONG]" + show(r);
  else if (mid.test(core)) out += `\n[MID] ${r.slug} (${r.status},${r.noindex}) :: ${ing(r)} :: ${st(r)}`;
}
writeFileSync("tmp/seo-t01-report.txt", out);
console.log(out.length);
const c = {}; for (const r of rows) { const k = r.status + "/" + r.noindex; c[k] = (c[k] || 0) + 1; } console.log(c);
