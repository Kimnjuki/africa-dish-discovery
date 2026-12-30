import { readFileSync } from "node:fs";
const B = "https://www.ladhaquest.com", H = { "User-Agent": "LadhaQuestLiveCheck/1.0", "Cache-Control": "no-cache" };
const L = JSON.parse(readFileSync("output/egypt-recipe-photos-2026-12-29.json", "utf8")); const hidden = new Set(L.before.filter((b) => b.noindex).map((b) => b.slug));
const get = async (p) => { for (let t = 0; t < 3; t++) { try { const r = await fetch(p.startsWith("http") ? p : B + p, { headers: H }); return { s: r.status, u: r.url, t: await r.text(), h: r.headers }; } catch (e) { if (t === 2) return { s: 0, u: p, t: "", e: String(e) }; } } };
const home = await get("/"); const local = readFileSync("public/index.html", "utf8").match(/assets\/index-[\w-]+\.js/)[0];
console.log("home", home.s, "| live bundle", home.t.match(/assets\/index-[\w-]+\.js/)?.[0], "| expected", local);
const chunk = (await get("/" + local)).t.match(/TrendingRecipes-[\w-]+\.js/)?.[0]; const js = chunk && (await get("/assets/" + chunk)); console.log("homepage filter live:", chunk, js?.s, /"noindex",!1\)\.not\("image_url","is",null\)/.test(js?.t || ""));
const run = async (list, f) => { const out = []; for (let i = 0; i < list.length; i += 6) out.push(...(await Promise.all(list.slice(i, i + 6).map(f)))); return out.filter(Boolean); };
const slugs = Object.keys(L.credits);
const bad = await run(slugs, async (s) => { const r = await get(`/recipe/${s}`), c = L.credits[s], e = []; if (r.s !== 200) e.push("status " + r.s); if (!r.t.includes(`/recipe-images/commons/${s}.jpg`)) e.push("no new photo"); if (!/<p>Photo: <a href=/.test(r.t)) e.push("no credit"); if (!r.t.includes(c.license)) e.push("no licence"); const m = r.t.match(/https:\/\/[^"\s]+\/recipe-images\/commons\/[^"\s]+?\.jpg/)?.[0]; if (m) { const i = await fetch(m, { method: "HEAD" }); if (!i.ok) e.push("image " + i.status); } return e.length ? `${s}: ${e.join(", ")}` : null; });
console.log("new-photo pages ok", slugs.length - bad.length, "of", slugs.length, bad);
const bad2 = await run(L.removed, async (s) => { const r = await get(`/recipe/${s}`), old = L.before.find((b) => b.slug === s).image_url, e = []; if (r.s !== 200) e.push("status " + r.s); const key = (old || "").split("?")[0].split("/").pop(); if (key && key !== "og-image.jpg" && r.t.includes(key)) e.push("old photo still there"); return e.length ? `${s}: ${e.join(", ")}` : null; });
console.log("no-photo pages ok", L.removed.length - bad2.length, "of", L.removed.length, bad2);
const maps = []; const idx = await get("/sitemap.xml"); maps.push(idx); for (const u of [...idx.t.matchAll(/<loc>([^<]+\.xml)<\/loc>/g)].map((m) => m[1])) maps.push(await get(u)); const all = maps.map((m) => m.t).join("");
for (const s of ["oha-seed-sauce-nigeria", "neri-senegal"]) { const r = await get(`/recipe/${s}`); console.log(s, r.s, r.t.match(/<meta name="robots"[^>]*>/)?.[0], "| in sitemaps:", all.includes(s)); }
for (const p of ["/countries/nigeria", "/countries/senegal", "/countries/egypt"]) { const r = await get(p); console.log(p, r.s, r.u, "| links hidden:", /oha-seed-sauce-nigeria|neri-senegal/.test(r.t)); }
console.log("sitemaps", maps.length, maps.map((m) => m.s).join(","), "| public Egyptian changes", [...slugs, ...L.removed].filter((s) => !hidden.has(s)).length);
