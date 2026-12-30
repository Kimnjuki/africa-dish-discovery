import { readFileSync } from "node:fs";

const academy = readFileSync("public/academy/mise-en-place-african-kitchen/index.html", "utf8");
console.log("academyHasBody", academy.includes("African stews move fast"));
const garri = readFileSync("public/recipe/garri-nigeria/index.html", "utf8");
const desc = garri.match(/name="description" content="([^"]*)"/);
console.log("garriDesc", desc?.[1] || "");
const words = garri
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .split(/\s+/)
  .filter(Boolean).length;
console.log("garriWords", words);
