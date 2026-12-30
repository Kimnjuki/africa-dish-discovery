import pg from "pg"; import { readFileSync, writeFileSync, existsSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const w = (title, url) => ({ url, title, publisher: "Wikipedia" });
const stp = w("Cuisine of São Tomé and Príncipe", "https://en.wikipedia.org/wiki/Cuisine_of_S%C3%A3o_Tom%C3%A9_and_Pr%C3%ADncipe");
const SAFE = "This page describes the drink for cultural context only and gives no recipe. Home-made and unregulated spirits can contain methanol, which can cause blindness or death. For adults of legal drinking age, a sealed product from a licensed commercial producer is the safe option.";
const P = {
  "waragi-uganda": { rec: "apply", why: "Still contains full home-distilling instructions.",
    summary: "Waragi is the general Ugandan name for locally made spirits, and also the name of a commercially bottled gin.",
    history: "In Uganda, waragi is a general term for locally made spirits. The Luganda name for the spirit is enguli. The word waragi is usually traced to \"war gin\", the name British expatriates used for it in the 1950s and 1960s, although another explanation links it to arak. Regional names include kasese, from Kasese district in the west, and arege mogo, from Lira district in the north. The colonial Liquor Act of 1960 restricted local gin. After independence, the Enguli Act of 1965 allowed production only under licence and directed licensed producers to supply a government distillery. Its bottled product, Uganda Waragi, is now made by East African Breweries Limited.",
    src: [w("Waragi", "https://en.wikipedia.org/wiki/Waragi")] },
  "lotoko-drc": { rec: "apply", why: "Extra match: a Congolese spirit, already noindex, with placeholder ingredients and method.",
    summary: "Lotoko is a strong, informally made spirit known across the Democratic Republic of the Congo.",
    history: "Lotoko is a Lingala word used throughout the Democratic Republic of the Congo for a strong, informally made spirit. It is also known by the slang name pétrole. It is usually made from maize and sometimes from cassava or plantain. Production is officially banned but remains widespread, and most producers are women, for whom it can be a source of income. Local organisations have raised concerns about its effects on health, including the risk of methanol poisoning.",
    src: [w("Lotoko", "https://en.wikipedia.org/wiki/Lotoko")] },
  "kachasu-malawi": { rec: "owner_choice", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled spirit. Kachasu itself is an informal spirit.",
    summary: "Kachasu is a strong, informally made spirit found in Malawi and neighbouring countries.",
    history: "Kachasu, also known as lutuku, is a traditional spirit made in Malawi, Zambia, Zimbabwe and the Democratic Republic of the Congo, mainly in rural areas and poorer urban neighbourhoods. It is normally made from maize, though finger millet and fruit can also be used. Its strength varies widely from one batch to another.",
    src: [w("Kachasu", "https://en.wikipedia.org/wiki/Kachasu")] },
  "kanyanga-democratic-republic-of-the-congo": { rec: "owner_choice", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled spirit. Kanyanga itself is an informal spirit.",
    summary: "Kanyanga is a strong, locally made spirit found in the east of the Democratic Republic of the Congo.",
    history: "Kanyanga is one of the names used in the eastern Democratic Republic of the Congo for a strong, locally made spirit. It is commonly made from maize, sometimes with cassava. The same kind of drink goes by many other local names, including kindingi. Selling it is a source of income for some households, while church leaders and civil society groups in the Kivu provinces have campaigned against it because of its effects on health.",
    src: [{ url: "https://doi.org/10.57988/crig-2097", title: "Mgr Emmanuel Kataliko et sa lutte contre le kindingi, une boisson fortement alcoolisée", publisher: "Parcours et Initiatives : Revue interdisciplinaire du Graben" },
      { url: "https://biblio.ugent.be/publication/7048449", title: "Fighting behind the frontlines: army wives in the eastern DRC", publisher: "Ghent University" },
      { url: "https://acp.cd/province/sud-kivu-la-consommation-des-boissons-fortement-alcoolisees-detruit-les-moeurs-a-kamanyola-societe-civile/", title: "Sud-Kivu: la consommation des boissons fortement alcoolisées", publisher: "Agence Congolaise de Presse" }] },
  "ngbako-central-african-republic": { rec: "owner_choice", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled spirit. Ngbako itself is an informal spirit.",
    summary: "Ngbako is a traditional spirit of the Central African Republic, made from cassava and maize.",
    history: "Ngbako, also called alcool de traite, is one of the traditional drinks of the Central African Republic, alongside kangoya (palm wine) and bili-bili (sorghum beer). It is a spirit made from cassava and maize flour. A related variety is known as ngouli or nguli.",
    src: [w("Cuisine centrafricaine", "https://fr.wikipedia.org/wiki/Cuisine_centrafricaine")] },
  "odontol-cameroon": { rec: "owner_choice", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled spirit. Odontol itself is an informal spirit.",
    summary: "Odontol is a strong, informally made spirit from Cameroon.",
    history: "Odontol is a traditional Cameroonian spirit made from palm wine or maize. It is sometimes called hâ or \"African gin\". Its name comes from a toothpaste brand once sold in Cameroon, whose advertising showed people laughing. Odontol was banned in Cameroon in the 1970s. It is cheap and very strong, and informally made batches have repeatedly caused deaths from methanol poisoning.",
    src: [w("Odontol", "https://fr.wikipedia.org/wiki/Odontol")] },
  "cacharamba-sao-tome-and-principe": { rec: "owner_choice", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled spirit.",
    summary: "Cacharamba is the sugarcane spirit of São Tomé and Príncipe.",
    history: "Cacharamba is the name used in São Tomé and Príncipe for aguardente de cana, a spirit made from sugarcane. The word comes from kaxaramba in Forro, and in everyday speech it can also mean a bout of drunkenness. It is traditionally made on a small scale, and it was among the drinks highlighted by a national survey of alcohol consumption published in 2018.",
    src: [{ url: "https://www.infopedia.pt/dicionarios/lingua-portuguesa/cacharamba", title: "cacharamba", publisher: "Infopédia, Porto Editora" },
      { url: "https://www.stp-press.st/2019/04/09/jesus-recebe-a-lusa-sao-tomense-pesquisadora-de-estudos-sobre-bebidas-originarias-sao-tomenses/", title: "Jesus recebe a pesquisadora de estudos sobre bebidas originárias são-tomenses", publisher: "STP-Press" }] },
  "grogue-cape-verde": { rec: "keep", why: "Already rewritten on 2026-12-29 as a ponche made with bottled grogue, a commercially sold spirit.",
    summary: "Grogue is the sugarcane spirit of Cape Verde.",
    history: "Grogue, also called grogu or grogo, is a Cape Verdean aguardente made from sugarcane. The name comes from the English word grog. Production is mostly artisanal and centred on the islands of Santo Antão, especially around Paúl, and Santiago. Grogue is also the base of ponche, a sweetened punch. Quality varies between producers, and the Cape Verdean government has worked on bringing a controlled grogue to European markets.",
    src: [w("Grogue", "https://en.wikipedia.org/wiki/Grogue"), w("Cape Verdean cuisine", "https://en.wikipedia.org/wiki/Cape_Verdean_cuisine")] },
  "gravana-rum-sao-tome-and-principe": { rec: "keep", why: "Already rewritten on 2026-12-29 as a mixed drink with bottled rum.",
    summary: "Gravana rum is a sugarcane rum associated with São Tomé and Príncipe.",
    history: "Gravana rum is listed among the alcoholic drinks of São Tomé and Príncipe as a rum made from sugarcane. Other drinks on the islands include aguardente, also made from sugarcane, and palm wine, which is regarded as a national drink.",
    src: [stp] },
  "ponche-sao-tome-and-principe": { rec: "keep", why: "Already rewritten on 2026-12-29. Ponche is a honey punch mixed from bottled spirit, so a recipe is appropriate.",
    summary: "Ponche is a punch from São Tomé and Príncipe made with honey and aguardente.",
    history: "In São Tomé and Príncipe, ponche is a mixed drink of honey and aguardente, the local sugarcane spirit. It is one of the islands' alcoholic drinks, alongside palm wine and beer.",
    src: [stp] },
};
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect(); await c.query("set default_transaction_read_only = on");
const slugs = Object.keys(P);
const rows = (await c.query("select to_jsonb(r) j from recipes r where slug = any($1)", [slugs])).rows.map((x) => x.j);
const ids = rows.map((r) => r.id);
const backup = { taken_at: new Date().toISOString(), recipes: rows };
for (const t of ["recipe_steps", "recipe_ingredients", "recipe_ingredient_parse_queue", "recipe_terms"]) backup[t] = (await c.query(`select to_jsonb(x) j from ${t} x where recipe_id = any($1)`, [ids])).rows.map((x) => x.j);
backup.dishes = (await c.query("select to_jsonb(d) j from dishes d where slug = any($1) or id = any($2)", [slugs, rows.map((r) => r.dish_id).filter(Boolean)])).rows.map((x) => x.j);
await c.end();
const bf = "output/t01-distilling-before-2026-12-30.json";
if (!existsSync(bf)) writeFileSync(bf, JSON.stringify(backup, null, 1));
writeFileSync("tmp/t01-plan.json", JSON.stringify({ SAFE, P }, null, 1));
const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const txt = (a) => (a || []).map((x) => typeof x === "string" ? x : x.display || x.instruction || x.text || x.name).join(" | ");
const head = ["slug", "name", "country", "recommendation", "finding", "current_noindex", "proposed_noindex", "current_ingredients", "current_steps", "recipe_steps_rows_to_delete", "proposed_ingredients", "proposed_steps", "proposed_summary", "proposed_cultural_description", "proposed_safety_note", "sources", "other_changes"];
const lines = [head.map(esc).join(",")];
for (const s of slugs) {
  const r = rows.find((x) => x.slug === s), p = P[s];
  lines.push([s, r.name, r.country, p.rec, p.why, r.noindex, true, txt(r.ingredients), txt(r.steps), backup.recipe_steps.filter((x) => x.recipe_id === r.id).length, "(none)", "(none)", p.summary, p.history, SAFE, p.src.map((x) => x.url).join(" "),
    "Clear times, servings, difficulty and nutrition; drop from sitemap and recipe lists; no Recipe JSON-LD; no ads"].map(esc).join(","));
}
writeFileSync("output/t01-distilling-dry-run.csv", "\ufeff" + lines.join("\r\n") + "\r\n");
console.log(rows.length, backup.recipe_steps.length, backup.dishes.length);
