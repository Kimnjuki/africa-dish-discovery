import { readFileSync, writeFileSync } from "node:fs";
const f = "supabase/migrations/20261229190000_recipe_ingredients_keep_every_line.sql"; const s = readFileSync(f, "utf8");
const open = "  t := regexp_replace(t, '[,;:].*"; const i = s.indexOf(open); const tail = ", '');\n  t := regexp_replace(t, '^\\s*(to taste|juice of"; const j = s.indexOf(tail);
if (i < 0 || j < 0) throw new Error("anchors " + i + " " + j);
const good = open + "$', '');\n  t := regexp_replace(t, '^\\s*(to taste|juice of|a pinch of|pinch of|a handful of)\\s+', '');\n";
const out = s.slice(0, i) + good + s.slice(i + open.length, j).replace(/^\n?/, "");
writeFileSync(f, out);
const n = (t) => out.split(t).length - 1; console.log("lines", out.split("\n").length, "resolve", n("function public.resolve_ingredient_id("), "lookup", n("function public.lookup_ingredient_key("), "view", n("create or replace view"), "core", n("function public.ingredient_core_name("), "tail ok", out.trimEnd().endsWith("group by base.recipe_id;"));
