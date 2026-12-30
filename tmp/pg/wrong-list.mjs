import { readFileSync, writeFileSync } from "node:fs"; import { api } from "./db.mjs";
const slugs = [...readFileSync("output/recipe-photos-not-showing-the-dish-2026-12-30.csv", "utf8").matchAll(/\/recipe\/([^"]+)"/g)].map((m) => m[1]);
const one = (await api(`rest/v1/recipes?slug=eq.${slugs[0]}&select=*`))[0]; console.log(Object.keys(one).join(","));
const rows = []; for (let i = 0; i < slugs.length; i += 40) rows.push(...await api(`rest/v1/recipes?select=slug,name,country,summary,ingredients,image_url&slug=in.(${slugs.slice(i, i + 40).join(",")})`));
const ing = (v) => (Array.isArray(v) ? v : []).map((x) => typeof x === "string" ? x : x.name || x.item || x.ingredient || "").filter(Boolean).slice(0, 9).join(", ");
rows.sort((a, b) => a.slug.localeCompare(b.slug)); writeFileSync("tmp/wrong.json", JSON.stringify(rows.map((r) => ({ ...r, ing: ing(r.ingredients) }))));
writeFileSync("tmp/wrong.txt", rows.map((r, i) => `${i} ${r.slug} | ${r.country} | ${(r.summary || "").slice(0, 150)} | ${ing(r.ingredients).slice(0, 160)}`).join("\n"));
