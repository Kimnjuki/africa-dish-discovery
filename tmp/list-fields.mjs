import { readFileSync, writeFileSync } from "node:fs";
const J = (f) => JSON.parse(readFileSync(f, "utf8"));
const M = new Map(J("tmp/recipes-full.json").map((r) => [r.slug, r]));
const list = (f) => { const j = J(f); return Array.isArray(j) ? j : Object.entries(j).map(([slug, v]) => ({ slug, ...v })); };
const a = list("output/restored-ingredients-2026-12-29.json"), b = list("output/recipe-fields-2026-12-29.json"), d = list("output/diet-tags-2026-12-29.json").slice(-6);
const s = new Set([...a, ...b, ...d].map((x) => x.slug));
const urls = [...s].filter((x) => M.get(x) && !M.get(x).noindex).map((x) => `https://www.ladhaquest.com/recipe/${x.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`);
writeFileSync("output/indexnow-recipe-fields-2026-12-29.txt", urls.join("\n") + "\n");
console.log("restored", a.length, "fields", b.length, "diet", d.map((x) => x.slug).join(","), "unique", s.size, "urls", urls.length, "unknown", [...s].filter((x) => !M.get(x)).length);
for (const x of ["jollof-rice-nigeria", "madesu-drc", "mahshi-kousa-w-bazenjan", "shorbat-adas-sudani-sudan", "fufu-and-egusi-soup", "egyptian-spinach-stew"]) {
  const h = readFileSync(`public/recipe/${x}/index.html`, "utf8");
  console.log(x, "|", [...new Set(h.match(/[\w-]+ (?:\w+ )?(?:stock|broth|seasoning cubes?|bouillon)\b/gi) || [])].join("; "));
}
const h = readFileSync("public/recipe/poisson-a-l-etouffee-gabon/index.html", "utf8"); console.log("hidden page robots:", h.match(/name="robots" content="([^"]*)"/)?.[1]);
