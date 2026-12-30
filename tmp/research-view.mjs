import { readFileSync } from "node:fs";
const dir = "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-tools/";
const f = { karantika: "345d98e1-df30-4bc7-8cb0-e902f85d6f8d", baklawa: "798db563-54a7-48e7-abdf-ea8fa08bee68", "makrout-assel": "4aadaf98-4f5b-41e6-b09f-014231139816", makroudh: "c32bd73b-1610-4bf6-9dc8-44b3b75ee5ab", maakouda: "0b31242d-56db-4537-8e59-a7dde73fd68f", bsissa: "5ac3d723-a661-4bec-83b0-f27214ba830e", harqma: "fc79ce69-19f1-4822-baf4-b04bce3e82b9", mafrum: "aad4080d-00f0-49a6-8eb4-258067058d52", mhadjeb: "d7a1addd-2726-47c0-b1b2-936a0315efd3", "chorba-beida": "e33653bf-fb28-4418-9d34-0db428d79b01", "chorba-frik": "f1da78c5-f3c1-4954-9a52-08b3c179e65c", "frik-tn": "555f07ce-4127-4593-a0a6-4dd0938d76ca", dolma: "d133a9dd-69fb-4cd6-ab5d-7046f80f309d", zitoune: "def367c7-1315-43f8-b99b-9b7b99eecbff", kamounia: "1044a79e-70ed-4cdf-a2ce-35957103201f", harissa: "368bb804-74fd-4b0b-8b60-690ef7d52900", ghribia: "4d421a14-03ab-41be-920c-d878bc217aec", unknowns: "9efe9bef-ae07-4891-abbb-ab60d20bd193" };
for (const [k, id] of Object.entries(f)) {
  const t = readFileSync(`${dir}${id}.txt`, "utf8");
  const s = t.slice(t.indexOf("Synthesis:"), t.indexOf("Highlights:")).trim();
  const h = t.slice(t.indexOf("Highlights:")).replace(/\n\s*\n+/g, "\n");
  console.log(`\n######## ${k}\n${s}\n--- ${h.slice(12, k === "unknowns" ? 1200 : 2100)}`);
}
const u = readFileSync(`${dir}${f.unknowns}.txt`, "utf8");
console.log("\nliteral hits:", ["ziri", "zouna", "kalouche", "mraoued"].map((w) => `${w}:${(u.toLowerCase().match(new RegExp(w, "g")) || []).length}`).join(" "));
