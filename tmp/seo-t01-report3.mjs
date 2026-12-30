import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("tmp/seo-recipes.json", "utf8"));
const re = /toaka|gasy|supu na tupu|tonton|rhum|arrack|arak|areke|katikala|kumi|caporro|cachipembe|caxi|macau|nipa|kashasa|kachaso|musombodia|tumbula|enguli|liralira|mbamba|kpete|kp[eé]t[eè]shie|kai ?kai|sapele|ogogoro|changaa|chang'aa|kumi|sodabi|sodabe|koutoukou|gb[eê]l[eê]|arki|argi|bilibili|hargon|arki|boukha|mahia|mahiya|aragi|araki|mampoer|witblits|spirit|gin\b|rum\b|rhum|liquor|liqueur|punch|ponche|cocktail|alcohol|brew|wine|beer|distill|alambic|still\b/i;
for (const r of rows) {
  const t = `${r.name} ${r.slug} ${JSON.stringify(r.tags)} ${r.category} ${r.summary} ${r.brief_description}`;
  if (/\b(spirit|gin|rum|rhum|liquor|liqueur|punch|ponche|cocktail|toaka|areke|araki|arak|arrack|caporro|cachipembe|nipa|enguli|mbamba|sodabi|koutoukou|arki|argi|boukha|mahia|mampoer|witblits|tonton|supu|cachaca|schnapps|brandy|whisky|whiskey|vodka|cane juice|cane spirit|hooch|illicit|home-?brew|moonshine)\b|alcohol|distil/i.test(t) && !/vinegar/i.test(r.summary||""))
    console.log(`${r.slug} [${r.status},${r.noindex}] ${String(r.summary).slice(0, 110)} || ${JSON.stringify(r.steps).slice(0, 160)}`);
}
console.log("---- still contexts");
const ctx = {};
for (const r of rows) {
  const t = JSON.stringify([r.steps, r.ingredients, r.history, r.summary]);
  for (const m of t.matchAll(/(\S+\s+)?\bstills?\b(\s+\S+)?/gi)) ctx[m[0].toLowerCase()] = (ctx[m[0].toLowerCase()] || 0) + 1;
}
console.log(Object.keys(ctx).join(" ; "));
