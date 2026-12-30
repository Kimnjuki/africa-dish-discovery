import { readdirSync, readFileSync } from "node:fs";
const dir = "scripts/data/thin-recipes/"; const blocks = readdirSync(dir).flatMap((f) => readFileSync(dir + f, "utf8").replace(/\r/g, "").split(/^# /m).slice(1).map((b) => ({ f, slug: b.split("\n")[0].trim(), b: b.trim() })));
const M = new Map(JSON.parse(readFileSync("tmp/recipes-full.json", "utf8")).map((r) => [r.slug, r]));
const T = JSON.parse(readFileSync("tmp/thin.json", "utf8")); const have = new Set(blocks.map((x) => x.slug));
console.log("not written:", T.filter((r) => !have.has(r.slug)).map((r) => r.slug).join(", ")); console.log("new abouts", blocks.filter((x) => /^about: /m.test(x.b)).length, "notes", blocks.filter((x) => /^note: /m.test(x.b)).length);
const grams = new Map(); let rep = {}; for (const x of blocks) { const w = x.b.split("\n").filter((l) => /^\d+\. /.test(l)).join(" ").toLowerCase().replace(/[^\p{L}\d ]/gu, "").split(/\s+/); const s = new Set(); for (let i = 0; i + 12 <= w.length; i++) s.add(w.slice(i, i + 12).join(" ")); for (const g of s) { if (grams.has(g)) rep[[grams.get(g), x.slug].join(" + ")] = g; else grams.set(g, x.slug); } }
console.log("shared 12-word runs:", Object.keys(rep).length); for (const [k, v] of Object.entries(rep).slice(0, 15)) console.log("  ", k, "::", v);
const st = (x) => x.b.split("\n").filter((l) => /^\d+\. /.test(l)).join(" ");
const flag = (n, f) => console.log(n + ":", blocks.filter(f).map((x) => x.slug).join(", ") || "none");
flag("marketing", (x) => /delicious|elevate|burst of|mouth-?watering|tantali|authentic taste|grandmother/i.test(x.b));
flag("dried kidney/red beans without hard boil", (x) => /^- .*(kidney|red) beans/im.test(x.b) && !/tinned|canned|cooked (kidney|red)/i.test(x.b) && !/boil (hard|fast|rapidly|vigorously|them hard)|hard boil|rapid boil|10 minutes/i.test(st(x)));
flag("cassava leaves short", (x) => /^- .*cassava leaves/im.test(x.b) && !/(3\d|4\d|50|60|90) minutes|hour/i.test(st(x)));
flag("poultry no doneness", (x) => /^- .*(chicken(?! stock)|guinea fowl|duck|turkey|pigeon|quail)/im.test(x.b) && !/run clear|no pink|cooked through|tender|falling/i.test(st(x)));
flag("raw egg/meat/fish words", (x) => /\braw (egg|meat|fish|beef|milk|liver)/i.test(x.b)); flag("spirit without methanol note", (x) => /spirit|akpeteshie|waragi|kachasu|grogue/i.test(x.b) && !/methanol/i.test(x.b));
flag("distil", (x) => /distil/i.test(st(x))); flag("bushmeat", (x) => /bush ?meat|pangolin|turtle|monkey|elephant|whale|shark|grasscutter|crocodile|antelope|porcupine/i.test(x.b));
flag("alcohol without note", (x) => /\b(ferment)/i.test(st(x)) && /wine|beer/i.test(x.slug) && !/alcohol/i.test(x.b));
const show = new Set(["cassava-fries-cd", "red-red-ghanaian-bean-stew", "millet-beer-burkina-faso", "poulet-dg-cameroon", ...blocks.filter((_, i) => i % 48 === 31).map((x) => x.slug)]);
for (const x of blocks) if (show.has(x.slug)) console.log(`\n[${x.f}] ${x.b}`);
