import { readFileSync } from "node:fs";
const html = readFileSync("public/best/african-dishes/index.html", "utf8");
const items = [...html.matchAll(/<li>\d+\./g)];
console.log({ dishCount: items.length, has50: html.includes("50. ") });
