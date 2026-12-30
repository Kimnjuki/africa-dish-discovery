import { readFileSync, writeFileSync } from "node:fs";
const B = "https://www.ladhaquest.com";
const UA = { "User-Agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" };
const get = async (u, o = {}) => {
  for (let i = 0; ; i++) {
    try { return await fetch(u, { headers: UA, redirect: "manual", ...o }); }
    catch (e) { if (i >= 2) throw e; await new Promise((r) => setTimeout(r, 1500)); }
  }
};
const slugs = JSON.parse(readFileSync("output/maghreb-recipe-rewrites-2026-12-29.json", "utf8")).plans.map((p) => p.slug);
const noPhoto = new Set(["boulou", "malsouka", "marqa", "shorba-baida", "t-fina", "tajine-lham", "zrir"]);
const keptPhoto = new Set(["assidat-zgougou", "bambalouni", "chorba-frik", "dolma", "maakouda"]);
const meta = (h, n) => {
  const t = (h.match(/<meta\b[^>]*>/gi) || []).find((x) => new RegExp(`(?:name|property)=["']${n}["']`, "i").test(x));
  return t?.match(/content="([^"]*)"/i)?.[1];
};
const sm = await (await get(`${B}/sitemap-recipes.xml`)).text();
let ok = 0, credits = 0;
const bad = [], imgs = new Set();
for (const s of slugs) {
  const r = await get(`${B}/recipe/${s}`), h = await r.text(), p = [];
  if (r.status !== 200) p.push(`status ${r.status}`);
  if (/noindex/i.test(meta(h, "robots") || "") || /noindex/i.test(r.headers.get("x-robots-tag") || "")) p.push("noindex");
  const canon = (h.match(/<link\b[^>]*rel="canonical"[^>]*>/i) || [""])[0].match(/href="([^"]*)"/)?.[1];
  if (canon !== `${B}/recipe/${s}`) p.push(`canonical ${canon}`);
  let ld;
  for (const m of h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1]); for (const n of [j, ...(j["@graph"] || [])].flat()) if ([n["@type"]].flat().includes("Recipe")) ld = n; } catch { p.push("bad JSON-LD"); }
  }
  if (!ld) p.push("no Recipe JSON-LD");
  else if ((ld.recipeInstructions || []).length < 7) p.push(`steps ${(ld.recipeInstructions || []).length}`);
  if (/building flavours slowly|clean pot, bowl/i.test(h)) p.push("placeholder text");
  const credit = /via Wikimedia Commons \(resized\)/.test(h);
  if (credit) credits++;
  if (credit !== !(noPhoto.has(s) || keptPhoto.has(s))) p.push(`credit ${credit}`);
  const og = meta(h, "og:image");
  if (og) imgs.add(og);
  if (noPhoto.has(s) !== /og-image\.jpg/.test(og || "")) p.push(`og ${og}`);
  if (!sm.includes(`<loc>${B}/recipe/${s}</loc>`)) p.push("not in sitemap");
  p.length ? bad.push(`${s}: ${p.join(", ")}`) : ok++;
}
console.log(`recipes ok ${ok}/${slugs.length} | with credit ${credits}`);
bad.forEach((b) => console.log("PROBLEM", b));
let imgOk = 0;
for (const u of imgs) { const r = await get(u, { redirect: "follow" }); (await r.arrayBuffer()); r.ok && /^image\//.test(r.headers.get("content-type") || "") ? imgOk++ : console.log("IMAGE", r.status, u); }
console.log(`images ok ${imgOk}/${imgs.size}`);
for (const c of ["recipe", "dish", "story"]) { const r = await get(`${B}/${c}/mahjouba`); console.log(`/${c}/mahjouba`, r.status, r.headers.get("location")); }
for (const s of ["ziri-zouna", "ziri-zouna-printaniere", "kalouche", "bichak"]) { const r = await get(`${B}/recipe/${s}`), h = await r.text(); console.log(s, r.status, meta(h, "robots"), "in sitemap", sm.includes(`/recipe/${s}<`)); }
console.log("sitemap recipe urls", (sm.match(/<loc>[^<]*\/recipe\//g) || []).length, "| mahjouba in sitemap", sm.includes("/recipe/mahjouba<"));
const home = await get(`${B}/`); console.log("home", home.status);
const list = [...slugs.map((s) => `${B}/recipe/${s}`), `${B}/recipe/mahjouba`];
writeFileSync("output/indexnow-maghreb-2026-12-29.txt", list.join("\n") + "\n");
console.log("IndexNow list", list.length);
