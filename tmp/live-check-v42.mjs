import { readFileSync, writeFileSync } from "node:fs";
const lists = ["indexnow-recipe-steps-2026-12-29", "indexnow-diet-labels-2026-12-29", "indexnow-recipe-fields-2026-12-29"].map((f) => readFileSync(`output/${f}.txt`, "utf8").trim().split(/\r?\n/));
const urls = [...new Set(lists.flat())]; writeFileSync("output/indexnow-all-2026-12-29.txt", urls.join("\n") + "\n");
console.log("lists", lists.map((l) => l.length).join("+"), "unique", urls.length);
const recipeOf = (h) => { for (const m of h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) try { const j = JSON.parse(m[1]); if (j["@type"] === "Recipe") return j; } catch {} return null; };
const bad = []; let ok = 0, same = 0; const queue = [...urls];
await Promise.all(Array.from({ length: 8 }, async () => { for (let u = queue.shift(); u; u = queue.shift()) {
  try {
    let r; for (let i = 0; i < 3; i++) { r = await fetch(u, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" } }); if (r.status < 500 && r.status !== 429) break; await new Promise((s) => setTimeout(s, 3000)); }
    const h = await r.text(); const p = [];
    if (r.status !== 200) p.push(`status ${r.status} ${r.headers.get("location") || ""}`);
    else {
      if (/name="robots" content="[^"]*noindex/.test(h) || /noindex/i.test(r.headers.get("x-robots-tag") || "")) p.push("noindex");
      if (h.match(/rel="canonical" href="([^"]*)"/)?.[1] !== u) p.push(`canonical ${h.match(/rel="canonical" href="([^"]*)"/)?.[1]}`);
      if (u.includes("/recipe/")) {
        const live = recipeOf(h); const local = recipeOf(readFileSync(`public/recipe/${decodeURIComponent(u.split("/recipe/")[1])}/index.html`, "utf8"));
        if (!live) p.push("no recipe data"); else if (JSON.stringify([live.recipeIngredient, live.recipeInstructions?.map((s) => s.text), live.recipeCategory, live.nutrition]) !== JSON.stringify([local.recipeIngredient, local.recipeInstructions?.map((s) => s.text), local.recipeCategory, local.nutrition])) p.push("differs from committed page"); else same++;
      }
    }
    if (p.length) bad.push(`${u} ${p.join(", ")}`); else ok++;
  } catch (e) { bad.push(`${u} ${e.message}`); }
} }));
console.log("ok", ok, "recipe data matches commit", same, "problems", bad.length); for (const b of bad.slice(0, 40)) console.log("  ", b);
for (const p of ["/", "/sitemap.xml", "/robots.txt", "/recipe-index", "/vegetarian-african-recipes"]) { const r = await fetch("https://www.ladhaquest.com" + p); console.log(p, r.status, (await r.text()).length); }
