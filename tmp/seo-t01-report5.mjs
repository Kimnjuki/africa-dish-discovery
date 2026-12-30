import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("tmp/seo-recipes.json", "utf8"));
console.log(rows.filter((r) => /ingredients, method, and serving notes/.test(r.summary || "")).map((r) => r.slug).join(" "));
console.log("---");
console.log(rows.filter((r) => /alcohol|brew|wine|beer|spirit|liquor|liqueur|gin|rum|punch|cocktail|palm|cane|sap|toddy|mead|cider|boisson|bebida/i.test(`${r.name} ${r.item_type} ${JSON.stringify(r.dietary_tags)} ${JSON.stringify(r.tags)} ${r.safety_notes}`) && !/palm oil|palm nut|ginger|original|virgin/i.test(r.name)).map((r) => r.slug).join(" "));
console.log("---");
console.log(rows.filter((r) => /alcohol/i.test(r.safety_notes || "")).map((r) => r.slug + ": " + r.safety_notes.slice(0, 60)).join("\n"));
