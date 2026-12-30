const H = { "User-Agent": "LadhaQuestResearch/1.0 (https://www.ladhaquest.com)" };
const get = async (lang, title) => {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(title)}`;
  const j = await (await fetch(u, { headers: H })).json();
  const p = Object.values(j.query.pages)[0];
  console.log(`\n#### ${lang}:${title} -> ${p.fullurl || "MISSING"}\n${(p.extract || "").slice(0, 2500)}`);
  return p;
};
for (const [l, t] of [["en","Waragi"],["en","Kachasu"],["en","Grogue"],["en","Lotoko"],["fr","Odontol"],["en","Odontol"],["fr","Ngbako"],["pt","Cacharamba"],["fr","Lotoko"],["en","Kanyanga"]]) await get(l, t);
for (const [l, t, re] of [["en","Malawian cuisine",/kachasu/i],["en","Cuisine of São Tomé and Príncipe",/cacharamba|ponche|gravana|rum|aguardente/i],["pt","Culinária de São Tomé e Príncipe",/cacharamba|ponche|gravana|aguardente/i],["en","Central African cuisine",/ngbako|spirit|distil/i],["fr","Cuisine centrafricaine",/ngbako|alcool/i],["en","Congolese cuisine",/lotoko|kanyanga|spirit/i],["en","Cameroonian cuisine",/odontol/i],["en","Cape Verdean cuisine",/grogue|ponche/i]]) {
  const u = `https://${l}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(t)}`;
  const j = await (await fetch(u, { headers: H })).json();
  const p = Object.values(j.query.pages)[0];
  console.log(`\n#### ${l}:${t} -> ${p.fullurl || "MISSING"}\n` + (p.extract || "").split("\n").filter((x) => re.test(x)).join("\n"));
}
