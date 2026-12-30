import { readFileSync } from "node:fs";
import { recipeSeoDescription, ensureSeoDescription } from "../src/lib/seoDescription.mjs";

const audit = JSON.parse(readFileSync(new URL("./bing-dec27-audit.json", import.meta.url), "utf8"));
const cases = [
  { name: "Boo Stew", country: "Uganda", summary: "Acholi Cowpea Leaf Stew. A foundational dish of the Acholi people of Northern Uganda, prized for its high nutritional density. It is a creamy staple usually paired with millet bread." },
  { name: "Hssoua", country: "Morocco", summary: "Warm porridge of fine semolina or barley flour cooked in milk and finished with butter, honey or dates." },
  { name: "Kop", country: "South Sudan", summary: "Fermented sorghum milk." },
  { name: "Sayadeya Rice", country: "Egypt", summary: "" },
];
for (const [slug, row] of Object.entries(audit)) {
  if (!row.desc) continue;
  const name = row.title.replace(/\s+Recipe.*$/i, "").replace(/\s+\|.*$/, "").replace(/\s+—.*$/, "").trim();
  const country = (row.title.match(/— ([^|]+?)(?:\s*\||$)/) || [])[1] || "";
  cases.push({ slug, name, country, summary: row.desc });
}
let bad = 0;
for (const c of cases) {
  const once = recipeSeoDescription(c);
  const twice = recipeSeoDescription({ ...c, summary: once });
  const flags = [];
  if (once !== twice) flags.push("NOT-IDEMPOTENT");
  if (once.length > 155) flags.push("TOO-LONG");
  if (!/[.!?…]$/.test(once)) flags.push("NO-END");
  if (flags.length) bad++;
  if (flags.length || process.env.ALL) console.log(`${c.slug || c.name} [${once.length}] ${flags.join(",")}\n   ${once}${once !== twice ? `\n   2nd: ${twice}` : ""}`);
}
console.log("ensure:", ensureSeoDescription("Short hub text"));
console.log(`cases=${cases.length} bad=${bad}`);
