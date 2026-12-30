import { readFileSync } from "node:fs";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";
const R = JSON.parse(readFileSync("tmp/diet-recipes.json", "utf8"));
const v = R.filter((r) => [...(r.dietary_tags||[]),...(r.tags||[])].some((t)=>/^(vegan|vegetarian)$/i.test(t)&&!dietLabelConflict(t,r)));
console.log(v.length); console.log(v.map((r)=>`${r.slug}[${(r.ingredients||[]).length}]${(r.ingredients||[]).some(i=>/stock|broth|cube|maggi|bouillon/i.test(JSON.stringify(i)))?"*STOCK":""}`).join(" "));
