import { readFileSync } from "node:fs";

const data = JSON.parse(
  readFileSync(
    "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-tools/f85c1628-fab7-4064-86e9-30f084d0edb6.txt",
    "utf8"
  )
);
const rows = [
  ...data.groups.publishedPeer,
  ...data.groups.uniqueUnpublished,
  ...data.groups.noRecipe,
];
const rights = {};
const blockers = {};
for (const r of rows) {
  rights[r.rights || "none"] = (rights[r.rights || "none"] || 0) + 1;
  const key = (r.blockers || ["no-ready"]).join(",") || "empty";
  blockers[key] = (blockers[key] || 0) + 1;
}
console.log("rights", rights);
console.log("blockers", blockers);
for (const r of rows) {
  console.log(
    [
      r.slug,
      r.rights || "-",
      r.status || "-",
      (r.blockers || []).join("|") || "none",
      r.ingredients,
      r.steps,
      r.country || "-",
    ].join("\t")
  );
}
